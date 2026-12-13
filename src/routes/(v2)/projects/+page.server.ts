import { listProjects } from '$lib/server/portfolio';

export async function load() {
  return { projects: await listProjects() };
}
