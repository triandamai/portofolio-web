<script lang="ts">
  import experience from '$lib/content/experience.json';
  import { Icon } from '$lib/v2';

  type Props = {
    company?: string;
    limit?: number;
  };
  let { company, limit }: Props = $props();

  let expandedKey = $state<string | null>(null);
  $effect(() => {
    if (company) {
      const match = experience.find((j) => j.company === company);
      expandedKey = match ? match.company + match.period : null;
    } else {
      expandedKey = experience[0] ? experience[0].company + experience[0].period : null;
    }
  });

  const rows = $derived(limit ? experience.slice(0, limit) : experience);
  const isCurrent = (period: string) => /present/i.test(period);
  const shortPeriod = (period: string) => period.replace(/Present/i, 'now');

  function toggle(key: string) {
    expandedKey = expandedKey === key ? null : key;
  }
</script>

<ol class="timeline" aria-label="Work experience">
  {#each rows as job (job.company + job.period)}
    {@const key = job.company + job.period}
    {@const open = expandedKey === key}
    <li class="job" class:open>
      <button
        type="button"
        class="row"
        aria-expanded={open}
        onclick={() => toggle(key)}
      >
        <span class="when">{shortPeriod(job.period)}</span>
        <span class="what">
          <span class="role">{job.role}</span>
          <span class="co">{job.company}</span>
        </span>
        <span class="right">
          {#if isCurrent(job.period)}
            <span class="pill-now">Now</span>
          {:else}
            <span class="loc">{job.location.split(',')[0]}</span>
          {/if}
          <span class="chev" class:rot={open}><Icon name="expand_more" /></span>
        </span>
      </button>

      {#if open && job.highlights.length > 0}
        <ul class="highlights">
          {#each job.highlights as h (h)}
            <li>{h}</li>
          {/each}
        </ul>
      {/if}
    </li>
  {/each}
</ol>

<style>
  .timeline {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .job {
    background: var(--sc-low);
    border-radius: var(--r-sm);
    transition: background-color .2s, border-radius .35s var(--spring);
    overflow: hidden;
  }
  .job:first-child { border-radius: var(--r-xl) var(--r-xl) var(--r-sm) var(--r-sm); }
  .job:last-child { border-radius: var(--r-sm) var(--r-sm) var(--r-xl) var(--r-xl); }
  .job.open { background: var(--sc); border-radius: var(--r-xl); }

  .row {
    width: 100%;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    display: grid;
    grid-template-columns: 165px minmax(0, 1fr) auto;
    gap: 14px;
    align-items: center;
    padding: 14px 18px;
  }
  .when {
    font: 500 12px/1.3 var(--font-mono);
    color: var(--on-surface-v);
    font-variant-numeric: tabular-nums;
  }
  .what {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .role { font-weight: 650; font-size: 15.5px; }
  .co { font-size: 13.5px; color: var(--on-surface-v); }
  .right {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .pill-now {
    font: 700 10.5px/1 var(--font-mono);
    letter-spacing: .06em;
    text-transform: uppercase;
    padding: 5px 9px;
    border-radius: var(--r-full);
    background: var(--grad);
    color: var(--hero-ink);
  }
  .loc {
    font: 500 11.5px/1 var(--font-mono);
    color: var(--on-surface-v);
  }
  .chev {
    display: grid;
    place-items: center;
    color: var(--on-surface-v);
    transition: transform .25s var(--spring-fast);
  }
  .chev.rot { transform: rotate(180deg); }
  .chev :global(.msr) { font-size: 20px; }

  .highlights {
    margin: 0;
    padding: 0 18px 16px 36px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 13.5px;
    color: var(--on-surface-v);
  }

  @media (max-width: 680px) {
    .row { grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; }
    .when { grid-column: 1 / -1; }
  }
</style>
