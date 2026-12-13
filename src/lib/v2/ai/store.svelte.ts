import { predictThinkingLabel, simulateAiResponse } from './simulator';
import type { AiContextData, ChatMessage } from './types';

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

class AiModeStore {
  enabled = $state(false);
  messages = $state<ChatMessage[]>([]);
  isGenerating = $state(false);
  privacyExpanded = $state(false);

  private privacyTimer: ReturnType<typeof setTimeout> | null = null;

  get hasConversation(): boolean {
    return this.messages.length > 0;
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
    if (wasClosed) this.triggerPrivacyPeek();
  }

  close() {
    this.clearPrivacyTimer();
    this.privacyExpanded = false;
    this.enabled = false;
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
  }

  async send(rawPrompt: string, context: AiContextData) {
    const prompt = rawPrompt.trim();
    if (!prompt || this.isGenerating) return;

    this.enabled = true;
    const now = Date.now();

    const userMsg: ChatMessage = {
      id: makeId(),
      role: 'user',
      text: prompt,
      timestamp: now
    };

    const assistantId = makeId();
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

    try {
      const response = await simulateAiResponse(prompt, context);
      this.messages = this.messages.map((m) =>
        m.id === assistantId
          ? {
              ...m,
              text: response.text,
              blocks: response.blocks,
              suggestions: response.suggestions,
              thinkingLabel: response.thinkingLabel,
              status: 'done'
            }
          : m
      );
    } finally {
      this.isGenerating = false;
    }
  }
}

export const aiMode = new AiModeStore();
