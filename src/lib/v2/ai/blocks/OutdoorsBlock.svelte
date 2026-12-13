<script lang="ts">
  import { trails } from '$lib/content/outdoors';
  import { Button, Icon } from '$lib/v2';

  type Props = {
    trailId?: string;
    onNavigate?: () => void;
  };
  let { trailId, onNavigate }: Props = $props();

  const visibleTrails = $derived(
    trailId ? trails.filter((t) => t.id === trailId) : trails.slice(0, 4)
  );
</script>

<div class="outdoors-wrap">
  <div class="grid" class:single={visibleTrails.length === 1}>
    {#each visibleTrails as t (t.id)}
      <a class="trail" href="/outdoors/{t.id}" onclick={onNavigate}>
        <div class="head">
          <span class="elev"><Icon name="landscape" /> {t.elevation ?? 'Summit'}</span>
          <span class="yr">{t.date}</span>
        </div>
        <h4>{t.name}</h4>
        <div class="loc">{t.location}{#if t.distance} · {t.distance}{/if}</div>
        <p class:full={visibleTrails.length === 1}>{t.description}</p>
      </a>
    {/each}
  </div>

  <div class="footer">
    <Button variant="tonal" size="sm" trailingIcon="arrow_forward" href="/outdoors" onclick={onNavigate}>
      Open outdoors.log ({trails.length} trails)
    </Button>
  </div>
</div>

<style>
  .outdoors-wrap {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .grid.single {
    grid-template-columns: minmax(0, 1fr);
  }
  .trail {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 16px 18px;
    background: var(--sc-low);
    border-radius: var(--r-xl);
    text-decoration: none;
    color: inherit;
    transition: background-color .2s, transform .3s var(--spring-fast);
  }
  .trail:hover {
    background: var(--sc);
    transform: translateY(-2px);
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font: 600 11.5px/1 var(--font-mono);
    color: var(--primary);
  }
  .elev {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .elev :global(.msr) { font-size: 16px; }
  .yr { color: var(--on-surface-v); }
  h4 {
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 750;
  }
  .loc {
    font: 500 12px/1.2 var(--font-mono);
    color: var(--on-surface-v);
  }
  p {
    font-size: 13.5px;
    color: var(--on-surface-v);
    margin-top: 2px;
    display: -webkit-box;
    line-clamp: 3;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  p.full {
    display: block;
    line-clamp: unset;
    -webkit-line-clamp: unset;
  }
  .footer {
    display: flex;
    justify-content: flex-end;
  }

  @media (max-width: 720px) {
    .grid { grid-template-columns: minmax(0, 1fr); }
  }
</style>
