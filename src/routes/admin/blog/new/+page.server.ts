import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { savePost } from '$lib/server/blog';

export const load: PageServerLoad = async () => {
  return {
    today: new Date().toISOString().slice(0, 10)
  };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    if (!locals.isAdmin) return fail(401, { error: 'Unauthorized' });

    const data = await request.formData();
    const title = String(data.get('title') ?? '');
    const slug = String(data.get('slug') ?? '');
    const date = String(data.get('date') ?? '');
    const tagsRaw = String(data.get('tags') ?? '');
    const excerpt = String(data.get('excerpt') ?? '');
    const published = data.get('published') === 'true';
    const content = String(data.get('content') ?? '');
    const titleId = String(data.get('titleId') ?? '');
    const excerptId = String(data.get('excerptId') ?? '');
    const contentId = String(data.get('contentId') ?? '');

    const tags = tagsRaw.split(',').map((t) => t.trim()).filter(Boolean);

    try {
      const saved = await savePost({
        title, slug, date, tags, excerpt, published, content, titleId, excerptId, contentId
      });
      redirect(303, `/admin/blog/${saved.slug}?saved=1`);
    } catch (err) {
      if (err && typeof err === 'object' && 'status' in err && 'location' in err) throw err;
      const message = err instanceof Error ? err.message : 'Failed to create post.';
      return fail(400, {
        error: message,
        values: { title, slug, date, tags: tagsRaw, excerpt, published, content, titleId, excerptId, contentId }
      });
    }
  }
};
