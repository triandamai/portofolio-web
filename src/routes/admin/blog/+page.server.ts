import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deletePost, listPosts, setPostPublished } from '$lib/server/blog';
import { getPostViewCounts } from '$lib/server/analytics';

export const load: PageServerLoad = async ({ url }) => {
  const [posts, views] = await Promise.all([
    listPosts({ includeDrafts: true }),
    getPostViewCounts()
  ]);

  return {
    posts: posts.map((p) => ({
      ...p,
      views: views[p.slug] ?? 0
    })),
    deleted: url.searchParams.get('deleted') === '1'
  };
};

export const actions: Actions = {
  togglePublish: async ({ request, locals }) => {
    if (!locals.isAdmin) return fail(401, { error: 'Unauthorized' });
    const data = await request.formData();
    const slug = String(data.get('slug') ?? '');
    const nextPublished = data.get('published') === 'true';

    const updated = await setPostPublished(slug, nextPublished);
    if (!updated) return fail(404, { error: 'Post not found.' });
    return { toggled: updated.title, published: updated.published };
  },

  delete: async ({ request, locals }) => {
    if (!locals.isAdmin) return fail(401, { error: 'Unauthorized' });
    const data = await request.formData();
    const slug = String(data.get('slug') ?? '');

    const ok = await deletePost(slug);
    if (!ok) return fail(404, { error: 'Post not found.' });
    return { deletedSlug: slug };
  }
};
