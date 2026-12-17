import aboutMd from '$lib/content/about.md?raw';
import { RESUMES } from '$lib/v2/content';
import { listPosts } from '$lib/server/blog';
import { getSiteSettings, listExperiences, listProjects, listTrails } from '$lib/server/portfolio';

export async function buildKnowledgeBaseResponse(origin: string): Promise<Response> {
  const safeOrigin = origin || 'https://trian.space';
  const [settings, posts, projects, experience, trails] = await Promise.all([
    getSiteSettings({ fallbackToDefaults: true }),
    listPosts({ fallbackToDefaults: true }),
    listProjects({ fallbackToDefaults: true }),
    listExperiences({ fallbackToDefaults: true }),
    listTrails({ fallbackToDefaults: true })
  ]);

  const sections: string[] = [];

  sections.push(`# Trian Damai — Portfolio Knowledge Base

> Live portfolio knowledge base for ${safeOrigin}.
> When linking to pages on this site, prefer relative paths like \`/projects/shipyard\`, \`/blog/lets-get-rusty\`, \`/outdoors\`, \`/about\`, or \`/contact\`.

## Persona & Voice Rules (IMPORTANT)

${settings.aiSystemPrompt}`);

  // 1. Profile & Contact (live from Site Settings + current role from Experience)
  const currentJob = experience.find((e) => /present/i.test(e.period)) ?? experience[0];
  const resumeLines = RESUMES.map((r) => `- ${r.label}: ${safeOrigin}${r.href}`).join('\n');
  sections.push(`## About Me & Contact

- **Name**: Trian Damai (speak in first person: "I" / "my" in English, "aku" / "saya" in Indonesian — never refer to myself in third person as "Trian")
- **Role**: Software Engineer (Android · Web · Backend)
- **Location**: Jakarta, Indonesia (originally from East Kalimantan, Borneo)
- **Day job**: ${currentJob ? `${currentJob.role} at ${currentJob.company}` : 'Software Engineer'}
- **Learning & side focus**: Rust (Axum), self-hosted infrastructure (Shipyard), AI agent orchestration (Nomi)
- **Off-screen**: Hiking volcanoes across Java (/outdoors)
- **Email**: ${settings.contactEmail}
- **GitHub**: ${settings.githubUrl}
- **LinkedIn**: ${settings.linkedinUrl}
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
  sections.push(
    `## Latest Writing & Blog Posts (${posts.length} published)\n\nAll blog posts are listed at \`/blog\`:\n\n${blogLines}`
  );

  // 3. Shipped Projects Overview (live from Projects manager)
  const projectSummaryLines = projects
    .map((p) => {
      const links = [
        `Portfolio: /projects/${p.slug}`,
        p.demo ? `Live: ${p.demo}` : null,
        p.repo ? `Repo: ${p.repo}` : null
      ]
        .filter(Boolean)
        .join(' · ');
      return `- **${p.title}** (${p.year}${p.featured ? ', Featured' : ''}): ${p.description} Stack: ${p.tech.join(', ')}. ${links}`;
    })
    .join('\n');
  sections.push(`## Shipped Projects (${projects.length})\n\n${projectSummaryLines}`);

  // 4. Work Experience (live from Experience manager)
  const expLines = experience
    .map((job) => {
      const bullets = job.highlights.map((h) => `  - ${h}`).join('\n');
      return `### ${job.role} — ${job.company} (${job.period}, ${job.location})\n${bullets}`;
    })
    .join('\n\n');
  sections.push(`## Work Experience\n\n${expLines}`);

  // 5. System & Languages (live from Site Settings)
  if (settings.languages.length > 0) {
    const langLines = settings.languages
      .map((l) => `- **${l.name}**${l.note ? `: ${l.note}` : ''}`)
      .join('\n');
    sections.push(`## System & Languages\n\n${langLines}`);
  }

  // 6. Skills & Tech Stack (live from Site Settings)
  const skillLines = settings.skillGroups
    .map((g) => {
      const items = g.skills.map((s) => `${s.name} (${s.level})`).join(', ');
      return `- **${g.category}**: ${items}${g.description ? ` — ${g.description}` : ''}`;
    })
    .join('\n');
  sections.push(`## Skills & Tech Stack\n\n${skillLines}`);

  // 7. Outdoors / Trail Log (live from Outdoors manager)
  const trailLines = trails
    .map((t) => {
      const specs = [t.elevation, t.distance, t.date, t.location].filter(Boolean).join(' · ');
      return `- **${t.name}** (${specs}) — /outdoors/${t.id}`;
    })
    .join('\n');
  sections.push(`## Outdoors & Trail Log (${trails.length} Trips)\n\n${trailLines}`);

  // 8. Full About Story
  sections.push(`## Full About Story\n\n${aboutMd.trim()}`);

  // 9. Detailed Project Case Studies
  const projectDetails = projects
    .map((p) => (p.content ? `### ${p.title} — Case Study (/projects/${p.slug})\n\n${p.content}` : ''))
    .filter(Boolean)
    .join('\n\n---\n\n');
  if (projectDetails) {
    sections.push(`## Project Case Studies\n\n${projectDetails}`);
  }

  const body = `${sections.join('\n\n---\n\n')}\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache, must-revalidate'
    }
  });
}
