import { error } from '@sveltejs/kit';
import { SNIPPETS } from '$lib/content/index';
import { highlight } from '$lib/utils/highlight';

const snippetModules = import.meta.glob<string>('$lib/content/snippets/*', {
  eager: true,
  query: '?raw',
  import: 'default'
});

export async function load({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const snippet = SNIPPETS.find(s => s.slug === slug);
  if (!snippet) throw error(404, `Snippet "${slug}" not found`);

  const entry = Object.entries(snippetModules).find(([path]) =>
    path.endsWith(`/${snippet.filename}`)
  );
  if (!entry) throw error(404, `Snippet file "${snippet.filename}" not found`);

  const code = entry[1];
  let highlighted = '';
  try {
    highlighted = await highlight(code, snippet.language);
  } catch {
    highlighted = '';
  }

  return { snippet, code, highlighted };
}
