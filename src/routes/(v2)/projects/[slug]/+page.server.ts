import { error } from '@sveltejs/kit';
import { getDefaultProjects, listProjects } from '$lib/server/portfolio';
import { isSupabaseConfigured } from '$lib/server/supabase';
import { processCodeBlocks } from '$lib/utils/highlight';

export async function load({ params }) {
  let projects = getDefaultProjects();
  let index = projects.findIndex((p) => p.slug === params.slug);
  if (index === -1 && isSupabaseConfigured()) {
    projects = await listProjects({ fallbackToDefaults: true });
    index = projects.findIndex((p) => p.slug === params.slug);
  }
  if (index === -1) error(404, `Project "${params.slug}" not found`);

  const project = projects[index];
  return {
    project,
    next: projects[(index + 1) % projects.length],
    content: await processCodeBlocks(project.content || project.description)
  };
}
