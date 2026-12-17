import { getBundledPosts } from '$lib/server/blog';
import {
  getDefaultExperiences,
  getDefaultProjects,
  toProjectSummary
} from '$lib/server/portfolio';

export function load() {
  const projects = getDefaultProjects();
  const experience = getDefaultExperiences();
  const posts = getBundledPosts();

  const featuredPool = projects.filter((p) => p.featured);
  const picked = [...featuredPool, ...projects.filter((p) => !p.featured)]
    .slice(0, 4)
    .map(toProjectSummary);

  return {
    featuredList: picked,
    projectCount: projects.length,
    experience,
    posts: posts.slice(0, 3)
  };
}
