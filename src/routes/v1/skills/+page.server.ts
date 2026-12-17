import { getDefaultSiteSettings } from '$lib/server/portfolio';

export function load() {
  const settings = getDefaultSiteSettings();
  return { skillGroups: settings.skillGroups, languages: settings.languages };
}
