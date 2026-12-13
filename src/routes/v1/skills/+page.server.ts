import { getSiteSettings } from '$lib/server/portfolio';

export async function load() {
  const settings = await getSiteSettings();
  return { skillGroups: settings.skillGroups, languages: settings.languages };
}
