import { getDefaultExperiences } from '$lib/server/portfolio';

export interface ExperienceEntry {
  company: string;
  role: string;
  period: string;
  location: string;
  highlights: string[];
}

export function load() {
  const entries = getDefaultExperiences();
  const clean: ExperienceEntry[] = entries.map(({ company, role, period, location, highlights }) => ({
    company,
    role,
    period,
    location,
    highlights
  }));
  return { entries: clean, raw: JSON.stringify(clean, null, 2) };
}
