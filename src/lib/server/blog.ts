import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from '$env/dynamic/private';
import { POSTS, type Post } from '$lib/content/blog';
import { parseFrontmatter } from '$lib/utils/markdown';
import { getSupabaseClient, isSupabaseConfigured, type BlogPostRow } from '$lib/server/supabase';

export interface BlogPost extends Post {
  content: string;
  contentId?: string;
  readingTime: number;
}

export interface SavePostInput {
  slug: string;
  originalSlug?: string;
  title: string;
  date: string;
  tags: string[];
  excerpt: string;
  published: boolean;
  content: string;
  titleId?: string;
  excerptId?: string;
  contentId?: string;
}

interface IndonesianVariant {
  titleId: string;
  excerptId: string;
  contentId: string;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const WORKERS_WRITE_ERROR =
  'Local filesystem writes are unavailable on Cloudflare Workers. Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY secrets.';

// Bundled English + Indonesian posts (always available even without filesystem access)
const bundledPostModules = import.meta.glob<string>('$lib/content/posts/*.md', {
  eager: true,
  query: '?raw',
  import: 'default'
});

const bundledIdPosts = import.meta.glob<string>('$lib/content/posts/*.id.md', {
  eager: true,
  query: '?raw',
  import: 'default'
});

function parseIndonesianRaw(raw: string): IndonesianVariant {
  const { meta, body } = parseFrontmatter(raw);
  return {
    titleId: typeof meta.title === 'string' ? meta.title.trim() : '',
    excerptId: typeof meta.excerpt === 'string' ? meta.excerpt.trim() : '',
    contentId: body.trim()
  };
}

function getBundledIndonesian(slug: string): IndonesianVariant | null {
  const entry = Object.entries(bundledIdPosts).find(([path]) => path.endsWith(`/${slug}.id.md`));
  if (!entry) return null;
  const parsed = parseIndonesianRaw(entry[1]);
  return parsed.contentId ? parsed : null;
}

function getLocalIndonesian(slug: string): IndonesianVariant | null {
  if (!isValidSlug(slug)) return null;
  try {
    const idPath = join(getPostsDir(), `${slug}.id.md`);
    if (existsSync(idPath)) {
      const parsed = parseIndonesianRaw(readFileSync(idPath, 'utf-8'));
      if (parsed.contentId) return parsed;
    }
  } catch {
    // fall through to bundled variant when filesystem is unavailable (e.g. Cloudflare Workers)
  }
  return getBundledIndonesian(slug);
}

function isMissingColumnError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return code === '42703' || code === 'PGRST204' || msg.includes('column') || msg.includes('schema cache');
}

export function getStorageBackend(): 'supabase' | 'local' {
  return isSupabaseConfigured() ? 'supabase' : 'local';
}

function getPostsDir(): string {
  return env.POSTS_DIR?.trim() || join(process.cwd(), 'src/lib/content/posts');
}

function ensurePostsDir(): string {
  const dir = getPostsDir();
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  return dir;
}

export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug) && slug.length <= 120;
}

export function estimateReadingTime(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

function yamlString(value: string): string {
  return JSON.stringify(value.replace(/\r?\n/g, ' ').trim());
}

export function serializePost(meta: Post, content: string): string {
  const lines = [
    '---',
    `title: ${yamlString(meta.title)}`,
    `date: ${yamlString(meta.date)}`,
    `tags: ${JSON.stringify(meta.tags)}`,
    `excerpt: ${yamlString(meta.excerpt)}`,
    `published: ${meta.published ? 'true' : 'false'}`,
    '---',
    '',
    content.replace(/\r\n/g, '\n').trimEnd(),
    ''
  ];
  return lines.join('\n');
}

function serializeIndonesianPost(titleId: string, excerptId: string, contentId: string): string {
  const lines = [
    '---',
    `title: ${yamlString(titleId)}`,
    `excerpt: ${yamlString(excerptId)}`,
    '---',
    '',
    contentId.replace(/\r\n/g, '\n').trimEnd(),
    ''
  ];
  return lines.join('\n');
}

function fallbackMeta(slug: string): Post | undefined {
  return POSTS.find((p) => p.slug === slug);
}

function parsePostFile(slug: string, raw: string, idOverride?: IndonesianVariant | null): BlogPost {
  const { meta, body } = parseFrontmatter(raw);
  const fallback = fallbackMeta(slug);
  const idVariant = idOverride === undefined ? getLocalIndonesian(slug) : idOverride;

  const title = typeof meta.title === 'string' && meta.title.trim()
    ? meta.title.trim()
    : fallback?.title ?? slug;

  const date = typeof meta.date === 'string' && meta.date.trim()
    ? meta.date.trim()
    : fallback?.date ?? new Date().toISOString().slice(0, 10);

  const tags = Array.isArray(meta.tags)
    ? meta.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean)
    : fallback?.tags ?? [];

  const excerpt = typeof meta.excerpt === 'string' && meta.excerpt.trim()
    ? meta.excerpt.trim()
    : fallback?.excerpt ?? '';

  const published = typeof meta.published === 'boolean'
    ? meta.published
    : fallback?.published ?? false;

  const content = body.trim();

  return {
    slug,
    title,
    date,
    tags,
    excerpt,
    published,
    content,
    titleId: idVariant?.titleId || undefined,
    excerptId: idVariant?.excerptId || undefined,
    contentId: idVariant?.contentId || undefined,
    hasIndonesian: Boolean(idVariant?.contentId),
    readingTime: estimateReadingTime(content)
  };
}

function rowToMeta(row: Partial<BlogPostRow> & { slug: string; title: string; date: string }): Post {
  const bundled = getBundledIndonesian(row.slug);
  const contentId = (row.content_id ?? '').trim() || bundled?.contentId || '';
  const titleId = (row.title_id ?? '').trim() || (contentId ? bundled?.titleId || '' : '');
  const excerptId = (row.excerpt_id ?? '').trim() || (contentId ? bundled?.excerptId || '' : '');
  const hasIndonesian = Boolean(contentId || titleId);

  return {
    slug: row.slug,
    title: row.title,
    date: row.date,
    tags: Array.isArray(row.tags) ? row.tags : [],
    excerpt: row.excerpt ?? '',
    published: Boolean(row.published),
    titleId: titleId || undefined,
    excerptId: excerptId || undefined,
    hasIndonesian
  };
}

function rowToBlogPost(row: BlogPostRow): BlogPost {
  const content = (row.content ?? '').trim();
  const bundled = getBundledIndonesian(row.slug);
  const contentId = (row.content_id ?? '').trim() || bundled?.contentId || '';
  const titleId = (row.title_id ?? '').trim() || (contentId ? bundled?.titleId || row.title : '');
  const excerptId = (row.excerpt_id ?? '').trim() || (contentId ? bundled?.excerptId || '' : '');

  return {
    ...rowToMeta(row),
    content,
    titleId: titleId || undefined,
    excerptId: excerptId || undefined,
    contentId: contentId || undefined,
    hasIndonesian: Boolean(contentId),
    readingTime: estimateReadingTime(content)
  };
}

// ── Bundled static posts (zero-fs, zero-network fallback) ──

export function getBundledPosts(options: { includeDrafts?: boolean } = {}): Post[] {
  const posts: Post[] = [];

  for (const [path, raw] of Object.entries(bundledPostModules)) {
    if (path.endsWith('.id.md')) continue;
    const match = path.match(/\/([^/]+)\.md$/);
    const slug = match ? match[1] : '';
    if (!slug || !isValidSlug(slug)) continue;
    const parsed = parsePostFile(slug, raw, getBundledIndonesian(slug));
    if (options.includeDrafts || parsed.published) {
      posts.push({
        slug: parsed.slug,
        title: parsed.title,
        date: parsed.date,
        tags: parsed.tags,
        excerpt: parsed.excerpt,
        published: parsed.published,
        titleId: parsed.titleId,
        excerptId: parsed.excerptId,
        hasIndonesian: parsed.hasIndonesian
      });
    }
  }

  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export function getBundledPost(slug: string, options: { includeDrafts?: boolean } = {}): BlogPost | null {
  if (!isValidSlug(slug)) return null;
  const entry = Object.entries(bundledPostModules).find(
    ([path]) => !path.endsWith('.id.md') && path.endsWith(`/${slug}.md`)
  );
  if (!entry) return null;
  const post = parsePostFile(slug, entry[1], getBundledIndonesian(slug));
  if (!options.includeDrafts && !post.published) return null;
  return post;
}

// ── Local filesystem helpers (fallback when Supabase is not configured) ──

function listLocalPosts(options: { includeDrafts?: boolean } = {}): Post[] {
  try {
    const dir = getPostsDir();
    if (!existsSync(dir)) return getBundledPosts(options);

    const files = readdirSync(dir).filter((f) => f.endsWith('.md') && !f.endsWith('.id.md'));
    const posts: Post[] = [];

    for (const file of files) {
      const slug = file.slice(0, -3);
      if (!isValidSlug(slug)) continue;
      try {
        const raw = readFileSync(join(dir, file), 'utf-8');
        const parsed = parsePostFile(slug, raw);
        if (options.includeDrafts || parsed.published) {
          posts.push({
            slug: parsed.slug,
            title: parsed.title,
            date: parsed.date,
            tags: parsed.tags,
            excerpt: parsed.excerpt,
            published: parsed.published,
            titleId: parsed.titleId,
            excerptId: parsed.excerptId,
            hasIndonesian: parsed.hasIndonesian
          });
        }
      } catch {
        // ignore unreadable files
      }
    }

    if (posts.length === 0) {
      return getBundledPosts(options);
    }

    return posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  } catch {
    return getBundledPosts(options);
  }
}

function getLocalPost(slug: string, options: { includeDrafts?: boolean } = {}): BlogPost | null {
  if (!isValidSlug(slug)) return null;
  try {
    const filePath = join(getPostsDir(), `${slug}.md`);
    if (existsSync(filePath)) {
      const raw = readFileSync(filePath, 'utf-8');
      const post = parsePostFile(slug, raw);
      if (!options.includeDrafts && !post.published) return null;
      return post;
    }
  } catch {
    // fall back to bundled posts when filesystem is unavailable
  }
  return getBundledPost(slug, options);
}

// ── Public async API (Supabase primary, local filesystem / bundled fallback) ──

export async function listPosts(
  options: { includeDrafts?: boolean; fallbackToDefaults?: boolean } = {}
): Promise<Post[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const runSelect = async (cols: string) => {
        let query = supabase
          .from('blog_posts')
          .select(cols)
          .order('date', { ascending: false })
          .order('title', { ascending: true });
        if (!options.includeDrafts) query = query.eq('published', true);
        return query;
      };

      let { data, error } = await runSelect('slug, title, date, tags, excerpt, published, title_id, excerpt_id, content_id');
      if (error && isMissingColumnError(error)) {
        ({ data, error } = await runSelect('slug, title, date, tags, excerpt, published'));
      }
      if (error) {
        if (options.fallbackToDefaults) return getBundledPosts(options);
        throw new Error(`Failed to load blog posts from Supabase: ${error.message}`);
      }
      return ((data ?? []) as unknown as BlogPostRow[]).map((row) => rowToMeta(row));
    } catch (err) {
      if (options.fallbackToDefaults) return getBundledPosts(options);
      throw err;
    }
  }

  return listLocalPosts(options);
}

export async function getPost(
  slug: string,
  options: { includeDrafts?: boolean; fallbackToDefaults?: boolean } = {}
): Promise<BlogPost | null> {
  if (!isValidSlug(slug)) return null;

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const runSelect = async (cols: string) => {
        let query = supabase.from('blog_posts').select(cols).eq('slug', slug);
        if (!options.includeDrafts) query = query.eq('published', true);
        return query.maybeSingle();
      };

      let { data, error } = await runSelect('slug, title, date, tags, excerpt, content, published, title_id, excerpt_id, content_id');
      if (error && isMissingColumnError(error)) {
        ({ data, error } = await runSelect('slug, title, date, tags, excerpt, content, published'));
      }
      if (error) {
        if (options.fallbackToDefaults) return getBundledPost(slug, options);
        throw new Error(`Failed to load post "${slug}" from Supabase: ${error.message}`);
      }
      return data ? rowToBlogPost(data as unknown as BlogPostRow) : null;
    } catch (err) {
      if (options.fallbackToDefaults) return getBundledPost(slug, options);
      throw err;
    }
  }

  return getLocalPost(slug, options);
}

export async function savePost(input: SavePostInput): Promise<Post> {
  const slug = input.slug.trim().toLowerCase();
  if (!isValidSlug(slug)) {
    throw new Error('Slug must use lowercase letters, numbers, and hyphens only.');
  }
  const title = input.title.trim();
  if (!title) throw new Error('Title is required.');

  const date = input.date.trim() || new Date().toISOString().slice(0, 10);
  const tags = [...new Set(input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean))];
  const excerpt = input.excerpt.trim();
  const content = input.content.trim();
  if (!content) throw new Error('Post content is required.');

  const titleId = (input.titleId ?? '').trim();
  const excerptId = (input.excerptId ?? '').trim();
  const contentId = (input.contentId ?? '').replace(/\r\n/g, '\n').trim();

  const isRename = Boolean(input.originalSlug && input.originalSlug !== slug);
  const meta: Post = {
    slug,
    title,
    date,
    tags,
    excerpt,
    published: input.published,
    titleId: titleId || undefined,
    excerptId: excerptId || undefined,
    hasIndonesian: Boolean(contentId)
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    if (!input.originalSlug || isRename) {
      const { data: existing, error: checkErr } = await supabase
        .from('blog_posts')
        .select('slug')
        .eq('slug', slug)
        .maybeSingle();

      if (checkErr) {
        throw new Error(`Failed to check slug availability: ${checkErr.message}`);
      }
      if (existing) {
        throw new Error(`A post with slug "${slug}" already exists.`);
      }
    }

    const baseRow = {
      slug,
      title,
      date,
      tags,
      excerpt,
      content: content.replace(/\r\n/g, '\n'),
      published: input.published
    };

    let { error: upsertErr } = await supabase
      .from('blog_posts')
      .upsert(
        {
          ...baseRow,
          title_id: titleId,
          excerpt_id: excerptId,
          content_id: contentId
        },
        { onConflict: 'slug' }
      );

    if (upsertErr && isMissingColumnError(upsertErr)) {
      if (contentId || titleId || excerptId) {
        throw new Error(
          'Your Supabase blog_posts table needs the Indonesian columns first. Run the ALTER TABLE block in supabase/schema.sql.'
        );
      }
      ({ error: upsertErr } = await supabase.from('blog_posts').upsert(baseRow, { onConflict: 'slug' }));
    }

    if (upsertErr) {
      throw new Error(`Failed to save post to Supabase: ${upsertErr.message}`);
    }

    if (isRename && input.originalSlug && isValidSlug(input.originalSlug)) {
      await supabase.from('blog_posts').delete().eq('slug', input.originalSlug);
    }

    return meta;
  }

  // Local filesystem fallback
  try {
    const dir = ensurePostsDir();
    const targetPath = join(dir, `${slug}.md`);

    if ((!input.originalSlug || isRename) && existsSync(targetPath)) {
      throw new Error(`A post with slug "${slug}" already exists.`);
    }

    const serialized = serializePost(meta, content);
    const tmpPath = join(dir, `.${slug}.${Date.now()}.tmp`);
    writeFileSync(tmpPath, serialized, 'utf-8');
    renameSync(tmpPath, targetPath);

    // Manage companion .id.md file
    const idTargetPath = join(dir, `${slug}.id.md`);
    if (contentId) {
      const idTmpPath = join(dir, `.${slug}.id.${Date.now()}.tmp`);
      writeFileSync(idTmpPath, serializeIndonesianPost(titleId || title, excerptId, contentId), 'utf-8');
      renameSync(idTmpPath, idTargetPath);
    } else if (existsSync(idTargetPath)) {
      unlinkSync(idTargetPath);
    }

    if (isRename && input.originalSlug && isValidSlug(input.originalSlug)) {
      const oldPath = join(dir, `${input.originalSlug}.md`);
      if (existsSync(oldPath)) unlinkSync(oldPath);
      const oldIdPath = join(dir, `${input.originalSlug}.id.md`);
      if (existsSync(oldIdPath)) unlinkSync(oldIdPath);
    }

    return meta;
  } catch (err) {
    if (err instanceof Error && err.message.includes('already exists')) {
      throw err;
    }
    throw new Error(WORKERS_WRITE_ERROR);
  }
}

export async function deletePost(slug: string): Promise<boolean> {
  if (!isValidSlug(slug)) return false;

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('blog_posts')
      .delete()
      .eq('slug', slug)
      .select('slug');

    if (error) {
      throw new Error(`Failed to delete post from Supabase: ${error.message}`);
    }
    return Boolean(data && data.length > 0);
  }

  try {
    const filePath = join(getPostsDir(), `${slug}.md`);
    const idPath = join(getPostsDir(), `${slug}.id.md`);
    if (!existsSync(filePath)) return false;
    unlinkSync(filePath);
    if (existsSync(idPath)) unlinkSync(idPath);
    return true;
  } catch {
    throw new Error(WORKERS_WRITE_ERROR);
  }
}

export async function setPostPublished(slug: string, published: boolean): Promise<Post | null> {
  if (!isValidSlug(slug)) return null;

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('blog_posts')
      .update({ published })
      .eq('slug', slug)
      .select('slug, title, date, tags, excerpt, published')
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to update post status in Supabase: ${error.message}`);
    }
    return data ? rowToMeta(data as unknown as BlogPostRow) : null;
  }

  const existing = getLocalPost(slug, { includeDrafts: true });
  if (!existing) return null;
  return savePost({
    slug: existing.slug,
    originalSlug: existing.slug,
    title: existing.title,
    date: existing.date,
    tags: existing.tags,
    excerpt: existing.excerpt,
    published,
    content: existing.content,
    titleId: existing.titleId,
    excerptId: existing.excerptId,
    contentId: existing.contentId
  });
}
