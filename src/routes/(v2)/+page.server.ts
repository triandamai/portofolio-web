import { listPosts } from '$lib/server/blog';
import { getSiteSettings, listExperiences, listProjects } from '$lib/server/portfolio';

export async function load() {
  const [projects, experience, settings, posts] = await Promise.all([
    listProjects(),
    listExperiences(),
    getSiteSettings(),
    listPosts()
  ]);

  const featuredPool = projects.filter((p) => p.featured);
  const picked = [...featuredPool, ...projects.filter((p) => !p.featured)].slice(0, 4);

  return {
    featuredList: picked,
    projectCount: projects.length,
    experience,
    skillGroups: settings.skillGroups,
    languages: settings.languages,
    posts: posts.slice(0, 3)
  };
}
