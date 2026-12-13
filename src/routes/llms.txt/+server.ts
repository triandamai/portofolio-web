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
> Use this information to answer visitor questions accurately, concisely, and in the visitor's language. When linking to pages on this site, prefer relative paths like \`/projects/shipyard\`, \`/blog/lets-get-rusty\`, \`/outdoors\`, \`/about\`, or \`/contact\`.`);

  // 1. Profile & Contact (concise summary first so key facts are always in top chunks)
  const resumeLines = RESUMES.map((r) => `- ${r.label}: ${origin}${r.href}`).join('\n');
  sections.push(`## Profile & Contact

- **Name**: Trian Damai
- **Role**: Software Engineer (Android · Web · Backend)
- **Location**: Jakarta, Indonesia (originally from East Kalimantan, Borneo)
- **Day job**: Android Developer at Bank Mandiri
- **Learning & side focus**: Rust (Axum), self-hosted infrastructure (Shipyard), AI agent orchestration (Nomi)
- **Off-screen**: Hiking volcanoes across Java (/outdoors)
- **Email**: ${EMAIL}
- **GitHub**: ${GITHUB}
- **LinkedIn**: ${LINKEDIN}
- **Contact page**: /contact
${resumeLines}`);

  // 2. Published Blog Posts (placed near the top so blog queries always have full context)
  const blogLines =
    posts.length > 0
      ? posts
          .map(
            (post) => `### ${post.title}
- **Published**: ${post.date}
- **URL**: /blog/${post.slug}
- **Tags**: ${post.tags.join(', ')}
- **Summary**: ${post.excerpt}`
          )
          .join('\n\n')
      : 'No published posts yet. Browse /blog for updates.';
  sections.push(`## Latest Writing & Blog Posts (${posts.length} published)\n\nAll blog posts are listed at \`/blog\`:\n\n${blogLines}`);

  // 3. Shipped Projects Overview (concise list first; detailed case studies follow at the bottom)
  const projectSummaryLines = PROJECTS.map((p) => {
    const links = [
      `Portfolio: /projects/${p.slug}`,
      p.demo ? `Live: ${p.demo}` : null,
      p.repo ? `Repo: ${p.repo}` : null
    ]
      .filter(Boolean)
      .join(' · ');
    return `- **${p.title}** (${p.year}${p.featured ? ', Featured' : ''}): ${p.description} Stack: ${p.tech.join(', ')}. ${links}`;
  }).join('\n');
  sections.push(`## Shipped Projects (${PROJECTS.length})\n\n${projectSummaryLines}`);

  // 4. Work Experience
  const expLines = experience
    .map((job) => {
      const bullets = job.highlights.map((h) => `  - ${h}`).join('\n');
      return `### ${job.role} — ${job.company} (${job.period}, ${job.location})\n${bullets}`;
    })
    .join('\n\n');
  sections.push(`## Work Experience (6+ Years)\n\n${expLines}`);

  // 5. Skills & Tech Stack
  const skillLines = skillGroups
    .map((g) => {
      const items = g.skills.map((s) => `${s.name} (${s.level})`).join(', ');
      return `- **${g.category}**: ${items} — ${g.description}`;
    })
    .join('\n');
  sections.push(`## Skills & Tech Stack\n\n${skillLines}`);

  // 6. Outdoors / Trail Log
  const trailLines = trails
    .map((t) => {
      const specs = [t.elevation, t.distance, t.date, t.location].filter(Boolean).join(' · ');
      return `- **${t.name}** (${specs}) — /outdoors/${t.id}`;
    })
    .join('\n');
  sections.push(`## Outdoors & Trail Log (${trails.length} Summits)\n\n${trailLines}`);

  // 7. Full About Story
  sections.push(`## Full About Story\n\n${aboutMd.trim()}`);

  // 8. Detailed Project Case Studies
  const projectDetails = PROJECTS.map((p) => {
    const md = getProjectMarkdown(p.slug);
    return md ? `### ${p.title} — Case Study (/projects/${p.slug})\n\n${md}` : '';
  })
    .filter(Boolean)
    .join('\n\n---\n\n');
  if (projectDetails) {
    sections.push(`## Project Case Studies\n\n${projectDetails}`);
  }

  const body = `${sections.join('\n\n---\n\n')}\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300'
    }
  });
};
