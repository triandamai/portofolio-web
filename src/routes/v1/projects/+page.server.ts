import { getDefaultProjects } from '$lib/server/portfolio';

export function load() {
  return { projects: getDefaultProjects() };
}
