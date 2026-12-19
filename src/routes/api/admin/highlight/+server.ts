import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { highlight, processCodeBlocks } from '$lib/utils/highlight';

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.isAdmin) {
    return json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  if (typeof body.markdown === 'string') {
    const content = await processCodeBlocks(body.markdown);
    return json({ ok: true, content });
  }

  if (typeof body.code === 'string') {
    const lang = typeof body.lang === 'string' ? body.lang : 'text';
    const html = await highlight(body.code, lang);
    return json({ ok: true, html });
  }

  return json({ ok: false, error: 'Provide either "markdown" or "code"' }, { status: 400 });
};
