import type { RequestHandler } from './$types';
import {
  getSessionReplayAnswers,
  getStoredNomiAnswer,
  subscribeNomiSession,
  type NomiAnswerPayload
} from '$lib/server/nomi';

export const GET: RequestHandler = async ({ url, request }) => {
  const sessionId = url.searchParams.get('session_id')?.trim() || null;
  const requestId = url.searchParams.get('request_id')?.trim() || null;
  const lastEventId =
    request.headers.get('last-event-id')?.trim() ||
    url.searchParams.get('last_event_id')?.trim() ||
    null;

  if (!sessionId && !requestId) {
    return new Response('session_id or request_id is required', { status: 400 });
  }

  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const sentIds = new Set<string>();

      const sendAnswer = (payload: NomiAnswerPayload) => {
        if (closed) return;
        if (payload.request_id && sentIds.has(payload.request_id)) return;
        if (payload.request_id) sentIds.add(payload.request_id);

        try {
          const idLine = payload.request_id ? `id: ${payload.request_id}\n` : '';
          controller.enqueue(
            encoder.encode(`${idLine}event: support.answer\ndata: ${JSON.stringify(payload)}\n\n`)
          );
        } catch {
          closeStream();
        }
      };

      const sendComment = (comment: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: ${comment}\n\n`));
        } catch {
          closeStream();
        }
      };

      const closeStream = () => {
        if (closed) return;
        closed = true;
        if (cleanup) {
          cleanup();
          cleanup = null;
        }
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      // Hint browser EventSource to reconnect quickly (2s) if connection drops
      controller.enqueue(encoder.encode('retry: 2000\n: connected\n\n'));

      // Replay missed events on connect / reconnect
      if (requestId) {
        const existing = getStoredNomiAnswer(requestId);
        if (existing) sendAnswer(existing);
      }
      if (sessionId) {
        for (const missed of getSessionReplayAnswers(sessionId, lastEventId)) {
          sendAnswer(missed);
        }
      }

      const unsubscribe = subscribeNomiSession(sessionId, requestId, (payload) => {
        sendAnswer(payload);
      });

      const keepalive = setInterval(() => {
        sendComment('keepalive');
      }, 15_000);

      const onAbort = () => closeStream();
      request.signal.addEventListener('abort', onAbort);

      cleanup = () => {
        clearInterval(keepalive);
        unsubscribe();
        request.signal.removeEventListener('abort', onAbort);
      };
    },
    cancel() {
      if (cleanup) {
        cleanup();
        cleanup = null;
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    }
  });
};
