import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getSessionReplayAnswers, getStoredNomiAnswer } from '$lib/server/nomi';

export const GET: RequestHandler = async ({ url }) => {
  const requestId = url.searchParams.get('request_id')?.trim();
  const sessionId = url.searchParams.get('session_id')?.trim();

  if (!requestId && !sessionId) {
    return json({ error: 'request_id or session_id is required' }, { status: 400 });
  }

  if (requestId) {
    const payload = getStoredNomiAnswer(requestId);
    if (payload) {
      return json({ status: 'completed', request_id: requestId, payload }, { status: 200 });
    }
  }

  if (sessionId) {
    const latest = getSessionReplayAnswers(sessionId);
    if (latest.length > 0) {
      const payload = latest[latest.length - 1];
      return json(
        { status: 'completed', request_id: payload.request_id, session_id: sessionId, payload },
        { status: 200 }
      );
    }
  }

  return json({ status: 'pending', request_id: requestId ?? null }, { status: 200 });
};
