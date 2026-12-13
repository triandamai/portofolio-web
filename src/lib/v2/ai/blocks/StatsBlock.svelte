<script lang="ts">
  import { PROJECTS } from '$lib/content/index';
  import { skillGroups } from '$lib/content/skills';
  import { trails } from '$lib/content/outdoors';
  import { Icon, Shape } from '$lib/v2';
  import type { ShapeName } from '$lib/v2/shapes';

  const totalSkills = skillGroups.reduce((acc, g) => acc + g.skills.length, 0);

  const items: { label: string; value: string; icon: string; shape: ShapeName; tone: string }[] = [
    { label: 'Experience', value: '6+ yrs', icon: 'work_history', shape: 'cookie4', tone: 'c1' },
    { label: 'Shipped', value: `${PROJECTS.length} builds`, icon: 'deployed_code', shape: 'clover4', tone: 'c2' },
    { label: 'Stack', value: `${totalSkills} tools`, icon: 'code', shape: 'sunny', tone: 'c3' },
    { label: 'Summits', value: `${trails.length} trails`, icon: 'landscape', shape: 'flower', tone: 'c1' }
  ];
</script>

<div class="stats" role="list" aria-label="Portfolio highlights">
  {#each items as item (item.label)}
    <div class="stat" role="listitem">
      <Shape name={item.shape} size="40px" color="var(--primary-c)">
        <span class="ico {item.tone}"><Icon name={item.icon} /></span>
      </Shape>
      <div class="meta">
        <span class="val">{item.value}</span>
        <span class="lbl">{item.label}</span>
      </div>
    </div>
  {/each}
</div>

<style>
  .stats {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
  }
  .stat {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 16px;
    background: var(--sc-low);
    border-radius: var(--r-lg);
    min-width: 0;
  }
  .ico {
    display: grid;
    place-items: center;
    color: var(--on-primary-c);
  }
  .ico :global(.msr) { font-size: 20px; }
  .meta { display: flex; flex-direction: column; min-width: 0; }
  .val {
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 750;
    line-height: 1.1;
    letter-spacing: -.02em;
  }
  .lbl {
    font: 600 11px/1.2 var(--font-mono);
    color: var(--on-surface-v);
    margin-top: 2px;
  }

  @media (max-width: 720px) {
    .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
</style>
