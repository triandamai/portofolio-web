import { EMAIL } from '$lib/v2/content';
import { normalizeNomiBlocks, unwrapNomiPayload } from './nomi-blocks';
import { predictThinkingLabel, simulateAiResponse } from './simulator';
import type { AiContextData, ChatMessage, GenerativeBlock } from './types';

const VISITOR_SESSION_KEY = 'trian_ai_visitor_session_id';
const WEBHOOK_TIMEOUT_MS = 25_000;
const POLL_INTERVAL_MS = 700;

function makeId(prefix = 'msg'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function getOrCreateVisitorSessionId(): string {
  if (typeof window === 'undefined') return makeId('vis');
  try {
    const existing = window.localStorage.getItem(VISITOR_SESSION_KEY);
    if (existing) return existing;
    const fresh = makeId('vis');
    window.localStorage.setItem(VISITOR_SESSION_KEY, fresh);
    return fresh;
  } catch {
    return makeId('vis');
  }
}

function rotateVisitorSessionId(): string {
  const fresh = makeId('vis');
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VISITOR_SESSION_KEY, fresh);
    } catch {
      // ignore storage errors
    }
  }
  return fresh;
}

interface NomiResolvedPayload {
  request_id: string;
  session_id?: string;
  answered: boolean;
  answer: string;
  ui?: unknown;
  metadata?: Record<string, unknown> | null;
}

interface PendingWaiter {
  requestId: string | null;
  askId: string;
  resolve: (payload: NomiResolvedPayload) => void;
  reject: (err: Error) => void;
}

function buildNomiBlocks(rawUi: unknown, answered: boolean, contactEmail = EMAIL): GenerativeBlock[] {
  const blocks: GenerativeBlock[] = normalizeNomiBlocks(rawUi);

  // Rule 5: When answered is false and no ContactCTA was emitted, add a polite fallback CTA
  if (!answered && !blocks.some((b) => b.type === 'ContactCTA' || b.type === 'contact')) {
    blocks.push({
      type: 'ContactCTA',
      props: {
        title: 'Want to reach me directly?',
        description: "I'm not completely sure on that one — feel free to message or email me directly and I'll get back to you.",
        email: contactEmail
      }
    });
  }

  return blocks;
}

class AiModeStore {
  enabled = $state(false);
  messages = $state<ChatMessage[]>([]);
  isGenerating = $state(false);
  privacyExpanded = $state(false);
  backendMode = $state<'nomi' | 'simulated' | null>(null);

  private sessionId = '';
  private eventSource: EventSource | null = null;
  private streamSessionId = '';
  private waiters = new Set<PendingWaiter>();
  private privacyTimer: ReturnType<typeof setTimeout> | null = null;

  get hasConversation(): boolean {
    return this.messages.length > 0;
  }

  private ensureSessionId(): string {
    if (!this.sessionId) {
      this.sessionId = getOrCreateVisitorSessionId();
    }
    return this.sessionId;
  }

  /**
   * Keeps a single SSE stream open for this unique visitor session_id while AI Mode is active,
   * so webhook notifications arrive immediately with zero race condition after POST /api/ai/ask.
   */
  private connectStream(sessionId: string) {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
    if (this.eventSource && this.streamSessionId === sessionId) return;

    this.disconnectStream();
    this.streamSessionId = sessionId;

    const qs = new URLSearchParams({ session_id: sessionId });
    const es = new EventSource(`/api/ai/stream?${qs.toString()}`);

    const dispatchAnswer = (data: NomiResolvedPayload) => {
      const askId =
        data.metadata && typeof data.metadata.client_ask_id === 'string'
          ? data.metadata.client_ask_id
          : null;

      for (const waiter of this.waiters) {
        const matchesRequest = Boolean(waiter.requestId && data.request_id === waiter.requestId);
        const matchesAsk = Boolean(askId && waiter.askId === askId);
        if (matchesRequest || matchesAsk) {
          this.waiters.delete(waiter);
          waiter.resolve(data);
        }
      }
    };

    // On initial connect or automatic reconnect, fetch latest pending event immediately
    es.addEventListener('open', () => {
      if (this.waiters.size === 0) return;
      for (const waiter of this.waiters) {
        const lookupKey = waiter.requestId || waiter.askId;
        const params = new URLSearchParams({ request_id: lookupKey, session_id: sessionId });
        fetch(`/api/ai/result?${params.toString()}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((res: { status?: string; payload?: NomiResolvedPayload } | null) => {
            if (res?.status === 'completed' && res.payload) {
              dispatchAnswer(res.payload);
            }
          })
          .catch(() => {});
      }
    });

    es.addEventListener('support.answer', ((ev: MessageEvent<string>) => {
      try {
        dispatchAnswer(JSON.parse(ev.data) as NomiResolvedPayload);
      } catch {
        // ignore malformed SSE payload
      }
    }) as EventListener);

    this.eventSource = es;
  }

  private disconnectStream() {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
      this.streamSessionId = '';
    }
  }

  private createWebhookWaiter(
    askId: string,
    getRequestId: () => string | null
  ): { promise: Promise<NomiResolvedPayload>; cancel: () => void } {
    let cancelFn = () => {};

    const promise = new Promise<NomiResolvedPayload>((resolve, reject) => {
      let settled = false;
      let pollTimer: ReturnType<typeof setInterval> | null = null;
      let timeoutTimer: ReturnType<typeof setTimeout> | null = null;

      const waiter: PendingWaiter = {
        get requestId() {
          return getRequestId();
        },
        askId,
        resolve: (payload) => done(payload),
        reject: (err) => fail(err)
      };

      const cleanup = () => {
        this.waiters.delete(waiter);
        if (pollTimer !== null) {
          clearInterval(pollTimer);
          pollTimer = null;
        }
        if (timeoutTimer !== null) {
          clearTimeout(timeoutTimer);
          timeoutTimer = null;
        }
      };

      const done = (payload: NomiResolvedPayload) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(payload);
      };

      const fail = (err: Error) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      };

      cancelFn = () => {
        if (settled) return;
        settled = true;
        cleanup();
      };

      this.waiters.add(waiter);

      // Resilient short-polling fallback (keyed by request_id or unique askId)
      pollTimer = setInterval(async () => {
        if (settled) return;
        const lookupKey = getRequestId() || askId;
        try {
          const res = await fetch(`/api/ai/result?request_id=${encodeURIComponent(lookupKey)}`);
          if (!res.ok) return;
          const data = (await res.json()) as {
            status: 'pending' | 'completed';
            payload?: NomiResolvedPayload;
          };
          if (data.status === 'completed' && data.payload) {
            done(data.payload);
          }
        } catch {
          // retry next tick
        }
      }, POLL_INTERVAL_MS);

      timeoutTimer = setTimeout(() => {
        fail(new Error('That took a little too long. Please try asking again.'));
      }, WEBHOOK_TIMEOUT_MS);
    });

    return { promise, cancel: cancelFn };
  }

  private clearPrivacyTimer() {
    if (this.privacyTimer !== null) {
      clearTimeout(this.privacyTimer);
      this.privacyTimer = null;
    }
  }

  private triggerPrivacyPeek() {
    this.clearPrivacyTimer();
    this.privacyExpanded = true;
    this.privacyTimer = setTimeout(() => {
      this.privacyExpanded = false;
      this.privacyTimer = null;
    }, 1000);
  }

  togglePrivacy() {
    this.clearPrivacyTimer();
    this.privacyExpanded = !this.privacyExpanded;
  }

  closePrivacy() {
    this.clearPrivacyTimer();
    this.privacyExpanded = false;
  }

  open() {
    const wasClosed = !this.enabled;
    this.enabled = true;
    this.connectStream(this.ensureSessionId());
    if (wasClosed) this.triggerPrivacyPeek();
  }

  close() {
    this.clearPrivacyTimer();
    this.privacyExpanded = false;
    this.enabled = false;
    if (!this.isGenerating) {
      this.disconnectStream();
    }
  }

  toggle() {
    if (this.enabled) {
      this.close();
    } else {
      this.open();
    }
  }

  resetConversation() {
    if (this.isGenerating) return;
    this.messages = [];
    this.sessionId = rotateVisitorSessionId();
    if (this.enabled) {
      this.connectStream(this.sessionId);
    }
  }

  private updateAssistantMessage(id: string, patch: Partial<ChatMessage>) {
    this.messages = this.messages.map((m) => (m.id === id ? { ...m, ...patch } : m));
  }

  async send(rawPrompt: string, context: AiContextData) {
    const prompt = rawPrompt.trim();
    if (!prompt || this.isGenerating) return;

    this.enabled = true;
    const now = Date.now();
    const sessionId = this.ensureSessionId();
    const askId = makeId('ask');

    // Connect SSE BEFORE posting to /api/ai/ask so the visitor is already subscribed when webhook fires
    this.connectStream(sessionId);

    const userMsg: ChatMessage = {
      id: makeId('usr'),
      role: 'user',
      text: prompt,
      timestamp: now
    };

    const assistantId = makeId('ast');
    const pendingMsg: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      text: '',
      status: 'thinking',
      thinkingLabel: predictThinkingLabel(prompt),
      timestamp: now + 1
    };

    this.messages = [...this.messages, userMsg, pendingMsg];
    this.isGenerating = true;

    let serverRequestId: string | null = null;
    // Register waiter before POST so even an instantaneous webhook cannot be missed
    const webhookWaiter = this.createWebhookWaiter(askId, () => serverRequestId);
    webhookWaiter.promise.catch(() => {});

    try {
      const routePath = context.pathname || '/';
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: prompt,
          session_id: sessionId,
          context: `Visitor is currently viewing ${routePath}`,
          metadata: {
            visitor_session_id: sessionId,
            client_ask_id: askId,
            client_message_id: assistantId,
            page: routePath
          }
        })
      });

      const data = (await res.json().catch(() => ({}))) as {
        mode?: 'nomi' | 'simulated';
        status?: 'unconfigured' | 'pending' | 'completed';
        request_id?: string;
        answered?: boolean;
        answer?: string;
        ui?: unknown;
        error?: string;
      };

      // Local fallback when NOMI_API_URL / NOMI_SUPPORT_KEY are not configured yet
      if (res.ok && data.mode === 'simulated' && data.status === 'unconfigured') {
        this.backendMode = 'simulated';
        const sim = await simulateAiResponse(prompt, context);
        this.updateAssistantMessage(assistantId, {
          text: sim.text,
          blocks: sim.blocks,
          suggestions: sim.suggestions,
          thinkingLabel: sim.thinkingLabel,
          source: 'simulated',
          answered: true,
          status: 'done'
        });
        return;
      }

      if (!res.ok && res.status !== 202) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      this.backendMode = 'nomi';

      // Synchronous mode (200 OK)
      if (data.status === 'completed') {
        const unwrapped = unwrapNomiPayload({
          answer: data.answer,
          ui: data.ui,
          answered: data.answered
        });
        this.updateAssistantMessage(assistantId, {
          text: unwrapped.answer || (unwrapped.answered ? '' : "I couldn't find an answer for that yet."),
          blocks: buildNomiBlocks(unwrapped.ui, unwrapped.answered, context.contactEmail || EMAIL),
          source: 'nomi',
          answered: unwrapped.answered,
          status: 'done'
        });
        return;
      }

      // Async webhook mode (202 Accepted) — await SSE / polling result
      serverRequestId = data.request_id || null;
      if (!serverRequestId) {
        throw new Error('Something went wrong on my end. Please try again.');
      }

      const resolved = await webhookWaiter.promise;
      const unwrapped = unwrapNomiPayload({
        answer: resolved.answer,
        ui: resolved.ui,
        answered: resolved.answered
      });

      this.updateAssistantMessage(assistantId, {
        text: unwrapped.answer || (unwrapped.answered ? '' : "I couldn't find an answer for that yet."),
        blocks: buildNomiBlocks(unwrapped.ui, unwrapped.answered, context.contactEmail || EMAIL),
        source: 'nomi',
        answered: unwrapped.answered,
        status: 'done'
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong — please try again.';
      this.updateAssistantMessage(assistantId, {
        text: msg,
        blocks: [
          {
            type: 'ContactCTA',
            props: {
              title: 'Reach me directly',
              description: "Feel free to send an email or message and I'll reply directly.",
              email: context.contactEmail || EMAIL
            }
          }
        ],
        status: 'error',
        answered: false
      });
    } finally {
      webhookWaiter.cancel();
      this.isGenerating = false;
      if (!this.enabled) {
        this.disconnectStream();
      }
    }
  }
}

export const aiMode = new AiModeStore();
