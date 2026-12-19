import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
  clearShipyardMetrics,
  getShipyardMetricsSummary,
  INSTALL_TYPES,
  METRIC_STATUSES,
  type ShipyardInstallType,
  type ShipyardMetricsRange,
  type ShipyardMetricStatus
} from '$lib/server/shipyard-metrics';

const VALID_RANGES = new Set<ShipyardMetricsRange>(['7d', '30d', '90d', 'all']);
const VALID_TYPES = new Set<string>(INSTALL_TYPES);
const VALID_STATUSES = new Set<string>(METRIC_STATUSES);

export const load: PageServerLoad = async ({ url }) => {
  const rawRange = url.searchParams.get('range') as ShipyardMetricsRange | null;
  const range: ShipyardMetricsRange = rawRange && VALID_RANGES.has(rawRange) ? rawRange : '30d';

  const rawType = url.searchParams.get('type');
  const installType: ShipyardInstallType | 'all' =
    rawType && VALID_TYPES.has(rawType) ? (rawType as ShipyardInstallType) : 'all';

  const rawStatus = url.searchParams.get('status');
  const status: ShipyardMetricStatus | 'all' =
    rawStatus && VALID_STATUSES.has(rawStatus) ? (rawStatus as ShipyardMetricStatus) : 'all';

  const summary = await getShipyardMetricsSummary({ range, installType, status });
  return { summary };
};

export const actions: Actions = {
  clear: async ({ locals }) => {
    if (!locals.isAdmin) return fail(401, { error: 'Unauthorized' });
    await clearShipyardMetrics();
    return { cleared: true };
  }
};
