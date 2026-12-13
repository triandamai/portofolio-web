import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { deleteExperience, listExperiences } from '$lib/server/portfolio';

export const load: PageServerLoad = async ({ url }) => {
  const experiences = await listExperiences();
  return {
    experiences,
    deleted: url.searchParams.get('deleted') === '1'
  };
};

export const actions: Actions = {
  delete: async ({ request }) => {
    const fd = await request.formData();
    const id = String(fd.get('id') ?? '').trim();
    try {
      await deleteExperience(id);
      return { deletedId: id };
    } catch (err) {
      return fail(500, { error: err instanceof Error ? err.message : 'Failed to delete role.' });
    }
  }
};
