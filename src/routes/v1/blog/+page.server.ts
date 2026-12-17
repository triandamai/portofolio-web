import { getBundledPosts } from '$lib/server/blog';

export function load() {
  return { posts: getBundledPosts() };
}
