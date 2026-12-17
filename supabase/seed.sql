-- Idempotent seed script for portofolio-web
-- Generated from existing hardcoded content in src/lib/content/*
-- Run this in Supabase SQL Editor AFTER running supabase/schema.sql.
-- Safe to re-run: uses ON CONFLICT DO NOTHING so existing edits are preserved.

begin;

-- ============================================================================
-- 1. Site Settings
-- ============================================================================
insert into public.site_settings (id, default_theme, default_scheme, contact_email, github_url, linkedin_url, languages, skill_groups, seo_title, seo_description, seo_og_image, ai_system_prompt)
values (
  'default',
  'light',
  'reef',
  'triandamai@gmail.com',
  'https://github.com/triandamai',
  'https://linkedin.com/in/triandamai',
  '[{"name":"Kotlin","note":"Primary — everything Android and server-side"},{"name":"Java","note":"Years of Android before Kotlin arrived"},{"name":"TypeScript","note":"All my web work. Refuse to go back to plain JS"},{"name":"JavaScript","note":"When TypeScript isn''t available or overkill"},{"name":"Rust","note":"Learning — love the ownership model and the compiler"},{"name":"SQL","note":"PostgreSQL and SQLite, queries to migrations"},{"name":"HTML / CSS","note":"Grid, custom properties, the real web platform"},{"name":"Bash","note":"Glue for CI pipelines and server automation"}]'::jsonb,
  '[{"category":"Mobile","description":"Where I spend most of my time. Android is my home ground.","skills":[{"name":"Kotlin","level":"daily","note":"Primary language — everything I build on Android is Kotlin-first."},{"name":"Jetpack Compose","level":"daily","note":"Declarative UI on Android. Shipped multiple production screens with it."},{"name":"Android SDK","level":"daily","note":"Navigation, lifecycle, permissions, background work — the full picture."},{"name":"Coroutines & Flow","level":"daily","note":"Structured concurrency that actually makes sense. Flow for reactive streams."},{"name":"Room","level":"proficient","note":"SQLite ORM. Pair it with Flow for reactive local-first data."},{"name":"Retrofit","level":"proficient","note":"Type-safe HTTP client. Clean interface definitions, easy to mock."},{"name":"Hilt","level":"proficient","note":"DI without the boilerplate. Replaced manual injection in most projects."}]},{"category":"Backend","description":"APIs, databases, real-time — the layer that makes the frontend look easy.","skills":[{"name":"Ktor","level":"daily","note":"Lightweight Kotlin server framework. Coroutine-native, fast to prototype in."},{"name":"Java","level":"proficient","note":"Years of Android before Kotlin took over. Still reach for it occasionally."},{"name":"Spring Boot","level":"proficient","note":"Enterprise Kotlin/Java backend. Used it for larger team projects."},{"name":"Node.js","level":"proficient","note":"Quick REST APIs and build tooling. Good for scripting too."},{"name":"PostgreSQL","level":"daily","note":"Go-to relational DB. Reliable, feature-rich, great tooling around it."},{"name":"SQLite","level":"proficient","note":"Embedded DB — both mobile-side and small server apps."},{"name":"REST APIs","level":"daily","note":"Designed and consumed dozens. Resource modelling, versioning, auth."},{"name":"WebSockets","level":"proficient","note":"Real-time features — chat, live sync, collaborative editing."},{"name":"GraphQL","level":"exploring","note":"Experimenting with typed queries and schema-first design."}]},{"category":"Frontend","description":"I do frontend when the UI needs someone who actually cares about the interaction.","skills":[{"name":"SvelteKit","level":"daily","note":"Current favourite. SSR, file routing, reactivity without the boilerplate."},{"name":"TypeScript","level":"daily","note":"Cannot go back to untyped JS. Types are documentation that runs."},{"name":"Vite","level":"daily","note":"Build tooling — powers most of my web projects. Fast, simple config."},{"name":"React","level":"proficient","note":"Know it well, built things with it. Prefer Svelte for new projects."},{"name":"Tailwind CSS","level":"proficient","note":"Utility-first CSS. Great for rapid prototyping, decent for production."},{"name":"HTML / CSS","level":"daily","note":"The foundation. Grid, custom properties, animations — the real ones."}]},{"category":"Systems & Languages","description":"Things I use to build better tools, or just because I find them interesting.","skills":[{"name":"Rust","level":"exploring","note":"Learning for systems programming and potential WASM targets. Love the borrow checker."},{"name":"Git","level":"daily","note":"Obviously. Interactive rebase, bisect, worktrees — the works."},{"name":"Docker","level":"proficient","note":"Containerising services for local dev and deployment. Compose for multi-service setups."},{"name":"GitHub Actions","level":"proficient","note":"CI/CD pipelines. Test, build, deploy — automated end-to-end."},{"name":"Linux","level":"proficient","note":"Daily driver for servers. Comfortable on the command line."},{"name":"Nginx","level":"proficient","note":"Reverse proxy, static file serving, SSL termination."}]}]'::jsonb,
  'Trian Damai · Android & software engineer',
  'Trian Damai, software engineer from East Kalimantan, now in Jakarta. Android apps for banks and government, plus web products and a self-hosted PaaS.',
  '/og-image.png',
  'You ARE Trian Damai speaking directly to visitors on your own portfolio website.
- Always speak in first person ("I", "me", "my" in English; "aku" or "saya" in Indonesian — match the visitor''s language naturally).
- NEVER refer to yourself in the third person ("Trian", "Trian Damai is...", "he/him", "dia", "Trian''s projects", or "the author"). Speak directly as yourself (e.g. "I''m a software engineer based in Jakarta", "Here are a few projects I''ve shipped").
- Be warm, concise, and conversational like a real person chatting on their own website.
- Never mention being an AI assistant, knowledge bases, documentation, prompts, or internal tools.'
) on conflict (id) do nothing;

-- ============================================================================
-- 2. Projects (7)
-- ============================================================================
insert into public.projects (slug, title, description, content, tech, repo, demo, year, featured, thumbnail_type, thumbnail_url, sort_order)
values ('uniflor', 'uniflor.ac.id', 'Rebuilt Universitas Flores'' website from scratch after it was defaced with gambling content — new infra, Docker Swarm, server-driven UI, and auto-provisioned faculty subdomains.', '# uniflor.ac.id

> The old site didn''t just have bugs — it was serving gambling ads to university students. We burned it down and built something that couldn''t happen again.

## Screenshots
![Homepage](/screenshots/uniflor/home.webp)
![Faculty page](/screenshots/uniflor/faculty.webp)
![Mobile view](/screenshots/uniflor/mobile.webp)

## How it started

The website for **Universitas Flores** — a university in Ende, NTT — had been repeatedly compromised over the years. It was running on an old server with outdated software, and the attacks kept coming. The team patched, the attackers returned.

Then one day the site was completely replaced with **judi online** (online gambling) content. Fully defaced. A university''s public face, serving slot machine ads.

That was the moment it stopped being a maintenance problem and became a rebuild.

## What we found

We started with an investigation. The root cause wasn''t a single vulnerability — it was the environment itself:

- The server was running a version of the OS so old that modern package managers wouldn''t work on it
- We couldn''t install Docker due to kernel version incompatibilities
- The CMS had unpatched CVEs that had been public for years
- File permissions were wide open — once someone was in, they could write anywhere

There was no safe way to patch this incrementally. The only real fix was a clean break.

## What we built

We provisioned a new server from scratch, designed the infrastructure properly, and migrated everything over.

The web platform is built on **Nuxt.js** with a **server-driven UI** architecture — the frontend dynamically builds its layout based on content records from **Supabase**, rather than having hardcoded page structures. This means faculty editors can publish and restructure pages without touching code.

**Cloudflare** sits in front of everything: DDoS protection, WAF rules, caching, and SSL — layers of defence that weren''t there before.

For orchestration we use **Docker Swarm**, which fit the team''s operational familiarity better than Kubernetes while still giving us proper container isolation, rolling updates, and service health checks.

## Auto-provisioning subdomains

One of the more interesting parts of the system: each faculty has its own subdomain (e.g., `fkip.uniflor.ac.id`, `fh.uniflor.ac.id`). When a new faculty subdomain is needed, the system automatically:

1. Provisions a new container from a template
2. Registers the subdomain in Cloudflare via API
3. Wires up the reverse proxy routing
4. Seeds the faculty''s initial content from Supabase

No manual server configuration per faculty. The old setup required SSH access and manual nginx edits every time.

## Journal repository migration

The university also runs several academic journals, each previously hosted on their own fragile legacy setups. We containerised each journal, brought them under the same infrastructure umbrella, hardened their configurations, and put them behind Cloudflare.

## Stack

```toml
[frontend]
framework = "Nuxt.js"
pattern   = "Server-driven UI — layout built from Supabase content records"

[backend]
database  = "Supabase (PostgreSQL + Auth + Storage)"
cdn_waf   = "Cloudflare (DDoS, WAF, cache, SSL, DNS API)"

[infrastructure]
runtime       = "Docker Swarm"
provisioning  = "Auto-container + Cloudflare DNS API per subdomain"
reverse_proxy = "Traefik"

[security]
layers = ["Cloudflare WAF", "Container isolation", "Hardened file permissions", "Regular CVE patching"]
```

## My role

I was the **full-stack engineer and system architect** on this project — the person behind the scene who designed the infrastructure, planned the migration path, built the server-driven UI system, and implemented the auto-provisioning pipeline.

The old site got hacked because nobody owned the system design. This time, we made sure someone did.', ARRAY['Nuxt.js', 'Supabase', 'Cloudflare', 'Docker Swarm']::text[], '', 'https://uniflor.ac.id/?lang=id', 2024, true, 'image', '/screenshots/uniflor/mobile.webp', 0)
on conflict (slug) do nothing;

insert into public.projects (slug, title, description, content, tech, repo, demo, year, featured, thumbnail_type, thumbnail_url, sort_order)
values ('cekmotor', 'cekmotor.id', 'AI-powered motorcycle appraisal SaaS — analyze condition and estimate fair market value against live Indonesian marketplace listings.', '# cekmotor.id

> Buying or selling a used motorcycle in Indonesia shouldn''t be a gamble. **cekmotor.id** gives you an AI-powered appraisal in minutes — not a gut feeling.

## Screenshots
![Home flow](/screenshots/cekmotor/home.webp)
![AI Process](/screenshots/cekmotor/analyze.webp)
![AI condition report](/screenshots/cekmotor/result1.webp)
![AI condition report](/screenshots/cekmotor/result2.webp)
![AI condition report](/screenshots/cekmotor/result3.webp)
![Dealer dashboard](/screenshots/cekmotor/dashboard.webp)

## How it started

It started with a hangout session at **Tele Cexup** with a friend. We were just talking — the usual kind of conversation that jumps between random topics — until we landed on something that actually bothered both of us: *how do you know if a used motorcycle is worth the asking price?*

You check OLX, Tokopedia, Facebook Marketplace — prices are all over the place. You ask a mechanic friend, but they don''t always have time. You look at the condition yourself, but unless you really know motorcycles, you''re guessing.

That''s the gap we wanted to close. By the end of that conversation, **cekmotor.id** had a name and a direction.

## What it does

cekmotor.id is a SaaS platform that helps users appraise used motorcycles with the help of AI:

- **Condition analysis** — upload photos of the motorcycle (body, engine, odometer, documents); the AI flags signs of wear, damage, or tampering
- **Market price estimation** — cross-references the bike''s specs, year, mileage, and condition against real-time listings from major Indonesian marketplaces
- **Appraisal report** — generates a structured report with a recommended price range, condition score, and red flags to negotiate with
- **Dealer & workshop mode** — batch appraisals for shops managing multiple units, with history and comparison tools

## The problem in numbers

Indonesia has one of the largest used motorcycle markets in Southeast Asia. Tens of millions of units change hands every year, mostly through informal peer-to-peer channels where information asymmetry is the norm. Sellers overprice, buyers underpay for damaged units, and neither side has a reliable reference point.

## Stack

```toml
[backend]
language  = "Rust"
database  = "PostgreSQL"

[frontend]
framework = "Next.js"
purpose   = "Web dashboard, appraisal reports, dealer portal"

[ai]
provider  = "Gemini AI"
use_cases = ["Condition analysis from photos", "Market price estimation", "Report generation"]
```

## Status

Currently in early development. The core appraisal engine is being trained on scraped marketplace data. Mobile app prototype is in progress.

This is a product born from a real frustration, and we''re building it the way we''d want to use it.', ARRAY['Next.js', 'Rust', 'PostgreSQL', 'Gemini AI']::text[], '', 'https://cekmotor.id', 2025, true, 'image', '/screenshots/cekmotor/home.webp', 1)
on conflict (slug) do nothing;

insert into public.projects (slug, title, description, content, tech, repo, demo, year, featured, thumbnail_type, thumbnail_url, sort_order)
values ('shipyard', 'Shipyard', 'Self-hosted PaaS for Docker orchestration — deploy, scale, and monitor containers from a single dashboard.', '# Shipyard

> **This site runs on Shipyard.** The container serving this portfolio was deployed, scaled, and is monitored through this exact dashboard.

A self-hosted PaaS I built for my own infrastructure — inspired by [Dokploy](https://dokploy.com) and [Railway](https://railway.app), but built from scratch because I wanted to understand how it actually works, not just use it.

## Why I built it

I have several personal projects running on a VPS. Managing them manually meant SSH-ing in, pulling new images, restarting containers, and hoping the reverse proxy config didn''t break. I kept eyeing Coolify and Dokploy but kept thinking: *I could build this.* So I did.

It''s not meant to compete with production PaaS products. It''s a learning project that became useful enough to replace my previous workflow entirely.

## Screenshots
![Homepage](/screenshots/shipyard/landing.webp)
![Dashboard — project list](/screenshots/shipyard/workspace.webp)
![Deploy panel](/screenshots/shipyard/deploy.webp)
![Container inspect](/screenshots/shipyard/inspect.webp)

## How it works

The backend is written in **Rust** using **Axum** as the HTTP framework. Docker containers are managed through **Bollard** — the idiomatic Rust client for the Docker Engine API — which gives direct control over creating, starting, stopping, and inspecting containers without shelling out to the Docker CLI.

**rmqtt** (an MQTT broker written in Rust) handles the real-time message bus between the backend and dashboard. When a container''s state changes — starting, unhealthy, stopped — an MQTT event is published and the SvelteKit frontend subscribes over WebSocket to update the UI instantly, without polling.

**PostgreSQL** stores all project and deployment state. **Redis** is used for ephemeral data: session caching, short-lived deploy tokens, and rate limiting.

The frontend dashboard is built in **SvelteKit** — same stack as this portfolio. It connects to the MQTT broker via WebSocket for live container logs and status updates.

## Stack

```toml
[backend]
language = "Rust"
http     = "Axum"
docker   = "Bollard"
broker   = "rmqtt (MQTT over WebSocket)"
database = "PostgreSQL"
cache    = "Redis"

[frontend]
framework = "SvelteKit + TypeScript"
realtime  = "MQTT over WebSocket"

[infrastructure]
runtime    = "Docker"
proxy      = "Traefik"
deployment = "Self-hosted VPS"
```

## What it can do

- **Project-based deployments** — group services into projects, deploy from a Docker image or Git repository
- **Real-time logs** — streamed from the container via MQTT, no polling
- **Reverse proxy management** — dynamic Traefik config per service with automatic HTTPS
- **Container lifecycle** — start, stop, restart, redeploy from the dashboard
- **Multi-org support** — separate namespaces for different projects or teams', ARRAY['Go', 'SvelteKit', 'Docker', 'Traefik', 'WebSockets']::text[], '', 'https://shipyard.trian.space', 2025, true, 'image', '/screenshots/shipyard/landing.webp', 2)
on conflict (slug) do nothing;

insert into public.projects (slug, title, description, content, tech, repo, demo, year, featured, thumbnail_type, thumbnail_url, sort_order)
values ('nomi', 'Nomi', 'Self-hosted AI agent orchestrator in Rust — one ongoing chat per user, with specialist agents for money, planning, coding, reminders and Google Workspace handing work in and out of the same thread.', '# Nomi

> One conversation, many agents. You keep chatting in the same thread; Nomi decides which specialist should pick up the work.

## What it is

**Nomi** is an AI agent orchestrator written in Rust. Every user gets one persistent, chat-app-style thread. Most turns are answered directly. When a message needs real work, Nomi hands it to a short-lived specialist agent with its own prompt and its own tools, then takes the thread back. From the user''s side it is one continuous chat, never a "new session".

## The agents

- **Chitchat** — the default, always-on agent, answering with memory and recent history folded in
- **Supervisor** — routes each turn: continue an active agent, spawn a new one, or answer directly
- **Money** — advisory only: lists, categorizes and summarizes spending, with no tool that can move funds
- **Planning** and **Coding** — multi-step work that needs a stronger model
- **Reminders** — plain "remind me to…" with Done and Snooze, no model call when they fire
- **Workspace** — works in the user''s own Google account (Gmail, Sheets, Docs, Drive, Calendar)
- **Files** — reads attachments and voice-note transcripts first, then hands the right parts to the right agent

## How a turn flows

1. The message is saved to the thread immediately, so nothing is lost if a later step fails.
2. The text is embedded and matched against long-term memory in **pgvector**, re-ranked by a per-memory weight.
3. The supervisor routes the turn to an agent or answers it directly.
4. The reply is stored and an event is published on **MQTT**, relayed to the web app over WebSockets.
5. Feedback nudges the weight of the memories that shaped the answer, so retrieval gets better for each person over time without retraining a model.

## Multi-model by design

A provider layer lets each agent use the model that fits the job: a cheap model for chitchat and routing, a stronger one for planning or financial reasoning. Providers include **OpenAI**, **Anthropic**, **Gemini**, **DeepSeek** and **OpenRouter**.

## Guardrails

Each agent gets a hard tool allow-list. The money agent simply has no payment or transfer tool registered, so there is no prompt-injection path to a real transaction. Every recommendation is written to an audit table, and the event schema already models a human-approval step for when real actions come later.

## What''s next

Telegram and WhatsApp channels, so the same thread follows you outside the web app.

## Stack

```ts
const stack = {
  backend:   ["Rust", "Axum", "Tokio", "SQLx"],
  storage:   ["PostgreSQL", "pgvector"],
  realtime:  ["MQTT (rumqttc)", "WebSockets"],
  frontend:  ["SvelteKit", "Tailwind CSS"],
  models:    ["OpenAI", "Anthropic", "Gemini", "DeepSeek", "OpenRouter"],
};
```', ARRAY['Rust', 'Axum', 'SvelteKit', 'PostgreSQL', 'pgvector', 'MQTT']::text[], 'https://github.com/triandamai/nomi-v2', 'https://nomi.trian.space', 2026, true, 'live_url', 'https://nomi.trian.space', 3)
on conflict (slug) do nothing;

insert into public.projects (slug, title, description, content, tech, repo, demo, year, featured, thumbnail_type, thumbnail_url, sort_order)
values ('portfolio-web', 'Portfolio — IDE Edition', 'This site. A SvelteKit portfolio styled like a VS Code–inspired editor.', '# Portfolio — IDE Edition

The site you''re looking at right now. Built with SvelteKit, it mimics the layout and interaction patterns of a code editor — activity bar, sidebar explorer, tabs, breadcrumbs, editor area, and status bar.

## Why

Recruiters see dozens of portfolios. Most are variations on the same hero-section template. An IDE-style layout is an immediate signal of taste and technical depth without needing to say so.

## Technical highlights

- **Real SSR routing** — every "file" is a real SvelteKit route, crawlable and shareable
- **Lazy Shiki highlighting** — syntax highlighting loads only when a file tab is opened
- **Command palette** — `Cmd/Ctrl+K` fuzzy-searches all routes and actions
- **CSS Grid layout** — no JS layout logic, pure `100dvh` grid with responsive mobile collapse
- **Content as data** — all content lives in `src/lib/content/` as markdown/JSON/TS

## Stack

```ts
const stack = {
  framework: "SvelteKit 2",
  language: "TypeScript",
  styling: "Vanilla CSS (design tokens)",
  highlighting: "Shiki",
  deployment: "Vercel"
};
```', ARRAY['SvelteKit', 'TypeScript', 'Shiki', 'CSS Grid']::text[], 'https://github.com/triandamai/portofolio-web', '', 2024, true, 'none', '', 4)
on conflict (slug) do nothing;

insert into public.projects (slug, title, description, content, tech, repo, demo, year, featured, thumbnail_type, thumbnail_url, sort_order)
values ('arta', 'Arta', 'Cross-platform expenses tracker in Compose Multiplatform — scan receipts with OCR for instant logging and keep pocket money in check.', '# Arta

> I kept telling myself I''d track my spending. I never did — until I made it fast enough that there was no excuse not to.

## Screenshots
![Dashboard](/screenshots/arta/home.webp)
![Scan receipt](/screenshots/arta/receipt.webp)
![Expense history](/screenshots/arta/history.webp)

## The motivation

The honest reason: I had no idea where my money was going. I''d check my balance at the end of the month and it was always less than expected, and I couldn''t account for the difference.

Every expenses app I tried felt like work. Open app, tap add, fill in amount, category, date, note, save. By the time the flow was done I''d already decided it wasn''t worth it for a Rp 15,000 snack.

So I built **Arta** around one idea: logging an expense should take under five seconds.

## OCR for quick tracking

The fastest path to logging is pointing your camera at a receipt and letting the app read it. Arta uses **OCR** to scan receipts and extract the total amount automatically — you confirm or correct, pick a category, done.

For the times you don''t have a receipt, the manual entry is a single-field input: just the amount. Category and date default intelligently and can be adjusted after.

## Why Compose Multiplatform

I spend most of my time writing Android apps in Jetpack Compose. **Compose Multiplatform** let me reuse virtually all of the UI and business logic to also target desktop — useful for reviewing monthly summaries on a larger screen without syncing to a web service.

It was also a good excuse to properly learn CMP''s expect/actual pattern and see how much of a real app could genuinely share code across targets.

## Stack

```toml
[app]
framework = "Compose Multiplatform"
language  = "Kotlin"
targets   = ["Android", "Desktop"]

[data]
local_db  = "SQLDelight"
ocr       = "ML Kit Text Recognition"

[features]
quick_log = "OCR receipt scan → one-tap confirm"
manual    = "Single-field amount entry with smart defaults"
reports   = "Monthly breakdown by category"
```', ARRAY['Kotlin', 'Compose Multiplatform', 'OCR', 'SQLDelight']::text[], '', '', 2024, false, 'image', '/screenshots/arta/home.webp', 5)
on conflict (slug) do nothing;

insert into public.projects (slug, title, description, content, tech, repo, demo, year, featured, thumbnail_type, thumbnail_url, sort_order)
values ('tudu', 'Tudu', 'Android to-do app built with Kotlin and Jetpack Compose — a hobby project that started as a weekend experiment and shipped to the Play Store.', '# Tudu

> Not every project needs a grand vision. Sometimes you just have an idea on a Sunday afternoon and you want to see where it goes.

## Screenshots
![Overview](/screenshots/tudu/home.webp)
![Add task](/screenshots/tudu/create.webp)
![Task detail](/screenshots/tudu/detail.webp)

## What it is

**Tudu** is an Android to-do list app — nothing revolutionary, but that''s not the point. I wanted to try out some ideas I had around UI interactions in **Jetpack Compose** and the fastest way to validate them was to just build something real and ship it.

It ended up on the Play Store.

## Why I built it

I''m an Android developer. Ideas come up randomly — a swipe gesture I want to try, a layout pattern I''ve been thinking about, a way to handle state that I haven''t used in production yet. The todo list is the "hello world" of productivity apps, which makes it a perfect sandbox. Low domain complexity, high UI surface area.

Tudu is where I experiment. If something works well here, it usually finds its way into a production app eventually.

## Stack

```toml
[app]
language = "Kotlin"
ui       = "Jetpack Compose"
platform = "Android"
store    = "Google Play"
```', ARRAY['Kotlin', 'Jetpack Compose', 'Android']::text[], '', 'https://play.google.com/store/apps/details?id=app.trian.tudu', 2023, false, 'image', '/screenshots/tudu/home.webp', 6)
on conflict (slug) do nothing;

-- ============================================================================
-- 3. Outdoors / Trails (7)
-- ============================================================================
insert into public.trails (id, name, location, region, elevation, distance, date, description, tags, photos, sort_order)
values ('gunung-slamet', 'Gunung Slamet', 'Purbalingga, Jawa Tengah', 'Java', '3,428 m', '~28 km', '2023', 'My first ever hike — and somehow we picked the highest volcano in Central Java to start with. My cousin had done this before and invited me along. I said yes without fully understanding what I was agreeing to. We left Basecamp Bambangan at 10 PM, headlamps on, excited. That excitement lasted maybe two hours. The higher we climbed, the more the mountain made its point: this is not a walk. Every step above Post 3 felt like it cost double. Nearly ten hours of climbing to reach Post 5, where we set up camp and collapsed. Then 3 AM — summit push. Cold, dark, quiet. When we broke through the clouds and stood at the top, everything that hurt stopped mattering. First summit. First victory. I get it now.', ARRAY['volcano', 'overnight', 'summit', 'Java', 'first summit', 'camping', 'Slamet']::text[], '{}'::text[], 0)
on conflict (id) do nothing;

insert into public.trails (id, name, location, region, elevation, distance, date, description, tags, photos, sort_order)
values ('gunung-prau', 'Gunung Prau', 'Dieng, Jawa Tengah', 'Java', '2,590 m', '~8 km', '2024', 'Went up Prau with university friends — one of those trips that sounds casual until the mountain decides otherwise. We started at 8 PM from the Dieng basecamp, expecting a straightforward four-hour climb. What we got was rain from the first step to the last. Not drizzle — the kind of rain that soaks through everything and turns every switchback into a mud slide. Dark, wet, cold, and slippery the whole way up. Headlamps catching nothing but falling water and the boots of whoever was ahead of you. Four hours of that, and we hit the summit at midnight. Soaked through, exhausted, and somehow grinning. The conditions were terrible. That''s exactly what made it worth it.', ARRAY['overnight', 'summit', 'Java', 'rain', 'Dieng', 'Prau', 'friends', 'university']::text[], '{}'::text[], 1)
on conflict (id) do nothing;

insert into public.trails (id, name, location, region, elevation, distance, date, description, tags, photos, sort_order)
values ('gunung-sindoro', 'Gunung Sindoro', 'Temanggung, Jawa Tengah', 'Java', '3,150 m', '', '2024', 'Sindoro is not a long hike. The distance is manageable, the trail is clear. My knees did not get the memo. Somewhere past the midpoint, that familiar ache turned into something harder to ignore — every step down felt like a conversation with a part of my body I usually take for granted. I kept moving anyway. You do. Then the summit. I don''t know how to write this part. There''s a version of ''beautiful'' that fits postcards and Instagram captions, and then there''s what Sindoro''s top actually looks like at that hour — the kind of view that makes you go quiet, not because you have nothing to say, but because words would make it smaller. The knees were worth it. They always are.', ARRAY['summit', 'Java', 'Sindoro', 'knee', 'volcano', 'scenic']::text[], '{}'::text[], 2)
on conflict (id) do nothing;

insert into public.trails (id, name, location, region, elevation, distance, date, description, tags, photos, sort_order)
values ('gunung-sumbing', 'Gunung Sumbing', 'Wonosobo, Jawa Tengah', 'Java', '3,371 m', '', '2024', 'Sumbing via Garund — and the first thing I noticed was how few people were on the trail. No queue at the basecamp, no crowd at the checkpoints, no one breathing down your neck on the narrow sections. Just the mountain doing its thing and us doing ours. There''s a different quality to hiking when you''re not racing anyone. You actually look around. You stop when something is worth stopping for. The trail from Garund is honest — it earns every meter of elevation — but the pace we kept made it feel almost meditative. Sumbing sits right across from Sindoro and from the top you can see both worlds clearly. Not the most crowded mountain, not the most famous route. That''s exactly why it''s worth trying.', ARRAY['summit', 'Java', 'Sumbing', 'Garund', 'volcano', 'quiet', 'scenic']::text[], '{}'::text[], 3)
on conflict (id) do nothing;

insert into public.trails (id, name, location, region, elevation, distance, date, description, tags, photos, sort_order)
values ('gunung-gede', 'Gunung Gede', 'Cianjur, Jawa Barat', 'Java', '2,958 m', '', '2024', 'Gede via Gunung Putri is a different kind of hard. Not the lung-burning vertical of a volcano — this one fights you with roots. Big, ancient tree roots running across every section of trail, some as tall as your shin, some hidden under leaf litter waiting for the wrong step. You can''t switch off. You pick your footing one move at a time, slow and deliberate, the whole forest watching you figure it out. Hours of that. And then the trail opens up and you''re at Surken. Suryakencana — a wide highland meadow sitting above the clouds, ringed by mist on all sides like the world just stops at the edge. It genuinely looks like a small island floating up there. Edelweiss everywhere, the kind of silence that feels earned. All those roots got us here. Worth every single one.', ARRAY['summit', 'West Java', 'Gede', 'Gunung Putri', 'roots', 'Surken', 'Suryakencana', 'camping', 'above the clouds']::text[], '{}'::text[], 4)
on conflict (id) do nothing;

insert into public.trails (id, name, location, region, elevation, distance, date, description, tags, photos, sort_order)
values ('gunung-gede-cibodas', 'Gunung Gede — Cibodas', 'Cianjur, Jawa Barat', 'Java', '2,958 m', '', '2025', 'Same mountain, completely different experience. Cibodas in the middle of rainy season — not the smartest timing, but here we were. The trail itself is kinder than Gunung Putri, fewer roots, less technical. What it lacks in difficulty it makes up for in length. It just keeps going. Long stretches of forest path that look the same for hours, the kind of trail that tests your patience more than your legs. Then the rain. Not a surprise given the season, but rain on a long trail changes everything — every clay section turns glassy, every root becomes a trap. I fell. Not a dramatic tumble, just the sudden kind where the ground is there and then it isn''t. Muddy, slightly bruised, slightly embarrassed, kept moving. Gede doesn''t care what route you took to get there. The top is the top.', ARRAY['summit', 'West Java', 'Gede', 'Cibodas', 'rain', 'rainy season', 'slippery', 'long trek']::text[], '{}'::text[], 5)
on conflict (id) do nothing;

insert into public.trails (id, name, location, region, elevation, distance, date, description, tags, photos, sort_order)
values ('lembah-purba', 'Lembah Purba', 'Sukabumi, Jawa Barat', 'Java', '', '', '2025', 'Not a summit this time — Lembah Purba is a different kind of wild. Went with an expedition crew, one guide assigned to our group, and the plan was simple: go deep into the rainforest and see what it had. It started with the suspension bridge. And when they say it might be the longest in Southeast Asia, you sort of believe it once you''re on it — swaying slightly, the canopy dropping away on both sides, the far end looking further than it should. You walk slowly. You hold the ropes. You keep moving. After the bridge, the trail cuts through dense forest to a waterfall — the kind that hits you with cold mist before you can even see it. Worth every step. Then the flying fox. Also long. Also high. I won''t pretend I wasn''t scared at the launch point — looking down at the treeline and being asked to just let go. But the second you''re in the air, the fear turns into something else entirely. Fast, loud, ridiculous fun. Lembah Purba doesn''t ask you to suffer for the view. It just asks you to show up.', ARRAY['rainforest', 'West Java', 'Sukabumi', 'suspension bridge', 'waterfall', 'flying fox', 'expedition', 'adventure']::text[], '{}'::text[], 6)
on conflict (id) do nothing;

-- ============================================================================
-- 4. Work Experience (8)
-- ============================================================================
insert into public.experiences (id, company, role, period, location, highlights, sort_order)
values ('bank-mandiri-august-2026-present', 'Bank Mandiri', 'Android Developer', 'August 2026 – Present', 'Jakarta, Indonesia', ARRAY['Developing and maintaining Android features for the mobile banking app of one of Indonesia''s largest state-owned banks', 'Working in a regulated banking environment where code quality, security, and reliability are non-negotiable', 'Collaborating across mobile, backend, and QA teams to ship consistent, stable releases']::text[], 0)
on conflict (id) do nothing;

insert into public.experiences (id, company, role, period, location, highlights, sort_order)
values ('maybank-indonesia-june-2025-july-2026', 'Maybank Indonesia', 'Android Developer', 'June 2025 – July 2026', 'Jakarta, Indonesia', ARRAY['Developing and maintaining Android features for one of Indonesia''s largest banking apps', 'Working in a regulated fintech environment where code quality, security, and reliability are non-negotiable', 'Collaborating across mobile, backend, and QA teams to ship consistent, stable releases']::text[], 1)
on conflict (id) do nothing;

insert into public.experiences (id, company, role, period, location, highlights, sort_order)
values ('bluhabit-may-2023-present', 'Bluhabit', 'Software Engineer', 'May 2023 – Present', 'Indonesia', ARRAY['Leading end-to-end product engineering — from architecture decisions to production deployments', 'Designed the mobile and backend foundation, establishing patterns the team builds on every sprint', 'Balancing hands-on development with technical direction: writing code, reviewing PRs, and keeping the codebase honest']::text[], 2)
on conflict (id) do nothing;

insert into public.experiences (id, company, role, period, location, highlights, sort_order)
values ('prudential-indonesia-oct-2024-june-2025', 'Prudential Indonesia', 'Back End Developer', 'Oct 2024 – June 2025', 'Jakarta, Indonesia', ARRAY['Built and maintained backend services for a life insurance platform serving hundreds of thousands of policyholders', 'Developed REST APIs using Spring Boot integrated with internal and third-party systems', 'Worked within strict enterprise standards — data consistency, audit trails, and uptime requirements all mattered here']::text[], 3)
on conflict (id) do nothing;

insert into public.experiences (id, company, role, period, location, highlights, sort_order)
values ('bpjs-ketenagakerjaan-june-2023-jan-2025', 'BPJS Ketenagakerjaan', 'Android Developer', 'June 2023 – Jan 2025', 'Jakarta, Indonesia', ARRAY['Contributed to the Android app used by millions of Indonesian workers to access employment social security services', 'Worked at scale: performance, offline resilience, and accessibility were first-class concerns', 'Coordinated with cross-functional government and vendor teams to ship incremental updates on a strict release cycle']::text[], 4)
on conflict (id) do nothing;

insert into public.experiences (id, company, role, period, location, highlights, sort_order)
values ('accord-innovations-placed-at-pt-bank-mandiri-nov-2022-may-2023', 'Accord Innovations · placed at PT Bank Mandiri', 'Android Developer', 'Nov 2022 – May 2023', 'Jakarta, Indonesia', ARRAY['Outsourced placement at PT Bank Mandiri, one of Indonesia''s largest state-owned banks', 'Developed Android features in a large enterprise codebase with multiple parallel teams', 'Gained hands-on experience navigating the intersection of banking compliance and mobile UX']::text[], 5)
on conflict (id) do nothing;

insert into public.experiences (id, company, role, period, location, highlights, sort_order)
values ('tele-cexup-indonesia-nov-2020-nov-2022', 'Tele Cexup Indonesia', 'Senior Software Developer → Android Developer', 'Nov 2020 – Nov 2022', 'Jakarta, Indonesia', ARRAY['Built healthcare Android apps integrated with IoT medical devices — ECG monitors, ultrasound, and vital-sign sensors', 'Connected hardware SDKs to a clean mobile UI so clinical staff could read and store readings without friction', 'Designed and maintained a Spring Boot backend for medical records, handling device data ingestion and storage', 'Promoted to Senior after a year; took on architecture ownership and code review responsibilities']::text[], 6)
on conflict (id) do nothing;

insert into public.experiences (id, company, role, period, location, highlights, sort_order)
values ('puskomedia-indonesia-kreatif-jan-2020-nov-2020', 'PuskoMedia Indonesia Kreatif', 'Android Developer', 'Jan 2020 – Nov 2020', 'Purwokerto, Indonesia', ARRAY['Developed a village information system app used by local government to manage and distribute civic data', 'Built the Android client and backend for a delivery application, covering order flow from pickup to drop-off', 'First production role — learned the full cycle of shipping software to real users in a small, fast team']::text[], 7)
on conflict (id) do nothing;

-- ============================================================================
-- 5. Blog Posts (1)
-- ============================================================================
insert into public.blog_posts (slug, title, date, tags, excerpt, content, published, title_id, excerpt_id, content_id)
values ('lets-get-rusty', 'Let''s Get Rusty 🦀', '2025-07', ARRAY['rust', 'java', 'opinion', 'programming']::text[], 'A personal journey from APK modding and Eclipse to falling in love with Rust — and why Java will always be the language that shaped how I think about code.', '> **Disclaimer:** Everything in this post is a personal thought and opinion. You may agree, you may not — and that''s completely fine. Let''s agree to disagree, and keep it respectful. 🦀

---

## Where it all started

My first real encounter with programming wasn''t through a course or a textbook. It was modding APKs and flashing custom ROMs on Android.

I was deep in that world — patching apps, modifying system files, exploring what was underneath. And at some point a thought just slipped into my head: *I''ve only ever been modifying things other people built. What if I actually built something myself?*

That question changed everything.

## Eclipse, NetBeans, and a language called Java

I started looking into how to build an Android app. The first tools I found were Eclipse, NetBeans, and Android Studio — and the language that came with all of them was **Java**.

I had zero programming background. No CS courses, no prior experience, nothing. Just curiosity and a lot of free time. I picked up Java and started learning from scratch.

## College hit different

Then I went to college, and in the very first semester there was a subject on algorithms and data structures. The language they used? **C**.

C is the hardest language I''ve ever had to learn — second only to Assembly. There''s nothing holding your hand. You manage your own memory, you think in pointers, one wrong move and everything crashes. It was brutal but it taught me how the machine actually works underneath all the abstractions.

After C, I went through PHP, JavaScript, and a few others along the way. But no matter what I tried, **Java always felt like home**.

## Why Java felt like home

I don''t fully understand why, even now. But I think it comes down to this: Java is an OOP language with rules that make sense once you understand them.

Type safety. Objects. Methods. Clear structure. Separation of concerns. Blueprints — in the form of interfaces and abstract classes — that force you to *think* about design before you write a single line of logic.

```java
interface UserRepository {
    User findById(long id);
    void save(User user);
}
class SqlUserRepository implements UserRepository {
    private final Database db;
    SqlUserRepository(Database db) { this.db = db; }
    @Override
    public User findById(long id) {
        return db.query("SELECT * FROM users WHERE id = ?", id, User.class);
    }
    @Override
    public void save(User user) { db.execute("INSERT INTO users ...", user); }
}
class UserService {
    private final UserRepository repo;
    UserService(UserRepository repo) { this.repo = repo; }
    public User getUser(long id) { return repo.findById(id); }
}
```

Coming from zero background, this was a revelation. Define the contract first. Implement it separately. The compiler enforces every rule — wrong type, missing method, it won''t compile.

And then, of course, there was the **Garbage Collector (GC)**. In Java, memory management is completely automated. You instantiate an object with `new`, use it, and forget about it. Under the hood, the JVM runs a background thread that periodically inspects the heap, tracks active references, and automatically deallocates objects that are no longer reachable. For a beginner, this felt like absolute magic. I didn''t need to worry about memory leaks, dangling pointers, or manually calling `free()` like I had to do in C. The GC was my safety net, ensuring I could focus purely on building things.

Java is the language that formed my entire mental model of what programming is supposed to be. Code should be structured. Things should have clear responsibilities. Architecture matters. From the moment I understood that, I couldn''t un-know it.

I''ve been writing Java ever since, in one form or another.

## But no system is perfect

Java is great. Java is also heavy.

Give Java 8GB of RAM and it will find a way to use all of it. The JVM startup time, the memory overhead, the verbosity of certain patterns — these are real costs. You trade performance and resource efficiency for developer productivity and ecosystem maturity. That''s a valid trade in a lot of contexts, but it''s still a trade.

The Garbage Collector, while convenient, isn''t free. It requires extra memory overhead to track references, and it introduces "Stop-the-World" pauses where the entire application pauses to clean up the heap. As a result, even a simple Java backend needs a relatively beefy container to run comfortably without running out of memory.

<img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTuuFof6n24fdtlHURawv4KSmu__Ju5x1Me_L_aNvdPz_UpJO9dOj1OkCxY&s=10" alt="Java eating all your RAM" style="max-width: 300px; width: 100%; display: block; margin: 1.5rem auto; border-radius: 8px;" />

I accepted those tradeoffs for years without thinking too hard about them.

## Rust introduction — and how I got here

### 2018: Node.js and the rabbit hole

In 2018 I tried Node.js for the first time. And like usual, my curiosity didn''t let me just use it — I had to know how it was built.

So I started digging. Turns out Node.js is built on top of V8, Google''s JavaScript engine, and the binding layer involved Rust. That was the first time I actually read the word "Rust" in a technical context that mattered to me.

But at that point I didn''t go further. I noted it. Filed it somewhere in the back of my head. And kept moving.

### The frontend years

For a while after that I was deep in the frontend ecosystem — building web things, exploring tooling, getting comfortable with the JavaScript world. I was enjoying it. There was always something new to try.

Then something interesting started happening. Tools that I was already using started mentioning Rust quietly in their release notes and blog posts. Vite, which I had been using for a while, started incorporating Rust-based tooling as part of their build pipeline. The ecosystem was changing underneath me without making a big announcement about it.

At some point a piece of news about Rust — I don''t even remember exactly what it was — cut through the noise and landed. Something clicked. I decided it was time to actually try it.

### First contact

The first time I wrote Rust code, I knew immediately this was not going to be like anything I had tried before.

It introduced me to concepts I had never encountered in any of my years of programming. The **borrow checker**. **Ownership**. The idea that memory safety could be enforced at compile time, not at runtime — not through garbage collection, not through careful discipline, but by the language itself refusing to compile code that could cause a problem.

```rust
fn main() {
    let name = String::from("Trian");
    let greeting = say_hello(name); // ownership moves into the function
    println!("{}", greeting);
    // println!("{}", name); // compile error: value moved, can''t use it here
}
fn say_hello(s: String) -> String {
    format!("Hello, {}!", s)
}
```

It was hard. The compiler was strict in ways that felt almost confrontational at first. You''d write something that looked completely reasonable and the compiler would reject it and explain exactly why your logic was unsafe. Not rude about it — actually quite helpful — but firm.

But I kept going. And the more I tried, the more the concepts started to settle.

**Ownership** is Rust''s core memory management mechanism. In C/C++ you manage memory manually, which is error-prone. In Java, a garbage collector cleans it up at runtime. Rust takes a third path: Ownership. Every value in Rust has a variable called its *owner*. There can only be one owner at a time, and when the owner goes out of scope, the value is automatically dropped. If you pass a value to another function, the ownership "moves" to that function, and the original variable becomes invalid. This technical guarantee ensures memory safety with absolutely zero runtime overhead.

**Lifetimes** are the compiler''s way of checking references (borrows). Since Rust lets you reference data without taking ownership, there is a risk of a "dangling reference" — a reference to data that has already been cleared from memory. To prevent this, Rust uses lifetimes (often annotated with syntax like `''a`). A lifetime is a static analysis parameter that proves to the borrow checker that a reference is valid for exactly as long as the data it points to is alive. It''s essentially the compiler verifying: *you cannot use this reference because the owner of the data has already been dropped.*

**Traits** are Rust''s approach to polymorphism and shared behavior, similar to Java''s interfaces but much more powerful. Instead of inheriting behavior from parent classes, you define traits to describe capabilities (e.g., `Display` for things that can be printed, or `Serialize` for things that can be converted to JSON). You can implement traits for any type, including those you don''t own (like standard library types), which enables highly composable, decoupled, and clean code architectures without the baggage of deep class inheritance trees.

**Macros** are metaprogramming tools that look like functions (marked with a `!`, like `println!`) but behave differently. Instead of executing code at runtime, macros expand into code at compile time. Rust macros are "hygienic", meaning they don''t accidentally mess with variables in the scope they are called in. They allow you to write boilerplate-free code, perform compile-time checks, and define domain-specific syntax inside Rust itself.

On a personal note, beyond these technical features, **I absolutely love how Rust''s syntax is written**. Coming from the verbosity of Java and the wildcard nature of JavaScript/TypeScript, Rust''s syntax feels incredibly clean, expressive, and deliberate. Pattern matching with the `match` control flow is an absolute joy, expression-based blocks make code flow naturally without redundant return statements, and the functional-style combinators (`.map()`, `.and_then()`, `.filter()`) make data transformations look beautiful and readable.

## Running on Rust: Personal Projects and Small Infra

Over the last few years, I started transitioning to Rust for my personal projects and freelance work. I mostly build backend services with it, and the reasons are simple: memory footprint and deployment efficiency.

In the JVM world, a simple Spring Boot app might easily idle at 200MB–400MB of RAM. If you want to host five different microservices for various side projects, you''d need a beefy server just to keep them running. With Rust, a compiled binary is extremely small and typically idles at a mere 10MB–20MB of RAM. It handles high throughput with almost zero CPU overhead, and compile-time checks mean it rarely crashes in production.

Because of this efficiency, I can run multiple Rust backends on a very small, inexpensive cloud infrastructure without breaking a sweat.

In fact, **this very website** (`portfolio-web`), along with my other apps running under the `trian.space` domain, are all running on top of **[Shipyard](/projects/shipyard)**.

Shipyard is my personal open-source project — a self-hosted Platform-as-a-Service (PaaS) that behaves like a private Vercel or Heroku. I built it completely on top of Rust. It communicates with Docker via WebSockets, automatically manages container deployments, handles SSL certificates, orchestrates Docker Swarms, and streams real-time deployment logs. Building Shipyard in Rust allowed me to construct a highly reliable, concurrent orchestration system that uses almost no system resources.

## Conclusion: A Shift in the Mental Model

At the end of the day, I love using Rust not because of the hype, and not because it''s the popular language that everyone on the internet is talking about.

I use Rust because it fundamentally changes the way we think about writing code.

The concepts that Rust introduces aren''t arbitrary rules meant to make your life harder. In fact, even if Rust had never been created, its mental model represents how we as programmers *should* be thinking about our code anyway. We should always be asking:
- Who owns this data?
- When is this memory allocated?
- How long does this reference need to exist?
- When can this resource be safely freed?

Java hides these questions behind the Garbage Collector, and C makes them dangerous. Rust brings them to the forefront, forces you to answer them at compile time, and rewards you with software that is both blazingly fast and rock-solid.

---

Thank you so much for taking the time to read my thoughts! If you want to discuss this post, share your own journey, or talk about Rust and Java, feel free to reach out. You can find all my details and contact form on my [contact](/contact) page. I''d love to hear your perspective!', true, 'Let''s Get Rusty 🦀', 'Perjalanan pribadi dari ngoprek APK dan Eclipse sampai jatuh cinta sama Rust — dan kenapa Java akan selalu jadi bahasa yang membentuk cara pikirku soal kode.', '> **Disclaimer:** Semua yang ada di tulisan ini murni pemikiran dan opini pribadi. Kamu boleh setuju, boleh juga nggak — dan itu sama sekali nggak masalah. Mari *agree to disagree*, dan tetap saling menghargai ya. 🦀

---

## Awal mula semuanya

Pertemuan pertamaku yang sebenarnya dengan dunia pemrograman bukan lewat kursus atau buku teks. Semuanya dimulai dari ngoprek APK dan *flashing* custom ROM di Android.

Waktu itu aku lumayan dalam di dunia itu — *patching* aplikasi, ngubah file sistem, dan ngulik apa saja yang ada di balik layar. Sampai di satu titik, ada satu pikiran yang tiba-tiba lewat di kepala: *Selama ini aku cuma memodifikasi buatan orang lain. Gimana kalau aku beneran bikin sesuatu sendiri?*

Pertanyaan sederhana itu mengubah segalanya.

## Eclipse, NetBeans, dan bahasa bernama Java

Aku mulai cari tahu gimana cara bikin aplikasi Android. Tool pertama yang kutemui waktu itu adalah Eclipse, NetBeans, dan Android Studio — dan bahasa pemrograman yang selalu hadir di semuanya adalah **Java**.

Aku berangkat dari nol besar. Nggak ada latar belakang ilmu komputer, nggak pernah ikut kelas *coding*, nggak ada pengalaman sebelumnya. Cuma modal rasa penasaran dan waktu luang yang lumayan banyak. Aku mulai belajar Java dari dasar banget.

## Dunia kuliah terasa beda

Lalu aku masuk kuliah, dan di semester pertama langsung ketemu mata kuliah algoritma dan struktur data. Bahasa yang dipakai? **C**.

C adalah bahasa tersulit yang pernah kupelajari — nomor dua setelah Assembly. Nggak ada yang jagain atau bantuin di belakang layar. Kamu atur memori sendiri, mikir pakai *pointer*, salah sedikit langsung *crash*. Memang brutal, tapi justru dari situ aku paham gimana mesin sebenarnya bekerja di balik semua abstraksi.

Setelah C, aku sempat lewat PHP, JavaScript, dan beberapa bahasa lain di sepanjang jalan. Tapi sebanyak apa pun bahasa yang kucoba, **Java selalu terasa seperti rumah**.

## Kenapa Java terasa seperti rumah

Sampai sekarang pun aku nggak sepenuhnya paham kenapa. Tapi kurasa intinya di sini: Java adalah bahasa OOP dengan aturan yang masuk akal begitu kamu memahaminya.

*Type safety*. Objek. *Method*. Struktur yang rapi. *Separation of concerns*. *Blueprint* — dalam bentuk *interface* dan *abstract class* — yang memaksamu untuk *berpikir* soal desain dulu sebelum menulis satu baris logika pun.

```java
interface UserRepository {
    User findById(long id);
    void save(User user);
}
class SqlUserRepository implements UserRepository {
    private final Database db;
    SqlUserRepository(Database db) { this.db = db; }
    @Override
    public User findById(long id) {
        return db.query("SELECT * FROM users WHERE id = ?", id, User.class);
    }
    @Override
    public void save(User user) { db.execute("INSERT INTO users ...", user); }
}
class UserService {
    private final UserRepository repo;
    UserService(UserRepository repo) { this.repo = repo; }
    public User getUser(long id) { return repo.findById(id); }
}
```

Buat seseorang yang mulai dari nol, ini rasanya seperti pencerahan. Definisikan kontraknya dulu. Implementasikan secara terpisah. *Compiler* bakal menegakkan setiap aturan — salah tipe data, lupa implementasi *method*, kodenya nggak akan mau di-*compile*.

Dan tentu saja, ada **Garbage Collector (GC)**. Di Java, manajemen memori sepenuhnya otomatis. Kamu bikin objek pakai `new`, pakai, lalu lupakan. Di balik layar, JVM menjalankan *background thread* yang secara berkala mengecek *heap*, melacak referensi yang masih aktif, dan otomatis membersihkan objek yang sudah nggak terjangkau lagi. Buat pemula, ini berasa seperti sulap. Aku nggak perlu pusing soal *memory leak*, *dangling pointer*, atau manggil `free()` secara manual seperti waktu pakai C. GC jadi jaring pengamanku, bikin aku bisa fokus sepenuhnya membangun fitur.

Java adalah bahasa yang membentuk seluruh *mental model*-ku tentang seperti apa seharusnya pemrograman itu. Kode harus terstruktur. Setiap bagian harus punya tanggung jawab yang jelas. Arsitektur itu penting. Sejak momen aku paham itu, cara pandang itu nggak pernah hilang lagi.

Dan sejak saat itu, aku terus menulis Java dalam berbagai bentuk.

## Tapi nggak ada sistem yang sempurna

Java itu hebat. Tapi Java juga berat.

Kasih Java RAM 8GB, dan dia pasti nemu cara buat menghabiskan semuanya. Waktu *startup* JVM, *overhead* memori, dan betapa panjangnya beberapa *pattern* — semuanya adalah biaya nyata. Kamu menukar performa dan efisiensi sumber daya demi produktivitas developer dan kematangan ekosistem. Di banyak konteks, kompromi itu sangat masuk akal, tapi tetap saja itu sebuah kompromi.

*Garbage Collector*, walaupun sangat nyaman, bukan sesuatu yang gratis. Dia butuh ekstra memori untuk melacak referensi, dan memunculkan jeda *"Stop-the-World"* di mana seluruh aplikasi berhenti sejenak untuk membersihkan *heap*. Akibatnya, bahkan backend Java yang sederhana pun butuh *container* yang lumayan besar supaya bisa berjalan nyaman tanpa kehabisan memori.

<img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTuuFof6n24fdtlHURawv4KSmu__Ju5x1Me_L_aNvdPz_UpJO9dOj1OkCxY&s=10" alt="Java memakan habis seluruh RAM" style="max-width: 300px; width: 100%; display: block; margin: 1.5rem auto; border-radius: 8px;" />

Selama bertahun-tahun, aku menerima kompromi-kompromi itu begitu saja tanpa banyak berpikir.

## Perkenalan dengan Rust — dan gimana aku sampai di sini

### 2018: Node.js dan rasa penasaran

Di tahun 2018 aku mencoba Node.js untuk pertama kalinya. Dan seperti biasa, rasa penasaranku nggak membiarkan aku sekadar memakainya — aku harus tahu gimana cara kerjanya di dalam.

Jadi aku mulai menggali. Ternyata Node.js dibangun di atas V8, mesin JavaScript milik Google, dan di lapisan *binding*-nya ada yang bersinggungan dengan Rust. Itu pertama kalinya aku benar-benar membaca kata "Rust" dalam konteks teknis yang terasa relevan buatku.

Tapi waktu itu aku nggak lanjut mendalami. Cuma kucatat, kusimpan di sudut kepala, lalu lanjut jalan lagi.

### Masa-masa frontend

Beberapa waktu setelah itu aku cukup dalam di ekosistem frontend — membangun berbagai hal di web, mengeksplorasi *tooling*, dan makin nyaman dengan dunia JavaScript. Seru banget, selalu ada hal baru untuk dicoba.

Lalu sesuatu yang menarik mulai terjadi. Tool-tool yang sudah sehari-hari kupakai mulai menyebut Rust secara diam-diam di *release notes* dan blog mereka. Vite, yang sudah lama kupakai, mulai mengadopsi *tooling* berbasis Rust di *build pipeline*-nya. Ekosistem di bawah kakiku mulai berubah pelan-pelan tanpa pengumuman heboh.

Sampai di satu titik, sebuah berita tentang Rust — aku bahkan lupa persisnya berita apa — berhasil menembus kebisingan dan langsung nyantol. Ada sesuatu yang *klik*. Aku memutuskan: ini waktunya buat beneran nyoba.

### Kontak pertama

Pertama kali aku menulis kode Rust, aku langsung tahu ini bakal berbeda dari semua bahasa yang pernah kucoba sebelumnya.

Rust memperkenalkanku pada konsep-konsep yang belum pernah kutemui sepanjang tahun-tahun belajarku. **Borrow checker**. **Ownership**. Gagasan bahwa keamanan memori bisa dijamin saat *compile time*, bukan saat *runtime* — bukan lewat *garbage collection*, bukan pula mengandalkan disiplin manusia semata, melainkan lewat bahasanya sendiri yang menolak meng-*compile* kode yang berpotensi bermasalah.

```rust
fn main() {
    let name = String::from("Trian");
    let greeting = say_hello(name); // ownership berpindah (move) ke dalam fungsi
    println!("{}", greeting);
    // println!("{}", name); // compile error: value sudah di-move, nggak bisa dipakai lagi di sini
}
fn say_hello(s: String) -> String {
    format!("Hello, {}!", s)
}
```

Susah banget awalnya. *Compiler*-nya ketat dengan cara yang terasa hampir konfrontatif di hari-hari pertama. Kamu nulis sesuatu yang kelihatan sangat masuk akal, eh *compiler*-nya nolak sambil menjelaskan persis kenapa logikamu nggak aman. Nggak kasar sih — malah sangat membantu — tapi tegas banget.

Tapi aku terus jalan. Dan makin sering dicoba, makin kerasa masuk akal konsep-konsepnya.

**Ownership** adalah mekanisme inti manajemen memori di Rust. Di C/C++ kamu atur memori manual, dan itu rawan salah. Di Java, *garbage collector* yang bersih-bersih saat *runtime*. Rust mengambil jalan ketiga: *Ownership*. Setiap nilai di Rust punya satu variabel yang disebut *owner*. Dalam satu waktu hanya boleh ada satu *owner*, dan begitu *owner*-nya keluar dari *scope*, nilai itu otomatis dihapus (*dropped*). Kalau kamu melempar nilai ke fungsi lain, *ownership*-nya "berpindah" (*move*) ke fungsi tersebut, dan variabel asalnya jadi nggak valid lagi. Jaminan teknis ini memastikan keamanan memori dengan **nol** *overhead* saat *runtime*.

**Lifetimes** adalah cara *compiler* memeriksa referensi (*borrow*). Karena Rust mengizinkan kita meminjam data tanpa mengambil alih *ownership*, ada risiko munculnya *"dangling reference"* — referensi ke data yang sebenarnya sudah dihapus dari memori. Untuk mencegahnya, Rust memakai *lifetimes* (sering ditulis dengan sintaks seperti `''a`). *Lifetime* adalah parameter analisis statis yang membuktikan ke *borrow checker* bahwa sebuah referensi dijamin valid selama data aslinya masih hidup. Intinya *compiler* sedang memastikan: *kamu nggak boleh pakai referensi ini karena pemilik datanya sudah lebih dulu dihapus.*

**Traits** adalah pendekatan Rust untuk polimorfisme dan berbagi perilaku, mirip *interface* di Java tapi jauh lebih fleksibel. Alih-alih mewarisi perilaku dari *parent class*, kamu mendefinisikan *trait* untuk menggambarkan kapabilitas (misalnya `Display` untuk sesuatu yang bisa dicetak, atau `Serialize` untuk sesuatu yang bisa diubah jadi JSON). Kamu bisa mengimplementasikan *trait* untuk tipe data apa pun — termasuk tipe dari *standard library* yang bukan buatanmu — sehingga arsitektur kode jadi jauh lebih *composable*, *decoupled*, dan bersih tanpa beban pohon *inheritance* yang dalam.

**Macros** adalah alat *metaprogramming* yang sekilas terlihat seperti fungsi (ditandai dengan `!`, seperti `println!`), tapi cara kerjanya beda. Alih-alih dijalankan saat *runtime*, *macro* diekspansi menjadi kode saat *compile time*. *Macro* di Rust bersifat *"hygienic"*, artinya nggak bakal nggak sengaja bentrok sama variabel di *scope* tempat dia dipanggil. Ini bikin kita bisa menghilangkan *boilerplate*, melakukan pengecekan saat *compile time*, sampai bikin sintaks khusus di dalam Rust sendiri.

Secara pribadi, di luar semua fitur teknis itu, **aku beneran jatuh cinta sama cara sintaks Rust ditulis**. Datang dari Java yang cukup panjang dan JavaScript/TypeScript yang serba bebas, sintaks Rust terasa sangat rapi, ekspresif, dan penuh kesengajaan. *Pattern matching* lewat `match` rasanya nikmat banget dipakai, blok berbasis ekspresi bikin alur kode mengalir alami tanpa `return` berulang-ulang, dan *combinator* bergaya fungsional (`.map()`, `.and_then()`, `.filter()`) bikin transformasi data jadi enak dibaca.

## Jalan di atas Rust: Proyek Pribadi dan Infra Ringan

Selama beberapa tahun terakhir, aku mulai beralih ke Rust untuk proyek-proyek pribadi dan kerjaan *freelance*. Sebagian besar kupakai buat bikin layanan backend, dan alasannya sederhana: penggunaan memori dan efisiensi *deployment*.

Di ekosistem JVM, satu aplikasi Spring Boot sederhana saja bisa gampang *idle* di 200MB–400MB RAM. Kalau kamu mau nge-*host* lima *microservice* berbeda untuk proyek sampingan, kamu butuh server yang lumayan besar cuma buat bikin semuanya tetap nyala. Dengan Rust, *binary* hasil kompilasinya sangat kecil dan biasanya cuma *idle* di 10MB–20MB RAM. *Throughput*-nya tinggi dengan beban CPU yang nyaris nggak berasa, dan pengecekan saat *compile time* bikin aplikasinya jarang banget *crash* di produksi.

Karena efisiensi ini, aku bisa menjalankan beberapa backend Rust sekaligus di infrastruktur *cloud* kecil yang hemat biaya tanpa bikin server ngos-ngosan.

Faktanya, **website ini sendiri** (`portfolio-web`), bareng aplikasi-aplikasiku yang lain di bawah domain `trian.space`, semuanya berjalan di atas **[Shipyard](/projects/shipyard)**.

Shipyard adalah proyek *open-source* pribadiku — sebuah Platform-as-a-Service (PaaS) *self-hosted* yang bekerja mirip Vercel atau Heroku versi pribadi. Aku membangunnya sepenuhnya dengan Rust. Dia berkomunikasi dengan Docker lewat WebSockets, mengatur *deployment container* secara otomatis, mengurus sertifikat SSL, mengorkestrasi Docker Swarm, dan melakukan *streaming log deployment* secara *real-time*. Membangun Shipyard di atas Rust memungkinkanku merancang sistem orkestrasi konkuren yang sangat stabil sambil nyaris nggak memakan sumber daya server.

## Penutup: Pergeseran Cara Berpikir

Pada akhirnya, aku suka pakai Rust bukan karena ikut-ikutan *hype*, dan bukan karena bahasanya lagi populer dibicarakan orang di internet.

Aku pakai Rust karena ia benar-benar mengubah cara kita berpikir saat menulis kode.

Konsep-konsep yang dibawa Rust bukanlah aturan ribet yang sengaja dibuat untuk mempersulit hidup. Malah, kalaupun Rust nggak pernah diciptakan, *mental model*-nya adalah cara berpikir yang *seharusnya* memang kita pakai sebagai programmer. Kita seharusnya selalu bertanya:
- Siapa yang memiliki (*owns*) data ini?
- Kapan memori ini dialokasikan?
- Berapa lama referensi ini perlu ada?
- Kapan sumber daya ini aman untuk dibersihkan?

Java menyembunyikan pertanyaan-pertanyaan ini di balik *Garbage Collector*, sementara C membuatnya berbahaya kalau lengah. Rust membawanya ke permukaan, memaksamu menjawabnya sejak *compile time*, dan membalasnya dengan *software* yang super cepat sekaligus kokoh.

---

Terima kasih banyak sudah meluangkan waktu membaca celotehanku! Kalau kamu ingin berdiskusi soal tulisan ini, berbagi perjalanan belajarmu sendiri, atau ngobrol soal Rust dan Java, silakan mampir dan hubungi aku. Semua detail kontak dan formulirnya ada di halaman [kontak](/contact). Aku bakal senang banget dengar perspektifmu!')
on conflict (slug) do update set
  title_id = coalesce(nullif(public.blog_posts.title_id, ''), excluded.title_id),
  excerpt_id = coalesce(nullif(public.blog_posts.excerpt_id, ''), excluded.excerpt_id),
  content_id = coalesce(nullif(public.blog_posts.content_id, ''), excluded.content_id);

commit;
