import type { RequestHandler } from './$types';
import { EMAIL, RESUMES } from '$lib/v2/content';

export const GET: RequestHandler = async () => {
  const primaryResume = RESUMES[0]?.href ?? '/resume/Trian_Damai_Resume_Software_Engineer.pdf';

  const body = `# Trian Damai Portfolio — UI Component Catalog

Return \`ui\` as a JSON array of component objects with shape \`{ "type": string, "props": object }\` (or \`{ "blocks": [...] }\`).
Only use the allowlisted component types below. Keep \`answer\` concise and conversational in the visitor's language; use UI blocks to display structured portfolio content.

## URL & Icon Rules
- Only use relative site paths (e.g. \`/about\`, \`/projects/shipyard\`, \`/blog/lets-get-rusty\`, \`/outdoors\`, \`/contact\`, \`${primaryResume}\`), \`https://\`, or \`mailto:\` URLs.
- Optional \`icon\` fields use lowercase Material Symbols Rounded names (e.g. \`person\`, \`description\`, \`account_balance\`, \`bolt\`, \`landscape\`, \`code\`, \`mail\`, \`work_history\`).

## Components

### 1. \`HeroIntro\`
Rich profile hero card with a gradient banner, spinning monogram badge, bio, CTA buttons, and an optional 3-tile highlights strip underneath. Use for introductions, "who is Trian?", "about", or overview answers.

Props:
\`\`\`json
{
  "monogram": "TD",
  "eyebrow": "Software Engineer · Jakarta, ID",
  "headline": "Trian Damai",
  "bio": "Originally from a small village in East Kalimantan, Borneo — building production Android banking apps by day and shipping web products, Rust agents, and self-hosted tools on the side.",
  "badges": ["6+ yrs experience", "Android · Web · Backend"],
  "actions": [
    { "label": "Full story", "url": "/about", "icon": "person" },
    { "label": "Résumé", "url": "${primaryResume}", "icon": "description" }
  ],
  "highlights": [
    { "label": "day job", "value": "Android features at Bank Mandiri", "icon": "account_balance" },
    { "label": "building & learning", "value": "Rust, Axum, Shipyard & Nomi", "icon": "bolt" },
    { "label": "off-screen", "value": "Hiking volcanoes across Java →", "icon": "landscape", "url": "/outdoors" }
  ]
}
\`\`\`
Required: \`headline\` (string).
Optional: \`monogram\` (2–4 chars, defaults to initials), \`eyebrow\` (string), \`subtitle\` (string fallback), \`bio\` (string), \`badges\` (string[]), \`actions\` (up to 4 items of \`{ label, url, icon? }\`), \`highlights\` (up to 6 items — ideally 3 — of \`{ label, value, icon?, url? }\`).

### 2. \`ProjectCard\`
Single featured project spotlight card.
Props:
\`{ "title": string, "summary": string, "tags": string[], "liveUrl"?: string, "repoUrl"?: string }\`

### 3. \`ProjectGrid\`
Two-column grid of multiple projects.
Props:
\`{ "items": Array<{ "title": string, "summary": string, "tags": string[], "liveUrl"?: string, "repoUrl"?: string }> }\`

### 4. \`Timeline\`
Chronological career / work experience timeline.
Props:
\`{ "items": Array<{ "period": string, "role": string, "company": string, "highlights": string[] }> }\`

### 5. \`SkillGroup\`
Grouped technology/skill pills (can emit multiple \`SkillGroup\` blocks for different categories).
Props:
\`{ "category": string, "skills": string[] }\`

### 6. \`ContactCTA\`
Direct contact card with one-click email copy, mailto button, optional booking link, and contact page link.
Props:
\`{ "title": string, "description": string, "email"?: "${EMAIL}", "bookingUrl"?: string }\`

### 7. \`LinkList\`
Clickable list of internal or external links (ideal for blog posts, trail logs, or quick navigation).
Props:
\`{ "items": Array<{ "label": string, "url": string, "description"?: string }> }\`

### 8. \`FollowUpPrompts\`
Interactive follow-up suggestion buttons rendered as clickable chips. Clicking a button sends its \`prompt\` as the visitor's next message in the chat.
Optionally include this as the **last block** in \`ui\` whenever 2–4 natural follow-up questions would help the visitor explore further (match the visitor's language; don't force it on every reply when the conversation feels complete).

Props:
\`\`\`json
{
  "items": [
    { "label": "Featured projects", "prompt": "Show me Trian's featured projects" },
    { "label": "Tech stack", "prompt": "What technologies does Trian use daily?" },
    { "label": "How to reach Trian", "prompt": "How can I contact or hire Trian?" }
  ]
}
\`\`\`
Required: \`items\` (1–5 items, each \`{ "label": string, "prompt"?: string }\` or plain \`string\`; if \`prompt\` is omitted, \`label\` is sent).
Optional: \`title\` (short heading shown above the chips, usually omitted for clean inline buttons).
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300'
    }
  });
};
