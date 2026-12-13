import { error } from '@sveltejs/kit';
import { getPost } from '$lib/server/blog';
import { processCodeBlocks } from '$lib/utils/highlight';

export async function load({ params }: { params: { slug: string } }) {
  const post = await getPost(params.slug);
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
