import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { env } from '$env/dynamic/private';
import { getSupabaseClient, type ShipyardMetricRow } from '$lib/server/supabase';
import {
  INSTALL_TYPES,
  METRIC_STATUSES,
  parseShipyardMetricPayload,
  type ShipyardInstallType,
  type ShipyardMetricInput,
  type ShipyardMetricRecord,
  type ShipyardMetricStatus
} from './shipyard-metrics-validation';

export {
  INSTALL_TYPES,
  METRIC_STATUSES,
  parseShipyardMetricPayload,
  type ShipyardInstallType,
  type ShipyardMetricInput,
  type ShipyardMetricRecord,
  type ShipyardMetricStatus
};

export type ShipyardMetricsRange = '7d' | '30d' | '90d' | 'all';

export interface ShipyardDailyPoint {
  date: string;
  label: string;
  succeeded: number;
  failed: number;
  started: number;
  total: number;
}

export interface ShipyardBreakdownItem {
  label: string;
  count: number;
  share: number;
}

export interface ShipyardTypeBreakdown {
  type: ShipyardInstallType;
  label: string;
  count: number;
  share: number;
}

export interface ShipyardFailedStep {
  step: string;
  count: number;
  share: number;
  lastError: string | null;
}

export interface ShipyardMetricsSummary {
  tableMissing: boolean;
  range: ShipyardMetricsRange;
  installType: ShipyardInstallType | 'all';
  status: ShipyardMetricStatus | 'all';
  totalEvents: number;
  uniqueInstalls: number;
  startedCount: number;
  succeededCount: number;
  failedCount: number;
  successRate: number | null;
  byType: ShipyardTypeBreakdown[];
  dailySeries: ShipyardDailyPoint[];
  versions: ShipyardBreakdownItem[];
  platforms: ShipyardBreakdownItem[];
  arches: ShipyardBreakdownItem[];
  topFailedSteps: ShipyardFailedStep[];
  recent: ShipyardMetricRecord[];
}

const SUPABASE_PAGE_SIZE = 1000;
const SUPABASE_MAX_ROWS = 50000;

const TYPE_LABELS: Record<ShipyardInstallType, string> = {
  fresh_install: 'Fresh install',
  reinstall: 'Reinstall',
  worker_install: 'Worker setup'
};

const RANGE_DAYS: Record<Exclude<ShipyardMetricsRange, 'all'>, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90
};

function getMetricsFile(): string {
  const dir = env.DATA_DIR?.trim() || join(process.cwd(), 'data');
  return join(dir, 'shipyard-metrics.ndjson');
}

function ensureStore(): string {
  const file = getMetricsFile();
  const dir = dirname(file);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  return file;
}

function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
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

export async function recordShipyardMetric(
  input: ShipyardMetricInput
): Promise<{ id: string; stored: boolean }> {
  const id = crypto.randomUUID();
  const record: ShipyardMetricRecord = {
    id,
    ...input,
    created_at: new Date().toISOString()
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from('shipyard_metrics').insert(record);
    if (error) {
      console.error('[shipyard-metrics] Supabase insert failed:', error.message);
      return { id, stored: false };
    }
    return { id, stored: true };
  }

  try {
    const file = ensureStore();
    appendFileSync(file, `${JSON.stringify(record)}\n`, 'utf-8');
    return { id, stored: true };
  } catch {
    return { id, stored: false };
  }
}

function readLocalMetrics(): ShipyardMetricRecord[] {
  try {
    const file = getMetricsFile();
    if (!existsSync(file)) return [];
    const raw = readFileSync(file, 'utf-8');
    const out: ShipyardMetricRecord[] = [];
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const parsed = JSON.parse(trimmed) as ShipyardMetricRecord;
        if (typeof parsed.id === 'string' && typeof parsed.install_id === 'string') {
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

async function fetchSupabaseMetrics(options: {
  minIso?: string;
}): Promise<{ rows: ShipyardMetricRecord[]; tableMissing: boolean }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { rows: [], tableMissing: false };

  const out: ShipyardMetricRecord[] = [];
  for (let offset = 0; offset < SUPABASE_MAX_ROWS; offset += SUPABASE_PAGE_SIZE) {
    let query = supabase
      .from('shipyard_metrics')
      .select('id, install_id, install_type, status, version, os_id, os_version, arch, step, exit_code, error_message, created_at')
      .order('created_at', { ascending: false })
      .range(offset, offset + SUPABASE_PAGE_SIZE - 1);

    if (options.minIso) {
      query = query.gte('created_at', options.minIso);
    }

    const { data, error } = await query;
    if (error) {
      if (isMissingTableError(error)) {
        return { rows: [], tableMissing: true };
      }
      throw new Error(`Failed to query shipyard metrics from Supabase: ${error.message}`);
    }
    if (!data || data.length === 0) break;

    for (const row of data as ShipyardMetricRow[]) {
      out.push({
        id: row.id,
        install_id: row.install_id,
        install_type: row.install_type,
        status: row.status,
        version: row.version,
        os_id: row.os_id,
        os_version: row.os_version,
        arch: row.arch,
        step: row.step,
        exit_code: row.exit_code,
        error_message: row.error_message,
        created_at: row.created_at
      });
    }

    if (data.length < SUPABASE_PAGE_SIZE) break;
  }

  return { rows: out, tableMissing: false };
}

export async function clearShipyardMetrics(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase
      .from('shipyard_metrics')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    if (error && !isMissingTableError(error)) {
      throw new Error(`Failed to clear shipyard metrics in Supabase: ${error.message}`);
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

export async function getShipyardMetricsSummary(options: {
  range?: ShipyardMetricsRange;
  installType?: ShipyardInstallType | 'all';
  status?: ShipyardMetricStatus | 'all';
} = {}): Promise<ShipyardMetricsSummary> {
  const range: ShipyardMetricsRange = options.range ?? '30d';
  const installType: ShipyardInstallType | 'all' = options.installType ?? 'all';
  const status: ShipyardMetricStatus | 'all' = options.status ?? 'all';

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const minTs = range === 'all' ? undefined : now - RANGE_DAYS[range] * dayMs;
  const minIso = minTs !== undefined ? new Date(minTs).toISOString() : undefined;

  const supabase = getSupabaseClient();
  let allEvents: ShipyardMetricRecord[] = [];
  let tableMissing = false;

  if (supabase) {
    const res = await fetchSupabaseMetrics({ minIso });
    allEvents = res.rows;
    tableMissing = res.tableMissing;
  } else {
    allEvents = readLocalMetrics()
      .filter((e) => (minTs === undefined ? true : Date.parse(e.created_at) >= minTs))
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  }

  const events = allEvents.filter((e) => {
    if (installType !== 'all' && e.install_type !== installType) return false;
    if (status !== 'all' && e.status !== status) return false;
    return true;
  });

  const totalEvents = events.length;
  const uniqueInstallsSet = new Set<string>();
  let startedCount = 0;
  let succeededCount = 0;
  let failedCount = 0;

  const typeCounts: Record<ShipyardInstallType, number> = {
    fresh_install: 0,
    reinstall: 0,
    worker_install: 0
  };
  const dayMap = new Map<string, { succeeded: number; failed: number; started: number }>();
  const versionMap = new Map<string, number>();
  const platformMap = new Map<string, number>();
  const archMap = new Map<string, number>();
  const failedStepMap = new Map<string, { count: number; lastError: string | null }>();

  for (const ev of events) {
    uniqueInstallsSet.add(ev.install_id);
    typeCounts[ev.install_type] = (typeCounts[ev.install_type] ?? 0) + 1;

    const ts = Date.parse(ev.created_at);
    const dayKey = Number.isFinite(ts) ? formatDayKey(ts) : formatDayKey(now);
    let dEntry = dayMap.get(dayKey);
    if (!dEntry) {
      dEntry = { succeeded: 0, failed: 0, started: 0 };
      dayMap.set(dayKey, dEntry);
    }

    if (ev.status === 'succeeded') {
      succeededCount++;
      dEntry.succeeded++;
    } else if (ev.status === 'failed') {
      failedCount++;
      dEntry.failed++;
      const stepKey = ev.step || 'unknown';
      const existing = failedStepMap.get(stepKey);
      if (existing) {
        existing.count++;
        if (!existing.lastError && ev.error_message) existing.lastError = ev.error_message;
      } else {
        failedStepMap.set(stepKey, { count: 1, lastError: ev.error_message });
      }
    } else {
      startedCount++;
      dEntry.started++;
    }

    const versionLabel = ev.version || 'unversioned';
    versionMap.set(versionLabel, (versionMap.get(versionLabel) ?? 0) + 1);

    const platformLabel = ev.os_id
      ? `${ev.os_id}${ev.os_version ? ` ${ev.os_version}` : ''}`
      : 'unknown';
    platformMap.set(platformLabel, (platformMap.get(platformLabel) ?? 0) + 1);

    const archLabel = ev.arch || 'unknown';
    archMap.set(archLabel, (archMap.get(archLabel) ?? 0) + 1);
  }

  let chartDays = 14;
  if (range === 'all') {
    if (events.length > 0) {
      const minEventTs = events.reduce((min, e) => {
        const ts = Date.parse(e.created_at);
        return Number.isFinite(ts) && ts < min ? ts : min;
      }, now);
      chartDays = Math.min(90, Math.max(7, Math.ceil((now - minEventTs) / dayMs) + 1));
    }
  } else {
    chartDays = RANGE_DAYS[range];
  }

  const dailySeries: ShipyardDailyPoint[] = [];
  for (let i = chartDays - 1; i >= 0; i--) {
    const key = formatDayKey(now - i * dayMs);
    const entry = dayMap.get(key);
    const succeeded = entry?.succeeded ?? 0;
    const failed = entry?.failed ?? 0;
    const started = entry?.started ?? 0;
    dailySeries.push({
      date: key,
      label: formatShortLabel(key),
      succeeded,
      failed,
      started,
      total: succeeded + failed + started
    });
  }

  const pct = (n: number, denom: number) => (denom > 0 ? Math.round((n / denom) * 100) : 0);
  const completedTotal = succeededCount + failedCount;
  const successRate = completedTotal > 0 ? Math.round((succeededCount / completedTotal) * 100) : null;

  const byType: ShipyardTypeBreakdown[] = INSTALL_TYPES.map((type) => ({
    type,
    label: TYPE_LABELS[type],
    count: typeCounts[type],
    share: pct(typeCounts[type], totalEvents)
  }));

  const toBreakdown = (map: Map<string, number>, limit: number): ShipyardBreakdownItem[] =>
    [...map.entries()]
      .map(([label, count]) => ({ label, count, share: pct(count, totalEvents) }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, limit);

  const topFailedSteps: ShipyardFailedStep[] = [...failedStepMap.entries()]
    .map(([step, info]) => ({
      step,
      count: info.count,
      share: pct(info.count, failedCount),
      lastError: info.lastError
    }))
    .sort((a, b) => b.count - a.count || a.step.localeCompare(b.step))
    .slice(0, 10);

  return {
    tableMissing,
    range,
    installType,
    status,
    totalEvents,
    uniqueInstalls: uniqueInstallsSet.size,
    startedCount,
    succeededCount,
    failedCount,
    successRate,
    byType,
    dailySeries,
    versions: toBreakdown(versionMap, 10),
    platforms: toBreakdown(platformMap, 10),
    arches: toBreakdown(archMap, 8),
    topFailedSteps,
    recent: events.slice(0, 50)
  };
}
