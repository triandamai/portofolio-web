import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
  parseShipyardMetricPayload,
  recordShipyardMetric
} from '$lib/server/shipyard-metrics';

export const POST: RequestHandler = async ({ request, platform }) => {
  let rawJson: unknown;
  try {
    const rawText = await request.text();
    rawJson = JSON.parse(rawText);
  } catch {
    return json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = parseShipyardMetricPayload(rawJson);
  if (!parsed.ok) {
    return json({ ok: false, error: parsed.error }, { status: 400 });
  }

  if (platform?.context?.waitUntil) {
    platform.context.waitUntil(
      recordShipyardMetric(parsed.data).catch(() => ({ id: '', stored: false }))
    );
    return json({ ok: true, accepted: true }, { status: 202 });
  }

  const result = await recordShipyardMetric(parsed.data);
  return json({ ok: true, id: result.id }, { status: 202 });
};
