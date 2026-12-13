import { error } from '@sveltejs/kit';
import { getProject } from '$lib/server/portfolio';

export async function load({ params }: { params: { slug: string } }) {
  const project = await getProject(params.slug);
  if (!project) throw error(404, `Project "${params.slug}" not found`);
  return { project, content: project.content || project.description };
}
