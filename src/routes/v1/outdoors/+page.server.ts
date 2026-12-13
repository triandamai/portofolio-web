import { listTrails } from '$lib/server/portfolio';

export async function load() {
  const trails = await listTrails();
  const regions = [...new Set(trails.map((t) => t.region))];
  return { trails, regions };
}
