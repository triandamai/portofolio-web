import { listPosts } from '$lib/server/blog';
import { getSiteSettings, toPublicSiteSettings } from '$lib/server/portfolio';
import { isSupabaseConfigured } from '$lib/server/supabase';

export async function load({ locals }) {
  const hasLiveBackend = isSupabaseConfigured();
  const [aiPosts, settings] = await Promise.all([
    listPosts({ fallbackToDefaults: true }),
    getSiteSettings({ fallbackToDefaults: true })
  ]);

  return {
    aiPosts,
    settings: toPublicSiteSettings(settings),
    hasLiveBackend,
    isAdmin: Boolean(locals.isAdmin)
  };
}
