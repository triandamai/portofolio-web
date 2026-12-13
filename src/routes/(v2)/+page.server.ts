import { PROJECTS } from '$lib/content/index';
import { skillGroups } from '$lib/content/skills';
import { listPosts } from '$lib/server/blog';
import experience from '$lib/content/experience.json';

export async function load() {
  const bySlug = (slug: string) => PROJECTS.find((p) => p.slug === slug)!;
  const posts = await listPosts();
  return {
    featured: {
      big: bySlug('cekmotor'),
      tall: bySlug('uniflor'),
      inverse: bySlug('shipyard'),
      highlight: bySlug('nomi')
    },
    projectCount: PROJECTS.length,
    experience,
    skillGroups,
    posts: posts.slice(0, 3)
  };
}
