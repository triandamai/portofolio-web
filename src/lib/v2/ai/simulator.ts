import { PROJECTS } from '$lib/content/index';
import { trails } from '$lib/content/outdoors';
import experience from '$lib/content/experience.json';
import type { AiContextData, AiResponsePayload, GenerativeBlock } from './types';

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((re) => re.test(text));
}

/**
 * Picks a contextual thinking label before the simulated response resolves.
 * Useful both for immediate UI feedback and for mirroring future tool calls.
 */
export function predictThinkingLabel(rawQuery: string): string {
  const q = rawQuery.toLowerCase();
  if (matchesAny(q, [/\b(shipyard|nomi|cekmotor|uniflor|arta|tudu|project|work|porto|portfolio|built|shipped)\b/])) {
    return 'Inspecting shipped projects…';
  }
  if (matchesAny(q, [/\b(blog|post|article|writing|write|rusty|read)\b/])) {
    return 'Searching published writing…';
  }
  if (matchesAny(q, [/\b(experience|career|job|work history|mandiri|maybank|bpjs|prudential|bluhabit|cexup|company|bank)\b/])) {
    return 'Loading career timeline…';
  }
  if (matchesAny(q, [/\b(skill|stack|tech|kotlin|rust|svelte|android|compose|backend|frontend|language|tool)\b/])) {
    return 'Mapping tech stack & proficiency…';
  }
  if (matchesAny(q, [/\b(hik|mountain|trail|outdoor|slamet|prau|sindoro|sumbing|gede|summit|gunung)\b/])) {
    return 'Opening outdoors.log…';
  }
  if (matchesAny(q, [/\b(contact|email|hire|resume|résumé|cv|linkedin|github|reach)\b/])) {
    return 'Preparing contact & résumé links…';
  }
  if (matchesAny(q, [/\b(who|about|profile|bio|trian|born|kalimantan|jakarta|background)\b/])) {
    return 'Gathering profile overview…';
  }
  return 'Composing portfolio view…';
}

/**
 * Simulated AI response engine.
 * Replace this function's internals with a `fetch('/api/ai/chat', ...)` call
 * once the real LLM backend is connected — the UI consumes the exact same schema.
 */
export function buildSimulatedResponse(rawQuery: string, context: AiContextData): AiResponsePayload {
  const q = rawQuery.trim().toLowerCase();

  // 1. Specific project spotlight
  const matchedProject = PROJECTS.find((p) => {
    const slugMatch = q.includes(p.slug.toLowerCase());
    const titleMatch = q.includes(p.title.toLowerCase().replace(/\..*$/, ''));
    return slugMatch || titleMatch;
  });

  if (matchedProject && !matchesAny(q, [/\ball projects\b/, /\bshow projects\b/, /\bfeatured projects\b/])) {
    return {
      thinkingLabel: `Inspecting ${matchedProject.title}…`,
      text: `Here's a closer look at **${matchedProject.title}** (${matchedProject.year}) — ${matchedProject.description}`,
      blocks: [{ type: 'project-detail', slug: matchedProject.slug }],
      suggestions: [
        'Show all featured projects',
        'What tech stack does Trian use?',
        'How can I contact Trian?'
      ]
    };
  }

  // 2. Specific trail spotlight
  const matchedTrail = trails.find(
    (t) => q.includes(t.id.replace('gunung-', '')) || q.includes(t.name.toLowerCase())
  );
  if (matchedTrail) {
    return {
      thinkingLabel: `Reading ${matchedTrail.name} trail log…`,
      text: `From **outdoors.log** — here's Trian's climb of **${matchedTrail.name}** (${matchedTrail.elevation ?? ''} in ${matchedTrail.location}).`,
      blocks: [{ type: 'outdoors', trailId: matchedTrail.id }],
      suggestions: ['Show all mountain hikes', 'Who is Trian Damai?', 'Show featured projects']
    };
  }

  // 3. Contact / Hire / Résumé
  if (matchesAny(q, [/\b(contact|email|hire|resume|résumé|cv|linkedin|github|reach|available|open to)\b/])) {
    return {
      thinkingLabel: 'Preparing contact & résumé links…',
      text: "Trian is based in Jakarta and open to roles where craft and real-world impact matter. Here are direct ways to reach him or grab his latest résumé:",
      blocks: [{ type: 'contact', includeResume: true }],
      suggestions: ['Walk me through your work experience', 'Show featured projects', 'What technologies do you use daily?']
    };
  }

  // 4. Blog / Writing
  if (matchesAny(q, [/\b(blog|post|posts|article|articles|writing|write|rusty|read|essay)\b/])) {
    const count = context.posts.length;
    return {
      thinkingLabel: 'Searching published writing…',
      text:
        count > 0
          ? `Trian writes down things he figured out the hard way — from APK modding and Java to learning Rust. Here ${count === 1 ? 'is the latest post' : `are ${count} published posts`}:`
          : 'No published blog posts are loaded right now, but you can browse the writing section directly.',
      blocks: [{ type: 'blog', limit: 6 }],
      suggestions: ['Tell me about Rust & systems skills', 'Tell me about Nomi', 'Who is Trian Damai?']
    };
  }

  // 5. Projects / Portfolio work
  if (matchesAny(q, [/\b(project|projects|work|porto|portfolio|built|shipped|app|apps|saas|paas|showcase)\b/])) {
    const wantsMobile = matchesAny(q, [/\b(android|mobile|kotlin|compose)\b/]);
    const wantsWeb = matchesAny(q, [/\b(web|saas|paas|svelte|next|nuxt|rust)\b/]);
    const wantsAll = matchesAny(q, [/\b(all|every|list|complete)\b/]);
    const filter: 'all' | 'featured' | 'mobile' | 'web' = wantsMobile
      ? 'mobile'
      : wantsWeb
        ? 'web'
        : wantsAll
          ? 'all'
          : 'featured';

    const textByFilter: Record<typeof filter, string> = {
      featured:
        "Here are Trian's featured builds — spanning a self-hosted PaaS (Shipyard), an AI agent orchestrator in Rust (Nomi), a motorcycle appraisal SaaS (cekmotor.id), and a full university rebuild (uniflor.ac.id).",
      mobile:
        'Here are Trian’s mobile projects built with Kotlin, Jetpack Compose, and Compose Multiplatform.',
      web: 'Here are Trian’s web & backend platforms built with SvelteKit, Next.js, Nuxt, Go, and Rust.',
      all: `Here are all ${PROJECTS.length} shipped projects in the portfolio. You can filter by platform or open any project for full details.`
    };

    return {
      thinkingLabel: 'Inspecting shipped projects…',
      text: textByFilter[filter],
      blocks: [{ type: 'projects', filter }],
      suggestions: ['Tell me more about Shipyard', 'Tell me more about Nomi', 'Walk me through your work experience']
    };
  }

  // 6. Career / Experience
  if (matchesAny(q, [/\b(experience|career|job|jobs|history|mandiri|maybank|bpjs|prudential|bluhabit|cexup|puskomedia|bank|regulated|years)\b/])) {
    const matchedCompany = experience.find((e) => q.includes(e.company.toLowerCase().split(' ')[0]));
    return {
      thinkingLabel: 'Loading career timeline…',
      text: matchedCompany
        ? `Here's Trian's role at **${matchedCompany.company}** (${matchedCompany.period}), along with his broader career timeline across banking, insurance, and social security.`
        : 'Six+ years shipping production software — mostly in regulated banking, insurance, and national social security apps where reliability is non-negotiable:',
      blocks: [{ type: 'experience', company: matchedCompany?.company }],
      suggestions: ['What technologies do you use daily?', 'Show featured projects', 'Download résumé']
    };
  }

  // 7. Skills / Tech Stack
  if (matchesAny(q, [/\b(skill|skills|stack|tech|technology|technologies|kotlin|rust|svelte|sveltekit|typescript|java|android|compose|spring|ktor|docker|postgres|backend|frontend|mobile|language)\b/])) {
    let category: string | undefined;
    if (matchesAny(q, [/\b(mobile|android|kotlin|compose)\b/])) category = 'Mobile';
    else if (matchesAny(q, [/\b(backend|spring|ktor|postgres|api|server)\b/])) category = 'Backend';
    else if (matchesAny(q, [/\b(frontend|svelte|sveltekit|react|css|typescript)\b/])) category = 'Frontend';
    else if (matchesAny(q, [/\b(rust|docker|linux|devops|systems|nginx)\b/])) category = 'Systems & Languages';

    let level: 'all' | 'daily' | 'proficient' | 'exploring' = 'all';
    if (matchesAny(q, [/\bdaily\b/, /\bprimary\b/, /\bmain\b/])) level = 'daily';
    else if (matchesAny(q, [/\bexplor|learn/])) level = 'exploring';

    return {
      thinkingLabel: 'Mapping tech stack & proficiency…',
      text: category
        ? `Here's Trian's **${category}** stack — you can toggle proficiency levels interactively right here:`
        : "Android & Kotlin are home ground, paired with SvelteKit/TypeScript on the web, Ktor/Spring Boot/PostgreSQL on the backend, and Rust for systems work. Filter by level below:",
      blocks: [{ type: 'skills', category, level }],
      suggestions: ['Show featured projects', 'Show your latest blog posts', 'Walk me through your work experience']
    };
  }

  // 8. Outdoors / Hiking
  if (matchesAny(q, [/\b(hik|hiking|mountain|mountains|trail|trails|outdoor|outdoors|hobby|hobbies|off-screen|summit|gunung|nature)\b/])) {
    return {
      thinkingLabel: 'Opening outdoors.log…',
      text: 'When the screen gets too bright, Trian heads for volcanoes across Java. Here are entries from **outdoors.log**:',
      blocks: [{ type: 'outdoors' }],
      suggestions: ['Tell me about Gunung Slamet', 'Who is Trian Damai?', 'Show featured projects']
    };
  }

  // 9. Profile / About / Who is Trian
  if (matchesAny(q, [/\b(who|about|profile|bio|trian|born|kalimantan|borneo|jakarta|background|yourself|intro|introduce|now|doing)\b/])) {
    const blocks: GenerativeBlock[] = [{ type: 'profile', highlight: 'bio' }, { type: 'stats' }];
    return {
      thinkingLabel: 'Gathering profile overview…',
      text: "Trian Damai is a software engineer originally from East Kalimantan, now based in Jakarta — building Android banking apps by day and shipping web products & self-hosted tools on the side.",
      blocks,
      suggestions: ['Show featured projects', 'Walk me through your work experience', 'What do you do off-screen?']
    };
  }

  // 10. Friendly general overview / fallback
  return {
    thinkingLabel: 'Composing portfolio view…',
    text: `I'm running in **simulated AI mode** right now (ready to connect to a live LLM soon). I can generate interactive views for Trian's profile, shipped projects, career timeline, tech stack, blog writing, trail logs, or contact & résumé — here's a quick snapshot to start:`,
    blocks: [{ type: 'stats' }, { type: 'profile', highlight: 'now' }],
    suggestions: [
      'Show me your featured projects',
      'Walk me through your work experience',
      'What technologies do you use daily?',
      'Show your latest blog posts'
    ]
  };
}

/**
 * Simulates network + reasoning latency with a short delay so the generative UI
 * feels responsive and alive before swapping in a real streaming AI backend.
 */
export async function simulateAiResponse(
  query: string,
  context: AiContextData
): Promise<AiResponsePayload> {
  const delayMs = 480 + Math.floor(Math.random() * 320);
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  return buildSimulatedResponse(query, context);
}
