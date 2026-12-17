import { error } from '@sveltejs/kit';
import { getDefaultTrails, getTrail } from '$lib/server/portfolio';
import { isSupabaseConfigured } from '$lib/server/supabase';

export async function load({ params }: { params: { id: string } }) {
  let trail = getDefaultTrails().find((t) => t.id === params.id) ?? null;
  if (!trail && isSupabaseConfigured()) {
    trail = await getTrail(params.id).catch(() => null);
  }
  if (!trail) error(404, 'Trail not found');
  return { trail };
}
