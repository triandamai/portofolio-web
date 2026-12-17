import { error } from '@sveltejs/kit';
import { getDefaultTrails, listTrails } from '$lib/server/portfolio';
import { isSupabaseConfigured } from '$lib/server/supabase';

export async function load({ params }) {
  let trails = getDefaultTrails();
  let index = trails.findIndex((t) => t.id === params.id);
  if (index === -1 && isSupabaseConfigured()) {
    trails = await listTrails({ fallbackToDefaults: true });
    index = trails.findIndex((t) => t.id === params.id);
  }
  if (index === -1) error(404, 'Trail not found');
  return {
    trail: trails[index],
    prev: index > 0 ? trails[index - 1] : null,
    next: index < trails.length - 1 ? trails[index + 1] : null
  };
}
