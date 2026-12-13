import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deleteExperience, getExperience, saveExperience } from '$lib/server/portfolio';

export const load: PageServerLoad = async ({ params, url }) => {
  const exp = await getExperience(params.id);
  if (!exp) error(404, 'Experience not found');
  return {
    exp,
    justSaved: url.searchParams.get('saved') === '1'
  };
};

export const actions: Actions = {
  save: async ({ params, request }) => {
    const fd = await request.formData();
    const company = String(fd.get('company') ?? '').trim();
    const role = String(fd.get('role') ?? '').trim();
    const period = String(fd.get('period') ?? '').trim();
    const location = String(fd.get('location') ?? '').trim();
    const sortOrder = Number(fd.get('sortOrder') ?? 0);
    const highlights = String(fd.get('highlights') ?? '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    const values = { id: params.id, company, role, period, location, sortOrder, highlights };

    try {
      await saveExperience({
        id: params.id,
        originalId: params.id,
        company,
        role,
        period,
        location,
        highlights,
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : undefined
      });
      return { saved: true, values };
    } catch (err) {
      return fail(400, { error: err instanceof Error ? err.message : 'Failed to save role.', values });
    }
  },

  delete: async ({ params }) => {
    await deleteExperience(params.id);
    redirect(303, '/admin/experience?deleted=1');
  }
};
