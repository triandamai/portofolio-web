import aboutMd from '$lib/content/about.md?raw';
import { listExperiences } from '$lib/server/portfolio';

export async function load() {
  const experience = await listExperiences({ fallbackToDefaults: true });
  const content = aboutMd.replace(/ — or hit `Ctrl\+K` to jump anywhere\./, '.');
  const current = experience.find((e) => /present/i.test(e.period)) ?? experience[0] ?? {
    role: 'Software Engineer',
    company: 'Jakarta'
  };
  const years = experience
    .map((e) => Number(e.period.match(/\d{4}/)?.[0] ?? NaN))
    .filter((y) => Number.isFinite(y));
  const firstYear = years.length > 0 ? Math.min(...years) : 2020;
  return { content, current: { role: current.role, company: current.company }, firstYear };
}
