import { listTrails } from '$lib/server/portfolio';

export async function load() {
  return { trails: await listTrails({ fallbackToDefaults: true }) };
}
