import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from '$env/dynamic/private';
import { POSTS, type Post } from '$lib/content/blog';
import { parseFrontmatter } from '$lib/utils/markdown';
import { getSupabaseClient, isSupabaseConfigured, type BlogPostRow } from '$lib/server/supabase';

export interface BlogPost extends Post {
  content: string;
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
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

function fallbackMeta(slug: string): Post | undefined {
  return POSTS.find((p) => p.slug === slug);
}

function parsePostFile(slug: string, raw: string): BlogPost {
  const { meta, body } = parseFrontmatter(raw);
  const fallback = fallbackMeta(slug);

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
    readingTime: estimateReadingTime(content)
  };
}

function rowToMeta(row: Omit<BlogPostRow, 'content'>): Post {
  return {
    slug: row.slug,
    title: row.title,
    date: row.date,
    tags: Array.isArray(row.tags) ? row.tags : [],
    excerpt: row.excerpt ?? '',
    published: Boolean(row.published)
  };
}

function rowToBlogPost(row: BlogPostRow): BlogPost {
  const content = (row.content ?? '').trim();
  return {
    ...rowToMeta(row),
    content,
    readingTime: estimateReadingTime(content)
  };
}

// ── Local filesystem helpers (fallback when Supabase is not configured) ──

function listLocalPosts(options: { includeDrafts?: boolean } = {}): Post[] {
  const dir = getPostsDir();
  if (!existsSync(dir)) return [];

  const files = readdirSync(dir).filter((f) => f.endsWith('.md'));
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
          published: parsed.published
        });
      }
    } catch {
      // ignore unreadable files
    }
  }

  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

function getLocalPost(slug: string, options: { includeDrafts?: boolean } = {}): BlogPost | null {
  if (!isValidSlug(slug)) return null;
  const filePath = join(getPostsDir(), `${slug}.md`);
  if (!existsSync(filePath)) return null;

  const raw = readFileSync(filePath, 'utf-8');
  const post = parsePostFile(slug, raw);
  if (!options.includeDrafts && !post.published) return null;
  return post;
}

// ── Public async API (Supabase primary, local filesystem fallback) ──

export async function listPosts(options: { includeDrafts?: boolean } = {}): Promise<Post[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    let query = supabase
      .from('blog_posts')
      .select('slug, title, date, tags, excerpt, published')
      .order('date', { ascending: false })
      .order('title', { ascending: true });

    if (!options.includeDrafts) {
      query = query.eq('published', true);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to load blog posts from Supabase: ${error.message}`);
    }
    return (data ?? []).map((row) => rowToMeta(row as Omit<BlogPostRow, 'content'>));
  }

  return listLocalPosts(options);
}

export async function getPost(
  slug: string,
  options: { includeDrafts?: boolean } = {}
): Promise<BlogPost | null> {
  if (!isValidSlug(slug)) return null;

  const supabase = getSupabaseClient();
  if (supabase) {
    let query = supabase
      .from('blog_posts')
      .select('slug, title, date, tags, excerpt, content, published')
      .eq('slug', slug);

    if (!options.includeDrafts) {
      query = query.eq('published', true);
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
      throw new Error(`Failed to load post "${slug}" from Supabase: ${error.message}`);
    }
    return data ? rowToBlogPost(data as BlogPostRow) : null;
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

  const isRename = Boolean(input.originalSlug && input.originalSlug !== slug);
  const meta: Post = {
    slug,
    title,
    date,
    tags,
    excerpt,
    published: input.published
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

    const { error: upsertErr } = await supabase
      .from('blog_posts')
      .upsert(
        {
          slug,
          title,
          date,
          tags,
          excerpt,
          content: content.replace(/\r\n/g, '\n'),
          published: input.published
        },
        { onConflict: 'slug' }
      );

    if (upsertErr) {
      throw new Error(`Failed to save post to Supabase: ${upsertErr.message}`);
    }

    if (isRename && input.originalSlug && isValidSlug(input.originalSlug)) {
      await supabase.from('blog_posts').delete().eq('slug', input.originalSlug);
    }

    return meta;
  }

  // Local filesystem fallback
  const dir = ensurePostsDir();
  const targetPath = join(dir, `${slug}.md`);

  if ((!input.originalSlug || isRename) && existsSync(targetPath)) {
    throw new Error(`A post with slug "${slug}" already exists.`);
  }

  const serialized = serializePost(meta, content);
  const tmpPath = join(dir, `.${slug}.${Date.now()}.tmp`);
  writeFileSync(tmpPath, serialized, 'utf-8');
  renameSync(tmpPath, targetPath);

  if (isRename && input.originalSlug && isValidSlug(input.originalSlug)) {
    const oldPath = join(dir, `${input.originalSlug}.md`);
    if (existsSync(oldPath)) unlinkSync(oldPath);
  }

  return meta;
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

  const filePath = join(getPostsDir(), `${slug}.md`);
  if (!existsSync(filePath)) return false;
  unlinkSync(filePath);
  return true;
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
    return data ? rowToMeta(data as Omit<BlogPostRow, 'content'>) : null;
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
    content: existing.content
  });
}
