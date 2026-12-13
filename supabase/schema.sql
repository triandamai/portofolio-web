-- Supabase schema for portofolio-web (server-side access via service_role key only)
-- Run this in the Supabase SQL Editor once your project is created.

-- ============================================================================
-- 1. Blog Posts
-- ============================================================================
create table if not exists public.blog_posts (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null check (char_length(trim(title)) > 0),
  date text not null,
  tags text[] not null default '{}',
  excerpt text not null default '',
  content text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blog_posts_published_date_idx
  on public.blog_posts (published, date desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger trg_blog_posts_updated_at
  before update on public.blog_posts
  for each row execute function public.set_updated_at();

-- Lock down direct client access; SvelteKit server uses SUPABASE_SERVICE_ROLE_KEY
alter table public.blog_posts enable row level security;

-- ============================================================================
-- 2. Analytics Events
-- ============================================================================
create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  ts bigint not null,
  path text not null,
  ref text not null default 'direct',
  device text not null default 'desktop' check (device in ('desktop', 'mobile', 'tablet')),
  browser text not null default 'Other',
  vid text not null,
  created_at timestamptz not null default now()
);

create index if not exists analytics_events_ts_idx
  on public.analytics_events (ts desc);

create index if not exists analytics_events_path_idx
  on public.analytics_events (path);

-- Lock down direct client access; SvelteKit server uses SUPABASE_SERVICE_ROLE_KEY
alter table public.analytics_events enable row level security;
