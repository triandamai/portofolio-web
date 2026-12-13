<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Icon, snackbar } from '$lib/v2';

  let { data, form } = $props();

  let regionFilter = $state('all');
  let query = $state('');
  let pendingDelete = $state<{ id: string; name: string } | null>(null);
  let deleteDialog = $state<HTMLDialogElement | null>(null);
  let deleting = $state(false);

  const regions = $derived([...new Set(data.trails.map((t) => t.region))]);

  const filtered = $derived(
    data.trails.filter((t) => {
      if (regionFilter !== 'all' && t.region !== regionFilter) return false;
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    })
  );

  $effect(() => {
    if (data.deleted || form?.deletedId) snackbar.show('Trail deleted');
    if (form?.error) snackbar.show(form.error);
  });

  function tagTone(tag: string): number {
    let h = 0;
    for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) | 0;
    return Math.abs(h) % 6;
  }

  function confirmDelete(trail: { id: string; name: string }) {
    pendingDelete = trail;
    if (!deleteDialog) return;
    deleteDialog.returnValue = '';
    deleteDialog.showModal();
  }
</script>

<svelte:head>
  <title>Outdoors · Workspace · Trian Damai</title>
</svelte:head>

<section class="notion-db">
  <header class="db-header">
    <div class="db-title-row">
      <span class="page-icon" aria-hidden="true"><Icon name="landscape" size={28} /></span>
      <h1>Outdoors</h1>
    </div>
    <p class="db-desc">Mountain summits, treks, trail logs, and photos. Every entry syncs to <code>/outdoors</code> and the knowledge base.</p>
  </header>

  <div class="db-bar">
    <div class="view-tabs" role="tablist" aria-label="Database view">
      <span class="view-tab active">
        <Icon name="table_rows" size={16} />
        <span>All trails</span>
        <span class="tab-count">{data.trails.length}</span>
      </span>
    </div>

    <div class="db-controls">
      {#if regions.length > 1}
        <div class="filter-pills">
          <button type="button" class="f-pill" class:active={regionFilter === 'all'} onclick={() => (regionFilter = 'all')}>All</button>
          {#each regions as r (r)}
            <button type="button" class="f-pill" class:active={regionFilter === r} onclick={() => (regionFilter = r)}>{r}</button>
          {/each}
        </div>
      {/if}

      <search class="inline-search">
        <label class="visually-hidden" for="trail-search">Search trails</label>
        <Icon name="search" size={16} />
        <input id="trail-search" type="search" placeholder="Search…" bind:value={query} autocorrect="off" spellcheck="false" />
      </search>

      <a class="new-btn" href="/admin/outdoors/new">
        <Icon name="add" size={17} />
        <span>New</span>
      </a>
    </div>
  </div>

  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div tabindex="0" role="region" aria-label="Outdoors database" class="table-wrap">
    <table class="nt-table">
      <thead>
        <tr>
          <th class="col-name"><span class="th-in"><Icon name="notes" size={15} />Trail</span></th>
          <th class="col-loc"><span class="th-in"><Icon name="location_on" size={15} />Location</span></th>
          <th class="col-elev"><span class="th-in"><Icon name="landscape" size={15} />Summit</span></th>
          <th class="col-tags"><span class="th-in"><Icon name="sell" size={15} />Tags</span></th>
          <th class="col-date num"><span class="th-in right"><Icon name="calendar_today" size={15} />Date</span></th>
          <th class="col-act"><span class="visually-hidden">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {#if filtered.length === 0}
          <tr class="empty-row">
            <td colspan="6">
              <div class="empty-inline">
                <span>No trails match.</span>
                <a href="/admin/outdoors/new">Log your first trail →</a>
              </div>
            </td>
          </tr>
        {:else}
          {#each filtered as trail (trail.id)}
            <tr class="nt-row">
              <th scope="row" class="cell-name">
                <div class="name-flex">
                  <a class="page-link" href="/admin/outdoors/{trail.id}">
                    <span class="doc-ico" aria-hidden="true"><Icon name="landscape" size={17} /></span>
                    <span class="page-title">{trail.name}</span>
                  </a>
                  <a class="open-pill" href="/admin/outdoors/{trail.id}" aria-label="Open {trail.name}">
                    <Icon name="open_in_full" size={13} />
                    <span>OPEN</span>
                  </a>
                </div>
                <div class="slug-sub">/outdoors/{trail.id}</div>
              </th>

              <td class="cell-loc">{trail.location}</td>
              <td class="cell-elev mono">{trail.elevation || '—'}</td>

              <td class="cell-tags">
                <div class="tag-list">
                  {#each trail.tags.slice(0, 3) as tag (tag)}
                    <span class="nt-tag tone-{tagTone(tag)}">{tag}</span>
                  {/each}
                  {#if trail.tags.length > 3}<span class="mono">+{trail.tags.length - 3}</span>{/if}
                </div>
              </td>

              <td class="cell-date num mono">{trail.date}</td>

              <td class="cell-act">
                <div class="row-actions">
                  <a class="icon-act" href="/outdoors/{trail.id}" target="_blank" rel="noopener noreferrer" aria-label="Preview {trail.name}">
                    <Icon name="open_in_new" size={16} />
                  </a>
                  <button type="button" class="icon-act danger" aria-label="Delete {trail.name}" onclick={() => confirmDelete({ id: trail.id, name: trail.name })}>
                    <Icon name="delete" size={16} />
                  </button>
                </div>
              </td>
            </tr>
          {/each}
        {/if}
      </tbody>
    </table>

    <a class="new-row-btn" href="/admin/outdoors/new">
      <Icon name="add" size={16} />
      <span>New trail</span>
    </a>
  </div>
</section>

<dialog bind:this={deleteDialog} aria-labelledby="del-trail-title">
  <div class="dialog-body">
    <h1 id="del-trail-title">Delete this trail?</h1>
    <p><strong>{pendingDelete?.name}</strong> (<code>/outdoors/{pendingDelete?.id}</code>) will be permanently removed.</p>
    <div class="dialog-actions">
      <form method="dialog"><Button type="submit" variant="outlined" size="sm" value="cancel" autofocus>Cancel</Button></form>
      <form
        method="POST"
        action="?/delete"
        use:enhance={() => {
          deleting = true;
          return async ({ update }) => {
            deleting = false;
            deleteDialog?.close('confirm');
            await update();
          };
        }}
      >
        <input type="hidden" name="id" value={pendingDelete?.id ?? ''} />
        <Button type="submit" variant="filled" size="sm" icon="delete" disabled={deleting}>{deleting ? 'Deleting…' : 'Delete'}</Button>
      </form>
    </div>
  </div>
</dialog>

<style>
  .notion-db {
    --nt-border: color-mix(in srgb, var(--on-surface) 11%, transparent);
    --nt-hover: color-mix(in srgb, var(--on-surface) 4.5%, transparent);
    --nt-subtle: color-mix(in srgb, var(--on-surface) 58%, transparent);
    display: flex; flex-direction: column; gap: 16px; max-width: 1120px; width: 100%;
  }
  .db-header { display: flex; flex-direction: column; gap: 6px; padding-bottom: 4px; }
  .db-title-row { display: flex; align-items: center; gap: 12px; }
  .page-icon { width: 40px; height: 40px; border-radius: var(--r-md); display: grid; place-items: center; background: var(--sc); }
  h1 { font-family: var(--font-body); font-size: clamp(1.75rem, 3vw, 2.25rem); font-weight: 750; letter-spacing: -.025em; line-height: 1.15; }
  .db-desc { font-size: 14px; color: var(--nt-subtle); }

  .db-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid var(--nt-border); }
  .view-tabs { display: flex; align-items: center; gap: 2px; }
  .view-tab.active { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 10px; color: var(--on-surface); font: 600 13.5px/1 var(--font-body); position: relative; }
  .view-tab.active::after { content: ''; position: absolute; left: 6px; right: 6px; bottom: -1px; height: 2px; background: var(--on-surface); border-radius: 2px; }
  .tab-count { font: 500 11.5px/1 var(--font-mono); color: var(--nt-subtle); padding: 2px 5px; border-radius: var(--r-xs); background: var(--nt-hover); }

  .db-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-bottom: 6px; }
  .filter-pills { display: flex; align-items: center; gap: 2px; }
  .f-pill { height: 28px; padding: 0 9px; border: 0; border-radius: 6px; background: transparent; color: var(--nt-subtle); font: 500 12.5px/1 var(--font-body); cursor: pointer; }
  .f-pill:hover, .f-pill.active { background: var(--nt-hover); color: var(--on-surface); }
  .inline-search { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 10px; border-radius: 6px; background: var(--nt-hover); color: var(--nt-subtle); width: 170px; transition: width .2s, box-shadow .15s; }
  .inline-search:focus-within { width: 220px; box-shadow: inset 0 0 0 1.5px var(--primary); background: var(--surface); color: var(--on-surface); }
  .inline-search input { width: 100%; border: 0; background: transparent; color: var(--on-surface); font: 400 13px/1 var(--font-body); outline: none; }
  .new-btn { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 12px 0 9px; border-radius: 6px; background: var(--primary); color: var(--on-primary); font: 600 13px/1 var(--font-body); text-decoration: none; }

  .table-wrap { overflow-x: auto; max-inline-size: 100%; container-type: inline-size; }
  .nt-table { width: 100%; border-collapse: collapse; font-size: 13.5px; color: var(--on-surface); }
  .nt-table thead th { font: 500 12.5px/1 var(--font-body); color: var(--nt-subtle); text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--nt-border); white-space: nowrap; }
  .th-in { display: inline-flex; align-items: center; gap: 5px; }
  .th-in.right { justify-content: flex-end; width: 100%; }
  .nt-row { border-bottom: 1px solid var(--nt-border); transition: background-color .12s; }
  .nt-row:hover { background: var(--nt-hover); }
  .nt-table td, .nt-table tbody th { padding: 8px 10px; vertical-align: middle; }
  .nt-table tbody th { font-weight: 500; text-align: left; }
  .col-name { min-width: 220px; }
  .col-elev { width: 106px; }
  .col-date { width: 84px; }
  .col-act { width: 76px; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .mono { font-family: var(--font-mono); font-size: 12.5px; color: var(--nt-subtle); }

  .name-flex { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .page-link { display: inline-flex; align-items: center; gap: 7px; color: var(--on-surface); text-decoration: none; font-weight: 550; min-width: 0; }
  .doc-ico { color: var(--nt-subtle); display: inline-flex; flex-shrink: 0; }
  .page-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border-bottom: 1px solid color-mix(in srgb, var(--on-surface) 22%, transparent); padding-bottom: 1px; }
  .slug-sub { font: 400 11.5px/1.3 var(--font-mono); color: var(--nt-subtle); padding-left: 24px; margin-top: 2px; }
  .open-pill { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 7px; border-radius: 5px; border: 1px solid var(--nt-border); background: var(--surface); color: var(--nt-subtle); font: 600 10.5px/1 var(--font-mono); letter-spacing: .04em; text-decoration: none; flex-shrink: 0; opacity: 0; transition: opacity .12s; }
  .nt-row:hover .open-pill, .open-pill:focus-visible { opacity: 1; }

  .tag-list { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
  .nt-tag { display: inline-flex; align-items: center; height: 22px; padding: 0 7px; border-radius: 4px; font: 500 12px/1 var(--font-body); white-space: nowrap; }
  .tone-0 { background: color-mix(in srgb, #2e7de9 16%, transparent); color: color-mix(in srgb, #2e7de9 85%, var(--on-surface)); }
  .tone-1 { background: color-mix(in srgb, #9854f1 16%, transparent); color: color-mix(in srgb, #9854f1 85%, var(--on-surface)); }
  .tone-2 { background: color-mix(in srgb, #1f8a5b 16%, transparent); color: color-mix(in srgb, #1f8a5b 85%, var(--on-surface)); }
  .tone-3 { background: color-mix(in srgb, #d97706 18%, transparent); color: color-mix(in srgb, #d97706 85%, var(--on-surface)); }
  .tone-4 { background: color-mix(in srgb, #e11d48 15%, transparent); color: color-mix(in srgb, #e11d48 85%, var(--on-surface)); }
  .tone-5 { background: color-mix(in srgb, #0891b2 16%, transparent); color: color-mix(in srgb, #0891b2 85%, var(--on-surface)); }

  .row-actions { display: inline-flex; align-items: center; gap: 2px; opacity: .45; transition: opacity .12s; }
  .nt-row:hover .row-actions, .row-actions:focus-within { opacity: 1; }
  .icon-act { width: 28px; height: 28px; border-radius: 6px; border: 0; background: transparent; color: var(--nt-subtle); display: grid; place-items: center; cursor: pointer; text-decoration: none; }
  .icon-act:hover { background: var(--nt-hover); color: var(--on-surface); }
  .icon-act.danger:hover { background: color-mix(in srgb, #e11d48 14%, transparent); color: #e11d48; }

  .empty-row td { padding: 32px 12px; text-align: center; }
  .empty-inline { display: inline-flex; align-items: center; gap: 8px; color: var(--nt-subtle); font-size: 14px; }
  .empty-inline a { color: var(--primary); font-weight: 500; text-decoration: none; }
  .new-row-btn { display: flex; align-items: center; gap: 7px; padding: 9px 10px; border-bottom: 1px solid var(--nt-border); color: var(--nt-subtle); font: 500 13.5px/1 var(--font-body); text-decoration: none; }
  .new-row-btn:hover { background: var(--nt-hover); color: var(--on-surface); }
  .visually-hidden { position: absolute; clip-path: inset(50%); overflow: hidden; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; white-space: nowrap; }

  @container (width < 640px) {
    .nt-table, .nt-table thead, .nt-table tbody, .nt-table tr, .nt-table th, .nt-table td { display: block; }
    .nt-table thead { display: none; }
    .nt-row { padding: 12px; margin-bottom: 8px; border: 1px solid var(--nt-border); border-radius: 8px; }
    .nt-table tbody th, .nt-table td { padding: 4px 0; text-align: left; }
    .open-pill, .row-actions { opacity: 1; }
    .col-name, .col-loc, .col-elev, .col-date, .col-act { width: auto; min-width: 0; }
    .num { text-align: left; }
  }

  dialog { margin: auto; padding: 0; border: 1px solid var(--nt-border); border-radius: 12px; background: var(--surface); color: var(--on-surface); max-width: min(420px, calc(100vw - 32px)); width: 100%; box-shadow: 0 20px 44px color-mix(in srgb, var(--shadow) 32%, transparent); }
  dialog::backdrop { background: color-mix(in srgb, #000 50%, transparent); backdrop-filter: blur(3px); }
  .dialog-body { padding: 24px; display: flex; flex-direction: column; gap: 12px; }
  .dialog-body h1 { font-size: 18px; font-weight: 700; }
  .dialog-body p { color: var(--on-surface-v); font-size: 14px; line-height: 1.5; }
  .dialog-body code { font-family: var(--font-mono); font-size: 12.5px; background: var(--sc-high); padding: 2px 6px; border-radius: 4px; }
  .dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
</style>
