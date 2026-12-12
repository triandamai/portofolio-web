import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
  createSessionToken,
  isAdminConfigured,
  isUsingDefaultPassword,
  setAdminCookie,
  verifyPassword
} from '$lib/server/auth';

function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith('/admin') || raw.startsWith('//')) return '/admin';
  return raw;
}

export const load: PageServerLoad = async ({ locals, url }) => {
  if (locals.isAdmin) {
    redirect(303, safeNext(url.searchParams.get('next')));
  }
  return {
    configured: isAdminConfigured(),
    isUsingDefaultPassword: isUsingDefaultPassword(),
    next: safeNext(url.searchParams.get('next'))
  };
};

export const actions: Actions = {
  default: async ({ request, cookies }) => {
    if (!isAdminConfigured()) {
      return fail(503, { error: 'ADMIN_PASSWORD is not configured on this server.' });
    }

    const data = await request.formData();
    const password = String(data.get('password') ?? '');
    const next = safeNext(String(data.get('next') ?? ''));

    if (!password) {
      return fail(400, { error: 'Please enter the admin password.' });
    }

    if (!verifyPassword(password)) {
      return fail(401, { error: 'Incorrect password. Please try again.' });
    }

    const token = createSessionToken();
    if (!token) {
      return fail(500, { error: 'Could not create admin session.' });
    }

    setAdminCookie(cookies, token);
    redirect(303, next);
  }
};
