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
  title_id text not null default '',
  excerpt_id text not null default '',
  content_id text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.blog_posts
  add column if not exists title_id text not null default '',
  add column if not exists excerpt_id text not null default '',
  add column if not exists content_id text not null default '';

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

-- ============================================================================
-- 3. Site Settings (singleton row id = 'default')
-- ============================================================================
create table if not exists public.site_settings (
  id text primary key check (id = 'default'),
  default_theme text not null default 'light' check (default_theme in ('light', 'dark', 'system')),
  default_scheme text not null default 'reef' check (default_scheme in ('reef', 'dusk', 'phantom', 'canopy', 'senja')),
  contact_email text not null default 'triandamai@gmail.com',
  github_url text not null default 'https://github.com/triandamai',
  linkedin_url text not null default 'https://linkedin.com/in/triandamai',
  languages jsonb not null default '[]'::jsonb,
  skill_groups jsonb not null default '[]'::jsonb,
  seo_title text not null default 'Trian Damai · Android & software engineer',
  seo_description text not null default 'Trian Damai, software engineer from East Kalimantan, now in Jakarta. Android apps for banks and government, plus web products and a self-hosted PaaS.',
  seo_og_image text not null default '/og-image.png',
  ai_system_prompt text not null default '',
  updated_at timestamptz not null default now()
);

create or replace trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

alter table public.site_settings enable row level security;

-- ============================================================================
-- 4. Work / Projects
-- ============================================================================
create table if not exists public.projects (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  content text not null default '',
  tech text[] not null default '{}',
  repo text not null default '',
  demo text not null default '',
  year integer not null default 2025,
  featured boolean not null default false,
  thumbnail_type text not null default 'image' check (thumbnail_type in ('image', 'live_url', 'none')),
  thumbnail_url text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_sort_year_idx
  on public.projects (sort_order asc, year desc);

create or replace trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

-- ============================================================================
-- 5. Outdoors / Trails
-- ============================================================================
create table if not exists public.trails (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 120),
  name text not null check (char_length(trim(name)) > 0),
  location text not null default '',
  region text not null default 'Java',
  elevation text not null default '',
  distance text not null default '',
  date text not null default '',
  description text not null default '',
  tags text[] not null default '{}',
  photos text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trails_sort_date_idx
  on public.trails (sort_order asc, date desc);

create or replace trigger trg_trails_updated_at
  before update on public.trails
  for each row execute function public.set_updated_at();

alter table public.trails enable row level security;

-- ============================================================================
-- 6. Work Experience
-- ============================================================================
create table if not exists public.experiences (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 120),
  company text not null check (char_length(trim(company)) > 0),
  role text not null check (char_length(trim(role)) > 0),
  period text not null default '',
  location text not null default '',
  highlights text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists experiences_sort_idx
  on public.experiences (sort_order asc);

create or replace trigger trg_experiences_updated_at
  before update on public.experiences
  for each row execute function public.set_updated_at();

alter table public.experiences enable row level security;

-- ============================================================================
-- 7. Shipyard Install Metrics
-- ============================================================================
create table if not exists public.shipyard_metrics (
  id uuid primary key default gen_random_uuid(),
  install_id text not null check (char_length(install_id) between 1 and 64),
  install_type text not null check (install_type in ('fresh_install', 'reinstall', 'worker_install')),
  status text not null check (status in ('started', 'succeeded', 'failed')),
  version text check (version is null or char_length(version) <= 64),
  os_id text check (os_id is null or char_length(os_id) <= 64),
  os_version text check (os_version is null or char_length(os_version) <= 64),
  arch text check (arch is null or char_length(arch) <= 64),
  step text check (step is null or char_length(step) <= 128),
  exit_code integer,
  error_message text check (error_message is null or char_length(error_message) <= 512),
  created_at timestamptz not null default now()
);

create index if not exists idx_shipyard_metrics_created_at
  on public.shipyard_metrics (created_at desc);

create index if not exists idx_shipyard_metrics_type_status_created
  on public.shipyard_metrics (install_type, status, created_at desc);

create index if not exists idx_shipyard_metrics_install_id
  on public.shipyard_metrics (install_id);

create index if not exists idx_shipyard_metrics_failed_step
  on public.shipyard_metrics (step, created_at desc)
  where status = 'failed';

-- Lock down direct client access; SvelteKit server uses SUPABASE_SERVICE_ROLE_KEY
alter table public.shipyard_metrics enable row level security;
