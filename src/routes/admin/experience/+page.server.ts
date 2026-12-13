import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deleteExperience, listExperiences, saveExperience } from '$lib/server/portfolio';

export const load: PageServerLoad = async () => {
  const experiences = await listExperiences();
  return { experiences };
};

export const actions: Actions = {
  save: async ({ request }) => {
    const fd = await request.formData();
    const id = String(fd.get('id') ?? '').trim() || undefined;
    const originalId = String(fd.get('originalId') ?? '').trim() || undefined;
    const company = String(fd.get('company') ?? '').trim();
    const role = String(fd.get('role') ?? '').trim();
    const period = String(fd.get('period') ?? '').trim();
    const location = String(fd.get('location') ?? '').trim();
    const highlights = String(fd.get('highlights') ?? '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);
    const rawSort = String(fd.get('sortOrder') ?? '').trim();
    const sortOrder = rawSort === '' ? undefined : Number(rawSort);

    try {
      const saved = await saveExperience({
        id,
        originalId,
        company,
        role,
        period,
        location,
        highlights,
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : undefined
      });
      return { saved: `${saved.role} at ${saved.company}` };
    } catch (err) {
      return fail(400, { error: err instanceof Error ? err.message : 'Failed to save experience.' });
    }
  },

  delete: async ({ request }) => {
    const fd = await request.formData();
    const id = String(fd.get('id') ?? '').trim();
    try {
      await deleteExperience(id);
      return { deleted: id };
    } catch (err) {
      return fail(500, { error: err instanceof Error ? err.message : 'Failed to delete experience.' });
    }
  }
};
