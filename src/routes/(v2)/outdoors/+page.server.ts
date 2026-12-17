import { getDefaultTrails } from '$lib/server/portfolio';

export function load() {
  return { trails: getDefaultTrails() };
}
