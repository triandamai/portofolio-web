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
  return resolve(event);
};
