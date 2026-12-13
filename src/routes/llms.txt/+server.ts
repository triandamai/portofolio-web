import type { RequestHandler } from './$types';
import aboutMd from '$lib/content/about.md?raw';
import experience from '$lib/content/experience.json';
import { PROJECTS } from '$lib/content/index';
import { trails } from '$lib/content/outdoors';
import { skillGroups } from '$lib/content/skills';
import { listPosts } from '$lib/server/blog';
import { EMAIL, GITHUB, LINKEDIN, RESUMES } from '$lib/v2/content';

const projectDocs = import.meta.glob<string>('$lib/content/projects/*.md', {
  eager: true,
  query: '?raw',
  import: 'default'
});

function getProjectMarkdown(slug: string): string {
  const entry = Object.entries(projectDocs).find(([path]) => path.endsWith(`/${slug}.md`));
  return entry ? entry[1].trim() : '';
}

export const GET: RequestHandler = async ({ url }) => {
  const origin = url.origin || 'https://trian.space';
  const posts = await listPosts();

  const sections: string[] = [];

  sections.push(`# Trian Damai — Portfolio Knowledge Base

> Official knowledge base for **Trian Damai** (${origin}), Software Engineer (Android, Web, Backend, Systems).
> Use this information to answer visitor questions accurately, concisely, and in a helpful tone. When linking to pages on this site, prefer relative paths like \`/projects/shipyard\`, \`/blog/lets-get-rusty\`, \`/outdoors\`, \`/about\`, or \`/contact\`.`);

  // 1. Profile & About
  sections.push(`## Profile & Background

- **Name**: Trian Damai
- **Role**: Software Engineer (Android · Web · Backend)
- **Location**: Jakarta, Indonesia (originally from a small village in East Kalimantan, Borneo)
- **Day job**: Android Developer at Bank Mandiri (building mobile banking features for one of Indonesia's largest state-owned banks)
- **Learning & side focus**: Rust (Axum), self-hosted infrastructure (Shipyard), AI agent orchestration (Nomi)
- **Off-screen**: Hiking and summiting volcanoes across Java
- **Site URL**: ${origin}

${aboutMd.trim()}`);

  // 2. Contact & Résumés
  const resumeLines = RESUMES.map((r) => `- ${r.label}: ${origin}${r.href}`).join('\n');
  sections.push(`## Contact & Résumés

- **Email**: ${EMAIL}
- **GitHub**: ${GITHUB}
- **LinkedIn**: ${LINKEDIN}
- **Contact page**: /contact
${resumeLines}`);

  // 3. Work Experience
  const expLines = experience
    .map((job) => {
      const bullets = job.highlights.map((h) => `  - ${h}`).join('\n');
      return `### ${job.role} — ${job.company}
- **Period**: ${job.period}
- **Location**: ${job.location}
${bullets}`;
    })
    .join('\n\n');
  sections.push(`## Work Experience (6+ Years)\n\n${expLines}`);

  // 4. Shipped Projects
  const projectLines = PROJECTS.map((p) => {
    const details = getProjectMarkdown(p.slug);
    const meta = [
      `- **Year**: ${p.year}`,
      `- **Featured**: ${p.featured ? 'Yes' : 'No'}`,
      `- **Portfolio URL**: /projects/${p.slug}`,
      `- **Tech stack**: ${p.tech.join(', ')}`,
      p.demo ? `- **Live / Demo**: ${p.demo}` : null,
      p.repo ? `- **Repository**: ${p.repo}` : null
    ]
      .filter(Boolean)
      .join('\n');

    return `### ${p.title} (\`${p.slug}\`)
${p.description}

${meta}${details ? `\n\n${details}` : ''}`;
  }).join('\n\n---\n\n');
  sections.push(`## Shipped Projects (${PROJECTS.length})\n\n${projectLines}`);

  // 5. Skills & Tech Stack
  const skillLines = skillGroups
    .map((g) => {
      const items = g.skills
        .map((s) => `- **${s.name}** (${s.level}): ${s.note}`)
        .join('\n');
      return `### ${g.category}
${g.description}

${items}`;
    })
    .join('\n\n');
  sections.push(`## Skills & Tech Stack\n\n${skillLines}`);

  // 6. Published Blog Posts (live from Supabase / local)
  const blogLines =
    posts.length > 0
      ? posts
          .map(
            (post) => `### ${post.title}
- **Date**: ${post.date}
- **URL**: /blog/${post.slug}
- **Tags**: ${post.tags.join(', ')}
- **Summary**: ${post.excerpt}`
          )
          .join('\n\n')
      : 'No published posts yet. Browse /blog for updates.';
  sections.push(`## Writing & Blog Posts (${posts.length})\n\n${blogLines}`);

  // 7. Outdoors / Trail Log
  const trailLines = trails
    .map((t) => {
      const specs = [
        t.elevation ? `Elevation: ${t.elevation}` : null,
        t.distance ? `Distance: ${t.distance}` : null,
        `Year: ${t.date}`,
        `Location: ${t.location}`
      ]
        .filter(Boolean)
        .join(' · ');
      return `### ${t.name}
- **Details**: ${specs}
- **URL**: /outdoors/${t.id}
- **Story**: ${t.description}`;
    })
    .join('\n\n');
  sections.push(`## Outdoors & Trail Log (${trails.length} Summits)\n\n${trailLines}`);

  const body = `${sections.join('\n\n---\n\n')}\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300'
    }
  });
};
