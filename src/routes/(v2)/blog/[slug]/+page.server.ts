import { error } from '@sveltejs/kit';
import { getBundledPost, getPost } from '$lib/server/blog';
import { isSupabaseConfigured } from '$lib/server/supabase';
import { processCodeBlocks } from '$lib/utils/highlight';

export async function load({ params, locals, url }) {
  let post = getBundledPost(params.slug, { includeDrafts: locals.isAdmin });
  if (!post && isSupabaseConfigured()) {
    post = await getPost(params.slug, { includeDrafts: locals.isAdmin, fallbackToDefaults: true });
  }
  if (!post) error(404, `Post "${params.slug}" not found`);

  const [content, contentId] = await Promise.all([
    processCodeBlocks(post.content),
    post.contentId ? processCodeBlocks(post.contentId) : Promise.resolve('')
  ]);

  const initialLang: 'en' | 'id' =
    url.searchParams.get('lang') === 'id' && Boolean(contentId) ? 'id' : 'en';

  return {
    post: {
      slug: post.slug,
      title: post.title,
      titleId: post.titleId,
      date: post.date,
      tags: post.tags,
      excerpt: post.excerpt,
      excerptId: post.excerptId,
      published: post.published,
      hasIndonesian: Boolean(contentId)
    },
    content,
    contentId,
    initialLang
  };
}
