import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { env } from '$env/dynamic/private';
import { getSupabaseClient, type AnalyticsEventRow } from '$lib/server/supabase';

export type DeviceType = 'desktop' | 'mobile' | 'tablet';
export type AnalyticsRange = '7d' | '30d' | '90d' | 'all';

export interface AnalyticsEvent {
  ts: number;
  path: string;
  ref: string;
  device: DeviceType;
  browser: string;
  vid: string;
}

export interface DailyPoint {
  date: string;
  label: string;
  views: number;
  visitors: number;
}

export interface RankedItem {
  label: string;
  views: number;
  visitors: number;
  share: number;
}

export interface AnalyticsSummary {
  range: AnalyticsRange;
  totalViews: number;
  uniqueVisitors: number;
  blogViews: number;
  viewsChangePct: number | null;
  dailySeries: DailyPoint[];
  topPages: RankedItem[];
  topPosts: { slug: string; views: number; visitors: number }[];
  topReferrers: { source: string; views: number; share: number }[];
  devices: { type: DeviceType; label: string; views: number; share: number }[];
  browsers: { name: string; views: number; share: number }[];
  recent: Omit<AnalyticsEvent, 'vid'>[];
}

const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|lighthouse|headless|preview|wget|curl|python-requests/i;
const IGNORED_PREFIXES = ['/admin', '/api', '/v1', '/_app', '/sitemap.xml', '/robots.txt'];
const STATIC_EXT_RE = /\.(?:png|jpe?g|gif|webp|svg|ico|css|js|mjs|map|woff2?|ttf|pdf|mp3|mp4|xml|txt|json)$/i;
const SUPABASE_PAGE_SIZE = 1000;
const SUPABASE_MAX_ROWS = 50000;

function getAnalyticsFile(): string {
  const dir = env.DATA_DIR?.trim() || join(process.cwd(), 'data');
  return join(dir, 'analytics.ndjson');
}

function ensureStore(): string {
  const file = getAnalyticsFile();
  const dir = dirname(file);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  return file;
}

export function normalizePath(rawPath: string): string | null {
  if (!rawPath || !rawPath.startsWith('/')) return null;
  const clean = rawPath.split('?')[0].split('#')[0];
  if (IGNORED_PREFIXES.some((p) => clean === p || clean.startsWith(`${p}/`))) return null;
  if (STATIC_EXT_RE.test(clean)) return null;
  return clean.length > 1 ? clean.replace(/\/+$/, '') : '/';
}

function parseReferrer(referrer: string | null | undefined, host: string | null | undefined): string {
  if (!referrer) return 'direct';
  try {
    const u = new URL(referrer);
    const refHost = u.hostname.replace(/^www\./, '').toLowerCase();
    const ownHost = (host || '').split(':')[0].replace(/^www\./, '').toLowerCase();
    if (!refHost || refHost === ownHost || refHost === 'localhost' || refHost === '127.0.0.1') {
      return 'direct';
    }
    return refHost;
  } catch {
    return 'direct';
  }
}

function parseDevice(ua: string): DeviceType {
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) return 'tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return 'mobile';
  return 'desktop';
}

function parseBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return 'Edge';
  if (/opr\/|opera/i.test(ua)) return 'Opera';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/chrome|crios/i.test(ua) && !/edg\//i.test(ua)) return 'Chrome';
  if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) return 'Safari';
  return 'Other';
}

function formatDayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export async function recordPageView(params: {
  path: string;
  referrer?: string | null;
  userAgent?: string | null;
  ip?: string | null;
  host?: string | null;
}): Promise<boolean> {
  const ua = params.userAgent || '';
  if (BOT_RE.test(ua)) return false;

  const path = normalizePath(params.path);
  if (!path) return false;

  const ts = Date.now();
  const dayKey = formatDayKey(ts);
  const vid = createHash('sha256')
    .update(`${params.ip || 'unknown'}|${ua}|${dayKey}`)
    .digest('hex')
    .slice(0, 16);

  const event: AnalyticsEvent = {
    ts,
    path,
    ref: parseReferrer(params.referrer, params.host),
    device: parseDevice(ua),
    browser: parseBrowser(ua),
    vid
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from('analytics_events').insert(event);
    return !error;
  }

  try {
    const file = ensureStore();
    appendFileSync(file, `${JSON.stringify(event)}\n`, 'utf-8');
    return true;
  } catch {
    return false;
  }
}

function readLocalEvents(): AnalyticsEvent[] {
  try {
    const file = getAnalyticsFile();
    if (!existsSync(file)) return [];
    const raw = readFileSync(file, 'utf-8');
    const out: AnalyticsEvent[] = [];
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed) as AnalyticsEvent;
        if (typeof parsed.ts === 'number' && typeof parsed.path === 'string') {
          out.push(parsed);
        }
      } catch {
        // skip malformed lines
      }
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchSupabaseEvents(options: { minTs?: number; pathLike?: string } = {}): Promise<AnalyticsEvent[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const out: AnalyticsEvent[] = [];
  for (let offset = 0; offset < SUPABASE_MAX_ROWS; offset += SUPABASE_PAGE_SIZE) {
    let query = supabase
      .from('analytics_events')
      .select('ts, path, ref, device, browser, vid')
      .order('ts', { ascending: true })
      .range(offset, offset + SUPABASE_PAGE_SIZE - 1);

    if (typeof options.minTs === 'number') {
      query = query.gte('ts', options.minTs);
    }
    if (options.pathLike) {
      query = query.like('path', options.pathLike);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to query analytics from Supabase: ${error.message}`);
    }
    if (!data || data.length === 0) break;

    for (const row of data as AnalyticsEventRow[]) {
      out.push({
        ts: Number(row.ts),
        path: row.path,
        ref: row.ref,
        device: row.device,
        browser: row.browser,
        vid: row.vid
      });
    }

    if (data.length < SUPABASE_PAGE_SIZE) break;
  }

  return out;
}

export async function clearAnalytics(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from('analytics_events').delete().gte('id', 0);
    if (error) {
      throw new Error(`Failed to clear analytics in Supabase: ${error.message}`);
    }
    return;
  }

  try {
    const file = ensureStore();
    writeFileSync(file, '', 'utf-8');
  } catch {
    // ignore when running without a writable filesystem (e.g. Cloudflare Workers)
  }
}

export async function getPostViewCounts(): Promise<Record<string, number>> {
  const supabase = getSupabaseClient();
  const events = supabase
    ? await fetchSupabaseEvents({ pathLike: '/blog/%' })
    : readLocalEvents();

  const counts: Record<string, number> = {};
  for (const ev of events) {
    if (ev.path.startsWith('/blog/')) {
      const slug = ev.path.slice('/blog/'.length);
      if (slug && !slug.includes('/')) {
        counts[slug] = (counts[slug] ?? 0) + 1;
      }
    }
  }
  return counts;
}

const RANGE_DAYS: Record<Exclude<AnalyticsRange, 'all'>, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90
};

export async function getAnalyticsSummary(range: AnalyticsRange = '30d'): Promise<AnalyticsSummary> {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const minTs = range === 'all' ? undefined : now - RANGE_DAYS[range] * 2 * dayMs;

  const supabase = getSupabaseClient();
  const allEvents = supabase
    ? await fetchSupabaseEvents({ minTs })
    : readLocalEvents();

  let events: AnalyticsEvent[];
  let viewsChangePct: number | null = null;
  let chartDays = 14;

  if (range === 'all') {
    events = allEvents;
    if (events.length > 0) {
      const minEventTs = events.reduce((min, e) => (e.ts < min ? e.ts : min), events[0].ts);
      chartDays = Math.min(90, Math.max(7, Math.ceil((now - minEventTs) / dayMs) + 1));
    } else {
      chartDays = 14;
    }
  } else {
    const days = RANGE_DAYS[range];
    chartDays = days;
    const cutoff = now - days * dayMs;
    const prevCutoff = cutoff - days * dayMs;
    events = allEvents.filter((e) => e.ts >= cutoff);
    const prevCount = allEvents.filter((e) => e.ts >= prevCutoff && e.ts < cutoff).length;
    if (prevCount > 0) {
      viewsChangePct = Math.round(((events.length - prevCount) / prevCount) * 100);
    } else if (events.length > 0) {
      viewsChangePct = 100;
    } else {
      viewsChangePct = 0;
    }
  }

  const totalViews = events.length;
  const uniqueSet = new Set<string>();
  let blogViews = 0;

  const dayMap = new Map<string, { views: number; visitors: Set<string> }>();
  const pageMap = new Map<string, { views: number; visitors: Set<string> }>();
  const postMap = new Map<string, { views: number; visitors: Set<string> }>();
  const refMap = new Map<string, number>();
  const deviceMap: Record<DeviceType, number> = { desktop: 0, mobile: 0, tablet: 0 };
  const browserMap = new Map<string, number>();

  for (const ev of events) {
    uniqueSet.add(ev.vid);

    const dayKey = formatDayKey(ev.ts);
    let dEntry = dayMap.get(dayKey);
    if (!dEntry) {
      dEntry = { views: 0, visitors: new Set() };
      dayMap.set(dayKey, dEntry);
    }
    dEntry.views++;
    dEntry.visitors.add(ev.vid);

    let pEntry = pageMap.get(ev.path);
    if (!pEntry) {
      pEntry = { views: 0, visitors: new Set() };
      pageMap.set(ev.path, pEntry);
    }
    pEntry.views++;
    pEntry.visitors.add(ev.vid);

    if (ev.path === '/blog' || ev.path.startsWith('/blog/')) {
      blogViews++;
      if (ev.path.startsWith('/blog/')) {
        const slug = ev.path.slice('/blog/'.length);
        if (slug && !slug.includes('/')) {
          let postEntry = postMap.get(slug);
          if (!postEntry) {
            postEntry = { views: 0, visitors: new Set() };
            postMap.set(slug, postEntry);
          }
          postEntry.views++;
          postEntry.visitors.add(ev.vid);
        }
      }
    }

    refMap.set(ev.ref, (refMap.get(ev.ref) ?? 0) + 1);
    deviceMap[ev.device] = (deviceMap[ev.device] ?? 0) + 1;
    browserMap.set(ev.browser, (browserMap.get(ev.browser) ?? 0) + 1);
  }

  // Build gapless daily series ending today
  const dailySeries: DailyPoint[] = [];
  for (let i = chartDays - 1; i >= 0; i--) {
    const key = formatDayKey(now - i * dayMs);
    const entry = dayMap.get(key);
    dailySeries.push({
      date: key,
      label: formatShortLabel(key),
      views: entry?.views ?? 0,
      visitors: entry?.visitors.size ?? 0
    });
  }

  const pct = (n: number) => (totalViews > 0 ? Math.round((n / totalViews) * 100) : 0);

  const topPages: RankedItem[] = [...pageMap.entries()]
    .map(([label, v]) => ({ label, views: v.views, visitors: v.visitors.size, share: pct(v.views) }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 12);

  const topPosts = [...postMap.entries()]
    .map(([slug, v]) => ({ slug, views: v.views, visitors: v.visitors.size }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);

  const topReferrers = [...refMap.entries()]
    .map(([source, views]) => ({ source, views, share: pct(views) }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 8);

  const devices: { type: DeviceType; label: string; views: number; share: number }[] = [
    { type: 'desktop', label: 'Desktop', views: deviceMap.desktop, share: pct(deviceMap.desktop) },
    { type: 'mobile', label: 'Mobile', views: deviceMap.mobile, share: pct(deviceMap.mobile) },
    { type: 'tablet', label: 'Tablet', views: deviceMap.tablet, share: pct(deviceMap.tablet) }
  ];

  const browsers = [...browserMap.entries()]
    .map(([name, views]) => ({ name, views, share: pct(views) }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  const recent = events
    .slice(-15)
    .reverse()
    .map(({ ts, path, ref, device, browser }) => ({ ts, path, ref, device, browser }));

  return {
    range,
    totalViews,
    uniqueVisitors: uniqueSet.size,
    blogViews,
    viewsChangePct,
    dailySeries,
    topPages,
    topPosts,
    topReferrers,
    devices,
    browsers,
    recent
  };
}
