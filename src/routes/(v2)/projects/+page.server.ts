import { listProjects, toProjectSummary } from '$lib/server/portfolio';

export async function load() {
  const projects = await listProjects({ fallbackToDefaults: true });
  return { projects: projects.map(toProjectSummary) };
}
