import { env } from '$env/dynamic/private';
export { verifyNomiSignature } from './nomi-signature';

export interface NomiUiBlock {
  type: string;
  props?: Record<string, unknown>;
}

export type NomiUiPayload = NomiUiBlock[] | { blocks?: NomiUiBlock[]; [key: string]: unknown } | NomiUiBlock | string;

export interface NomiAnswerPayload {
  event?: string;
  request_id: string;
  question_id?: string;
  session_id?: string;
  sub_session_id?: string;
  answered: boolean;
  answer: string;
  ui?: NomiUiPayload | null;
  sources?: unknown[];
  metadata?: Record<string, unknown> | null;
  received_at?: number;
}

export interface NomiAskResult {
  status: 'pending' | 'completed';
  request_id: string;
  question_id?: string;
  session_id?: string;
  sub_session_id?: string;
  answered: boolean;
  answer: string;
  ui?: NomiUiPayload | null;
  sources?: unknown[];
}

export function getNomiConfig(): {
  apiUrl: string;
  supportKey: string;
  webhookSecret: string;
  configured: boolean;
} {
  const apiUrl = (env.NOMI_API_URL || '').trim().replace(/\/+$/, '');
  const supportKey = (env.NOMI_SUPPORT_KEY || '').trim();
  const webhookSecret = (env.NOMI_WEBHOOK_SECRET || '').trim();
  return {
    apiUrl,
    supportKey,
    webhookSecret,
    configured: Boolean(apiUrl && supportKey)
  };
}

// ---------------------------------------------------------------------------
// In-memory result cache (5-min TTL) + SSE pub/sub keyed by session_id & request_id
// ---------------------------------------------------------------------------

const RESULT_TTL_MS = 5 * 60 * 1000;
const MAX_SESSION_EVENTS = 10;

interface StoredResult {
  payload: NomiAnswerPayload;
  expiresAt: number;
}

type AnswerListener = (payload: NomiAnswerPayload) => void;

const resultsByRequest = new Map<string, StoredResult>();
const sessionHistory = new Map<string, StoredResult[]>();
const sessionListeners = new Map<string, Set<AnswerListener>>();
const requestListeners = new Map<string, Set<AnswerListener>>();

function pruneExpiredResults(now = Date.now()) {
  for (const [key, entry] of resultsByRequest.entries()) {
    if (entry.expiresAt <= now) {
      resultsByRequest.delete(key);
    }
  }
  for (const [sid, entries] of sessionHistory.entries()) {
    const alive = entries.filter((e) => e.expiresAt > now);
    if (alive.length === 0) {
      sessionHistory.delete(sid);
    } else if (alive.length !== entries.length) {
      sessionHistory.set(sid, alive);
    }
  }
}

export function publishNomiAnswer(rawPayload: NomiAnswerPayload): void {
  const now = Date.now();
  pruneExpiredResults(now);

  const payload: NomiAnswerPayload = {
    ...rawPayload,
    received_at: rawPayload.received_at ?? now
  };
  const entry: StoredResult = { payload, expiresAt: now + RESULT_TTL_MS };

  if (payload.request_id) {
    resultsByRequest.set(payload.request_id, entry);
  }

  const clientAskId =
    payload.metadata && typeof payload.metadata.client_ask_id === 'string'
      ? payload.metadata.client_ask_id
      : null;
  if (clientAskId) {
    resultsByRequest.set(clientAskId, entry);
  }

  const targetSessionId =
    payload.session_id ||
    (payload.metadata && typeof payload.metadata.visitor_session_id === 'string'
      ? payload.metadata.visitor_session_id
      : undefined);

  if (targetSessionId) {
    const existing = sessionHistory.get(targetSessionId) ?? [];
    const filtered = existing.filter((e) => e.payload.request_id !== payload.request_id);
    filtered.push(entry);
    sessionHistory.set(targetSessionId, filtered.slice(-MAX_SESSION_EVENTS));

    const listeners = sessionListeners.get(targetSessionId);
    if (listeners) {
      for (const fn of listeners) {
        try {
          fn(payload);
        } catch {
          // ignore closed listener errors
        }
      }
    }
  }

  if (payload.request_id) {
    const listeners = requestListeners.get(payload.request_id);
    if (listeners) {
      for (const fn of listeners) {
        try {
          fn(payload);
        } catch {
          // ignore closed listener errors
        }
      }
    }
  }
}

export function getStoredNomiAnswer(requestId: string): NomiAnswerPayload | null {
  pruneExpiredResults();
  const entry = resultsByRequest.get(requestId);
  return entry ? entry.payload : null;
}

/**
 * Returns recent answers for a visitor session.
 * - If `lastEventId` is provided (from SSE `Last-Event-ID` on reconnect), returns only events after it.
 * - Otherwise returns the latest event (if any) so a reconnecting client immediately catches up.
 */
export function getSessionReplayAnswers(
  sessionId: string,
  lastEventId?: string | null
): NomiAnswerPayload[] {
  pruneExpiredResults();
  const entries = sessionHistory.get(sessionId);
  if (!entries || entries.length === 0) return [];

  if (lastEventId) {
    const idx = entries.findIndex((e) => e.payload.request_id === lastEventId);
    if (idx >= 0) {
      return entries.slice(idx + 1).map((e) => e.payload);
    }
  }

  return [entries[entries.length - 1].payload];
}

export function subscribeNomiSession(
  sessionId: string | null,
  requestId: string | null,
  listener: AnswerListener
): () => void {
  if (sessionId) {
    let set = sessionListeners.get(sessionId);
    if (!set) {
      set = new Set();
      sessionListeners.set(sessionId, set);
    }
    set.add(listener);
  }

  if (requestId) {
    let set = requestListeners.get(requestId);
    if (!set) {
      set = new Set();
      requestListeners.set(requestId, set);
    }
    set.add(listener);
  }

  return () => {
    if (sessionId) {
      const set = sessionListeners.get(sessionId);
      if (set) {
        set.delete(listener);
        if (set.size === 0) sessionListeners.delete(sessionId);
      }
    }
    if (requestId) {
      const set = requestListeners.get(requestId);
      if (set) {
        set.delete(listener);
        if (set.size === 0) requestListeners.delete(requestId);
      }
    }
  };
}
