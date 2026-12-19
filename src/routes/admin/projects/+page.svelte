<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Icon, snackbar } from '$lib/v2';
  import { livePreviewImageUrl } from '$lib/v2/content';

  let { data, form } = $props();

  type Filter = 'all' | 'featured' | 'standard';
  type ViewMode = 'table' | 'board';

  let view = $state<ViewMode>('table');
  let filter = $state<Filter>('all');
  let query = $state('');
  let pendingDelete = $state<{ slug: string; title: string } | null>(null);
  let deleteDialog = $state<HTMLDialogElement | null>(null);
  let deleting = $state(false);

  const filtered = $derived(
    data.projects.filter((p) => {
      if (view === 'table') {
        if (filter === 'featured' && !p.featured) return false;
        if (filter === 'standard' && p.featured) return false;
      }
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tech.some((t) => t.toLowerCase().includes(q))
      );
    })
  );

  const featuredList = $derived(filtered.filter((p) => p.featured));
  const standardList = $derived(filtered.filter((p) => !p.featured));
  const counts = $derived({
    all: data.projects.length,
    featured: data.projects.filter((p) => p.featured).length,
    standard: data.projects.filter((p) => !p.featured).length
  });

  $effect(() => {
    if (data.deleted) snackbar.show('Project deleted');
  });

  $effect(() => {
    if (form?.deletedSlug) snackbar.show('Project deleted');
    if (form?.toggled) {
      snackbar.show(form.featured ? `Featured "${form.toggled}"` : `Moved "${form.toggled}" to Standard`);
    }
    if (form?.error) snackbar.show(form.error);
  });

  function tagTone(tag: string): number {
    let h = 0;
    for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) | 0;
    return Math.abs(h) % 6;
  }

  function confirmDelete(project: { slug: string; title: string }) {
    pendingDelete = project;
    if (!deleteDialog) return;
    deleteDialog.returnValue = '';
    deleteDialog.showModal();
  }

  function handleDialogClose() {
    if (deleteDialog) deleteDialog.returnValue = '';
    pendingDelete = null;
  }
</script>

<svelte:head>
  <title>Work · Workspace · Trian Damai</title>
</svelte:head>

<section class="notion-db">
  <header class="db-header">
    <div class="db-title-row">
      <span class="page-icon" aria-hidden="true"><Icon name="deployed_code" size={28} /></span>
      <h1>Work</h1>
    </div>
    <p class="db-desc">Shipped products, case studies, and cover thumbnails (image or live URL). Every page syncs to your portfolio and knowledge base.</p>
  </header>

  <div class="db-bar">
    <div class="view-tabs" role="tablist" aria-label="Database view">
      <button type="button" role="tab" class="view-tab" aria-selected={view === 'table'} onclick={() => (view = 'table')}>
        <Icon name="table_rows" size={16} />
        <span>All projects</span>
        <span class="tab-count">{counts.all}</span>
      </button>
      <button type="button" role="tab" class="view-tab" aria-selected={view === 'board'} onclick={() => (view = 'board')}>
        <Icon name="view_kanban" size={16} />
        <span>Board</span>
      </button>
    </div>

    <div class="db-controls">
      {#if view === 'table'}
        <div class="filter-pills" role="group" aria-label="Filter by spotlight">
          <button type="button" class="f-pill" class:active={filter === 'all'} onclick={() => (filter = 'all')}>All</button>
          <button type="button" class="f-pill" class:active={filter === 'featured'} onclick={() => (filter = 'featured')}>
            <span class="dot pub"></span>Featured ({counts.featured})
          </button>
          <button type="button" class="f-pill" class:active={filter === 'standard'} onclick={() => (filter = 'standard')}>
            <span class="dot draft"></span>Standard ({counts.standard})
          </button>
        </div>
      {/if}

      <search class="inline-search">
        <label class="visually-hidden" for="work-search">Search projects</label>
        <Icon name="search" size={16} />
        <input id="work-search" type="search" placeholder="Search…" bind:value={query} autocorrect="off" autocapitalize="none" spellcheck="false" />
      </search>

      <a class="new-btn" href="/admin/projects/new">
        <Icon name="add" size={17} />
        <span>New</span>
      </a>
    </div>
  </div>

  {#if view === 'table'}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div tabindex="0" role="region" aria-label="Projects database" class="table-wrap">
      <table class="nt-table">
        <thead>
          <tr>
            <th class="col-name"><span class="th-in"><Icon name="notes" size={15} />Project</span></th>
            <th class="col-status"><span class="th-in"><Icon name="star" size={15} />Spotlight</span></th>
            <th class="col-cover"><span class="th-in"><Icon name="image" size={15} />Cover</span></th>
            <th class="col-tags"><span class="th-in"><Icon name="sell" size={15} />Tech</span></th>
            <th class="col-date num"><span class="th-in right"><Icon name="calendar_today" size={15} />Year</span></th>
            <th class="col-act"><span class="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {#if filtered.length === 0}
            <tr class="empty-row">
              <td colspan="6">
                <div class="empty-inline">
                  <span>{data.projects.length === 0 ? 'No projects yet.' : 'No projects match your filter.'}</span>
                  {#if data.projects.length === 0}<a href="/admin/projects/new">Create your first project →</a>{/if}
                </div>
              </td>
            </tr>
          {:else}
            {#each filtered as project (project.slug)}
              <tr class="nt-row">
                <th scope="row" class="cell-name">
                  <div class="name-flex">
                    <a class="page-link" href="/admin/projects/{project.slug}">
                      <span class="doc-ico" aria-hidden="true"><Icon name="deployed_code" size={17} /></span>
                      <span class="page-title">{project.title}</span>
                    </a>
                    <a class="open-pill" href="/admin/projects/{project.slug}" aria-label="Open {project.title}">
                      <Icon name="open_in_full" size={13} />
                      <span>OPEN</span>
                    </a>
                  </div>
                  <div class="slug-sub">/projects/{project.slug}</div>
                </th>

                <td class="cell-status">
                  <form method="POST" action="?/toggleFeatured" use:enhance>
                    <input type="hidden" name="slug" value={project.slug} />
                    <input type="hidden" name="featured" value={project.featured ? 'false' : 'true'} />
                    <button type="submit" class="status-pill" class:pub={project.featured}>
                      <span class="dot" class:pub={project.featured} class:draft={!project.featured}></span>
                      <span>{project.featured ? 'Featured' : 'Standard'}</span>
                    </button>
                  </form>
                </td>

                <td class="cell-cover">
                  <span class="cover-type">
                    {#if project.thumbnailType === 'image'}
                      <Icon name="image" size={14} />Image
                    {:else if project.thumbnailType === 'live_url'}
                      <Icon name="web" size={14} />Live URL
                    {:else}
                      <Icon name="auto_awesome" size={14} />Gradient
                    {/if}
                  </span>
                </td>

                <td class="cell-tags">
                  <div class="tag-list">
                    {#each project.tech.slice(0, 4) as tag (tag)}
                      <span class="nt-tag tone-{tagTone(tag)}">{tag}</span>
                    {/each}
                    {#if project.tech.length > 4}
                      <span class="mono">+{project.tech.length - 4}</span>
                    {/if}
                  </div>
                </td>

                <td class="cell-date num mono">{project.year}</td>

                <td class="cell-act">
                  <div class="row-actions">
                    <a class="icon-act" href="/projects/{project.slug}" target="_blank" rel="noopener noreferrer" title="Preview live page" aria-label="Preview {project.title}">
                      <Icon name="open_in_new" size={16} />
                    </a>
                    <button type="button" class="icon-act danger" title="Delete project" aria-label="Delete {project.title}" onclick={() => confirmDelete({ slug: project.slug, title: project.title })}>
                      <Icon name="delete" size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>

      <a class="new-row-btn" href="/admin/projects/new">
        <Icon name="add" size={16} />
        <span>New project</span>
      </a>
    </div>
  {:else}
    <div class="board">
      {#each [
        { label: 'Featured', items: featuredList, pub: true },
        { label: 'Standard', items: standardList, pub: false }
      ] as col (col.label)}
        <div class="board-col">
          <div class="col-head">
            <span class="status-pill" class:pub={col.pub}><span class="dot" class:pub={col.pub} class:draft={!col.pub}></span>{col.label}</span>
            <span class="col-count">{col.items.length}</span>
          </div>
          <div class="col-cards">
            {#each col.items as project (project.slug)}
              <article class="b-card">
                <a class="b-card-main" href="/admin/projects/{project.slug}">
                  {#if project.thumbnailType === 'image' && project.thumbnailUrl}
                    <img class="b-cover" src={project.thumbnailUrl} alt={project.title} loading="lazy" />
                  {:else if project.thumbnailType === 'live_url' && (project.thumbnailUrl || project.demo)}
                    <img
                      class="b-cover"
                      src={livePreviewImageUrl(project.thumbnailUrl || project.demo)}
                      alt="{project.title} live preview"
                      loading="lazy"
                    />
                  {/if}
                  <div class="b-card-title">
                    <Icon name="deployed_code" size={16} />
                    <span>{project.title}</span>
                  </div>
                  {#if project.description}<p class="b-card-excerpt">{project.description}</p>{/if}
                  {#if project.tech.length > 0}
                    <div class="tag-list">
                      {#each project.tech.slice(0, 4) as tag (tag)}
                        <span class="nt-tag tone-{tagTone(tag)}">{tag}</span>
                      {/each}
                    </div>
                  {/if}
                </a>
                <div class="b-card-foot">
                  <span class="mono muted">{project.year}</span>
                  <div class="b-card-acts">
                    <form method="POST" action="?/toggleFeatured" use:enhance>
                      <input type="hidden" name="slug" value={project.slug} />
                      <input type="hidden" name="featured" value={col.pub ? 'false' : 'true'} />
                      <button type="submit" class="mini-act">{col.pub ? 'Standard →' : '← Feature'}</button>
                    </form>
                    <button type="button" class="icon-act danger" aria-label="Delete {project.title}" onclick={() => confirmDelete({ slug: project.slug, title: project.title })}>
                      <Icon name="delete" size={15} />
                    </button>
                  </div>
                </div>
              </article>
            {/each}
            <a class="board-new" href="/admin/projects/new"><Icon name="add" size={16} /><span>New project</span></a>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</section>

<dialog bind:this={deleteDialog} aria-labelledby="del-proj-title" onclose={handleDialogClose}>
  <div class="dialog-body">
    <h1 id="del-proj-title">Delete this project?</h1>
    <p><strong>{pendingDelete?.title}</strong> (<code>/projects/{pendingDelete?.slug}</code>) will be permanently removed.</p>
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
        <input type="hidden" name="slug" value={pendingDelete?.slug ?? ''} />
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
  .page-icon { width: 40px; height: 40px; border-radius: var(--r-md); display: grid; place-items: center; background: var(--sc); color: var(--on-surface); }
  h1 { font-family: var(--font-body); font-size: clamp(1.75rem, 3vw, 2.25rem); font-weight: 750; letter-spacing: -.025em; line-height: 1.15; }
  .db-desc { font-size: 14px; color: var(--nt-subtle); }

  .db-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid var(--nt-border); }
  .view-tabs { display: flex; align-items: center; gap: 2px; }
  .view-tab { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 10px; border: 0; background: transparent; color: var(--nt-subtle); font: 500 13.5px/1 var(--font-body); cursor: pointer; position: relative; border-radius: var(--r-sm) var(--r-sm) 0 0; }
  .view-tab:hover { background: var(--nt-hover); color: var(--on-surface); }
  .view-tab[aria-selected='true'] { color: var(--on-surface); font-weight: 600; }
  .view-tab[aria-selected='true']::after { content: ''; position: absolute; left: 6px; right: 6px; bottom: -1px; height: 2px; background: var(--on-surface); border-radius: 2px; }
  .tab-count { font: 500 11.5px/1 var(--font-mono); color: var(--nt-subtle); padding: 2px 5px; border-radius: var(--r-xs); background: var(--nt-hover); }

  .db-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding-bottom: 6px; }
  .filter-pills { display: flex; align-items: center; gap: 2px; }
  .f-pill { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 9px; border: 0; border-radius: 6px; background: transparent; color: var(--nt-subtle); font: 500 12.5px/1 var(--font-body); cursor: pointer; }
  .f-pill:hover, .f-pill.active { background: var(--nt-hover); color: var(--on-surface); }
  .f-pill.active { font-weight: 600; }

  .inline-search { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 10px; border-radius: 6px; background: var(--nt-hover); color: var(--nt-subtle); width: 170px; transition: width .2s, box-shadow .15s; }
  .inline-search:focus-within { width: 220px; box-shadow: inset 0 0 0 1.5px var(--primary); background: var(--surface); color: var(--on-surface); }
  .inline-search input { width: 100%; border: 0; background: transparent; color: var(--on-surface); font: 400 13px/1 var(--font-body); outline: none; }
  .new-btn { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 12px 0 9px; border-radius: 6px; background: var(--primary); color: var(--on-primary); font: 600 13px/1 var(--font-body); text-decoration: none; }
  .new-btn:hover { opacity: .9; }

  .table-wrap { overflow-x: auto; max-inline-size: 100%; container-type: inline-size; }
  .nt-table { width: 100%; border-collapse: collapse; font-size: 13.5px; color: var(--on-surface); }
  .nt-table thead th { font: 500 12.5px/1 var(--font-body); color: var(--nt-subtle); text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--nt-border); white-space: nowrap; }
  .th-in { display: inline-flex; align-items: center; gap: 5px; }
  .th-in.right { justify-content: flex-end; width: 100%; }
  .nt-row { border-bottom: 1px solid var(--nt-border); transition: background-color .12s; }
  .nt-row:hover { background: var(--nt-hover); }
  .nt-table td, .nt-table tbody th { padding: 8px 10px; vertical-align: middle; }
  .nt-table tbody th { font-weight: 500; text-align: left; }
  .col-name { min-width: 240px; }
  .col-status { width: 120px; }
  .col-cover { width: 106px; }
  .col-date { width: 76px; }
  .col-act { width: 76px; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .mono { font-family: var(--font-mono); font-size: 12.5px; color: var(--nt-subtle); }
  .muted { color: var(--nt-subtle); }

  .name-flex { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .page-link { display: inline-flex; align-items: center; gap: 7px; color: var(--on-surface); text-decoration: none; font-weight: 550; min-width: 0; }
  .doc-ico { color: var(--nt-subtle); display: inline-flex; flex-shrink: 0; }
  .page-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; border-bottom: 1px solid color-mix(in srgb, var(--on-surface) 22%, transparent); padding-bottom: 1px; }
  .page-link:hover .page-title { border-bottom-color: var(--on-surface); }
  .slug-sub { font: 400 11.5px/1.3 var(--font-mono); color: var(--nt-subtle); padding-left: 24px; margin-top: 2px; }
  .open-pill { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 7px; border-radius: 5px; border: 1px solid var(--nt-border); background: var(--surface); color: var(--nt-subtle); font: 600 10.5px/1 var(--font-mono); letter-spacing: .04em; text-decoration: none; flex-shrink: 0; opacity: 0; transition: opacity .12s; }
  .nt-row:hover .open-pill, .open-pill:focus-visible { opacity: 1; }
  .open-pill:hover { background: var(--sc); color: var(--on-surface); }

  .cover-type { display: inline-flex; align-items: center; gap: 5px; font: 500 12px/1 var(--font-mono); color: var(--nt-subtle); white-space: nowrap; }
  .status-pill { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 9px; border-radius: var(--r-full); border: 0; font: 500 12.5px/1 var(--font-body); background: color-mix(in srgb, var(--on-surface) 9%, transparent); color: var(--on-surface-v); cursor: pointer; white-space: nowrap; }
  .status-pill.pub { background: color-mix(in srgb, #1f8a5b 18%, transparent); color: color-mix(in srgb, #1f8a5b 85%, var(--on-surface)); }
  .dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
  .dot.pub { background: #22a06b; }
  .dot.draft { background: var(--outline); }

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

  .board { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: start; }
  .board-col { display: flex; flex-direction: column; gap: 10px; background: color-mix(in srgb, var(--on-surface) 2.5%, transparent); border: 1px solid var(--nt-border); border-radius: 10px; padding: 12px; }
  .col-head { display: flex; align-items: center; gap: 8px; padding: 2px 4px; }
  .col-count { font: 500 12px/1 var(--font-mono); color: var(--nt-subtle); }
  .col-cards { display: flex; flex-direction: column; gap: 8px; }
  .b-card { background: var(--surface); border: 1px solid var(--nt-border); border-radius: 8px; overflow: hidden; }
  .b-cover { width: 100%; aspect-ratio: 16 / 8; object-fit: cover; object-position: top; border-radius: 6px; }
  .b-card-main { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; text-decoration: none; color: inherit; }
  .b-card-title { display: flex; align-items: flex-start; gap: 7px; font-weight: 600; font-size: 14.5px; }
  .b-card-excerpt { font-size: 13px; line-height: 1.45; color: var(--nt-subtle); display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .b-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px 7px 14px; border-top: 1px solid var(--nt-border); background: color-mix(in srgb, var(--on-surface) 2%, transparent); }
  .b-card-acts { display: flex; align-items: center; gap: 4px; }
  .mini-act { height: 24px; padding: 0 8px; border: 0; border-radius: 5px; background: transparent; color: var(--nt-subtle); font: 500 12px/1 var(--font-body); cursor: pointer; }
  .mini-act:hover { background: var(--nt-hover); color: var(--on-surface); }
  .board-new { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-radius: 7px; color: var(--nt-subtle); font: 500 13px/1 var(--font-body); text-decoration: none; }
  .board-new:hover { background: var(--nt-hover); color: var(--on-surface); }

  .visually-hidden { position: absolute; clip-path: inset(50%); overflow: hidden; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; white-space: nowrap; }

  @container (width < 640px) {
    .nt-table, .nt-table thead, .nt-table tbody, .nt-table tr, .nt-table th, .nt-table td { display: block; }
    .nt-table thead { display: none; }
    .nt-row { padding: 12px; margin-bottom: 8px; border: 1px solid var(--nt-border); border-radius: 8px; }
    .nt-table tbody th, .nt-table td { padding: 4px 0; text-align: left; }
    .open-pill, .row-actions { opacity: 1; }
    .col-name, .col-status, .col-cover, .col-date, .col-act { width: auto; min-width: 0; }
    .num { text-align: left; }
  }

  dialog { margin: auto; padding: 0; border: 1px solid var(--nt-border); border-radius: 12px; background: var(--surface); color: var(--on-surface); max-width: min(420px, calc(100vw - 32px)); width: 100%; box-shadow: 0 20px 44px color-mix(in srgb, var(--shadow) 32%, transparent); }
  dialog::backdrop { background: color-mix(in srgb, #000 50%, transparent); backdrop-filter: blur(3px); }
  .dialog-body { padding: 24px; display: flex; flex-direction: column; gap: 12px; }
  .dialog-body h1 { font-size: 18px; font-weight: 700; }
  .dialog-body p { color: var(--on-surface-v); font-size: 14px; line-height: 1.5; }
  .dialog-body code { font-family: var(--font-mono); font-size: 12.5px; background: var(--sc-high); padding: 2px 6px; border-radius: 4px; }
  .dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }

  @media (max-width: 780px) { .board { grid-template-columns: minmax(0, 1fr); } .inline-search { width: 100%; flex: 1 1 160px; } }
</style>
