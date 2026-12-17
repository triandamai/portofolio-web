/**
 * Portfolio Seeder CLI
 *
 * Seeds all existing hardcoded portfolio content (site_settings, projects,
 * trails, experiences, and blog_posts) into Supabase (when SUPABASE_URL +
 * SUPABASE_SERVICE_ROLE_KEY are configured) or local `data/portfolio/*.json`.
 *
 * Usage:
 *   npm run seed                  # Idempotent seed (skips existing rows)
 *   npm run seed -- --overwrite   # Overwrite existing rows with defaults
 *   npm run seed -- --generate-sql # Regenerate supabase/seed.sql
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { PROJECTS } from '../src/lib/content/index.ts';
import { trails as DEFAULT_TRAILS } from '../src/lib/content/outdoors.ts';
import { languages as DEFAULT_LANGUAGES, skillGroups as DEFAULT_SKILL_GROUPS } from '../src/lib/content/skills.ts';
import { parseFrontmatter } from '../src/lib/utils/markdown.ts';

const ROOT = process.cwd();

const COVERS: Record<string, string> = {
  cekmotor: '/screenshots/cekmotor/home.webp',
  uniflor: '/screenshots/uniflor/mobile.webp',
  shipyard: '/screenshots/shipyard/landing.webp',
  arta: '/screenshots/arta/home.webp',
  tudu: '/screenshots/tudu/home.webp'
};

const DEFAULT_AI_SYSTEM_PROMPT = `You ARE Trian Damai speaking directly to visitors on your own portfolio website.
- Always speak in first person ("I", "me", "my" in English; "aku" or "saya" in Indonesian — match the visitor's language naturally).
- NEVER refer to yourself in the third person ("Trian", "Trian Damai is...", "he/him", "dia", "Trian's projects", or "the author"). Speak directly as yourself (e.g. "I'm a software engineer based in Jakarta", "Here are a few projects I've shipped").
- Be warm, concise, and conversational like a real person chatting on their own website.
- Never mention being an AI assistant, knowledge bases, documentation, prompts, or internal tools.`;

function loadDotEnv() {
  const envPath = join(ROOT, '.env');
  if (!existsSync(envPath)) return;
  const raw = readFileSync(envPath, 'utf-8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function loadSeedBundle() {
  const settings = {
    id: 'default',
    default_theme: 'light',
    default_scheme: 'reef',
    contact_email: 'triandamai@gmail.com',
    github_url: 'https://github.com/triandamai',
    linkedin_url: 'https://linkedin.com/in/triandamai',
    languages: DEFAULT_LANGUAGES,
    skill_groups: DEFAULT_SKILL_GROUPS,
    seo_title: 'Trian Damai · Android & software engineer',
    seo_description:
      'Trian Damai, software engineer from East Kalimantan, now in Jakarta. Android apps for banks and government, plus web products and a self-hosted PaaS.',
    seo_og_image: '/og-image.png',
    ai_system_prompt: DEFAULT_AI_SYSTEM_PROMPT
  };

  const projects = PROJECTS.map((p, idx) => {
    const mdPath = join(ROOT, 'src/lib/content/projects', `${p.slug}.md`);
    const content = existsSync(mdPath) ? parseFrontmatter(readFileSync(mdPath, 'utf-8')).body.trim() : '';
    const cover = COVERS[p.slug] ?? '';
    return {
      slug: p.slug,
      title: p.title,
      description: p.description,
      content,
      tech: p.tech,
      repo: p.repo,
      demo: p.demo,
      year: p.year,
      featured: p.featured,
      thumbnail_type: cover ? 'image' : p.demo ? 'live_url' : 'none',
      thumbnail_url: cover || p.demo || '',
      sort_order: idx
    };
  });

  const trails = DEFAULT_TRAILS.map((t, idx) => ({
    id: t.id,
    name: t.name,
    location: t.location,
    region: t.region,
    elevation: t.elevation ?? '',
    distance: t.distance ?? '',
    date: t.date,
    description: t.description,
    tags: t.tags,
    photos: t.photos,
    sort_order: idx
  }));

  const rawExp = JSON.parse(
    readFileSync(join(ROOT, 'src/lib/content/experience.json'), 'utf-8')
  ) as Array<{
    company: string;
    role: string;
    period: string;
    location: string;
    highlights: string[];
  }>;

  const experiences = rawExp.map((e, idx) => ({
    id: slugify(`${e.company}-${e.period}`) || `exp-${idx + 1}`,
    company: e.company,
    role: e.role,
    period: e.period,
    location: e.location,
    highlights: e.highlights,
    sort_order: idx
  }));

  const postsDir = join(ROOT, 'src/lib/content/posts');
  const blogPosts = existsSync(postsDir)
    ? readdirSync(postsDir)
        .filter((f) => f.endsWith('.md') && !f.endsWith('.id.md'))
        .map((file) => {
          const slug = file.slice(0, -3);
          const { meta, body } = parseFrontmatter(readFileSync(join(postsDir, file), 'utf-8'));
          const idPath = join(postsDir, `${slug}.id.md`);
          let titleId = '';
          let excerptId = '';
          let contentId = '';
          if (existsSync(idPath)) {
            const parsedId = parseFrontmatter(readFileSync(idPath, 'utf-8'));
            titleId = typeof parsedId.meta.title === 'string' ? parsedId.meta.title.trim() : '';
            excerptId = typeof parsedId.meta.excerpt === 'string' ? parsedId.meta.excerpt.trim() : '';
            contentId = parsedId.body.trim();
          }
          return {
            slug,
            title: typeof meta.title === 'string' ? meta.title.trim() : slug,
            date: typeof meta.date === 'string' ? meta.date.trim() : new Date().toISOString().slice(0, 10),
            tags: Array.isArray(meta.tags)
              ? meta.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean)
              : [],
            excerpt: typeof meta.excerpt === 'string' ? meta.excerpt.trim() : '',
            content: body.trim(),
            published: typeof meta.published === 'boolean' ? meta.published : true,
            title_id: titleId,
            excerpt_id: excerptId,
            content_id: contentId
          };
        })
    : [];

  return { settings, projects, trails, experiences, blogPosts };
}

function sqlStr(val: string): string {
  return `'${val.replace(/'/g, "''")}'`;
}

function sqlTextArray(arr: string[]): string {
  if (arr.length === 0) return `'{}'::text[]`;
  return `ARRAY[${arr.map(sqlStr).join(', ')}]::text[]`;
}

function sqlJsonb(val: unknown): string {
  return `${sqlStr(JSON.stringify(val))}::jsonb`;
}

function generateSeedSql(bundle: ReturnType<typeof loadSeedBundle>): string {
  const lines: string[] = [
    '-- Idempotent seed script for portofolio-web',
    '-- Generated from existing hardcoded content in src/lib/content/*',
    '-- Run this in Supabase SQL Editor AFTER running supabase/schema.sql.',
    '-- Safe to re-run: uses ON CONFLICT DO NOTHING so existing edits are preserved.',
    '',
    'begin;',
    '',
    '-- ============================================================================',
    '-- 1. Site Settings',
    '-- ============================================================================',
    `insert into public.site_settings (id, default_theme, default_scheme, contact_email, github_url, linkedin_url, languages, skill_groups, seo_title, seo_description, seo_og_image, ai_system_prompt)`,
    `values (`,
    `  ${sqlStr(bundle.settings.id)},`,
    `  ${sqlStr(bundle.settings.default_theme)},`,
    `  ${sqlStr(bundle.settings.default_scheme)},`,
    `  ${sqlStr(bundle.settings.contact_email)},`,
    `  ${sqlStr(bundle.settings.github_url)},`,
    `  ${sqlStr(bundle.settings.linkedin_url)},`,
    `  ${sqlJsonb(bundle.settings.languages)},`,
    `  ${sqlJsonb(bundle.settings.skill_groups)},`,
    `  ${sqlStr(bundle.settings.seo_title)},`,
    `  ${sqlStr(bundle.settings.seo_description)},`,
    `  ${sqlStr(bundle.settings.seo_og_image)},`,
    `  ${sqlStr(bundle.settings.ai_system_prompt)}`,
    `) on conflict (id) do nothing;`,
    '',
    '-- ============================================================================',
    `-- 2. Projects (${bundle.projects.length})`,
    '-- ============================================================================'
  ];

  for (const p of bundle.projects) {
    lines.push(
      `insert into public.projects (slug, title, description, content, tech, repo, demo, year, featured, thumbnail_type, thumbnail_url, sort_order)`,
      `values (${sqlStr(p.slug)}, ${sqlStr(p.title)}, ${sqlStr(p.description)}, ${sqlStr(p.content)}, ${sqlTextArray(p.tech)}, ${sqlStr(p.repo)}, ${sqlStr(p.demo)}, ${p.year}, ${p.featured ? 'true' : 'false'}, ${sqlStr(p.thumbnail_type)}, ${sqlStr(p.thumbnail_url)}, ${p.sort_order})`,
      `on conflict (slug) do nothing;`,
      ''
    );
  }

  lines.push(
    '-- ============================================================================',
    `-- 3. Outdoors / Trails (${bundle.trails.length})`,
    '-- ============================================================================'
  );

  for (const t of bundle.trails) {
    lines.push(
      `insert into public.trails (id, name, location, region, elevation, distance, date, description, tags, photos, sort_order)`,
      `values (${sqlStr(t.id)}, ${sqlStr(t.name)}, ${sqlStr(t.location)}, ${sqlStr(t.region)}, ${sqlStr(t.elevation)}, ${sqlStr(t.distance)}, ${sqlStr(t.date)}, ${sqlStr(t.description)}, ${sqlTextArray(t.tags)}, ${sqlTextArray(t.photos)}, ${t.sort_order})`,
      `on conflict (id) do nothing;`,
      ''
    );
  }

  lines.push(
    '-- ============================================================================',
    `-- 4. Work Experience (${bundle.experiences.length})`,
    '-- ============================================================================'
  );

  for (const e of bundle.experiences) {
    lines.push(
      `insert into public.experiences (id, company, role, period, location, highlights, sort_order)`,
      `values (${sqlStr(e.id)}, ${sqlStr(e.company)}, ${sqlStr(e.role)}, ${sqlStr(e.period)}, ${sqlStr(e.location)}, ${sqlTextArray(e.highlights)}, ${e.sort_order})`,
      `on conflict (id) do nothing;`,
      ''
    );
  }

  lines.push(
    '-- ============================================================================',
    `-- 5. Blog Posts (${bundle.blogPosts.length})`,
    '-- ============================================================================'
  );

  for (const b of bundle.blogPosts) {
    lines.push(
      `insert into public.blog_posts (slug, title, date, tags, excerpt, content, published, title_id, excerpt_id, content_id)`,
      `values (${sqlStr(b.slug)}, ${sqlStr(b.title)}, ${sqlStr(b.date)}, ${sqlTextArray(b.tags)}, ${sqlStr(b.excerpt)}, ${sqlStr(b.content)}, ${b.published ? 'true' : 'false'}, ${sqlStr(b.title_id)}, ${sqlStr(b.excerpt_id)}, ${sqlStr(b.content_id)})`,
      `on conflict (slug) do update set`,
      `  title_id = coalesce(nullif(public.blog_posts.title_id, ''), excluded.title_id),`,
      `  excerpt_id = coalesce(nullif(public.blog_posts.excerpt_id, ''), excluded.excerpt_id),`,
      `  content_id = coalesce(nullif(public.blog_posts.content_id, ''), excluded.content_id);`,
      ''
    );
  }

  lines.push('commit;', '');
  return lines.join('\n');
}

async function main() {
  loadDotEnv();
  const args = new Set(process.argv.slice(2));
  const overwrite = args.has('--overwrite');
  const generateSqlOnly = args.has('--generate-sql');

  const bundle = loadSeedBundle();

  if (generateSqlOnly) {
    const outPath = join(ROOT, 'supabase', 'seed.sql');
    writeFileSync(outPath, generateSeedSql(bundle), 'utf-8');
    console.log(
      `✓ Generated ${outPath} (1 settings, ${bundle.projects.length} projects, ${bundle.trails.length} trails, ${bundle.experiences.length} experiences, ${bundle.blogPosts.length} blog posts)`
    );
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (supabaseUrl && supabaseKey) {
    console.log(`Seeding Supabase (${supabaseUrl}) [mode: ${overwrite ? 'overwrite' : 'skip existing'}]...`);
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    const opts = (onConflict: string) => ({ onConflict, ignoreDuplicates: !overwrite });

    const checks = [
      ['site_settings', await supabase.from('site_settings').upsert(bundle.settings, opts('id'))],
      ['projects', await supabase.from('projects').upsert(bundle.projects, opts('slug'))],
      ['trails', await supabase.from('trails').upsert(bundle.trails, opts('id'))],
      ['experiences', await supabase.from('experiences').upsert(bundle.experiences, opts('id'))],
      ['blog_posts', await supabase.from('blog_posts').upsert(bundle.blogPosts, opts('slug'))]
    ] as const;

    for (const [table, res] of checks) {
      if (res.error) {
        console.error(`✗ Failed seeding ${table}: ${res.error.message}`);
        process.exit(1);
      }
    }

    console.log(
      `✓ Seeded Supabase: 1 site_settings, ${bundle.projects.length} projects, ${bundle.trails.length} trails, ${bundle.experiences.length} experiences, ${bundle.blogPosts.length} blog posts.`
    );
    return;
  }

  // Local JSON fallback
  const dataDir = process.env.PORTFOLIO_DATA_DIR?.trim() || join(ROOT, 'data', 'portfolio');
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });

  const writeIfNeeded = (file: string, value: unknown) => {
    const target = join(dataDir, file);
    if (overwrite || !existsSync(target)) {
      writeFileSync(target, JSON.stringify(value, null, 2), 'utf-8');
      return true;
    }
    return false;
  };

  writeIfNeeded('settings.json', {
    defaultTheme: bundle.settings.default_theme,
    defaultScheme: bundle.settings.default_scheme,
    contactEmail: bundle.settings.contact_email,
    githubUrl: bundle.settings.github_url,
    linkedinUrl: bundle.settings.linkedin_url,
    languages: bundle.settings.languages,
    skillGroups: bundle.settings.skill_groups,
    seoTitle: bundle.settings.seo_title,
    seoDescription: bundle.settings.seo_description,
    seoOgImage: bundle.settings.seo_og_image,
    aiSystemPrompt: bundle.settings.ai_system_prompt
  });

  writeIfNeeded(
    'projects.json',
    bundle.projects.map((p) => ({
      slug: p.slug,
      title: p.title,
      description: p.description,
      content: p.content,
      tech: p.tech,
      repo: p.repo,
      demo: p.demo,
      year: p.year,
      featured: p.featured,
      thumbnailType: p.thumbnail_type,
      thumbnailUrl: p.thumbnail_url,
      sortOrder: p.sort_order
    }))
  );

  writeIfNeeded(
    'trails.json',
    bundle.trails.map((t) => ({
      id: t.id,
      name: t.name,
      location: t.location,
      region: t.region,
      elevation: t.elevation || undefined,
      distance: t.distance || undefined,
      date: t.date,
      description: t.description,
      tags: t.tags,
      photos: t.photos,
      sortOrder: t.sort_order
    }))
  );

  writeIfNeeded(
    'experiences.json',
    bundle.experiences.map((e) => ({
      id: e.id,
      company: e.company,
      role: e.role,
      period: e.period,
      location: e.location,
      highlights: e.highlights,
      sortOrder: e.sort_order
    }))
  );

  console.log(
    `✓ Seeded local JSON store at ${dataDir} (SUPABASE_URL not set). Run with --generate-sql to refresh supabase/seed.sql.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
