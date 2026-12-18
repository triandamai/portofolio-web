import { redirect, type Handle } from '@sveltejs/kit';
import { ADMIN_COOKIE, verifySessionToken } from '$lib/server/auth';

/**
 * Legacy URLs redirected to their current destinations.
 */
const MOVED: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^\/experience\/?$/, () => '/#experience'],
  [/^\/skills\/?$/, () => '/#skills'],
  [/^\/snippets(\/.*)?$/, () => '/blog'],
  [/^\/resume\/?$/, () => '/resume/Trian_Damai_Resume_Software_Engineer.pdf']
];

export const handle: Handle = async ({ event, resolve }) => {
  event.locals.isAdmin = verifySessionToken(event.cookies.get(ADMIN_COOKIE));

  for (const [pattern, to] of MOVED) {
    const m = event.url.pathname.match(pattern);
    if (m) redirect(308, to(m));
  }

  const response = await resolve(event);
  const headers = new Headers(response.headers);
  const { pathname, hostname } = event.url;

  if (!headers.has('X-Content-Type-Options')) {
    headers.set('X-Content-Type-Options', 'nosniff');
  }
  if (!headers.has('Referrer-Policy')) {
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  }
  if (!headers.has('Permissions-Policy')) {
    headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  }

  if (
    hostname.endsWith('.workers.dev') ||
    pathname.startsWith('/admin') ||
    pathname === '/v1' ||
    pathname.startsWith('/v1/')
  ) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  const contentType = headers.get('content-type') || '';
  if (
    (event.request.method === 'GET' || event.request.method === 'HEAD') &&
    response.status === 200 &&
    contentType.includes('text/html') &&
    !pathname.startsWith('/admin') &&
    !pathname.startsWith('/api') &&
    !headers.has('Cache-Control')
  ) {
    if (event.locals.isAdmin) {
      headers.set('Cache-Control', 'private, no-store');
    } else {
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
      headers.set('CDN-Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
};
