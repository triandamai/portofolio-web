<script lang="ts">
  import { enhance } from '$app/forms';
  import { goto } from '$app/navigation';
  import { Button, Card, Chip, Icon, SectionHeader, Shape, snackbar } from '$lib/v2';
  import type {
    ShipyardInstallType,
    ShipyardMetricsRange,
    ShipyardMetricStatus
  } from '$lib/server/shipyard-metrics';

  let { data, form } = $props();

  const RANGES: { value: ShipyardMetricsRange; label: string }[] = [
    { value: '7d', label: '7 days' },
    { value: '30d', label: '30 days' },
    { value: '90d', label: '90 days' },
    { value: 'all', label: 'All time' }
  ];

  const TYPES: { value: ShipyardInstallType | 'all'; label: string }[] = [
    { value: 'all', label: 'All types' },
    { value: 'fresh_install', label: 'Fresh' },
    { value: 'reinstall', label: 'Reinstall' },
    { value: 'worker_install', label: 'Worker' }
  ];

  const STATUSES: { value: ShipyardMetricStatus | 'all'; label: string }[] = [
    { value: 'all', label: 'All status' },
    { value: 'succeeded', label: 'Succeeded' },
    { value: 'failed', label: 'Failed' },
    { value: 'started', label: 'Started' }
  ];

  let hoveredIdx = $state<number | null>(null);
  let clearDialog = $state<HTMLDialogElement | null>(null);
  let clearing = $state(false);

  const summary = $derived(data.summary);
  const maxDaily = $derived(Math.max(1, ...summary.dailySeries.map((d) => d.total)));
  const activePoint = $derived(
    hoveredIdx !== null ? summary.dailySeries[hoveredIdx] : summary.dailySeries[summary.dailySeries.length - 1]
  );

  const freshCount = $derived(summary.byType.find((t) => t.type === 'fresh_install')?.count ?? 0);
  const reinstallCount = $derived(summary.byType.find((t) => t.type === 'reinstall')?.count ?? 0);
  const workerCount = $derived(summary.byType.find((t) => t.type === 'worker_install')?.count ?? 0);

  $effect(() => {
    if (form?.cleared) {
      snackbar.show('Shipyard metrics cleared');
    }
  });

  function updateFilters(next: {
    range?: ShipyardMetricsRange;
    type?: ShipyardInstallType | 'all';
    status?: ShipyardMetricStatus | 'all';
  }) {
    const params = new URLSearchParams();
    const range = next.range ?? summary.range;
    const type = next.type ?? summary.installType;
    const status = next.status ?? summary.status;

    params.set('range', range);
    if (type !== 'all') params.set('type', type);
    if (status !== 'all') params.set('status', status);

    goto(`/admin/shipyard?${params.toString()}`, { keepFocus: true, noScroll: true });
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

  function formatRelative(iso: string): string {
    const ts = Date.parse(iso);
    if (!Number.isFinite(ts)) return '—';
    const diff = Math.max(0, Date.now() - ts);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }

  function formatTypeLabel(type: ShipyardInstallType): string {
    if (type === 'fresh_install') return 'fresh';
    if (type === 'reinstall') return 'reinstall';
    return 'worker';
  }

  function formatPlatform(osId: string | null, osVersion: string | null, arch: string | null): string {
    const os = osId ? `${osId}${osVersion ? ` ${osVersion}` : ''}` : '—';
    if (!arch) return os;
    return os === '—' ? arch : `${os} · ${arch}`;
  }
</script>

<svelte:head>
  <title>Shipyard Metrics · Admin · Trian Damai</title>
</svelte:head>

<section class="page">
  <SectionHeader
    level={1}
    file="admin/shipyard"
    title="Shipyard metrics"
    description="Installer telemetry from POST /api/shipyard/metrics (install.sh & worker-setup.sh)."
  >
    {#snippet actions()}
      <div class="header-actions">
        <div class="chip-group" role="group" aria-label="Time range">
          {#each RANGES as r (r.value)}
            <Chip
              kind="filter"
              selected={summary.range === r.value}
              onclick={() => updateFilters({ range: r.value })}
            >
              {r.label}
            </Chip>
          {/each}
        </div>
        <Button
          variant="outlined"
          size="xs"
          icon="delete_sweep"
          onclick={openClearDialog}
          disabled={summary.totalEvents === 0 || summary.tableMissing}
        >
          Reset
        </Button>
      </div>
    {/snippet}
  </SectionHeader>

  {#if summary.tableMissing}
    <div class="setup-banner" role="status">
      <Icon name="info" size={20} />
      <div>
        <strong>Table <code>public.shipyard_metrics</code> is not created yet.</strong>
        <p>Run section 7 of <code>supabase/schema.sql</code> in the Supabase SQL Editor to start storing and viewing installer metrics.</p>
      </div>
    </div>
  {/if}

  <!-- Filters -->
  <div class="filter-bar">
    <div class="chip-group" role="group" aria-label="Install type">
      {#each TYPES as t (t.value)}
        <Chip
          kind="filter"
          selected={summary.installType === t.value}
          onclick={() => updateFilters({ type: t.value })}
        >
          {t.label}
        </Chip>
      {/each}
    </div>
    <div class="chip-group" role="group" aria-label="Status">
      {#each STATUSES as s (s.value)}
        <Chip
          kind="filter"
          selected={summary.status === s.value}
          onclick={() => updateFilters({ status: s.value })}
        >
          {s.label}
        </Chip>
      {/each}
    </div>
  </div>

  <!-- KPI Row -->
  <div class="kpis">
    <Card variant="gradient" radius="var(--r-xl) var(--r-xl) var(--r-xl) var(--r-sm)" class="kpi">
      <div class="kpi-top">
        <span class="kpi-label">Unique installs</span>
        <Icon name="rocket_launch" size={20} />
      </div>
      <div class="kpi-val">{summary.uniqueInstalls.toLocaleString()}</div>
      <div class="kpi-sub">{summary.totalEvents.toLocaleString()} total events</div>
    </Card>

    <Card variant="filled" radius="var(--r-xl)" class="kpi">
      <div class="kpi-top">
        <span class="kpi-label">Success rate</span>
        <Shape name="cookie4" size="32px" color="var(--primary-c)">
          <span class="ico-p"><Icon name="check" size={18} /></span>
        </Shape>
      </div>
      <div class="kpi-val">{summary.successRate !== null ? `${summary.successRate}%` : '—'}</div>
      <div class="kpi-sub">{summary.succeededCount} succeeded · {summary.failedCount} failed</div>
    </Card>

    <Card variant="filled" radius="var(--r-xl)" class="kpi">
      <div class="kpi-top">
        <span class="kpi-label">Failed runs</span>
        <Shape name="clover4" size="32px" color="var(--tertiary-c)">
          <span class="ico-t"><Icon name="error" size={18} /></span>
        </Shape>
      </div>
      <div class="kpi-val">{summary.failedCount.toLocaleString()}</div>
      <div class="kpi-sub">
        {#if summary.topFailedSteps[0]}
          Top step: {summary.topFailedSteps[0].step}
        {:else}
          No failures in range
        {/if}
      </div>
    </Card>

    <Card variant="filled" radius="var(--r-xl) var(--r-sm) var(--r-xl) var(--r-xl)" class="kpi">
      <div class="kpi-top">
        <span class="kpi-label">Install types</span>
        <Shape name="flower" size="32px" color="var(--secondary-c)">
          <span class="ico-s"><Icon name="layers" size={18} /></span>
        </Shape>
      </div>
      <div class="kpi-val">{summary.startedCount.toLocaleString()}</div>
      <div class="kpi-sub">
        {freshCount} fresh · {reinstallCount} reinstall · {workerCount} worker
      </div>
    </Card>
  </div>

  <!-- Daily Activity Chart -->
  <Card variant="filled" radius="var(--r-xxl) var(--r-xxl) var(--r-xl) var(--r-xl)" class="panel">
    <div class="panel-head">
      <div>
        <h2>Daily install activity</h2>
        <p class="muted">Succeeded, failed, and started events per day</p>
      </div>
      {#if activePoint}
        <div class="chart-readout" aria-live="polite">
          <span class="readout-date">{activePoint.label}</span>
          <strong>{activePoint.total} {activePoint.total === 1 ? 'event' : 'events'}</strong>
          <span class="muted">
            · {activePoint.succeeded} ok · {activePoint.failed} fail · {activePoint.started} started
          </span>
        </div>
      {/if}
    </div>

    {#if summary.totalEvents === 0}
      <div class="empty">
        <Icon name="rocket_launch" size={32} />
        <p>No Shipyard install telemetry recorded for this filter yet.</p>
      </div>
    {:else}
      <div class="chart" role="img" aria-label="Daily Shipyard install events bar chart">
        {#each summary.dailySeries as pt, idx (pt.date)}
          {@const heightPct = Math.max(pt.total > 0 ? 6 : 2, Math.round((pt.total / maxDaily) * 100))}
          {@const okPct = pt.total > 0 ? (pt.succeeded / pt.total) * 100 : 0}
          {@const failPct = pt.total > 0 ? (pt.failed / pt.total) * 100 : 0}
          {@const startPct = pt.total > 0 ? (pt.started / pt.total) * 100 : 0}
          <button
            type="button"
            class="bar-col"
            class:active={hoveredIdx === idx}
            onmouseenter={() => (hoveredIdx = idx)}
            onfocus={() => (hoveredIdx = idx)}
            onmouseleave={() => (hoveredIdx = null)}
            aria-label="{pt.label}: {pt.succeeded} succeeded, {pt.failed} failed, {pt.started} started"
          >
            <span class="bar-track">
              {#if pt.total === 0}
                <span class="bar-fill zero" style:height="{heightPct}%"></span>
              {:else}
                <span class="bar-stack" style:height="{heightPct}%">
                  {#if pt.started > 0}
                    <span class="seg started" style:height="{startPct}%"></span>
                  {/if}
                  {#if pt.failed > 0}
                    <span class="seg failed" style:height="{failPct}%"></span>
                  {/if}
                  {#if pt.succeeded > 0}
                    <span class="seg ok" style:height="{okPct}%"></span>
                  {/if}
                </span>
              {/if}
            </span>
          </button>
        {/each}
      </div>
      <div class="chart-foot">
        <div class="chart-axis" aria-hidden="true">
          <span>{summary.dailySeries[0]?.label}</span>
          <span>{summary.dailySeries[Math.floor(summary.dailySeries.length / 2)]?.label}</span>
          <span>{summary.dailySeries[summary.dailySeries.length - 1]?.label}</span>
        </div>
        <div class="legend">
          <span><span class="dot ok"></span>Succeeded</span>
          <span><span class="dot failed"></span>Failed</span>
          <span><span class="dot started"></span>Started</span>
        </div>
      </div>
    {/if}
  </Card>

  <!-- Breakdowns -->
  <div class="grid-3">
    <Card variant="filled" radius="var(--r-xl)" class="panel">
      <div class="panel-head">
        <h2>Versions</h2>
      </div>
      {#if summary.versions.length === 0}
        <p class="muted">No version data yet.</p>
      {:else}
        <ul class="meter-list">
          {#each summary.versions as v (v.label)}
            <li>
              <div class="meter-row">
                <span class="mono">{v.label}</span>
                <span class="muted">{v.count} ({v.share}%)</span>
              </div>
              <div class="meter-track"><div class="meter-fill" style:width="{v.share}%"></div></div>
            </li>
          {/each}
        </ul>
      {/if}
    </Card>

    <Card variant="filled" radius="var(--r-xl)" class="panel">
      <div class="panel-head">
        <h2>OS & Arch</h2>
      </div>
      {#if summary.platforms.length === 0}
        <p class="muted">No platform data yet.</p>
      {:else}
        <ul class="meter-list">
          {#each summary.platforms as p (p.label)}
            <li>
              <div class="meter-row">
                <span class="mono">{p.label}</span>
                <span class="muted">{p.count} ({p.share}%)</span>
              </div>
              <div class="meter-track"><div class="meter-fill secondary" style:width="{p.share}%"></div></div>
            </li>
          {/each}
        </ul>
        {#if summary.arches.length > 0}
          <div class="arch-chips">
            {#each summary.arches as a (a.label)}
              <span class="arch-pill mono">{a.label} · {a.count}</span>
            {/each}
          </div>
        {/if}
      {/if}
    </Card>

    <Card variant="filled" radius="var(--r-xl)" class="panel">
      <div class="panel-head">
        <h2>Top failed steps</h2>
      </div>
      {#if summary.topFailedSteps.length === 0}
        <p class="muted">No failed steps recorded.</p>
      {:else}
        <ul class="fail-list">
          {#each summary.topFailedSteps as f (f.step)}
            <li>
              <div class="meter-row">
                <span class="mono">{f.step}</span>
                <span class="muted">{f.count} ({f.share}%)</span>
              </div>
              <div class="meter-track"><div class="meter-fill tertiary" style:width="{f.share}%"></div></div>
              {#if f.lastError}
                <p class="fail-err mono" title={f.lastError}>{f.lastError}</p>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </Card>
  </div>

  <!-- Recent Events -->
  <Card variant="filled" radius="var(--r-xl)" class="panel">
    <div class="panel-head">
      <h2 id="recent-shipyard-title">Recent install events</h2>
      <span class="muted mono">Last {summary.recent.length}</span>
    </div>
    {#if summary.recent.length === 0}
      <p class="muted">No recent install events recorded.</p>
    {:else}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div tabindex="0" role="region" aria-labelledby="recent-shipyard-title" class="table-wrapper">
        <table class="data-table events-table">
          <thead>
            <tr>
              <th>Step / Status</th>
              <th>Type</th>
              <th>Version</th>
              <th>OS / Arch</th>
              <th class="num">Exit</th>
              <th>Error</th>
              <th>Install ID</th>
              <th class="num">When</th>
            </tr>
          </thead>
          <tbody>
            {#each summary.recent as ev (ev.id)}
              <tr>
                <th scope="row">
                  <div class="status-cell">
                    <span class="status-pill {ev.status}">{ev.status}</span>
                    <span class="mono step-label">{ev.step || '—'}</span>
                  </div>
                </th>
                <td class="mono muted">{formatTypeLabel(ev.install_type)}</td>
                <td class="mono">{ev.version || '—'}</td>
                <td class="mono muted">{formatPlatform(ev.os_id, ev.os_version, ev.arch)}</td>
                <td class="num mono">{ev.exit_code ?? '—'}</td>
                <td class="err-cell" title={ev.error_message || ''}>{ev.error_message || '—'}</td>
                <td class="mono muted" title={ev.install_id}>{ev.install_id.slice(0, 8)}</td>
                <td class="num muted">{formatRelative(ev.created_at)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </Card>
</section>

<!-- Native modal dialog for clearing metrics -->
<dialog bind:this={clearDialog} aria-labelledby="clear-shipyard-title" onclose={handleDialogClose}>
  <div class="dialog-body">
    <h1 id="clear-shipyard-title">Reset Shipyard metrics?</h1>
    <p>This permanently deletes all recorded Shipyard install telemetry events. Your portfolio content and analytics will not be affected.</p>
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
          {clearing ? 'Resetting…' : 'Reset metrics'}
        </Button>
      </form>
    </div>
  </div>
</dialog>

<style>
  .page { display: flex; flex-direction: column; gap: 24px; }
  .header-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .filter-bar { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; }
  .chip-group { display: flex; flex-wrap: wrap; gap: 6px; }

  .setup-banner {
    display: flex; align-items: flex-start; gap: 12px;
    background: var(--tertiary-c); color: var(--on-tertiary-c);
    padding: 14px 18px; border-radius: var(--r-lg); font-size: 14px;
  }
  .setup-banner p { margin-top: 4px; opacity: .9; }
  .setup-banner code {
    font-family: var(--font-mono); font-size: 12.5px;
    background: color-mix(in srgb, currentColor 12%, transparent);
    padding: 2px 6px; border-radius: var(--r-xs);
  }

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
  .kpi-sub { font-size: 13px; opacity: .78; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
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
  .mono { font-family: var(--font-mono); font-size: 12.5px; }

  /* Chart */
  .chart-readout {
    display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap;
    background: var(--sc-high); padding: 8px 14px; border-radius: var(--r-full);
    font-size: 13px;
  }
  .readout-date { font-family: var(--font-mono); font-size: 12.5px; color: var(--on-surface-v); }
  .chart { display: flex; align-items: flex-end; gap: 4px; height: 180px; padding-top: 8px; }
  .bar-col {
    flex: 1 1 0; height: 100%; border: 0; padding: 0; background: transparent;
    cursor: pointer; display: flex; align-items: flex-end; min-width: 4px;
  }
  .bar-track {
    width: 100%; height: 100%; display: flex; align-items: flex-end;
    border-radius: var(--r-xs); overflow: hidden;
    background: color-mix(in srgb, var(--on-surface) 5%, transparent);
  }
  .bar-fill.zero {
    width: 100%; border-radius: var(--r-xs) var(--r-xs) 2px 2px;
    background: color-mix(in srgb, var(--outline-v) 65%, transparent);
  }
  .bar-stack {
    width: 100%; display: flex; flex-direction: column; justify-content: flex-end;
    border-radius: var(--r-xs) var(--r-xs) 2px 2px; overflow: hidden;
    transition: height .35s var(--spring);
  }
  .seg { width: 100%; }
  .seg.ok { background: #22a06b; }
  .seg.failed { background: #d64545; }
  .seg.started { background: var(--secondary); }
  .bar-col:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: var(--r-xs); }
  .chart-foot { display: flex; flex-direction: column; gap: 8px; }
  .chart-axis {
    display: flex; justify-content: space-between;
    font: 500 12px/1 var(--font-mono); color: var(--on-surface-v);
  }
  .legend {
    display: flex; gap: 14px; flex-wrap: wrap;
    font: 500 12px/1 var(--font-mono); color: var(--on-surface-v);
  }
  .legend > span { display: inline-flex; align-items: center; gap: 6px; }
  .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
  .dot.ok { background: #22a06b; }
  .dot.failed { background: #d64545; }
  .dot.started { background: var(--secondary); }

  .empty {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 10px; padding: 36px 16px; text-align: center; color: var(--on-surface-v);
  }

  /* Breakdowns */
  .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  .meter-list, .fail-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .meter-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 13.5px; margin-bottom: 6px; }
  .meter-track { height: 8px; border-radius: var(--r-full); background: var(--sc-highest); overflow: hidden; }
  .meter-fill { height: 100%; border-radius: var(--r-full); background: var(--primary); }
  .meter-fill.secondary { background: var(--secondary); }
  .meter-fill.tertiary { background: #d64545; }
  .arch-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .arch-pill {
    padding: 4px 10px; border-radius: var(--r-full);
    background: var(--sc-high); color: var(--on-surface); font-size: 12px;
  }
  .fail-err {
    margin-top: 5px; font-size: 11.5px; color: var(--on-surface-v);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }

  /* Status pill */
  .status-cell { display: inline-flex; align-items: center; gap: 8px; }
  .status-pill {
    display: inline-flex; align-items: center;
    padding: 3px 8px; border-radius: var(--r-full);
    font: 700 11px/1 var(--font-mono); text-transform: uppercase; letter-spacing: .04em;
  }
  .status-pill.succeeded {
    background: color-mix(in srgb, #22a06b 18%, transparent);
    color: color-mix(in srgb, #17724c 90%, var(--on-surface));
  }
  .status-pill.failed {
    background: color-mix(in srgb, #d64545 18%, transparent);
    color: color-mix(in srgb, #b42323 90%, var(--on-surface));
  }
  .status-pill.started {
    background: var(--secondary-c);
    color: var(--on-secondary-c);
  }
  .step-label { color: var(--on-surface); }

  /* Table */
  .table-wrapper {
    overflow: auto; max-inline-size: 100%; max-block-size: min(460px, 65vh);
    container-type: inline-size; border-radius: var(--r-md);
  }
  .data-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 13.5px; }
  .data-table thead { position: sticky; inset-block-start: 0; z-index: 1; background: var(--sc-low); }
  .data-table th, .data-table td {
    padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--outline-v);
    white-space: nowrap;
  }
  .data-table thead th { font: 600 12px/1 var(--font-mono); color: var(--on-surface-v); }
  .data-table tbody th { font-weight: 500; }
  .data-table .num { text-align: right; font-variant-numeric: tabular-nums; }
  .err-cell { max-width: 240px; overflow: hidden; text-overflow: ellipsis; color: var(--on-surface-v); }

  @container (width < 560px) {
    .data-table, .data-table thead, .data-table tbody, .data-table tr, .data-table th, .data-table td {
      display: block;
    }
    .data-table thead { display: none; }
    .data-table tr {
      margin-block-end: 10px; padding: 10px 12px; border-radius: var(--r-md); background: var(--sc);
    }
    .data-table tbody th {
      border-bottom: 1px solid var(--outline-v); padding: 0 0 6px; margin-bottom: 6px;
      white-space: normal;
    }
    .data-table td {
      border-bottom: 0; padding: 3px 0; display: flex; justify-content: space-between;
      gap: 12px; text-align: right;
    }
    .events-table td:nth-child(2)::before { content: 'Type'; color: var(--on-surface-v); font-size: 12px; }
    .events-table td:nth-child(3)::before { content: 'Version'; color: var(--on-surface-v); font-size: 12px; }
    .events-table td:nth-child(4)::before { content: 'OS / Arch'; color: var(--on-surface-v); font-size: 12px; }
    .events-table td:nth-child(5)::before { content: 'Exit'; color: var(--on-surface-v); font-size: 12px; }
    .events-table td:nth-child(6)::before { content: 'Error'; color: var(--on-surface-v); font-size: 12px; }
    .events-table td:nth-child(7)::before { content: 'Install ID'; color: var(--on-surface-v); font-size: 12px; }
    .events-table td:nth-child(8)::before { content: 'When'; color: var(--on-surface-v); font-size: 12px; }
    .err-cell { max-width: none; white-space: normal; word-break: break-word; }
  }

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
  .dialog-body h1 { font-family: var(--font-display); font-size: 24px; line-height: 1.15; font-weight: 750; }
  .dialog-body p { color: var(--on-surface-v); font-size: 15px; line-height: 1.5; }
  .dialog-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }

  @media (max-width: 1100px) {
    .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .grid-3 { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 600px) {
    .kpis { grid-template-columns: minmax(0, 1fr); }
  }
</style>
