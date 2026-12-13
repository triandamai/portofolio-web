import { listPosts } from '$lib/server/blog';
import { getSiteSettings } from '$lib/server/portfolio';

export async function load() {
  const [posts, settings] = await Promise.all([listPosts(), getSiteSettings()]);
  return {
    aiPosts: posts,
    settings
  };
}
