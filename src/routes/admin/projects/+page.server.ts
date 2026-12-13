import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deleteProject, listProjects, setProjectFeatured } from '$lib/server/portfolio';

export const load: PageServerLoad = async ({ url }) => {
  const projects = await listProjects();
  return {
    projects,
    deleted: url.searchParams.get('deleted') === '1'
  };
};

export const actions: Actions = {
  toggleFeatured: async ({ request }) => {
    const fd = await request.formData();
    const slug = String(fd.get('slug') ?? '').trim();
    const featured = fd.get('featured') === 'true';
    try {
      const updated = await setProjectFeatured(slug, featured);
      if (!updated) return fail(404, { error: 'Project not found.' });
      return { toggled: updated.title, featured: updated.featured };
    } catch (err) {
      return fail(500, { error: err instanceof Error ? err.message : 'Failed to update project.' });
    }
  },

  delete: async ({ request }) => {
    const fd = await request.formData();
    const slug = String(fd.get('slug') ?? '').trim();
    try {
      await deleteProject(slug);
      return { deletedSlug: slug };
    } catch (err) {
      return fail(500, { error: err instanceof Error ? err.message : 'Failed to delete project.' });
    }
  }
};
