import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { isUsingDefaultPassword } from '$lib/server/auth';
import { getStorageBackend } from '$lib/server/blog';

export const load: LayoutServerLoad = async ({ locals, url }) => {
  const isLogin = url.pathname === '/admin/login';

  if (!isLogin && !locals.isAdmin) {
    redirect(303, `/admin/login?next=${encodeURIComponent(url.pathname + url.search)}`);
  }

  return {
    isAdmin: locals.isAdmin,
    isUsingDefaultPassword: locals.isAdmin ? isUsingDefaultPassword() : false,
    storageBackend: locals.isAdmin ? getStorageBackend() : 'local'
  };
};
