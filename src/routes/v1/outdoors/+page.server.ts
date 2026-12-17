import { getDefaultTrails } from '$lib/server/portfolio';

export function load() {
  const trails = getDefaultTrails();
  const regions = [...new Set(trails.map((t) => t.region))];
  return { trails, regions };
}
