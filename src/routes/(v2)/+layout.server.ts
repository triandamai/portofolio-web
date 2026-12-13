import { listPosts } from '$lib/server/blog';

export async function load() {
  const posts = await listPosts();
  return {
    aiPosts: posts
  };
}
