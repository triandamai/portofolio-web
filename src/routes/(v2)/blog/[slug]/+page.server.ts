import { error } from '@sveltejs/kit';
import { getPost } from '$lib/server/blog';
import { processCodeBlocks } from '$lib/utils/highlight';

export async function load({ params, locals }) {
  const post = await getPost(params.slug, { includeDrafts: locals.isAdmin });
  if (!post) error(404, `Post "${params.slug}" not found`);

  return {
    post: {
      slug: post.slug,
      title: post.title,
      date: post.date,
      tags: post.tags,
      excerpt: post.excerpt,
      published: post.published
    },
    content: await processCodeBlocks(post.content)
  };
}
