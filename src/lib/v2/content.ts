import type { ProjectMeta } from '$lib/content/index';

export const RESUMES = [
  { label: 'Résumé · Software Engineer', href: '/resume/Trian_Damai_Resume_Software_Engineer.pdf' },
  { label: 'Résumé · Software Developer', href: '/resume/Trian_Damai_Resume_Software_Developer.pdf' }
];

export const EMAIL = 'triandamai@gmail.com';
export const GITHUB = 'https://github.com/triandamai';
export const LINKEDIN = 'https://linkedin.com/in/triandamai';

/** Cover screenshot per project; projects without one get a gradient shape cover. */
export const COVERS: Record<string, string> = {
  cekmotor: '/screenshots/cekmotor/home.webp',
  uniflor: '/screenshots/uniflor/mobile.webp',
  shipyard: '/screenshots/shipyard/landing.webp',
  arta: '/screenshots/arta/home.webp',
  tudu: '/screenshots/tudu/home.webp'
};

export type ProjectKind = 'web' | 'mobile';

const MOBILE_TECH = ['Kotlin', 'Jetpack Compose', 'Compose Multiplatform', 'Android'];

export function projectKind(p: ProjectMeta): ProjectKind {
  return p.tech.some((t) => MOBILE_TECH.includes(t)) ? 'mobile' : 'web';
}

export function projectHost(p: ProjectMeta): string {
  const url = p.demo || p.repo;
  if (!url) return '';
  try {
    const u = new URL(url);
    return u.hostname === 'play.google.com' ? 'Play Store' : u.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/**
 * Builds a same-origin `/api/preview` live screenshot URL for `live_url` project covers.
 * The server endpoint verifies the target site is healthy, tries free screenshot providers
 * (`thum.io` → Microlink → `og:image`), caches at the edge, and returns 502 on dead sites so
 * `<img>` `onerror` cleanly falls back to static `COVERS[slug]` or the gradient placeholder.
 */
export function livePreviewImageUrl(rawUrl: string, options: { tall?: boolean } = {}): string {
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) return '';
  const params = new URLSearchParams({ url: trimmed });
  if (options.tall) params.set('tall', '1');
  return `/api/preview?${params.toString()}`;
}
