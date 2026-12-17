import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { recordPageView } from '$lib/server/analytics';

export const POST: RequestHandler = async ({ request, getClientAddress, url, locals, platform }) => {
  // Don't pollute public analytics with signed-in admin visits
  if (locals.isAdmin) {
    return json({ ok: true, ignored: true });
  }

  let path = '';
  let referrer = '';

  try {
    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('application/json') || contentType.includes('text/plain')) {
      const body = JSON.parse(await request.text()) as { path?: unknown; referrer?: unknown };
      path = typeof body.path === 'string' ? body.path : '';
      referrer = typeof body.referrer === 'string' ? body.referrer : '';
    }
  } catch {
    return json({ ok: false }, { status: 400 });
  }

  let ip = '';
  try {
    ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      getClientAddress();
  } catch {
    ip = '';
  }

  const trackPromise = recordPageView({
    path,
    referrer: referrer || request.headers.get('referer'),
    userAgent: request.headers.get('user-agent'),
    ip,
    host: url.host
  }).catch(() => false);

  if (platform?.context?.waitUntil) {
    platform.context.waitUntil(trackPromise);
    return json({ ok: true, queued: true });
  }

  const recorded = await trackPromise;
  return json({ ok: true, recorded });
};
