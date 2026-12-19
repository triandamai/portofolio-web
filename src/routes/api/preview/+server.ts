import type { RequestHandler } from './$types';
import {
  extractPreviewImageFromHtml,
  isThumResponseValid,
  parsePublicPreviewUrl
} from '$lib/server/preview';

const SUCCESS_CACHE = 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800';
const ERROR_CACHE = 'public, max-age=60, s-maxage=60';
const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';

async function fetchWithTimeout(input: string, init: RequestInit, timeoutMs: number): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function buildImageResponse(body: ArrayBuffer, contentType: string, source: string): Response {
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': SUCCESS_CACHE,
      'CDN-Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
      'X-Preview-Source': source
    }
  });
}

function getEdgeCache(): Cache | null {
  try {
    const c = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
    return c ?? null;
  } catch {
    return null;
  }
}

export const GET: RequestHandler = async ({ url, platform }) => {
  const target = parsePublicPreviewUrl(url.searchParams.get('url'));
  if (!target) {
    return new Response('Invalid preview URL', { status: 400 });
  }

  const tall = url.searchParams.get('tall') === '1';
  const targetStr = target.toString();

  // Check Cloudflare Workers edge cache when available
  const edgeCache = getEdgeCache();
  const cacheKey = new Request(
    `${url.origin}/api/preview?url=${encodeURIComponent(targetStr)}&tall=${tall ? '1' : '0'}`,
    { method: 'GET' }
  );
  if (edgeCache) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) return cached;
    } catch {
      // ignore cache errors
    }
  }

  const storeInCache = (res: Response) => {
    if (!edgeCache) return;
    const put = edgeCache.put(cacheKey, res.clone()).catch(() => {});
    const ctx = (platform as { context?: { waitUntil?: (p: Promise<unknown>) => void } } | undefined)?.context;
    if (ctx?.waitUntil) {
      ctx.waitUntil(put);
    }
  };

  // Tier 1: Fast screenshot via image.thum.io (accepted only on 2xx/3xx thum_status_code)
  const thumDims = tall ? 'width/900/crop/1200' : 'width/1200/crop/750';
  const thumUrl = `https://image.thum.io/get/${thumDims}/noanimate/${encodeURI(targetStr)}`;
  const thumRes = await fetchWithTimeout(thumUrl, { headers: { Accept: 'image/*' } }, 9_000);
  if (thumRes?.ok) {
    const buf = await thumRes.arrayBuffer();
    if (isThumResponseValid(thumRes.headers, buf.byteLength)) {
      const ct = thumRes.headers.get('content-type') || 'image/png';
      const out = buildImageResponse(buf, ct, 'thum');
      storeInCache(out);
      return out;
    }
  }

  // Tier 2: Verify target site is reachable before hitting Microlink or OG fallback
  const isSelfOrigin = target.origin === url.origin;
  let targetHtml = '';
  if (!isSelfOrigin) {
    const directRes = await fetchWithTimeout(
      targetStr,
      {
        redirect: 'follow',
        headers: {
          'User-Agent': BROWSER_UA,
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8'
        }
      },
      6_000
    );
    if (!directRes || !directRes.ok) {
      return new Response('Target site unavailable', {
        status: 502,
        headers: { 'Cache-Control': ERROR_CACHE }
      });
    }
    const ct = (directRes.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) {
      targetHtml = (await directRes.text()).slice(0, 65_536);
    }
  }

  // Tier 3: Real headless screenshot via Microlink (handles WAF/Cloudflare sites like trian.space & uniflor.ac.id)
  const vpW = tall ? 900 : 1280;
  const vpH = tall ? 1200 : 800;
  const microlinkUrl =
    `https://api.microlink.io/?url=${encodeURIComponent(targetStr)}` +
    `&screenshot=true&meta=false&embed=screenshot.url` +
    `&viewport.width=${vpW}&viewport.height=${vpH}`;
  const mlRes = await fetchWithTimeout(
    microlinkUrl,
    { redirect: 'follow', headers: { Accept: 'image/*' } },
    14_000
  );
  if (mlRes?.ok) {
    const ct = (mlRes.headers.get('content-type') || '').toLowerCase();
    if (ct.startsWith('image/')) {
      const buf = await mlRes.arrayBuffer();
      if (buf.byteLength >= 8_000) {
        const out = buildImageResponse(buf, ct, 'microlink');
        storeInCache(out);
        return out;
      }
    }
  }

  // Tier 4: Fallback to target site's og:image / twitter:image if available
  const ogImageUrl = targetHtml ? extractPreviewImageFromHtml(targetHtml, target) : null;
  if (ogImageUrl) {
    const ogRes = await fetchWithTimeout(
      ogImageUrl,
      { redirect: 'follow', headers: { 'User-Agent': BROWSER_UA, Accept: 'image/*' } },
      6_000
    );
    if (ogRes?.ok) {
      const ct = (ogRes.headers.get('content-type') || '').toLowerCase();
      if (ct.startsWith('image/')) {
        const buf = await ogRes.arrayBuffer();
        if (buf.byteLength >= 4_000) {
          const out = buildImageResponse(buf, ct, 'og');
          storeInCache(out);
          return out;
        }
      }
    }
  }

  return new Response('Live preview unavailable', {
    status: 502,
    headers: { 'Cache-Control': ERROR_CACHE }
  });
};
