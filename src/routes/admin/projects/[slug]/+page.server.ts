import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deleteProject, getProject, saveProject, slugify } from '$lib/server/portfolio';
import type { ThumbnailType } from '$lib/content/portfolio-types';

export const load: PageServerLoad = async ({ params, url }) => {
  const project = await getProject(params.slug);
  if (!project) error(404, 'Project not found');
  return {
    project,
    justSaved: url.searchParams.get('saved') === '1'
  };
};

export const actions: Actions = {
  save: async ({ params, request }) => {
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
        slug,
        originalSlug: params.slug,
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
      if (saved.slug !== params.slug) {
        redirect(303, `/admin/projects/${saved.slug}?saved=1`);
      }
      return {
        saved: true,
        values: {
          ...values,
          demo: saved.demo,
          repo: saved.repo,
          thumbnailUrl: saved.thumbnailUrl
        }
      };
    } catch (err) {
      if (err && typeof err === 'object' && 'status' in err && 'location' in err) throw err;
      return fail(400, { error: err instanceof Error ? err.message : 'Failed to save project.', values });
    }
  },

  delete: async ({ params }) => {
    await deleteProject(params.slug);
    redirect(303, '/admin/projects?deleted=1');
  }
};
