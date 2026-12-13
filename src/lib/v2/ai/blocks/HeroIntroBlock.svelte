<script lang="ts">
  import { Button, Icon, Shape } from '$lib/v2';
  import type { ShapeName } from '$lib/v2/shapes';
  import { isExternalUrl, type NomiCatalogBlock } from '../nomi-blocks';

  type HeroIntroProps = Extract<NomiCatalogBlock, { type: 'HeroIntro' }>['props'];

  type Props = {
    props: HeroIntroProps;
    onNavigate?: () => void;
  };
  let { props: hero, onNavigate }: Props = $props();

  const TILE_STYLES: { shape: ShapeName; bg: string; tone: string; fallbackIcon: string }[] = [
    { shape: 'cookie4', bg: 'var(--primary-c)', tone: 'c1', fallbackIcon: 'account_balance' },
    { shape: 'clover4', bg: 'var(--tertiary-c)', tone: 'c2', fallbackIcon: 'bolt' },
    { shape: 'flower', bg: 'var(--secondary-c)', tone: 'c3', fallbackIcon: 'landscape' }
  ];

  function deriveMonogram(explicit: string | undefined, headline: string): string {
    if (explicit) return explicit;
    const words = headline
      .replace(/[^A-Za-z0-9\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return 'TD';
  }

  function opensInNewTab(url: string): boolean {
    return isExternalUrl(url) || url.toLowerCase().endsWith('.pdf');
  }

  const monogram = $derived(deriveMonogram(hero.monogram, hero.headline));
  const eyebrow = $derived(
    hero.eyebrow ||
      (hero.bio ? hero.subtitle : hero.subtitle && hero.subtitle.length <= 90 ? hero.subtitle : '')
  );
  const bio = $derived(
    hero.bio || (!hero.eyebrow && hero.subtitle && hero.subtitle.length > 90 ? hero.subtitle : '')
  );
  const hasHighlights = $derived(hero.highlights.length > 0);
</script>

<article class="hero-card">
  <div class="banner" class:has-highlights={hasHighlights}>
    <header class="id-row">
      <Shape name="cookie9" size="56px" color="var(--hero-ink)" motion="spin" speed={32}>
        <span class="monogram">{monogram}</span>
      </Shape>
      <div class="title-block">
        {#if eyebrow}
          <div class="eyebrow">{eyebrow}</div>
        {/if}
        {#if hero.headline}
          <h3>{hero.headline}</h3>
        {/if}
      </div>
    </header>

    {#if bio}
      <p class="bio">{bio}</p>
    {/if}

    {#if hero.badges.length > 0}
      <div class="badges">
        {#each hero.badges as badge (badge)}
          <span class="badge">{badge}</span>
        {/each}
      </div>
    {/if}

    {#if hero.actions.length > 0}
      <footer class="actions">
        {#each hero.actions as action, i (action.url + action.label)}
          {@const newTab = opensInNewTab(action.url)}
          <Button
            variant={i === 0 ? 'ink' : 'ink-outline'}
            size="sm"
            icon={action.icon}
            trailingIcon={!action.icon && newTab ? 'open_in_new' : undefined}
            href={action.url}
            target={newTab ? '_blank' : undefined}
            rel={newTab ? 'noopener noreferrer' : undefined}
            onclick={newTab ? undefined : onNavigate}
          >
            {action.label}
          </Button>
        {/each}
      </footer>
    {/if}
  </div>

  {#if hasHighlights}
    <div
      class="now-grid"
      class:cols-1={hero.highlights.length === 1}
      class:cols-2={hero.highlights.length === 2}
    >
      {#each hero.highlights as item, i (item.label + item.value)}
        {@const style = TILE_STYLES[i % TILE_STYLES.length]}
        {@const iconName = item.icon ?? style.fallbackIcon}
        {#if item.url}
          {@const newTab = opensInNewTab(item.url)}
          <a
            class="tile link"
            href={item.url}
            target={newTab ? '_blank' : undefined}
            rel={newTab ? 'noopener noreferrer' : undefined}
            onclick={newTab ? undefined : onNavigate}
          >
            <Shape name={style.shape} size="38px" color={style.bg}>
              <span class="ico {style.tone}"><Icon name={iconName} /></span>
            </Shape>
            <div class="tile-copy">
              {#if item.label}<div class="k">{item.label}</div>{/if}
              {#if item.value}<div class="v">{item.value}</div>{/if}
            </div>
          </a>
        {:else}
          <div class="tile">
            <Shape name={style.shape} size="38px" color={style.bg}>
              <span class="ico {style.tone}"><Icon name={iconName} /></span>
            </Shape>
            <div class="tile-copy">
              {#if item.label}<div class="k">{item.label}</div>{/if}
              {#if item.value}<div class="v">{item.value}</div>{/if}
            </div>
          </div>
        {/if}
      {/each}
    </div>
  {/if}
</article>

<style>
  .hero-card {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }

  .banner {
    background: var(--grad);
    color: var(--hero-ink);
    border-radius: var(--r-xl);
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .banner.has-highlights {
    border-radius: var(--r-xl) var(--r-xl) var(--r-md) var(--r-md);
  }

  .id-row {
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
  }
  .title-block {
    min-width: 0;
  }
  .monogram {
    font: 800 18px/1 var(--font-mono);
    color: var(--primary);
    letter-spacing: -.04em;
  }
  .eyebrow {
    font: 600 12px/1.2 var(--font-mono);
    opacity: .85;
  }
  h3 {
    font-family: var(--font-display);
    font-size: 28px;
    font-weight: 800;
    line-height: 1.05;
    letter-spacing: -.025em;
    margin-top: 2px;
  }

  .bio {
    font-size: 15px;
    line-height: 1.5;
    max-width: 60ch;
    opacity: .92;
  }

  .badges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .badge {
    font: 600 11.5px/1 var(--font-mono);
    padding: 6px 10px;
    border-radius: var(--r-full);
    background: color-mix(in srgb, var(--hero-ink) 14%, transparent);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .now-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
  .now-grid.cols-2 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .now-grid.cols-1 {
    grid-template-columns: minmax(0, 1fr);
  }

  .tile {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px 16px;
    background: var(--sc-low);
    border-radius: var(--r-lg);
    text-decoration: none;
    color: inherit;
    min-width: 0;
    transition: background-color .2s, border-radius .4s var(--spring);
  }
  .tile.link:hover {
    background: var(--sc);
    border-radius: var(--r-xl);
  }
  .tile-copy {
    min-width: 0;
  }
  .ico { display: grid; place-items: center; }
  .ico :global(.msr) { font-size: 19px; }
  .c1 { color: var(--on-primary-c); }
  .c2 { color: var(--on-tertiary-c); }
  .c3 { color: var(--on-secondary-c); }
  .k { font: 600 11px/1.2 var(--font-mono); color: var(--on-surface-v); }
  .v { font-size: 14px; font-weight: 600; line-height: 1.3; margin-top: 3px; }

  @container (max-width: 580px) {
    .now-grid,
    .now-grid.cols-2 {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
