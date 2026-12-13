import { error } from '@sveltejs/kit';
import { getTrail } from '$lib/server/portfolio';

export async function load({ params }: { params: { id: string } }) {
  const trail = await getTrail(params.id);
  if (!trail) error(404, 'Trail not found');
  return { trail };
}
