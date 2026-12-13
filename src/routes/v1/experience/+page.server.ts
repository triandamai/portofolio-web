import { listExperiences } from '$lib/server/portfolio';

export interface ExperienceEntry {
  company: string;
  role: string;
  period: string;
  location: string;
  highlights: string[];
}

export async function load() {
  const entries = await listExperiences();
  const clean: ExperienceEntry[] = entries.map(({ company, role, period, location, highlights }) => ({
    company,
    role,
    period,
    location,
    highlights
  }));
  return { entries: clean, raw: JSON.stringify(clean, null, 2) };
}
