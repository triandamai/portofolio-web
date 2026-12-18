import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from '$env/dynamic/private';
import { PROJECTS } from '$lib/content/index';
import { trails as DEFAULT_TRAILS } from '$lib/content/outdoors';
import { languages as DEFAULT_LANGUAGES, skillGroups as DEFAULT_SKILL_GROUPS, type SkillLevel } from '$lib/content/skills';
import defaultExperienceJson from '$lib/content/experience.json';
import { COVERS, EMAIL, GITHUB, LINKEDIN } from '$lib/v2/content';
import { DEFAULT_SCHEME, SCHEMES, type SchemeId } from '$lib/v2/stores/appearance.svelte';
import { parseFrontmatter } from '$lib/utils/markdown';
import { getSupabaseClient } from '$lib/server/supabase';
import type {
  DefaultThemeMode,
  LanguageItem,
  ManagedExperience,
  ManagedProject,
  ManagedTrail,
  SiteSettings,
  ThumbnailType
} from '$lib/content/portfolio-types';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i;
const MAX_DATA_IMAGE_CHARS = 750_000; // ~550 KB decoded
const WORKERS_WRITE_ERROR =
  'Local filesystem writes are unavailable on Cloudflare Workers. Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY secrets.';

const projectMarkdownModules = import.meta.glob<string>('$lib/content/projects/*.md', {
  eager: true,
  query: '?raw',
  import: 'default'
});

const blogMarkdownModules = import.meta.glob<string>('$lib/content/posts/*.md', {
  eager: true,
  query: '?raw',
  import: 'default'
});

export interface SeedBlogPost {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  excerpt: string;
  content: string;
  published: boolean;
  titleId: string;
  excerptId: string;
  contentId: string;
}

export function getDefaultBlogPosts(): SeedBlogPost[] {
  const idEntries = new Map<string, { titleId: string; excerptId: string; contentId: string }>();
  for (const [path, raw] of Object.entries(blogMarkdownModules)) {
    const idMatch = path.match(/\/([^/]+)\.id\.md$/);
    if (!idMatch) continue;
    const { meta, body } = parseFrontmatter(raw);
    idEntries.set(idMatch[1], {
      titleId: typeof meta.title === 'string' ? meta.title.trim() : '',
      excerptId: typeof meta.excerpt === 'string' ? meta.excerpt.trim() : '',
      contentId: body.trim()
    });
  }

  return Object.entries(blogMarkdownModules)
    .map(([path, raw]) => {
      if (path.endsWith('.id.md')) return null;
      const match = path.match(/\/([^/]+)\.md$/);
      const slug = match ? match[1] : '';
      if (!slug || !isValidSlug(slug)) return null;
      const { meta, body } = parseFrontmatter(raw);
      const idData = idEntries.get(slug);
      return {
        slug,
        title: typeof meta.title === 'string' && meta.title.trim() ? meta.title.trim() : slug,
        date: typeof meta.date === 'string' && meta.date.trim() ? meta.date.trim() : new Date().toISOString().slice(0, 10),
        tags: Array.isArray(meta.tags) ? meta.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean) : [],
        excerpt: typeof meta.excerpt === 'string' ? meta.excerpt.trim() : '',
        content: body.trim(),
        published: typeof meta.published === 'boolean' ? meta.published : true,
        titleId: idData?.titleId ?? '',
        excerptId: idData?.excerptId ?? '',
        contentId: idData?.contentId ?? ''
      };
    })
    .filter((x): x is SeedBlogPost => x !== null);
}

function getDefaultProjectBody(slug: string): string {
  const entry = Object.entries(projectMarkdownModules).find(([path]) => path.endsWith(`/${slug}.md`));
  if (!entry) return '';
  return parseFrontmatter(entry[1]).body.trim();
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug) && slug.length <= 120;
}

export function sanitizeWebUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed;
  } catch {
    return '';
  }
  return '';
}

export function sanitizeThumbnailUrl(raw: string, type: ThumbnailType): string {
  const trimmed = raw.trim();
  if (!trimmed || type === 'none') return '';
  if (type === 'image' && DATA_IMAGE_RE.test(trimmed)) {
    if (trimmed.length > MAX_DATA_IMAGE_CHARS) {
      throw new Error('Uploaded thumbnail image is too large (max ~500 KB after compression).');
    }
    return trimmed;
  }
  const clean = sanitizeWebUrl(trimmed);
  if (!clean) {
    throw new Error('Thumbnail URL must start with https://, http://, or /');
  }
  return clean;
}

function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
}

function getDataDir(): string {
  return env.PORTFOLIO_DATA_DIR?.trim() || join(process.cwd(), 'data', 'portfolio');
}

function readLocalJson<T>(filename: string): T | null {
  try {
    const path = join(getDataDir(), filename);
    if (!existsSync(path)) return null;
    return JSON.parse(readFileSync(path, 'utf-8')) as T;
  } catch {
    return null;
  }
}

function writeLocalJson<T>(filename: string, data: T): void {
  try {
    const dir = getDataDir();
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const target = join(dir, filename);
    const tmp = join(dir, `.${filename}.${Date.now()}.tmp`);
    writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
    renameSync(tmp, target);
  } catch {
    throw new Error(WORKERS_WRITE_ERROR);
  }
}

// ============================================================================
// Seed / Default Builders
// ============================================================================

export const DEFAULT_AI_SYSTEM_PROMPT = `You ARE Trian Damai speaking directly to visitors on your own portfolio website.
- Always speak in first person ("I", "me", "my" in English; "aku" or "saya" in Indonesian — match the visitor's language naturally).
- NEVER refer to yourself in the third person ("Trian", "Trian Damai is...", "he/him", "dia", "Trian's projects", or "the author"). Speak directly as yourself (e.g. "I'm a software engineer based in Jakarta", "Here are a few projects I've shipped").
- Be warm, concise, and conversational like a real person chatting on their own website.
- Never mention being an AI assistant, knowledge bases, documentation, prompts, or internal tools.`;

export function getDefaultSiteSettings(): SiteSettings {
  return {
    defaultTheme: 'light',
    defaultScheme: DEFAULT_SCHEME,
    contactEmail: EMAIL,
    githubUrl: GITHUB,
    linkedinUrl: LINKEDIN,
    languages: DEFAULT_LANGUAGES.map((l) => ({ ...l })),
    skillGroups: DEFAULT_SKILL_GROUPS.map((g) => ({
      ...g,
      skills: g.skills.map((s) => ({ ...s }))
    })),
    seoTitle: 'Trian Damai · Android & software engineer',
    seoDescription:
      'Trian Damai, software engineer from East Kalimantan, now in Jakarta. Android apps for banks and government, plus web products and a self-hosted PaaS.',
    seoOgImage: '/og-image.png',
    aiSystemPrompt: DEFAULT_AI_SYSTEM_PROMPT
  };
}

export function toPublicSiteSettings(settings: SiteSettings): SiteSettings {
  return {
    ...settings,
    aiSystemPrompt: ''
  };
}

export function toProjectSummary(project: ManagedProject): ManagedProject {
  return {
    ...project,
    content: ''
  };
}

export function getDefaultProjects(): ManagedProject[] {
  return PROJECTS.map((p, index) => {
    const cover = COVERS[p.slug] ?? '';
    return {
      ...p,
      content: getDefaultProjectBody(p.slug),
      thumbnailType: cover ? 'image' : 'none',
      thumbnailUrl: cover,
      sortOrder: index
    };
  });
}

export function getDefaultTrails(): ManagedTrail[] {
  return DEFAULT_TRAILS.map((t, index) => ({
    ...t,
    elevation: t.elevation ?? '',
    distance: t.distance ?? '',
    tags: [...t.tags],
    photos: [...t.photos],
    sortOrder: index
  }));
}

export function getDefaultExperiences(): ManagedExperience[] {
  return defaultExperienceJson.map((e, index) => ({
    id: slugify(`${e.company}-${e.period}`) || `exp-${index + 1}`,
    company: e.company,
    role: e.role,
    period: e.period,
    location: e.location,
    highlights: [...e.highlights],
    sortOrder: index
  }));
}

// ============================================================================
// Normalizers
// ============================================================================

function normalizeThemeMode(val: unknown): DefaultThemeMode {
  return val === 'light' || val === 'dark' || val === 'system' ? val : 'light';
}

function normalizeScheme(val: unknown): SchemeId {
  return typeof val === 'string' && SCHEMES.some((s) => s.id === val)
    ? (val as SchemeId)
    : DEFAULT_SCHEME;
}

function normalizeSkillLevel(val: unknown): SkillLevel {
  return val === 'daily' || val === 'proficient' || val === 'exploring' ? val : 'proficient';
}

function normalizeSiteSettings(raw: Partial<Record<string, unknown>> | null | undefined): SiteSettings {
  const defaults = getDefaultSiteSettings();
  if (!raw) return defaults;

  const rawLangs = Array.isArray(raw.languages) ? raw.languages : defaults.languages;
  const languages: LanguageItem[] = rawLangs
    .map((item) => {
      const o = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const name = typeof o.name === 'string' ? o.name.trim() : '';
      const note = typeof o.note === 'string' ? o.note.trim() : '';
      return name ? { name, note } : null;
    })
    .filter((x): x is LanguageItem => x !== null);

  const rawGroups = Array.isArray(raw.skillGroups ?? raw.skill_groups)
    ? ((raw.skillGroups ?? raw.skill_groups) as unknown[])
    : defaults.skillGroups;
  const skillGroups = rawGroups
    .map((group) => {
      const g = (group && typeof group === 'object' ? group : {}) as Record<string, unknown>;
      const category = typeof g.category === 'string' ? g.category.trim() : '';
      const description = typeof g.description === 'string' ? g.description.trim() : '';
      const rawSkills = Array.isArray(g.skills) ? g.skills : [];
      const skills = rawSkills
        .map((skill) => {
          const s = (skill && typeof skill === 'object' ? skill : {}) as Record<string, unknown>;
          const name = typeof s.name === 'string' ? s.name.trim() : '';
          if (!name) return null;
          return {
            name,
            level: normalizeSkillLevel(s.level),
            note: typeof s.note === 'string' ? s.note.trim() : ''
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
      if (!category) return null;
      return { category, description, skills };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const email = String(raw.contactEmail ?? raw.contact_email ?? defaults.contactEmail).trim() || defaults.contactEmail;
  const github = sanitizeWebUrl(String(raw.githubUrl ?? raw.github_url ?? defaults.githubUrl)) || defaults.githubUrl;
  const linkedin = sanitizeWebUrl(String(raw.linkedinUrl ?? raw.linkedin_url ?? defaults.linkedinUrl)) || defaults.linkedinUrl;
  const seoTitle = String(raw.seoTitle ?? raw.seo_title ?? defaults.seoTitle).trim() || defaults.seoTitle;
  const seoDescription =
    String(raw.seoDescription ?? raw.seo_description ?? defaults.seoDescription).trim() || defaults.seoDescription;
  const seoOgImage =
    sanitizeWebUrl(String(raw.seoOgImage ?? raw.seo_og_image ?? defaults.seoOgImage)) || defaults.seoOgImage;
  const aiSystemPrompt =
    String(raw.aiSystemPrompt ?? raw.ai_system_prompt ?? defaults.aiSystemPrompt).trim() || defaults.aiSystemPrompt;

  return {
    defaultTheme: normalizeThemeMode(raw.defaultTheme ?? raw.default_theme),
    defaultScheme: normalizeScheme(raw.defaultScheme ?? raw.default_scheme),
    contactEmail: email,
    githubUrl: github,
    linkedinUrl: linkedin,
    languages: languages.length > 0 ? languages : defaults.languages,
    skillGroups: skillGroups.length > 0 ? skillGroups : defaults.skillGroups,
    seoTitle,
    seoDescription,
    seoOgImage,
    aiSystemPrompt
  };
}

function rowToProject(row: Record<string, unknown>): ManagedProject {
  const thumbnailType: ThumbnailType =
    row.thumbnail_type === 'image' || row.thumbnail_type === 'live_url' || row.thumbnail_type === 'none'
      ? row.thumbnail_type
      : row.thumbnailType === 'image' || row.thumbnailType === 'live_url' || row.thumbnailType === 'none'
        ? row.thumbnailType
        : 'none';
  return {
    slug: String(row.slug ?? ''),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    content: String(row.content ?? ''),
    tech: Array.isArray(row.tech) ? row.tech.map((t) => String(t).trim()).filter(Boolean) : [],
    repo: String(row.repo ?? ''),
    demo: String(row.demo ?? ''),
    year: Number(row.year) || new Date().getFullYear(),
    featured: Boolean(row.featured),
    thumbnailType,
    thumbnailUrl: String(row.thumbnail_url ?? row.thumbnailUrl ?? ''),
    sortOrder: Number(row.sort_order ?? row.sortOrder ?? 0)
  };
}

function rowToTrail(row: Record<string, unknown>): ManagedTrail {
  return {
    id: String(row.id ?? ''),
    name: String(row.name ?? ''),
    location: String(row.location ?? ''),
    region: String(row.region ?? 'Java'),
    elevation: String(row.elevation ?? '') || undefined,
    distance: String(row.distance ?? '') || undefined,
    date: String(row.date ?? ''),
    description: String(row.description ?? ''),
    tags: Array.isArray(row.tags) ? row.tags.map((t) => String(t).trim()).filter(Boolean) : [],
    photos: Array.isArray(row.photos) ? row.photos.map((p) => String(p).trim()).filter(Boolean) : [],
    sortOrder: Number(row.sort_order ?? row.sortOrder ?? 0)
  };
}

function rowToExperience(row: Record<string, unknown>): ManagedExperience {
  return {
    id: String(row.id ?? ''),
    company: String(row.company ?? ''),
    role: String(row.role ?? ''),
    period: String(row.period ?? ''),
    location: String(row.location ?? ''),
    highlights: Array.isArray(row.highlights) ? row.highlights.map((h) => String(h).trim()).filter(Boolean) : [],
    sortOrder: Number(row.sort_order ?? row.sortOrder ?? 0)
  };
}

// ============================================================================
// 1. Site Settings API
// ============================================================================

export async function getSiteSettings(options: { fallbackToDefaults?: boolean } = {}): Promise<SiteSettings> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('*')
        .eq('id', 'default')
        .maybeSingle();

      if (error) {
        if (isMissingTableError(error) || options.fallbackToDefaults) return getDefaultSiteSettings();
        throw new Error(`Failed to load site settings: ${error.message}`);
      }
      if (!data) return getDefaultSiteSettings();
      return normalizeSiteSettings(data as Record<string, unknown>);
    } catch (err) {
      if (options.fallbackToDefaults) return getDefaultSiteSettings();
      throw err;
    }
  }

  const local = readLocalJson<Record<string, unknown>>('settings.json');
  return normalizeSiteSettings(local);
}

export async function saveSiteSettings(input: Partial<SiteSettings>): Promise<SiteSettings> {
  const current = await getSiteSettings();
  const next = normalizeSiteSettings({ ...current, ...input });

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from('site_settings').upsert(
      {
        id: 'default',
        default_theme: next.defaultTheme,
        default_scheme: next.defaultScheme,
        contact_email: next.contactEmail,
        github_url: next.githubUrl,
        linkedin_url: next.linkedinUrl,
        languages: next.languages,
        skill_groups: next.skillGroups,
        seo_title: next.seoTitle,
        seo_description: next.seoDescription,
        seo_og_image: next.seoOgImage,
        ai_system_prompt: next.aiSystemPrompt
      },
      { onConflict: 'id' }
    );
    if (error) {
      if (isMissingTableError(error)) {
        throw new Error('Table "site_settings" does not exist yet. Run supabase/schema.sql in Supabase SQL Editor.');
      }
      throw new Error(`Failed to save site settings: ${error.message}`);
    }
    return next;
  }

  writeLocalJson('settings.json', next);
  return next;
}

// ============================================================================
// 2. Projects API
// ============================================================================

export async function listProjects(options: { fallbackToDefaults?: boolean } = {}): Promise<ManagedProject[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('year', { ascending: false });

      if (error) {
        if (isMissingTableError(error) || options.fallbackToDefaults) return getDefaultProjects();
        throw new Error(`Failed to load projects: ${error.message}`);
      }

      if (!data || data.length === 0) {
        const defaults = getDefaultProjects();
        await supabase.from('projects').upsert(
          defaults.map((p) => ({
            slug: p.slug,
            title: p.title,
            description: p.description,
            content: p.content,
            tech: p.tech,
            repo: p.repo,
            demo: p.demo,
            year: p.year,
            featured: p.featured,
            thumbnail_type: p.thumbnailType,
            thumbnail_url: p.thumbnailUrl,
            sort_order: p.sortOrder
          })),
          { onConflict: 'slug', ignoreDuplicates: true }
        );
        return defaults;
      }

      return data.map((r) => rowToProject(r as Record<string, unknown>));
    } catch (err) {
      if (options.fallbackToDefaults) return getDefaultProjects();
      throw err;
    }
  }

  const local = readLocalJson<Record<string, unknown>[]>('projects.json');
  if (!local) {
    const defaults = getDefaultProjects();
    return defaults;
  }
  return local
    .map(rowToProject)
    .sort((a, b) => a.sortOrder - b.sortOrder || b.year - a.year);
}

export async function getProject(slug: string): Promise<ManagedProject | null> {
  if (!isValidSlug(slug)) return null;
  const all = await listProjects();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function setProjectFeatured(slug: string, featured: boolean): Promise<ManagedProject | null> {
  const existing = await getProject(slug);
  if (!existing) return null;
  return saveProject({
    ...existing,
    originalSlug: existing.slug,
    featured
  });
}

export interface SaveProjectInput {
  slug: string;
  originalSlug?: string;
  title: string;
  description: string;
  content: string;
  tech: string[];
  repo: string;
  demo: string;
  year: number;
  featured: boolean;
  thumbnailType: ThumbnailType;
  thumbnailUrl: string;
  sortOrder?: number;
}

export async function saveProject(input: SaveProjectInput): Promise<ManagedProject> {
  const slug = input.slug.trim().toLowerCase();
  if (!isValidSlug(slug)) {
    throw new Error('Slug must use lowercase letters, numbers, and hyphens only.');
  }
  const title = input.title.trim();
  if (!title) throw new Error('Project title is required.');

  const thumbnailType: ThumbnailType =
    input.thumbnailType === 'image' || input.thumbnailType === 'live_url' || input.thumbnailType === 'none'
      ? input.thumbnailType
      : 'none';
  const demo = sanitizeWebUrl(input.demo);
  const repo = sanitizeWebUrl(input.repo);

  const existingAll = await listProjects();
  const isRename = Boolean(input.originalSlug && input.originalSlug !== slug);
  if ((!input.originalSlug || isRename) && existingAll.some((p) => p.slug === slug)) {
    throw new Error(`A project with slug "${slug}" already exists.`);
  }

  const prev = existingAll.find((p) => p.slug === (input.originalSlug || slug));
  const incomingThumb = input.thumbnailUrl.trim();
  const rawThumb =
    thumbnailType === 'live_url'
      ? !incomingThumb || (prev?.demo && incomingThumb === prev.demo && demo && demo !== prev.demo)
        ? demo
        : incomingThumb
      : incomingThumb;
  const thumbnailUrl = sanitizeThumbnailUrl(rawThumb, thumbnailType);
  const saved: ManagedProject = {
    slug,
    title,
    description: input.description.trim(),
    content: input.content.replace(/\r\n/g, '\n').trim(),
    tech: [...new Set(input.tech.map((t) => t.trim()).filter(Boolean))],
    repo,
    demo,
    year: Number.isFinite(input.year) && input.year >= 2000 ? Math.round(input.year) : new Date().getFullYear(),
    featured: Boolean(input.featured),
    thumbnailType,
    thumbnailUrl,
    sortOrder: input.sortOrder ?? prev?.sortOrder ?? existingAll.length
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from('projects').upsert(
      {
        slug: saved.slug,
        title: saved.title,
        description: saved.description,
        content: saved.content,
        tech: saved.tech,
        repo: saved.repo,
        demo: saved.demo,
        year: saved.year,
        featured: saved.featured,
        thumbnail_type: saved.thumbnailType,
        thumbnail_url: saved.thumbnailUrl,
        sort_order: saved.sortOrder
      },
      { onConflict: 'slug' }
    );
    if (error) {
      if (isMissingTableError(error)) {
        throw new Error('Table "projects" does not exist yet. Run supabase/schema.sql in Supabase SQL Editor.');
      }
      throw new Error(`Failed to save project: ${error.message}`);
    }
    if (isRename && input.originalSlug) {
      await supabase.from('projects').delete().eq('slug', input.originalSlug);
    }
    return saved;
  }

  const next = existingAll.filter((p) => p.slug !== slug && p.slug !== input.originalSlug);
  next.push(saved);
  next.sort((a, b) => a.sortOrder - b.sortOrder || b.year - a.year);
  writeLocalJson('projects.json', next);
  return saved;
}

export async function deleteProject(slug: string): Promise<boolean> {
  if (!isValidSlug(slug)) return false;
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.from('projects').delete().eq('slug', slug).select('slug');
    if (error) throw new Error(`Failed to delete project: ${error.message}`);
    return Boolean(data && data.length > 0);
  }

  const existing = await listProjects();
  const next = existing.filter((p) => p.slug !== slug);
  if (next.length === existing.length) return false;
  writeLocalJson('projects.json', next);
  return true;
}

// ============================================================================
// 3. Outdoors / Trails API
// ============================================================================

export async function listTrails(options: { fallbackToDefaults?: boolean } = {}): Promise<ManagedTrail[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('trails')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('date', { ascending: false });

      if (error) {
        if (isMissingTableError(error) || options.fallbackToDefaults) return getDefaultTrails();
        throw new Error(`Failed to load trails: ${error.message}`);
      }

      if (!data || data.length === 0) {
        const defaults = getDefaultTrails();
        await supabase.from('trails').upsert(
          defaults.map((t) => ({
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
            sort_order: t.sortOrder
          })),
          { onConflict: 'id', ignoreDuplicates: true }
        );
        return defaults;
      }

      return data.map((r) => rowToTrail(r as Record<string, unknown>));
    } catch (err) {
      if (options.fallbackToDefaults) return getDefaultTrails();
      throw err;
    }
  }

  const local = readLocalJson<Record<string, unknown>[]>('trails.json');
  if (!local) return getDefaultTrails();
  return local.map(rowToTrail).sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getTrail(id: string): Promise<ManagedTrail | null> {
  if (!isValidSlug(id)) return null;
  const all = await listTrails();
  return all.find((t) => t.id === id) ?? null;
}

export interface SaveTrailInput {
  id: string;
  originalId?: string;
  name: string;
  location: string;
  region: string;
  elevation: string;
  distance: string;
  date: string;
  description: string;
  tags: string[];
  photos: string[];
  sortOrder?: number;
}

export async function saveTrail(input: SaveTrailInput): Promise<ManagedTrail> {
  const id = input.id.trim().toLowerCase();
  if (!isValidSlug(id)) {
    throw new Error('Trail ID must use lowercase letters, numbers, and hyphens only.');
  }
  const name = input.name.trim();
  if (!name) throw new Error('Trail name is required.');

  const existingAll = await listTrails();
  const isRename = Boolean(input.originalId && input.originalId !== id);
  if ((!input.originalId || isRename) && existingAll.some((t) => t.id === id)) {
    throw new Error(`A trail with ID "${id}" already exists.`);
  }

  const prev = existingAll.find((t) => t.id === (input.originalId || id));
  const photos = input.photos
    .map((url) => sanitizeWebUrl(url))
    .filter(Boolean);

  const saved: ManagedTrail = {
    id,
    name,
    location: input.location.trim(),
    region: input.region.trim() || 'Java',
    elevation: input.elevation.trim() || undefined,
    distance: input.distance.trim() || undefined,
    date: input.date.trim() || String(new Date().getFullYear()),
    description: input.description.trim(),
    tags: [...new Set(input.tags.map((t) => t.trim()).filter(Boolean))],
    photos,
    sortOrder: input.sortOrder ?? prev?.sortOrder ?? existingAll.length
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from('trails').upsert(
      {
        id: saved.id,
        name: saved.name,
        location: saved.location,
        region: saved.region,
        elevation: saved.elevation ?? '',
        distance: saved.distance ?? '',
        date: saved.date,
        description: saved.description,
        tags: saved.tags,
        photos: saved.photos,
        sort_order: saved.sortOrder
      },
      { onConflict: 'id' }
    );
    if (error) {
      if (isMissingTableError(error)) {
        throw new Error('Table "trails" does not exist yet. Run supabase/schema.sql in Supabase SQL Editor.');
      }
      throw new Error(`Failed to save trail: ${error.message}`);
    }
    if (isRename && input.originalId) {
      await supabase.from('trails').delete().eq('id', input.originalId);
    }
    return saved;
  }

  const next = existingAll.filter((t) => t.id !== id && t.id !== input.originalId);
  next.push(saved);
  next.sort((a, b) => a.sortOrder - b.sortOrder);
  writeLocalJson('trails.json', next);
  return saved;
}

export async function deleteTrail(id: string): Promise<boolean> {
  if (!isValidSlug(id)) return false;
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.from('trails').delete().eq('id', id).select('id');
    if (error) throw new Error(`Failed to delete trail: ${error.message}`);
    return Boolean(data && data.length > 0);
  }

  const existing = await listTrails();
  const next = existing.filter((t) => t.id !== id);
  if (next.length === existing.length) return false;
  writeLocalJson('trails.json', next);
  return true;
}

// ============================================================================
// 4. Work Experience API
// ============================================================================

export async function listExperiences(options: { fallbackToDefaults?: boolean } = {}): Promise<ManagedExperience[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('experiences')
        .select('*')
        .order('sort_order', { ascending: true });

      if (error) {
        if (isMissingTableError(error) || options.fallbackToDefaults) return getDefaultExperiences();
        throw new Error(`Failed to load experiences: ${error.message}`);
      }

      if (!data || data.length === 0) {
        const defaults = getDefaultExperiences();
        await supabase.from('experiences').upsert(
          defaults.map((e) => ({
            id: e.id,
            company: e.company,
            role: e.role,
            period: e.period,
            location: e.location,
            highlights: e.highlights,
            sort_order: e.sortOrder
          })),
          { onConflict: 'id', ignoreDuplicates: true }
        );
        return defaults;
      }

      return data.map((r) => rowToExperience(r as Record<string, unknown>));
    } catch (err) {
      if (options.fallbackToDefaults) return getDefaultExperiences();
      throw err;
    }
  }

  const local = readLocalJson<Record<string, unknown>[]>('experiences.json');
  if (!local) return getDefaultExperiences();
  return local.map(rowToExperience).sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getExperience(id: string): Promise<ManagedExperience | null> {
  if (!isValidSlug(id)) return null;
  const all = await listExperiences();
  return all.find((e) => e.id === id) ?? null;
}

export interface SaveExperienceInput {
  id?: string;
  originalId?: string;
  company: string;
  role: string;
  period: string;
  location: string;
  highlights: string[];
  sortOrder?: number;
}

export async function saveExperience(input: SaveExperienceInput): Promise<ManagedExperience> {
  const company = input.company.trim();
  const role = input.role.trim();
  if (!company) throw new Error('Company name is required.');
  if (!role) throw new Error('Role title is required.');

  const existingAll = await listExperiences();
  let id = (input.id?.trim().toLowerCase() || slugify(`${company}-${input.period}`) || `exp-${Date.now()}`);
  if (!isValidSlug(id)) {
    id = slugify(id) || `exp-${Date.now()}`;
  }

  const isRename = Boolean(input.originalId && input.originalId !== id);
  if ((!input.originalId || isRename) && existingAll.some((e) => e.id === id)) {
    id = `${id}-${Date.now().toString(36).slice(-4)}`;
  }

  const prev = existingAll.find((e) => e.id === (input.originalId || id));
  const saved: ManagedExperience = {
    id,
    company,
    role,
    period: input.period.trim(),
    location: input.location.trim(),
    highlights: input.highlights.map((h) => h.trim()).filter(Boolean),
    sortOrder: input.sortOrder ?? prev?.sortOrder ?? existingAll.length
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from('experiences').upsert(
      {
        id: saved.id,
        company: saved.company,
        role: saved.role,
        period: saved.period,
        location: saved.location,
        highlights: saved.highlights,
        sort_order: saved.sortOrder
      },
      { onConflict: 'id' }
    );
    if (error) {
      if (isMissingTableError(error)) {
        throw new Error('Table "experiences" does not exist yet. Run supabase/schema.sql in Supabase SQL Editor.');
      }
      throw new Error(`Failed to save experience: ${error.message}`);
    }
    if (isRename && input.originalId) {
      await supabase.from('experiences').delete().eq('id', input.originalId);
    }
    return saved;
  }

  const next = existingAll.filter((e) => e.id !== id && e.id !== input.originalId);
  next.push(saved);
  next.sort((a, b) => a.sortOrder - b.sortOrder);
  writeLocalJson('experiences.json', next);
  return saved;
}

export async function deleteExperience(id: string): Promise<boolean> {
  if (!isValidSlug(id)) return false;
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.from('experiences').delete().eq('id', id).select('id');
    if (error) throw new Error(`Failed to delete experience: ${error.message}`);
    return Boolean(data && data.length > 0);
  }

  const existing = await listExperiences();
  const next = existing.filter((e) => e.id !== id);
  if (next.length === existing.length) return false;
  writeLocalJson('experiences.json', next);
  return true;
}

// ============================================================================
// 5. Idempotent Portfolio Seeder (existing hardcoded data → Supabase or local)
// ============================================================================

export interface SeedSummary {
  backend: 'supabase' | 'local';
  settings: number;
  projects: number;
  trails: number;
  experiences: number;
  blogPosts: number;
}

export async function seedPortfolioData(options: { overwrite?: boolean } = {}): Promise<SeedSummary> {
  const overwrite = Boolean(options.overwrite);
  const settings = getDefaultSiteSettings();
  const projects = getDefaultProjects();
  const trails = getDefaultTrails();
  const experiences = getDefaultExperiences();
  const blogPosts = getDefaultBlogPosts();

  const supabase = getSupabaseClient();
  if (supabase) {
    const upsertOpts = (onConflict: string) => ({ onConflict, ignoreDuplicates: !overwrite });

    const { error: settingsErr } = await supabase.from('site_settings').upsert(
      {
        id: 'default',
        default_theme: settings.defaultTheme,
        default_scheme: settings.defaultScheme,
        contact_email: settings.contactEmail,
        github_url: settings.githubUrl,
        linkedin_url: settings.linkedinUrl,
        languages: settings.languages,
        skill_groups: settings.skillGroups,
        seo_title: settings.seoTitle,
        seo_description: settings.seoDescription,
        seo_og_image: settings.seoOgImage,
        ai_system_prompt: settings.aiSystemPrompt
      },
      upsertOpts('id')
    );
    if (settingsErr) {
      if (isMissingTableError(settingsErr)) {
        throw new Error('Tables are not created yet. Run supabase/schema.sql in Supabase SQL Editor first.');
      }
      throw new Error(`Failed to seed site_settings: ${settingsErr.message}`);
    }

    const { error: projectsErr } = await supabase.from('projects').upsert(
      projects.map((p) => ({
        slug: p.slug,
        title: p.title,
        description: p.description,
        content: p.content,
        tech: p.tech,
        repo: p.repo,
        demo: p.demo,
        year: p.year,
        featured: p.featured,
        thumbnail_type: p.thumbnailType,
        thumbnail_url: p.thumbnailUrl,
        sort_order: p.sortOrder
      })),
      upsertOpts('slug')
    );
    if (projectsErr) throw new Error(`Failed to seed projects: ${projectsErr.message}`);

    const { error: trailsErr } = await supabase.from('trails').upsert(
      trails.map((t) => ({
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
        sort_order: t.sortOrder
      })),
      upsertOpts('id')
    );
    if (trailsErr) throw new Error(`Failed to seed trails: ${trailsErr.message}`);

    const { error: expErr } = await supabase.from('experiences').upsert(
      experiences.map((e) => ({
        id: e.id,
        company: e.company,
        role: e.role,
        period: e.period,
        location: e.location,
        highlights: e.highlights,
        sort_order: e.sortOrder
      })),
      upsertOpts('id')
    );
    if (expErr) throw new Error(`Failed to seed experiences: ${expErr.message}`);

    if (blogPosts.length > 0) {
      const { error: blogErr } = await supabase.from('blog_posts').upsert(
        blogPosts.map((b) => ({
          slug: b.slug,
          title: b.title,
          date: b.date,
          tags: b.tags,
          excerpt: b.excerpt,
          content: b.content,
          published: b.published,
          title_id: b.titleId,
          excerpt_id: b.excerptId,
          content_id: b.contentId
        })),
        upsertOpts('slug')
      );
      if (blogErr) throw new Error(`Failed to seed blog_posts: ${blogErr.message}`);
    }

    return {
      backend: 'supabase',
      settings: 1,
      projects: projects.length,
      trails: trails.length,
      experiences: experiences.length,
      blogPosts: blogPosts.length
    };
  }

  // Local JSON fallback
  const existingSettings = readLocalJson<Record<string, unknown>>('settings.json');
  if (overwrite || !existingSettings) {
    writeLocalJson('settings.json', settings);
  }

  const existingProjects = readLocalJson<Record<string, unknown>[]>('projects.json');
  if (overwrite || !existingProjects) {
    writeLocalJson('projects.json', projects);
  } else {
    const existingSlugs = new Set(existingProjects.map((p) => String(p.slug ?? '')));
    const merged = [...existingProjects, ...projects.filter((p) => !existingSlugs.has(p.slug))];
    writeLocalJson('projects.json', merged);
  }

  const existingTrails = readLocalJson<Record<string, unknown>[]>('trails.json');
  if (overwrite || !existingTrails) {
    writeLocalJson('trails.json', trails);
  } else {
    const existingIds = new Set(existingTrails.map((t) => String(t.id ?? '')));
    const merged = [...existingTrails, ...trails.filter((t) => !existingIds.has(t.id))];
    writeLocalJson('trails.json', merged);
  }

  const existingExps = readLocalJson<Record<string, unknown>[]>('experiences.json');
  if (overwrite || !existingExps) {
    writeLocalJson('experiences.json', experiences);
  } else {
    const existingIds = new Set(existingExps.map((e) => String(e.id ?? '')));
    const merged = [...existingExps, ...experiences.filter((e) => !existingIds.has(e.id))];
    writeLocalJson('experiences.json', merged);
  }

  return {
    backend: 'local',
    settings: 1,
    projects: projects.length,
    trails: trails.length,
    experiences: experiences.length,
    blogPosts: blogPosts.length
  };
}
