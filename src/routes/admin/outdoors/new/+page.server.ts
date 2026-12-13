import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { listTrails, saveTrail, slugify } from '$lib/server/portfolio';

export const load: PageServerLoad = async () => {
  const all = await listTrails();
  return {
    nextOrder: all.length,
    currentYear: String(new Date().getFullYear())
  };
};

export const actions: Actions = {
  default: async ({ request }) => {
    const fd = await request.formData();
    const name = String(fd.get('name') ?? '').trim();
    const rawId = String(fd.get('id') ?? '').trim();
    const id = rawId ? rawId.toLowerCase() : slugify(name);
    const location = String(fd.get('location') ?? '').trim();
    const region = String(fd.get('region') ?? 'Java').trim();
    const elevation = String(fd.get('elevation') ?? '').trim();
    const distance = String(fd.get('distance') ?? '').trim();
    const date = String(fd.get('date') ?? '').trim();
    const tagsStr = String(fd.get('tags') ?? '');
    const photosStr = String(fd.get('photos') ?? '');
    const sortOrder = Number(fd.get('sortOrder') ?? 0);
    const description = String(fd.get('description') ?? '').trim();

    const values = { name, id, location, region, elevation, distance, date, tags: tagsStr, photos: photosStr, sortOrder, description };

    try {
      const saved = await saveTrail({
        id, name, location, region, elevation, distance, date, description,
        tags: tagsStr.split(',').map((t) => t.trim()).filter(Boolean),
        photos: photosStr.split(/\r?\n/).map((p) => p.trim()).filter(Boolean),
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : undefined
      });
      redirect(303, `/admin/outdoors/${saved.id}?saved=1`);
    } catch (err) {
      if (err && typeof err === 'object' && 'status' in err && 'location' in err) throw err;
      return fail(400, { error: err instanceof Error ? err.message : 'Failed to create trail.', values });
    }
  }
};
