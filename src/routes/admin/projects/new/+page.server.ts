import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { listProjects, saveProject, slugify } from '$lib/server/portfolio';
import type { ThumbnailType } from '$lib/content/portfolio-types';

export const load: PageServerLoad = async () => {
  const all = await listProjects();
  return {
    nextOrder: all.length,
    currentYear: new Date().getFullYear()
  };
};

export const actions: Actions = {
  default: async ({ request }) => {
    const fd = await request.formData();
    const title = String(fd.get('title') ?? '').trim();
    const rawSlug = String(fd.get('slug') ?? '').trim();
    const slug = rawSlug ? rawSlug.toLowerCase() : slugify(title);
    const description = String(fd.get('description') ?? '').trim();
    const techStr = String(fd.get('tech') ?? '');
    const tech = techStr.split(',').map((t) => t.trim()).filter(Boolean);
    const repo = String(fd.get('repo') ?? '').trim();
    const demo = String(fd.get('demo') ?? '').trim();
    const year = Number(fd.get('year') ?? new Date().getFullYear());
    const featured = fd.get('featured') === 'true';
    const thumbnailType = String(fd.get('thumbnailType') ?? 'none') as ThumbnailType;
    const thumbnailUrl = String(fd.get('thumbnailUrl') ?? '').trim();
    const sortOrder = Number(fd.get('sortOrder') ?? 0);
    const content = String(fd.get('content') ?? '');

    const values = { title, slug, description, tech: techStr, repo, demo, year, featured, thumbnailType, thumbnailUrl, sortOrder, content };

    try {
      const saved = await saveProject({
        slug, title, description, content, tech, repo, demo, year, featured, thumbnailType, thumbnailUrl,
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : undefined
      });
      redirect(303, `/admin/projects/${saved.slug}?saved=1`);
    } catch (err) {
      if (err && typeof err === 'object' && 'status' in err && 'location' in err) throw err;
      return fail(400, { error: err instanceof Error ? err.message : 'Failed to create project.', values });
    }
  }
};
