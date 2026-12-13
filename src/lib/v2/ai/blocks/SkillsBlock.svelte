<script lang="ts">
  import { skillGroups, type SkillLevel } from '$lib/content/skills';
  import { Chip, Shape } from '$lib/v2';
  import type { ShapeName } from '$lib/v2/shapes';

  type Filter = 'all' | SkillLevel;
  type Props = {
    category?: string;
    level?: Filter;
  };
  let { category, level = 'all' }: Props = $props();

  let activeLevel = $state<Filter>('all');
  $effect(() => {
    activeLevel = level;
  });

  const LEVELS: { value: Filter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'daily', label: 'Daily' },
    { value: 'proficient', label: 'Proficient' },
    { value: 'exploring', label: 'Exploring' }
  ];
  const SHAPES: ShapeName[] = ['cookie4', 'clover4', 'sunny', 'gem'];

  const visibleGroups = $derived(
    category ? skillGroups.filter((g) => g.category === category) : skillGroups
  );
</script>

<div class="skills-wrap">
  <div class="toolbar" role="group" aria-label="Filter skills by level">
    {#each LEVELS as l (l.value)}
      <Chip kind="filter" selected={activeLevel === l.value} onclick={() => (activeLevel = l.value)}>
        {l.label}
      </Chip>
    {/each}
  </div>

  <div class="grid" class:single={visibleGroups.length === 1}>
    {#each visibleGroups as group, i (group.category)}
      <div class="group">
        <h4>
          <Shape name={SHAPES[i % SHAPES.length]} size="22px" color="var(--primary)" />
          {group.category}
        </h4>
        <p>{group.description}</p>
        <div class="chips">
          {#each group.skills as s (s.name)}
            <span
              class="skill"
              data-l={s.level}
              class:dim={activeLevel !== 'all' && s.level !== activeLevel}
              title={s.note}
            >
              <span class="lv"></span>{s.name}
            </span>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</div>

<style>
  .skills-wrap {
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
    gap: 10px;
  }
  .grid.single {
    grid-template-columns: minmax(0, 1fr);
  }
  .group {
    background: var(--sc-low);
    border-radius: var(--r-xl);
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  h4 {
    font-size: 17px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  p {
    font-size: 13px;
    color: var(--on-surface-v);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .skill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 30px;
    padding-inline: 10px 12px;
    border-radius: var(--r-full);
    font-size: 13px;
    font-weight: 500;
    transition: opacity .25s, transform .3s var(--spring-fast);
  }
  .lv { width: 8px; height: 8px; border-radius: 50%; }
  .skill[data-l='daily'] { background: var(--primary-c); color: var(--on-primary-c); }
  .skill[data-l='daily'] .lv { background: var(--grad-strong); }
  .skill[data-l='proficient'] { background: var(--sc-highest); color: var(--on-surface); }
  .skill[data-l='proficient'] .lv { background: var(--secondary); }
  .skill[data-l='exploring'] { box-shadow: inset 0 0 0 1px var(--outline); color: var(--on-surface-v); }
  .skill[data-l='exploring'] .lv { box-shadow: inset 0 0 0 2px var(--tertiary); }
  .skill.dim { opacity: .22; transform: scale(.96); }

  @media (max-width: 720px) {
    .grid { grid-template-columns: minmax(0, 1fr); }
  }
</style>
