import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getSiteSettings, saveSiteSettings, seedPortfolioData } from '$lib/server/portfolio';
import type { DefaultThemeMode, LanguageItem } from '$lib/content/portfolio-types';
import type { SkillGroup } from '$lib/content/skills';
import type { SchemeId } from '$lib/v2/stores/appearance.svelte';

export const load: PageServerLoad = async () => {
  const settings = await getSiteSettings();
  return { settings };
};

export const actions: Actions = {
  save: async ({ request }) => {
    const fd = await request.formData();

    const defaultTheme = String(fd.get('defaultTheme') ?? 'light') as DefaultThemeMode;
    const defaultScheme = String(fd.get('defaultScheme') ?? 'reef') as SchemeId;
    const contactEmail = String(fd.get('contactEmail') ?? '').trim();
    const githubUrl = String(fd.get('githubUrl') ?? '').trim();
    const linkedinUrl = String(fd.get('linkedinUrl') ?? '').trim();
    const seoTitle = String(fd.get('seoTitle') ?? '').trim();
    const seoDescription = String(fd.get('seoDescription') ?? '').trim();
    const seoOgImage = String(fd.get('seoOgImage') ?? '').trim();
    const aiSystemPrompt = String(fd.get('aiSystemPrompt') ?? '').trim();

    if (!contactEmail || !contactEmail.includes('@')) {
      return fail(400, { error: 'Please provide a valid contact email address.' });
    }

    let languages: LanguageItem[] = [];
    let skillGroups: SkillGroup[] = [];

    try {
      const rawLangs = String(fd.get('languagesJson') ?? '[]');
      const parsed = JSON.parse(rawLangs);
      if (Array.isArray(parsed)) languages = parsed;
    } catch {
      return fail(400, { error: 'Invalid languages payload.' });
    }

    try {
      const rawGroups = String(fd.get('skillGroupsJson') ?? '[]');
      const parsed = JSON.parse(rawGroups);
      if (Array.isArray(parsed)) skillGroups = parsed;
    } catch {
      return fail(400, { error: 'Invalid tech stack payload.' });
    }

    try {
      const saved = await saveSiteSettings({
        defaultTheme,
        defaultScheme,
        contactEmail,
        githubUrl,
        linkedinUrl,
        seoTitle,
        seoDescription,
        seoOgImage,
        aiSystemPrompt,
        languages,
        skillGroups
      });
      return { saved: true, settings: saved };
    } catch (err) {
      return fail(500, { error: err instanceof Error ? err.message : 'Failed to save settings.' });
    }
  },

  seed: async ({ request }) => {
    const fd = await request.formData();
    const overwrite = fd.get('overwrite') === 'true';
    try {
      const summary = await seedPortfolioData({ overwrite });
      const settings = await getSiteSettings();
      return { seeded: summary, settings };
    } catch (err) {
      return fail(500, { error: err instanceof Error ? err.message : 'Failed to seed portfolio data.' });
    }
  }
};
