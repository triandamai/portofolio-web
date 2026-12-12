<script lang="ts">
  import { enhance } from '$app/forms';
  import { goto } from '$app/navigation';
  import { Button, Card, Chip, Icon, SectionHeader, Shape, snackbar } from '$lib/v2';
  import type { AnalyticsRange } from '$lib/server/analytics';

  let { data, form } = $props();

  const RANGES: { value: AnalyticsRange; label: string }[] = [
    { value: '7d', label: '7 days' },
    { value: '30d', label: '30 days' },
    { value: '90d', label: '90 days' },
    { value: 'all', label: 'All time' }
  ];

  let hoveredIdx = $state<number | null>(null);
  let clearDialog = $state<HTMLDialogElement | null>(null);
  let clearing = $state(false);

  const summary = $derived(data.summary);
  const maxDaily = $derived(Math.max(1, ...summary.dailySeries.map((d) => d.views)));
  const activePoint = $derived(
    hoveredIdx !== null ? summary.dailySeries[hoveredIdx] : summary.dailySeries[summary.dailySeries.length - 1]
  );

  const blogShare = $derived(
    summary.totalViews > 0 ? Math.round((summary.blogViews / summary.totalViews) * 100) : 0
  );

  $effect(() => {
    if (form?.cleared) {
      snackbar.show('Analytics data cleared');
    }
  });

  function selectRange(r: AnalyticsRange) {
    goto(`/admin?range=${r}`, { keepFocus: true, noScroll: true });
  }

  function openClearDialog() {
    if (!clearDialog) return;
    clearDialog.returnValue = '';
    clearDialog.showModal();
  }

  function handleDialogClose() {
    if (!clearDialog) return;
    clearDialog.returnValue = '';
  }

  function deviceIcon(type: string): string {
    if (type === 'mobile') return 'smartphone';
    if (type === 'tablet') return 'tablet_mac';
    return 'laptop_mac';
  }

  function formatRelative(ts: number): string {
    const diff = Math.max(0, Date.now() - ts);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }
</script>

<svelte:head>
  <title>Analytics · Admin · Trian Damai</title>
</svelte:head>

<section class="page">
  <SectionHeader
    level={1}
    file="admin/analytics"
    title="Analytics"
    description="Privacy-friendly traffic overview. No cookies or third-party trackers."
  >
    {#snippet actions()}
      <div class="header-actions">
        <div class="range-group" role="group" aria-label="Time range">
          {#each RANGES as r (r.value)}
            <Chip kind="filter" selected={summary.range === r.value} onclick={() => selectRange(r.value)}>
              {r.label}
            </Chip>
          {/each}
        </div>
        <Button variant="outlined" size="xs" icon="delete_sweep" onclick={openClearDialog} disabled={summary.totalViews === 0}>
          Reset
        </Button>
      </div>
    {/snippet}
  </SectionHeader>

  <!-- KPI Row -->
  <div class="kpis">
    <Card variant="gradient" radius="var(--r-xl) var(--r-xl) var(--r-xl) var(--r-sm)" class="kpi">
      <div class="kpi-top">
        <span class="kpi-label">Page views</span>
        <Icon name="visibility" size={20} />
      </div>
      <div class="kpi-val">{summary.totalViews.toLocaleString()}</div>
      <div class="kpi-sub">
        {#if summary.viewsChangePct !== null}
          <span class="delta" class:up={summary.viewsChangePct >= 0}>
            {summary.viewsChangePct >= 0 ? '+' : ''}{summary.viewsChangePct}% vs prev period
          </span>
        {:else}
          All recorded views
        {/if}
      </div>
    </Card>

    <Card variant="filled" radius="var(--r-xl)" class="kpi">
      <div class="kpi-top">
        <span class="kpi-label">Unique visitors</span>
        <Shape name="cookie4" size="32px" color="var(--primary-c)">
          <span class="ico-p"><Icon name="group" size={18} /></span>
        </Shape>
      </div>
      <div class="kpi-val">{summary.uniqueVisitors.toLocaleString()}</div>
      <div class="kpi-sub">Daily anonymized sessions</div>
    </Card>

    <Card variant="filled" radius="var(--r-xl)" class="kpi">
      <div class="kpi-top">
        <span class="kpi-label">Blog views</span>
        <Shape name="clover4" size="32px" color="var(--tertiary-c)">
          <span class="ico-t"><Icon name="article" size={18} /></span>
        </Shape>
      </div>
      <div class="kpi-val">{summary.blogViews.toLocaleString()}</div>
      <div class="kpi-sub">{blogShare}% of total traffic</div>
    </Card>

    <Card href="/admin/blog" variant="filled" radius="var(--r-xl) var(--r-sm) var(--r-xl) var(--r-xl)" class="kpi">
      <div class="kpi-top">
        <span class="kpi-label">Blog posts</span>
        <Shape name="flower" size="32px" color="var(--secondary-c)">
          <span class="ico-s"><Icon name="edit_note" size={18} /></span>
        </Shape>
      </div>
      <div class="kpi-val">{data.blogStats.total}</div>
      <div class="kpi-sub">{data.blogStats.published} published · {data.blogStats.drafts} drafts</div>
    </Card>
  </div>

  <!-- Daily Traffic Chart -->
  <Card variant="filled" radius="var(--r-xxl) var(--r-xxl) var(--r-xl) var(--r-xl)" class="panel">
    <div class="panel-head">
      <div>
        <h2>Daily traffic</h2>
        <p class="muted">Views per day across the selected window</p>
      </div>
      {#if activePoint}
        <div class="chart-readout" aria-live="polite">
          <span class="readout-date">{activePoint.label}</span>
          <strong>{activePoint.views} {activePoint.views === 1 ? 'view' : 'views'}</strong>
          <span class="muted">· {activePoint.visitors} unique</span>
        </div>
      {/if}
    </div>

    {#if summary.totalViews === 0}
      <div class="empty">
        <Icon name="monitoring" size={32} />
        <p>No visits recorded in this period yet. Public page visits will appear here automatically.</p>
      </div>
    {:else}
      <div class="chart" role="img" aria-label="Daily page views bar chart">
        {#each summary.dailySeries as pt, idx (pt.date)}
          {@const heightPct = Math.max(pt.views > 0 ? 6 : 2, Math.round((pt.views / maxDaily) * 100))}
          <button
            type="button"
            class="bar-col"
            class:active={hoveredIdx === idx}
            onmouseenter={() => (hoveredIdx = idx)}
            onfocus={() => (hoveredIdx = idx)}
            onmouseleave={() => (hoveredIdx = null)}
            aria-label="{pt.label}: {pt.views} views, {pt.visitors} unique visitors"
          >
            <span class="bar-track">
              <span class="bar-fill" class:zero={pt.views === 0} style:height="{heightPct}%"></span>
            </span>
          </button>
        {/each}
      </div>
      <div class="chart-axis" aria-hidden="true">
        <span>{summary.dailySeries[0]?.label}</span>
        <span>{summary.dailySeries[Math.floor(summary.dailySeries.length / 2)]?.label}</span>
        <span>{summary.dailySeries[summary.dailySeries.length - 1]?.label}</span>
      </div>
    {/if}
  </Card>

  <!-- Top Pages & Top Blog Posts -->
  <div class="grid-2">
    <Card variant="filled" radius="var(--r-xl)" class="panel">
      <div class="panel-head">
        <h2 id="top-pages-title">Top pages</h2>
        <span class="muted mono">{summary.topPages.length} routes</span>
      </div>

      {#if summary.topPages.length === 0}
        <p class="muted">No page views yet.</p>
      {:else}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div tabindex="0" role="region" aria-labelledby="top-pages-title" class="table-wrapper">
          <table class="data-table pages-table">
            <thead>
              <tr>
                <th>Path</th>
                <th class="num">Views</th>
                <th class="num">Unique</th>
                <th class="num">Share</th>
              </tr>
            </thead>
            <tbody>
              {#each summary.topPages as row (row.label)}
                <tr>
                  <th scope="row" class="mono path-cell">
                    <a href={row.label} target="_blank" rel="noopener noreferrer">{row.label}</a>
                  </th>
                  <td class="num">{row.views}</td>
                  <td class="num">{row.visitors}</td>
                  <td class="num">
                    <div class="share-cell">
                      <span>{row.share}%</span>
                      <span class="mini-bar" aria-hidden="true"><span style:width="{row.share}%"></span></span>
                    </div>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </Card>

    <Card variant="filled" radius="var(--r-xl)" class="panel">
      <div class="panel-head">
        <h2>Top blog posts</h2>
        <Button variant="text" size="xs" href="/admin/blog" trailingIcon="arrow_forward">Manage</Button>
      </div>

      {#if data.topPosts.length === 0}
        <div class="empty compact">
          <p class="muted">No blog post views recorded in this period.</p>
          <Button variant="tonal" size="xs" icon="add" href="/admin/blog/new">Write a post</Button>
        </div>
      {:else}
        <ul class="rank-list">
          {#each data.topPosts as post (post.slug)}
            <li>
              <a href="/admin/blog/{post.slug}" class="rank-row">
                <div class="rank-main">
                  <span class="rank-title">{post.title}</span>
                  <span class="mono muted">/blog/{post.slug}</span>
                </div>
                <div class="rank-stat">
                  <strong>{post.views}</strong>
                  <span class="muted">{post.visitors} unique</span>
                </div>
              </a>
            </li>
          {/each}
        </ul>
      {/if}
    </Card>
  </div>

  <!-- Referrers, Devices, Browsers -->
  <div class="grid-3">
    <Card variant="filled" radius="var(--r-xl)" class="panel">
      <div class="panel-head">
        <h2>Referrers</h2>
      </div>
      {#if summary.topReferrers.length === 0}
        <p class="muted">No referrer data yet.</p>
      {:else}
        <ul class="meter-list">
          {#each summary.topReferrers as ref (ref.source)}
            <li>
              <div class="meter-row">
                <span class="mono">{ref.source}</span>
                <span class="muted">{ref.views} ({ref.share}%)</span>
              </div>
              <div class="meter-track"><div class="meter-fill" style:width="{ref.share}%"></div></div>
            </li>
          {/each}
        </ul>
      {/if}
    </Card>

    <Card variant="filled" radius="var(--r-xl)" class="panel">
      <div class="panel-head">
        <h2>Devices</h2>
      </div>
      <ul class="meter-list">
        {#each summary.devices as dev (dev.type)}
          <li>
            <div class="meter-row">
              <span class="with-ico"><Icon name={deviceIcon(dev.type)} size={18} />{dev.label}</span>
              <span class="muted">{dev.views} ({dev.share}%)</span>
            </div>
            <div class="meter-track"><div class="meter-fill secondary" style:width="{dev.share}%"></div></div>
          </li>
        {/each}
      </ul>
    </Card>

    <Card variant="filled" radius="var(--r-xl)" class="panel">
      <div class="panel-head">
        <h2>Browsers</h2>
      </div>
      {#if summary.browsers.length === 0}
        <p class="muted">No browser data yet.</p>
      {:else}
        <ul class="meter-list">
          {#each summary.browsers as b (b.name)}
            <li>
              <div class="meter-row">
                <span>{b.name}</span>
                <span class="muted">{b.views} ({b.share}%)</span>
              </div>
              <div class="meter-track"><div class="meter-fill tertiary" style:width="{b.share}%"></div></div>
            </li>
          {/each}
        </ul>
      {/if}
    </Card>
  </div>

  <!-- Recent Activity -->
  <Card variant="filled" radius="var(--r-xl)" class="panel">
    <div class="panel-head">
      <h2 id="recent-title">Recent visits</h2>
      <span class="muted mono">Last {summary.recent.length}</span>
    </div>
    {#if summary.recent.length === 0}
      <p class="muted">No recent visits recorded.</p>
    {:else}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div tabindex="0" role="region" aria-labelledby="recent-title" class="table-wrapper">
        <table class="data-table recent-table">
          <thead>
            <tr>
              <th>Path</th>
              <th>Referrer</th>
              <th>Device</th>
              <th>Browser</th>
              <th class="num">When</th>
            </tr>
          </thead>
          <tbody>
            {#each summary.recent as ev, i (`${ev.ts}-${i}`)}
              <tr>
                <th scope="row" class="mono">{ev.path}</th>
                <td class="mono muted">{ev.ref}</td>
                <td>{ev.device}</td>
                <td>{ev.browser}</td>
                <td class="num muted">{formatRelative(ev.ts)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </Card>
</section>

<!-- Native modal dialog for resetting analytics -->
<dialog bind:this={clearDialog} aria-labelledby="clear-dialog-title" onclose={handleDialogClose}>
  <div class="dialog-body">
    <h1 id="clear-dialog-title">Reset analytics data?</h1>
    <p>This permanently deletes all recorded page views and visitor statistics. Your blog posts will not be affected.</p>
    <div class="dialog-actions">
      <form method="dialog">
        <Button type="submit" variant="outlined" size="sm" value="cancel" autofocus>Cancel</Button>
      </form>
      <form
        method="POST"
        action="?/clear"
        use:enhance={() => {
          clearing = true;
          return async ({ update }) => {
            clearing = false;
            clearDialog?.close('confirm');
            await update();
          };
        }}
      >
        <Button type="submit" variant="filled" size="sm" icon="delete_sweep" disabled={clearing}>
          {clearing ? 'Resetting…' : 'Reset data'}
        </Button>
      </form>
    </div>
  </div>
</dialog>

<style>
  .page { display: flex; flex-direction: column; gap: 24px; }
  .header-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .range-group { display: flex; flex-wrap: wrap; gap: 6px; }

  .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
  :global(.kpi) { padding: 22px; gap: 10px; }
  .kpi-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .kpi-label { font: 600 13px/1 var(--font-mono); opacity: .75; }
  .kpi-val {
    font-family: var(--font-display); font-size: clamp(2rem, 3.5vw, 2.75rem);
    line-height: 1; letter-spacing: -.03em; font-weight: 850;
    font-variation-settings: 'wdth' 60, 'wght' 850, 'opsz' 72;
    font-variant-numeric: tabular-nums;
  }
  .kpi-sub { font-size: 13px; opacity: .78; }
  .delta { font-family: var(--font-mono); font-size: 12px; font-weight: 600; }
  .ico-p { color: var(--on-primary-c); display: grid; place-items: center; }
  .ico-t { color: var(--on-tertiary-c); display: grid; place-items: center; }
  .ico-s { color: var(--on-secondary-c); display: grid; place-items: center; }

  :global(.panel) { padding: clamp(20px, 3vw, 28px); gap: 18px; }
  .panel-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  h2 {
    font-family: var(--font-display); font-size: 22px; line-height: 1.1;
    font-weight: 750; font-variation-settings: 'wdth' 75, 'wght' 750, 'opsz' 36;
  }
  .muted { color: var(--on-surface-v); font-size: 13.5px; }
  .mono { font-family: var(--font-mono); font-size: 13px; }

  /* Chart */
  .chart-readout {
    display: inline-flex; align-items: center; gap: 8px;
    background: var(--sc-high); padding: 8px 14px; border-radius: var(--r-full);
    font-size: 13.5px;
  }
  .readout-date { font-family: var(--font-mono); font-size: 12.5px; color: var(--on-surface-v); }
  .chart {
    display: flex; align-items: flex-end; gap: 4px; height: 180px;
    padding-top: 8px;
  }
  .bar-col {
    flex: 1 1 0; height: 100%; border: 0; padding: 0; background: transparent;
    cursor: pointer; display: flex; align-items: flex-end; min-width: 4px;
  }
  .bar-track {
    width: 100%; height: 100%; display: flex; align-items: flex-end;
    border-radius: var(--r-xs); overflow: hidden;
    background: color-mix(in srgb, var(--on-surface) 5%, transparent);
  }
  .bar-fill {
    width: 100%; border-radius: var(--r-xs) var(--r-xs) 2px 2px;
    background: var(--primary); transition: background-color .15s, height .35s var(--spring);
  }
  .bar-fill.zero { background: color-mix(in srgb, var(--outline-v) 65%, transparent); }
  .bar-col:hover .bar-fill, .bar-col:focus-visible .bar-fill, .bar-col.active .bar-fill {
    background: var(--grad-strong);
  }
  .bar-col:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: var(--r-xs); }
  .chart-axis {
    display: flex; justify-content: space-between;
    font: 500 12px/1 var(--font-mono); color: var(--on-surface-v);
  }

  .empty {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 10px; padding: 36px 16px; text-align: center; color: var(--on-surface-v);
  }
  .empty.compact { padding: 20px 12px; }

  /* Grids */
  .grid-2 { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 16px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }

  /* Responsive Table */
  .table-wrapper {
    overflow: auto; max-inline-size: 100%; max-block-size: min(420px, 65vh);
    container-type: inline-size; border-radius: var(--r-md);
  }
  .data-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 14px; }
  .data-table thead { position: sticky; inset-block-start: 0; z-index: 1; background: var(--sc-low); }
  .data-table th, .data-table td {
    padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--outline-v);
    white-space: nowrap;
  }
  .data-table thead th { font: 600 12px/1 var(--font-mono); color: var(--on-surface-v); }
  .data-table tbody th { font-weight: 500; color: var(--on-surface); }
  .data-table .num { text-align: right; font-variant-numeric: tabular-nums; }
  .path-cell a { color: var(--primary); text-decoration: none; }
  .path-cell a:hover { text-decoration: underline; }
  .share-cell { display: inline-flex; align-items: center; gap: 8px; }
  .mini-bar {
    width: 48px; height: 6px; border-radius: var(--r-full);
    background: var(--sc-highest); overflow: hidden; display: inline-block;
  }
  .mini-bar span { display: block; height: 100%; background: var(--primary); border-radius: var(--r-full); }

  @container (width < 460px) {
    .data-table, .data-table thead, .data-table tbody, .data-table tr, .data-table th, .data-table td {
      display: block;
    }
    .data-table thead { display: none; }
    .data-table tr {
      margin-block-end: 10px; padding: 10px 12px; border-radius: var(--r-md);
      background: var(--sc);
    }
    .data-table tbody th {
      border-bottom: 1px solid var(--outline-v); padding: 0 0 6px; margin-bottom: 6px;
      white-space: normal; overflow-wrap: anywhere;
    }
    .data-table td {
      border-bottom: 0; padding: 3px 0; display: flex; justify-content: space-between;
      text-align: right;
    }
    .pages-table td:nth-child(2)::before { content: 'Views'; color: var(--on-surface-v); font-size: 12px; }
    .pages-table td:nth-child(3)::before { content: 'Unique'; color: var(--on-surface-v); font-size: 12px; }
    .pages-table td:nth-child(4)::before { content: 'Share'; color: var(--on-surface-v); font-size: 12px; }
    .recent-table td:nth-child(2)::before { content: 'Referrer'; color: var(--on-surface-v); font-size: 12px; }
    .recent-table td:nth-child(3)::before { content: 'Device'; color: var(--on-surface-v); font-size: 12px; }
    .recent-table td:nth-child(4)::before { content: 'Browser'; color: var(--on-surface-v); font-size: 12px; }
    .recent-table td:nth-child(5)::before { content: 'When'; color: var(--on-surface-v); font-size: 12px; }
  }

  /* Ranked & Meter Lists */
  .rank-list, .meter-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .rank-row {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 12px 14px; border-radius: var(--r-md); background: var(--sc);
    text-decoration: none; color: inherit;
    transition: background-color .2s, border-radius .35s var(--spring-fast);
  }
  .rank-row:hover { background: var(--sc-high); border-radius: var(--r-lg); }
  .rank-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .rank-title { font-weight: 600; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rank-stat { display: flex; flex-direction: column; align-items: flex-end; flex-shrink: 0; font-variant-numeric: tabular-nums; }
  .rank-stat strong { font-size: 16px; }

  .meter-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 14px; margin-bottom: 6px; }
  .with-ico { display: inline-flex; align-items: center; gap: 6px; }
  .meter-track { height: 8px; border-radius: var(--r-full); background: var(--sc-highest); overflow: hidden; }
  .meter-fill { height: 100%; border-radius: var(--r-full); background: var(--primary); }
  .meter-fill.secondary { background: var(--secondary); }
  .meter-fill.tertiary { background: var(--tertiary); }

  /* Native Modal Dialog */
  dialog {
    margin: auto; padding: 0; border: 0; border-radius: var(--r-xl);
    background: var(--sc-low); color: var(--on-surface);
    max-width: min(420px, calc(100vw - 32px)); width: 100%;
    box-shadow: 0 24px 48px color-mix(in srgb, var(--shadow) 35%, transparent);
  }
  dialog:modal { overscroll-behavior: contain; }
  dialog::backdrop {
    background: color-mix(in srgb, #000 55%, transparent);
    backdrop-filter: blur(4px);
    overflow: hidden;
    overscroll-behavior: contain;
  }
  .dialog-body { padding: 28px; display: flex; flex-direction: column; gap: 14px; }
  .dialog-body h1 {
    font-family: var(--font-display); font-size: 24px; line-height: 1.15;
    font-weight: 750;
  }
  .dialog-body p { color: var(--on-surface-v); font-size: 15px; line-height: 1.5; }
  .dialog-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }

  @media (max-width: 1100px) {
    .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .grid-2, .grid-3 { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 600px) {
    .kpis { grid-template-columns: minmax(0, 1fr); }
  }
</style>
