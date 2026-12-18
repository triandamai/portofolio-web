import { listExperiences, listProjects, toProjectSummary } from '$lib/server/portfolio';

export async function load({ parent }) {
  const [projects, experience, { aiPosts }] = await Promise.all([
    listProjects({ fallbackToDefaults: true }),
    listExperiences({ fallbackToDefaults: true }),
    parent()
  ]);

  const featuredPool = projects.filter((p) => p.featured);
  const picked = [...featuredPool, ...projects.filter((p) => !p.featured)]
    .slice(0, 4)
    .map(toProjectSummary);

  return {
    featuredList: picked,
    projectCount: projects.length,
    experience,
    posts: aiPosts.slice(0, 3)
  };
}
