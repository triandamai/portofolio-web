import crypto from 'node:crypto';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getNomiConfig, type NomiAskResult } from '$lib/server/nomi';
import { getSiteSettings } from '$lib/server/portfolio';

const MAX_QUESTION_LEN = 2000;
const MAX_SESSION_LEN = 200;

export const POST: RequestHandler = async ({ request, fetch }) => {
  const cfg = getNomiConfig();
  if (!cfg.configured) {
    return json({ mode: 'simulated', status: 'unconfigured' }, { status: 200 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!question) {
    return json({ error: 'Question is required' }, { status: 400 });
  }
  if (question.length > MAX_QUESTION_LEN) {
    return json({ error: `Question exceeds ${MAX_QUESTION_LEN} characters` }, { status: 400 });
  }

  const sessionId =
    typeof body.session_id === 'string' && body.session_id.trim()
      ? body.session_id.trim().slice(0, MAX_SESSION_LEN)
      : `vis_${crypto.randomUUID()}`;

  const visitorContext = typeof body.context === 'string' ? body.context.slice(0, 500) : '';
  const settings = await getSiteSettings();
  const contextParts = [
    settings.aiSystemPrompt ? `SYSTEM PERSONA INSTRUCTIONS:\n${settings.aiSystemPrompt}` : '',
    visitorContext ? `VISITOR CONTEXT: ${visitorContext}` : ''
  ].filter(Boolean);
  const context = contextParts.join('\n\n') || undefined;
  const metadata =
    body.metadata && typeof body.metadata === 'object' ? (body.metadata as Record<string, unknown>) : undefined;

  const payload = {
    question,
    session_id: sessionId,
    context,
    ui_catalog: null,
    history: [],
    metadata
  };

  let upstream: Response;
  try {
    upstream = await fetch(`${cfg.apiUrl}/api/support/v1/ask`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.supportKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(25_000)
    });
  } catch (err) {
    console.error('[nomi] upstream request failed:', err);
    return json({ error: 'Unable to respond right now. Please try again.' }, { status: 502 });
  }

  if (!upstream.ok && upstream.status !== 202) {
    const errText = await upstream.text().catch(() => '');
    console.error('[nomi] upstream error:', upstream.status, errText.slice(0, 300));
    return json(
      { error: 'Unable to respond right now. Please try again.' },
      { status: upstream.status >= 500 ? 502 : upstream.status }
    );
  }

  let data: Partial<NomiAskResult>;
  try {
    data = (await upstream.json()) as Partial<NomiAskResult>;
  } catch {
    return json({ error: 'Unable to respond right now. Please try again.' }, { status: 502 });
  }

  const isPending = upstream.status === 202 || data.status === 'pending';
  const requestId = data.request_id || data.question_id || '';

  return json(
    {
      mode: 'nomi',
      status: isPending ? 'pending' : 'completed',
      request_id: requestId,
      question_id: data.question_id ?? requestId,
      session_id: data.session_id ?? sessionId,
      sub_session_id: data.sub_session_id,
      answered: Boolean(data.answered),
      answer: typeof data.answer === 'string' ? data.answer : '',
      ui: data.ui ?? null,
      sources: Array.isArray(data.sources) ? data.sources : []
    },
    { status: isPending ? 202 : 200 }
  );
};
