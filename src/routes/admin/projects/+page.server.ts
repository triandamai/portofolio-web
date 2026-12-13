import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deleteProject, listProjects, saveProject, slugify } from '$lib/server/portfolio';
import type { ThumbnailType } from '$lib/content/portfolio-types';

export const load: PageServerLoad = async () => {
  const projects = await listProjects();
  return { projects };
};

export const actions: Actions = {
  save: async ({ request }) => {
    const fd = await request.formData();
    const title = String(fd.get('title') ?? '').trim();
    const rawSlug = String(fd.get('slug') ?? '').trim();
    const slug = rawSlug ? rawSlug.toLowerCase() : slugify(title);
    const originalSlug = String(fd.get('originalSlug') ?? '').trim() || undefined;
    const description = String(fd.get('description') ?? '').trim();
    const content = String(fd.get('content') ?? '');
    const tech = String(fd.get('tech') ?? '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const repo = String(fd.get('repo') ?? '').trim();
    const demo = String(fd.get('demo') ?? '').trim();
    const year = Number(fd.get('year') ?? new Date().getFullYear());
    const featured = fd.get('featured') === 'on' || fd.get('featured') === 'true';
    const thumbnailType = String(fd.get('thumbnailType') ?? 'none') as ThumbnailType;
    const thumbnailUrl = String(fd.get('thumbnailUrl') ?? '').trim();
    const rawSort = String(fd.get('sortOrder') ?? '').trim();
    const sortOrder = rawSort === '' ? undefined : Number(rawSort);

    try {
      const saved = await saveProject({
        slug,
        originalSlug,
        title,
        description,
        content,
        tech,
        repo,
        demo,
        year,
        featured,
        thumbnailType,
        thumbnailUrl,
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : undefined
      });
      return { saved: saved.title, slug: saved.slug };
    } catch (err) {
      return fail(400, { error: err instanceof Error ? err.message : 'Failed to save project.' });
    }
  },

  delete: async ({ request }) => {
    const fd = await request.formData();
    const slug = String(fd.get('slug') ?? '').trim();
    try {
      await deleteProject(slug);
      return { deleted: slug };
    } catch (err) {
      return fail(500, { error: err instanceof Error ? err.message : 'Failed to delete project.' });
    }
  }
};
