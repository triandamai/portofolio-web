/**
 * Helpers for `/api/preview` live website thumbnail resolution.
 * Validates public HTTP(S) URLs (blocking SSRF targets), validates screenshot
 * responses, and extracts `og:image` / `twitter:image` fallbacks from HTML.
 */

const BLOCKED_HOST_PATTERNS = [
  /^localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /^0\.0\.0\.0$/,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^\[?::1\]?$/,
  /^\[?fe80:/i,
  /^\[?fc[0-9a-f]{2}:/i,
  /^\[?fd[0-9a-f]{2}:/i
];

export function parsePublicPreviewUrl(raw: string | null | undefined): URL | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    if (BLOCKED_HOST_PATTERNS.some((re) => re.test(parsed.hostname))) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function isThumResponseValid(headers: Headers, byteLength: number): boolean {
  const ct = (headers.get('content-type') || '').toLowerCase();
  if (!ct.startsWith('image/')) return false;
  if (byteLength < 8_000) return false;
  const rawCode = headers.get('thum_status_code');
  if (rawCode !== null) {
    const code = Number.parseInt(rawCode, 10);
    if (!Number.isFinite(code) || code < 200 || code >= 400) return false;
  }
  return true;
}

const META_TAG_RE = /<meta\s+[^>]*>/gi;
const ATTR_RE = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

export function extractPreviewImageFromHtml(html: string, baseUrl: URL): string | null {
  const candidates: { priority: number; url: string }[] = [];
  const headSlice = html.slice(0, 65_536);

  for (const match of headSlice.matchAll(META_TAG_RE)) {
    const tag = match[0];
    const attrs: Record<string, string> = {};
    for (const attr of tag.matchAll(ATTR_RE)) {
      const key = attr[1].toLowerCase();
      const val = attr[2] ?? attr[3] ?? attr[4] ?? '';
      attrs[key] = decodeHtmlEntities(val.trim());
    }

    const prop = (attrs.property || attrs.name || '').toLowerCase();
    const content = attrs.content;
    if (!content) continue;

    let priority = 0;
    if (prop === 'og:image:secure_url' || prop === 'og:image') priority = 1;
    else if (prop === 'twitter:image:src' || prop === 'twitter:image') priority = 2;
    else continue;

    try {
      const resolved = new URL(content, baseUrl);
      if (parsePublicPreviewUrl(resolved.toString())) {
        candidates.push({ priority, url: resolved.toString() });
      }
    } catch {
      // ignore invalid URL
    }
  }

  candidates.sort((a, b) => a.priority - b.priority);
  return candidates[0]?.url ?? null;
}
