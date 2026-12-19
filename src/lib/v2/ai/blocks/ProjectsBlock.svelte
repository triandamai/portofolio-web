<script lang="ts">
  import { PROJECTS, type ProjectMeta } from '$lib/content/index';
  import { Button, Chip, Icon, Shape } from '$lib/v2';
  import { COVERS, livePreviewImageUrl, projectHost, projectKind } from '$lib/v2/content';

  type Props = {
    slug?: string;
    slugs?: string[];
    filter?: 'all' | 'featured' | 'mobile' | 'web';
    onNavigate?: () => void;
  };
  let { slug, slugs, filter = 'featured', onNavigate }: Props = $props();

  let activeFilter = $state<'all' | 'featured' | 'mobile' | 'web'>('featured');
  $effect(() => {
    activeFilter = filter;
  });

  function resolveCover(p: ProjectMeta): string {
    if (p.thumbnailType === 'live_url') {
      return livePreviewImageUrl(p.thumbnailUrl || p.demo) || COVERS[p.slug] || '';
    }
    if (p.thumbnailType === 'image') {
      return p.thumbnailUrl || COVERS[p.slug] || '';
    }
    if (p.thumbnailType === 'none') return '';
    return p.thumbnailUrl || COVERS[p.slug] || '';
  }

  const spotlight = $derived(slug ? PROJECTS.find((p) => p.slug === slug) : undefined);

  const visibleProjects = $derived.by<ProjectMeta[]>(() => {
    if (slugs?.length) {
      return PROJECTS.filter((p) => slugs.includes(p.slug));
    }
    if (activeFilter === 'featured') return PROJECTS.filter((p) => p.featured);
    if (activeFilter === 'mobile') return PROJECTS.filter((p) => projectKind(p) === 'mobile');
    if (activeFilter === 'web') return PROJECTS.filter((p) => projectKind(p) === 'web');
    return PROJECTS;
  });

  const FILTERS: { value: 'featured' | 'all' | 'web' | 'mobile'; label: string }[] = [
    { value: 'featured', label: 'Featured' },
    { value: 'all', label: `All (${PROJECTS.length})` },
    { value: 'web', label: 'Web & Infra' },
    { value: 'mobile', label: 'Mobile' }
  ];
</script>

{#if spotlight}
  {@const cover = resolveCover(spotlight)}
  {@const host = projectHost(spotlight)}
  <article class="spotlight">
    <div class="spot-media">
      {#if cover}
        <img
          src={cover}
          alt="{spotlight.title} preview"
          loading="lazy"
          onerror={(e) => {
            const img = e.currentTarget as HTMLImageElement;
            const fb = COVERS[spotlight.slug];
            if (fb && !img.src.endsWith(fb)) img.src = fb;
          }}
        />
      {:else}
        <div class="placeholder">
          <Shape name="flower" size="96px" color="var(--hero-ink)" motion="spin" speed={28} />
        </div>
      {/if}
    </div>
    <div class="spot-body">
      <div class="meta">
        <span>{spotlight.year}</span>
        <span>{projectKind(spotlight) === 'mobile' ? 'Mobile' : 'Web / Backend'}</span>
        {#if host}<span>{host}</span>{/if}
      </div>
      <h3>{spotlight.title}</h3>
      <p>{spotlight.description}</p>
      <div class="chips">
        {#each spotlight.tech as t (t)}
          <Chip size="sm">{t}</Chip>
        {/each}
      </div>
      <div class="actions">
        <Button variant="filled" size="sm" trailingIcon="arrow_forward" href="/projects/{spotlight.slug}" onclick={onNavigate}>
          Open case study
        </Button>
        {#if spotlight.demo}
          <Button variant="tonal" size="sm" trailingIcon="open_in_new" href={spotlight.demo} target="_blank" rel="noopener noreferrer">
            Live
          </Button>
        {/if}
        {#if spotlight.repo}
          <Button variant="outlined" size="sm" icon="code" href={spotlight.repo} target="_blank" rel="noopener noreferrer">
            Source
          </Button>
        {/if}
      </div>
    </div>
  </article>
{:else}
  <div class="projects-wrap">
    {#if !slugs?.length}
      <div class="toolbar" role="group" aria-label="Filter projects">
        {#each FILTERS as f (f.value)}
          <Chip kind="filter" selected={activeFilter === f.value} onclick={() => (activeFilter = f.value)}>
            {f.label}
          </Chip>
        {/each}
      </div>
    {/if}

    <div class="grid">
      {#each visibleProjects as p (p.slug)}
        {@const cover = resolveCover(p)}
        {@const host = projectHost(p)}
        <a class="card" href="/projects/{p.slug}" onclick={onNavigate}>
          <div class="thumb">
            {#if cover}
              <img
                src={cover}
                alt="{p.title} screenshot"
                loading="lazy"
                onerror={(e) => {
                  const img = e.currentTarget as HTMLImageElement;
                  const fb = COVERS[p.slug];
                  if (fb && !img.src.endsWith(fb)) img.src = fb;
                }}
              />
            {:else}
              <div class="placeholder">
                <Shape name="cookie9" size="64px" color="var(--hero-ink)" motion="spin" speed={30} />
              </div>
            {/if}
          </div>
          <div class="body">
            <div class="meta">
              <span>{p.year}</span>
              {#if host}<span>{host} ↗</span>{/if}
            </div>
            <h4>{p.title}</h4>
            <p>{p.description}</p>
            <div class="chips">
              {#each p.tech.slice(0, 3) as t (t)}
                <span class="tag">{t}</span>
              {/each}
            </div>
          </div>
        </a>
      {/each}
    </div>

    <div class="footer-row">
      <Button variant="tonal" size="sm" trailingIcon="arrow_forward" href="/projects" onclick={onNavigate}>
        Browse all {PROJECTS.length} projects
      </Button>
    </div>
  </div>
{/if}

<style>
  .projects-wrap {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .card {
    display: flex;
    flex-direction: column;
    background: var(--sc-low);
    border-radius: var(--r-xl);
    overflow: hidden;
    text-decoration: none;
    color: inherit;
    transition: background-color .2s, transform .35s var(--spring-fast);
  }
  .card:hover {
    background: var(--sc);
    transform: translateY(-2px);
  }
  .thumb {
    aspect-ratio: 16 / 9;
    overflow: hidden;
    margin: 6px 6px 0;
    border-radius: calc(var(--r-xl) - 6px) calc(var(--r-xl) - 6px) var(--r-sm) var(--r-sm);
    background: var(--sc-high);
  }
  .thumb img,
  .spot-media img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top;
    display: block;
  }
  .placeholder {
    width: 100%;
    height: 100%;
    min-height: 140px;
    display: grid;
    place-items: center;
    background: var(--grad);
  }
  .body {
    padding: 14px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
  }
  .meta {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font: 600 11px/1 var(--font-mono);
    color: var(--on-surface-v);
  }
  h4 {
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 750;
    letter-spacing: -.015em;
  }
  .body p {
    font-size: 13.5px;
    color: var(--on-surface-v);
    display: -webkit-box;
    line-clamp: 3;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: auto;
    padding-top: 6px;
  }
  .tag {
    font: 500 11.5px/1 var(--font-mono);
    padding: 5px 9px;
    border-radius: var(--r-full);
    background: var(--sc-highest);
    color: var(--on-surface);
  }
  .footer-row {
    display: flex;
    justify-content: flex-end;
  }

  /* Spotlight */
  .spotlight {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
    gap: 16px;
    background: var(--sc-low);
    border-radius: var(--r-xl);
    padding: 14px;
    align-items: stretch;
  }
  .spot-media {
    border-radius: var(--r-lg);
    overflow: hidden;
    background: var(--sc-high);
    min-height: 180px;
  }
  .spot-body {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 6px 4px;
  }
  .spot-body h3 {
    font-family: var(--font-display);
    font-size: 26px;
    font-weight: 800;
    line-height: 1.05;
  }
  .spot-body p {
    font-size: 14.5px;
    color: var(--on-surface-v);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: auto;
    padding-top: 6px;
  }

  @media (max-width: 720px) {
    .grid,
    .spotlight {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
