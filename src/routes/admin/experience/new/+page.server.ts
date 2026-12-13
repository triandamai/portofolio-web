import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { saveExperience } from '$lib/server/portfolio';

export const actions: Actions = {
  default: async ({ request }) => {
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

    const values = { id: '', company, role, period, location, sortOrder, highlights };

    try {
      const saved = await saveExperience({
        company,
        role,
        period,
        location,
        highlights,
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0
      });
      redirect(303, `/admin/experience/${saved.id}?saved=1`);
    } catch (err) {
      if (err && typeof err === 'object' && 'status' in err && 'location' in err) throw err;
      return fail(400, { error: err instanceof Error ? err.message : 'Failed to create role.', values });
    }
  }
};
