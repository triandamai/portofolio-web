import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listPosts } from '$lib/server/blog';
import {
  getSiteSettings,
  listExperiences,
  listProjects,
  listTrails,
  toProjectSummary,
  toPublicSiteSettings
} from '$lib/server/portfolio';
import { isSupabaseConfigured } from '$lib/server/supabase';

export const GET: RequestHandler = async () => {
  if (!isSupabaseConfigured()) {
    return json({ live: false });
  }

  const [settings, projects, experiences, trails, posts] = await Promise.all([
    getSiteSettings({ fallbackToDefaults: true }),
    listProjects({ fallbackToDefaults: true }),
    listExperiences({ fallbackToDefaults: true }),
    listTrails({ fallbackToDefaults: true }),
    listPosts({ fallbackToDefaults: true })
  ]);

  return json(
    {
      live: true,
      settings: toPublicSiteSettings(settings),
      projects: projects.map(toProjectSummary),
      experiences,
      trails,
      posts
    },
    {
      headers: {
        'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=300'
      }
    }
  );
};
