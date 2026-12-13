import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deleteTrail, listTrails, saveTrail, slugify } from '$lib/server/portfolio';

export const load: PageServerLoad = async () => {
  const trails = await listTrails();
  return { trails };
};

export const actions: Actions = {
  save: async ({ request }) => {
    const fd = await request.formData();
    const name = String(fd.get('name') ?? '').trim();
    const rawId = String(fd.get('id') ?? '').trim();
    const id = rawId ? rawId.toLowerCase() : slugify(name);
    const originalId = String(fd.get('originalId') ?? '').trim() || undefined;
    const location = String(fd.get('location') ?? '').trim();
    const region = String(fd.get('region') ?? 'Java').trim();
    const elevation = String(fd.get('elevation') ?? '').trim();
    const distance = String(fd.get('distance') ?? '').trim();
    const date = String(fd.get('date') ?? '').trim();
    const description = String(fd.get('description') ?? '').trim();
    const tags = String(fd.get('tags') ?? '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const photos = String(fd.get('photos') ?? '')
      .split(/\r?\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    const rawSort = String(fd.get('sortOrder') ?? '').trim();
    const sortOrder = rawSort === '' ? undefined : Number(rawSort);

    try {
      const saved = await saveTrail({
        id,
        originalId,
        name,
        location,
        region,
        elevation,
        distance,
        date,
        description,
        tags,
        photos,
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : undefined
      });
      return { saved: saved.name };
    } catch (err) {
      return fail(400, { error: err instanceof Error ? err.message : 'Failed to save trail.' });
    }
  },

  delete: async ({ request }) => {
    const fd = await request.formData();
    const id = String(fd.get('id') ?? '').trim();
    try {
      await deleteTrail(id);
      return { deleted: id };
    } catch (err) {
      return fail(500, { error: err instanceof Error ? err.message : 'Failed to delete trail.' });
    }
  }
};
