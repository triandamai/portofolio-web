import contactMd from '$lib/content/contact.md?raw';

/** Pull the plain bullet list under a "## heading" out of contact.md. */
function listUnder(md: string, heading: string): string[] {
  const section = md.split(/^## /m).find((s) => s.startsWith(heading));
  if (!section) return [];
  return section
    .split('\n')
    .filter((l) => l.startsWith('- '))
    .map((l) => l.slice(2).trim());
}

function paragraphUnder(md: string, heading: string): string {
  const section = md.split(/^## /m).find((s) => s.startsWith(heading));
  return section?.split('\n').slice(1).find((l) => l.trim() && !l.startsWith('-'))?.trim() ?? '';
}

export function load() {
  return {
    intro: contactMd.split('\n').find((l) => l.trim() && !l.startsWith('#')) ?? '',
    openTo: listUnder(contactMd, "What I'm open to"),
    responseTime: paragraphUnder(contactMd, 'Response time')
  };
}
