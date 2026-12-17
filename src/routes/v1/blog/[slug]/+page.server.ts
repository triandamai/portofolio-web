import { error } from '@sveltejs/kit';
import { getBundledPost, getPost } from '$lib/server/blog';
import { isSupabaseConfigured } from '$lib/server/supabase';
import { processCodeBlocks } from '$lib/utils/highlight';

export async function load({ params }: { params: { slug: string } }) {
  let post = getBundledPost(params.slug);
  if (!post && isSupabaseConfigured()) {
    post = await getPost(params.slug, { fallbackToDefaults: true });
  }
  if (!post) throw error(404, `Post "${params.slug}" not found`);

  const content = await processCodeBlocks(post.content);
  return {
    post: {
      slug: post.slug,
      title: post.title,
      date: post.date,
      tags: post.tags,
      excerpt: post.excerpt,
      published: post.published
    },
    content
  };
}
