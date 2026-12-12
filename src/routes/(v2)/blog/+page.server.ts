import { listPosts } from '$lib/server/blog';

export function load() {
  return { posts: listPosts() };
}
