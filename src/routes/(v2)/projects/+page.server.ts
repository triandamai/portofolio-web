import { getDefaultProjects, toProjectSummary } from '$lib/server/portfolio';

export function load() {
  return { projects: getDefaultProjects().map(toProjectSummary) };
}
