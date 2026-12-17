import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deletePost, getPost, savePost } from '$lib/server/blog';

export const load: PageServerLoad = async ({ params, url }) => {
  const post = await getPost(params.slug, { includeDrafts: true });
  if (!post) error(404, `Post "${params.slug}" not found`);

  return {
    post,
    justSaved: url.searchParams.get('saved') === '1'
  };
};

export const actions: Actions = {
  save: async ({ request, params, locals }) => {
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
        originalSlug: params.slug,
        title,
        slug,
        date,
        tags,
        excerpt,
        published,
        content,
        titleId,
        excerptId,
        contentId
      });

      if (saved.slug !== params.slug) {
        redirect(303, `/admin/blog/${saved.slug}?saved=1`);
      }

      return { saved: true };
    } catch (err) {
      if (err && typeof err === 'object' && 'status' in err && 'location' in err) throw err;
      const message = err instanceof Error ? err.message : 'Failed to save post.';
      return fail(400, {
        error: message,
        values: { title, slug, date, tags: tagsRaw, excerpt, published, content, titleId, excerptId, contentId }
      });
    }
  },

  delete: async ({ params, locals }) => {
    if (!locals.isAdmin) return fail(401, { error: 'Unauthorized' });
    await deletePost(params.slug);
    redirect(303, '/admin/blog?deleted=1');
  }
};
