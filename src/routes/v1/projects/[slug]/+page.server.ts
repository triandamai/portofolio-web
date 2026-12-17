import { error } from '@sveltejs/kit';
import { getDefaultProjects, getProject } from '$lib/server/portfolio';
import { isSupabaseConfigured } from '$lib/server/supabase';

export async function load({ params }: { params: { slug: string } }) {
  let project = getDefaultProjects().find((p) => p.slug === params.slug) ?? null;
  if (!project && isSupabaseConfigured()) {
    project = await getProject(params.slug).catch(() => null);
  }
  if (!project) throw error(404, `Project "${params.slug}" not found`);
  return { project, content: project.content || project.description };
}
