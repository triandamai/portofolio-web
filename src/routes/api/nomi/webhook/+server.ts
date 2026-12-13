import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
  getNomiConfig,
  publishNomiAnswer,
  verifyNomiSignature,
  type NomiAnswerPayload
} from '$lib/server/nomi';

export const POST: RequestHandler = async ({ request }) => {
  const { webhookSecret } = getNomiConfig();
  if (!webhookSecret) {
    return json({ error: 'Webhook secret not configured' }, { status: 503 });
  }

  // IMPORTANT: verify HMAC over exact raw UTF-8 request body bytes
  const rawBody = Buffer.from(await request.arrayBuffer());
  const signature = request.headers.get('x-nomi-signature');

  if (!verifyNomiSignature(rawBody, signature, webhookSecret)) {
    return json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>;
  } catch {
    return json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const eventName =
    request.headers.get('x-nomi-event') ||
    (typeof parsed.event === 'string' ? parsed.event : 'support.answer');

  const requestId =
    (typeof parsed.request_id === 'string' && parsed.request_id) ||
    (typeof parsed.question_id === 'string' && parsed.question_id) ||
    '';

  if (!requestId) {
    return json({ error: 'Missing request_id' }, { status: 400 });
  }

  const payload: NomiAnswerPayload = {
    event: eventName,
    request_id: requestId,
    question_id: typeof parsed.question_id === 'string' ? parsed.question_id : requestId,
    session_id: typeof parsed.session_id === 'string' ? parsed.session_id : undefined,
    sub_session_id: typeof parsed.sub_session_id === 'string' ? parsed.sub_session_id : undefined,
    answered: Boolean(parsed.answered),
    answer: typeof parsed.answer === 'string' ? parsed.answer : '',
    ui: Array.isArray(parsed.ui) ? (parsed.ui as NomiAnswerPayload['ui']) : null,
    sources: Array.isArray(parsed.sources) ? parsed.sources : [],
    metadata:
      parsed.metadata && typeof parsed.metadata === 'object'
        ? (parsed.metadata as Record<string, unknown>)
        : null
  };

  publishNomiAnswer(payload);

  return json({ ok: true }, { status: 200 });
};
