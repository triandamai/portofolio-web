import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { clearAdminCookie } from '$lib/server/auth';

export const POST: RequestHandler = async ({ cookies }) => {
  clearAdminCookie(cookies);
  redirect(303, '/admin/login');
};
