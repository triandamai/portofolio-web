import { getBundledPosts } from '$lib/server/blog';
import { getDefaultSiteSettings, toPublicSiteSettings } from '$lib/server/portfolio';
import { isSupabaseConfigured } from '$lib/server/supabase';

export function load() {
  return {
    aiPosts: getBundledPosts(),
    settings: toPublicSiteSettings(getDefaultSiteSettings()),
    hasLiveBackend: isSupabaseConfigured()
  };
}
