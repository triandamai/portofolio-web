<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Icon, snackbar } from '$lib/v2';

  let { data, form } = $props();

  type Filter = 'all' | 'published' | 'draft';
  type ViewMode = 'table' | 'board';

  let view = $state<ViewMode>('table');
  let statusFilter = $state<Filter>('all');
  let query = $state('');
  let pendingDelete = $state<{ slug: string; title: string } | null>(null);
  let deleteDialog = $state<HTMLDialogElement | null>(null);
  let deleting = $state(false);

  const filteredPosts = $derived(
    data.posts.filter((p) => {
      if (view === 'table') {
        if (statusFilter === 'published' && !p.published) return false;
        if (statusFilter === 'draft' && p.published) return false;
      }
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    })
  );

  const draftPosts = $derived(filteredPosts.filter((p) => !p.published));
  const publishedPosts = $derived(filteredPosts.filter((p) => p.published));

  const counts = $derived({
    all: data.posts.length,
    published: data.posts.filter((p) => p.published).length,
    draft: data.posts.filter((p) => !p.published).length
  });

  $effect(() => {
    if (data.deleted) snackbar.show('Page deleted');
  });

  $effect(() => {
    if (form?.deletedSlug) snackbar.show('Page deleted');
    if (form?.toggled) {
      snackbar.show(form.published ? `Published "${form.toggled}"` : `Moved "${form.toggled}" to Draft`);
    }
    if (form?.error) snackbar.show(form.error);
  });

  function tagTone(tag: string): number {
    let h = 0;
    for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) | 0;
    return Math.abs(h) % 6;
  }

  function confirmDelete(post: { slug: string; title: string }) {
    pendingDelete = post;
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
  <title>Blog · Workspace · Trian Damai</title>
</svelte:head>

<section class="notion-db">
  <!-- Notion Page Header -->
  <header class="db-header">
    <div class="db-title-row">
      <span class="page-icon" aria-hidden="true"><Icon name="article" size={30} /></span>
      <h1>Blog</h1>
    </div>
    <p class="db-desc">Write, organize, and publish articles. Every page syncs directly to your portfolio.</p>
  </header>

  <!-- Database View Bar -->
  <div class="db-bar">
    <div class="view-tabs" role="tablist" aria-label="Database view">
      <button
        type="button"
        role="tab"
        class="view-tab"
        aria-selected={view === 'table'}
        onclick={() => (view = 'table')}
      >
        <Icon name="table_rows" size={16} />
        <span>All posts</span>
        <span class="tab-count">{counts.all}</span>
      </button>
      <button
        type="button"
        role="tab"
        class="view-tab"
        aria-selected={view === 'board'}
        onclick={() => (view = 'board')}
      >
        <Icon name="view_kanban" size={16} />
        <span>Board</span>
      </button>
    </div>

    <div class="db-controls">
      {#if view === 'table'}
        <div class="filter-pills" role="group" aria-label="Filter by status">
          <button type="button" class="f-pill" class:active={statusFilter === 'all'} onclick={() => (statusFilter = 'all')}>
            All
          </button>
          <button type="button" class="f-pill" class:active={statusFilter === 'published'} onclick={() => (statusFilter = 'published')}>
            <span class="dot pub"></span>Published ({counts.published})
          </button>
          <button type="button" class="f-pill" class:active={statusFilter === 'draft'} onclick={() => (statusFilter = 'draft')}>
            <span class="dot draft"></span>Draft ({counts.draft})
          </button>
        </div>
      {/if}

      <search class="inline-search">
        <label class="visually-hidden" for="db-search">Search pages</label>
        <Icon name="search" size={16} />
        <input
          id="db-search"
          type="search"
          placeholder="Search…"
          bind:value={query}
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
        />
      </search>

      <a class="new-btn" href="/admin/blog/new">
        <Icon name="add" size={17} />
        <span>New</span>
      </a>
    </div>
  </div>

  <!-- TABLE VIEW -->
  {#if view === 'table'}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div tabindex="0" role="region" aria-label="Blog posts database" class="table-wrap">
      <table class="nt-table">
        <thead>
          <tr>
            <th class="col-name"><span class="th-in"><Icon name="notes" size={15} />Name</span></th>
            <th class="col-status"><span class="th-in"><Icon name="radio_button_checked" size={15} />Status</span></th>
            <th class="col-tags"><span class="th-in"><Icon name="sell" size={15} />Tags</span></th>
            <th class="col-date"><span class="th-in"><Icon name="calendar_today" size={15} />Date</span></th>
            <th class="col-views num"><span class="th-in right"><Icon name="visibility" size={15} />Views</span></th>
            <th class="col-act"><span class="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {#if filteredPosts.length === 0}
            <tr class="empty-row">
              <td colspan="6">
                <div class="empty-inline">
                  <span>{data.posts.length === 0 ? 'No pages yet.' : 'No pages match your filter.'}</span>
                  {#if data.posts.length === 0}
                    <a href="/admin/blog/new">Create your first page →</a>
                  {/if}
                </div>
              </td>
            </tr>
          {:else}
            {#each filteredPosts as post (post.slug)}
              <tr class="nt-row">
                <th scope="row" class="cell-name">
                  <div class="name-flex">
                    <a class="page-link" href="/admin/blog/{post.slug}">
                      <span class="doc-ico" aria-hidden="true"><Icon name="description" size={17} /></span>
                      <span class="page-title">{post.title}</span>
                    </a>
                    <a class="open-pill" href="/admin/blog/{post.slug}" aria-label="Open {post.title}">
                      <Icon name="open_in_full" size={13} />
                      <span>OPEN</span>
                    </a>
                  </div>
                  <div class="slug-sub">/{post.slug}</div>
                </th>

                <td class="cell-status">
                  <form method="POST" action="?/togglePublish" use:enhance>
                    <input type="hidden" name="slug" value={post.slug} />
                    <input type="hidden" name="published" value={post.published ? 'false' : 'true'} />
                    <button
                      type="submit"
                      class="status-pill"
                      class:pub={post.published}
                      title="Click to switch to {post.published ? 'Draft' : 'Published'}"
                    >
                      <span class="dot" class:pub={post.published} class:draft={!post.published}></span>
                      <span>{post.published ? 'Published' : 'Draft'}</span>
                    </button>
                  </form>
                </td>

                <td class="cell-tags">
                  <div class="tag-list">
                    {#each post.tags as tag (tag)}
                      <span class="nt-tag tone-{tagTone(tag)}">{tag}</span>
                    {/each}
                    {#if post.tags.length === 0}
                      <span class="empty-val">—</span>
                    {/if}
                  </div>
                </td>

                <td class="cell-date mono">{post.date}</td>

                <td class="cell-views num mono">{post.views.toLocaleString()}</td>

                <td class="cell-act">
                  <div class="row-actions">
                    <a
                      class="icon-act"
                      href="/blog/{post.slug}"
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Preview live page"
                      aria-label="Preview {post.title}"
                    >
                      <Icon name="open_in_new" size={16} />
                    </a>
                    <button
                      type="button"
                      class="icon-act danger"
                      title="Delete page"
                      aria-label="Delete {post.title}"
                      onclick={() => confirmDelete({ slug: post.slug, title: post.title })}
                    >
                      <Icon name="delete" size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>

      <a class="new-row-btn" href="/admin/blog/new">
        <Icon name="add" size={16} />
        <span>New page</span>
      </a>
    </div>
  {:else}
    <!-- BOARD VIEW -->
    <div class="board">
      <!-- Draft Column -->
      <div class="board-col">
        <div class="col-head">
          <span class="status-pill"><span class="dot draft"></span>Draft</span>
          <span class="col-count">{draftPosts.length}</span>
        </div>
        <div class="col-cards">
          {#each draftPosts as post (post.slug)}
            <article class="b-card">
              <a class="b-card-main" href="/admin/blog/{post.slug}">
                <div class="b-card-title">
                  <Icon name="description" size={16} />
                  <span>{post.title}</span>
                </div>
                {#if post.excerpt}
                  <p class="b-card-excerpt">{post.excerpt}</p>
                {/if}
                {#if post.tags.length > 0}
                  <div class="tag-list">
                    {#each post.tags as tag (tag)}
                      <span class="nt-tag tone-{tagTone(tag)}">{tag}</span>
                    {/each}
                  </div>
                {/if}
              </a>
              <div class="b-card-foot">
                <span class="mono muted">{post.date}</span>
                <div class="b-card-acts">
                  <form method="POST" action="?/togglePublish" use:enhance>
                    <input type="hidden" name="slug" value={post.slug} />
                    <input type="hidden" name="published" value="true" />
                    <button type="submit" class="mini-act" title="Publish">Publish →</button>
                  </form>
                  <button
                    type="button"
                    class="icon-act danger"
                    aria-label="Delete {post.title}"
                    onclick={() => confirmDelete({ slug: post.slug, title: post.title })}
                  >
                    <Icon name="delete" size={15} />
                  </button>
                </div>
              </div>
            </article>
          {/each}
          <a class="board-new" href="/admin/blog/new">
            <Icon name="add" size={16} />
            <span>New page</span>
          </a>
        </div>
      </div>

      <!-- Published Column -->
      <div class="board-col">
        <div class="col-head">
          <span class="status-pill pub"><span class="dot pub"></span>Published</span>
          <span class="col-count">{publishedPosts.length}</span>
        </div>
        <div class="col-cards">
          {#each publishedPosts as post (post.slug)}
            <article class="b-card">
              <a class="b-card-main" href="/admin/blog/{post.slug}">
                <div class="b-card-title">
                  <Icon name="description" size={16} />
                  <span>{post.title}</span>
                </div>
                {#if post.excerpt}
                  <p class="b-card-excerpt">{post.excerpt}</p>
                {/if}
                {#if post.tags.length > 0}
                  <div class="tag-list">
                    {#each post.tags as tag (tag)}
                      <span class="nt-tag tone-{tagTone(tag)}">{tag}</span>
                    {/each}
                  </div>
                {/if}
              </a>
              <div class="b-card-foot">
                <span class="mono muted">{post.date} · {post.views.toLocaleString()} views</span>
                <div class="b-card-acts">
                  <form method="POST" action="?/togglePublish" use:enhance>
                    <input type="hidden" name="slug" value={post.slug} />
                    <input type="hidden" name="published" value="false" />
                    <button type="submit" class="mini-act" title="Move to draft">← Draft</button>
                  </form>
                  <a
                    class="icon-act"
                    href="/blog/{post.slug}"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="View {post.title}"
                  >
                    <Icon name="open_in_new" size={15} />
                  </a>
                  <button
                    type="button"
                    class="icon-act danger"
                    aria-label="Delete {post.title}"
                    onclick={() => confirmDelete({ slug: post.slug, title: post.title })}
                  >
                    <Icon name="delete" size={15} />
                  </button>
                </div>
              </div>
            </article>
          {/each}
          <a class="board-new" href="/admin/blog/new">
            <Icon name="add" size={16} />
            <span>New page</span>
          </a>
        </div>
      </div>
    </div>
  {/if}
</section>

<!-- Native modal dialog for confirming page deletion -->
<dialog bind:this={deleteDialog} aria-labelledby="delete-dialog-title" onclose={handleDialogClose}>
  <div class="dialog-body">
    <h1 id="delete-dialog-title">Delete this page?</h1>
    <p>
      <strong>{pendingDelete?.title}</strong> (<code>{pendingDelete?.slug}.md</code>) will be permanently removed.
    </p>
    <div class="dialog-actions">
      <form method="dialog">
        <Button type="submit" variant="outlined" size="sm" value="cancel" autofocus>Cancel</Button>
      </form>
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
        <Button type="submit" variant="filled" size="sm" icon="delete" disabled={deleting}>
          {deleting ? 'Deleting…' : 'Delete'}
        </Button>
      </form>
    </div>
  </div>
</dialog>

<style>
  .notion-db {
    --nt-border: color-mix(in srgb, var(--on-surface) 11%, transparent);
    --nt-hover: color-mix(in srgb, var(--on-surface) 4.5%, transparent);
    --nt-subtle: color-mix(in srgb, var(--on-surface) 58%, transparent);
    display: flex;
    flex-direction: column;
    gap: 16px;
    max-width: 1120px;
    width: 100%;
  }

  /* Page Header */
  .db-header { display: flex; flex-direction: column; gap: 6px; padding-bottom: 4px; }
  .db-title-row { display: flex; align-items: center; gap: 12px; }
  .page-icon {
    width: 40px; height: 40px; border-radius: var(--r-md);
    display: grid; place-items: center;
    background: var(--sc); color: var(--on-surface);
  }
  h1 {
    font-family: var(--font-body);
    font-size: clamp(1.75rem, 3vw, 2.25rem);
    font-weight: 750;
    letter-spacing: -.025em;
    line-height: 1.15;
    color: var(--on-surface);
  }
  .db-desc { font-size: 14px; color: var(--nt-subtle); }

  /* Database View Bar */
  .db-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    border-bottom: 1px solid var(--nt-border);
    padding-bottom: 0;
  }
  .view-tabs { display: flex; align-items: center; gap: 2px; }
  .view-tab {
    display: inline-flex; align-items: center; gap: 6px;
    height: 36px; padding: 0 10px; border: 0; background: transparent;
    color: var(--nt-subtle); font: 500 13.5px/1 var(--font-body);
    cursor: pointer; position: relative; border-radius: var(--r-sm) var(--r-sm) 0 0;
    transition: color .15s, background-color .15s;
  }
  .view-tab:hover { background: var(--nt-hover); color: var(--on-surface); }
  .view-tab[aria-selected='true'] { color: var(--on-surface); font-weight: 600; }
  .view-tab[aria-selected='true']::after {
    content: ''; position: absolute; left: 6px; right: 6px; bottom: -1px;
    height: 2px; background: var(--on-surface); border-radius: 2px;
  }
  .tab-count {
    font: 500 11.5px/1 var(--font-mono); color: var(--nt-subtle);
    padding: 2px 5px; border-radius: var(--r-xs);
    background: var(--nt-hover);
  }

  .db-controls {
    display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    padding-bottom: 6px;
  }
  .filter-pills { display: flex; align-items: center; gap: 2px; }
  .f-pill {
    display: inline-flex; align-items: center; gap: 6px;
    height: 28px; padding: 0 9px; border: 0; border-radius: 6px;
    background: transparent; color: var(--nt-subtle);
    font: 500 12.5px/1 var(--font-body); cursor: pointer;
    transition: background-color .15s, color .15s;
  }
  .f-pill:hover { background: var(--nt-hover); color: var(--on-surface); }
  .f-pill.active { background: var(--nt-hover); color: var(--on-surface); font-weight: 600; }

  .inline-search {
    display: inline-flex; align-items: center; gap: 6px;
    height: 30px; padding: 0 10px; border-radius: 6px;
    background: var(--nt-hover); color: var(--nt-subtle);
    width: 170px; transition: width .2s, box-shadow .15s;
  }
  .inline-search:focus-within {
    width: 220px; box-shadow: inset 0 0 0 1.5px var(--primary);
    background: var(--surface); color: var(--on-surface);
  }
  .inline-search input {
    width: 100%; border: 0; background: transparent; color: var(--on-surface);
    font: 400 13px/1 var(--font-body); outline: none;
  }

  .new-btn {
    display: inline-flex; align-items: center; gap: 4px;
    height: 30px; padding: 0 12px 0 9px; border-radius: 6px;
    background: var(--primary); color: var(--on-primary);
    font: 600 13px/1 var(--font-body); text-decoration: none;
    transition: opacity .15s;
  }
  .new-btn:hover { opacity: .9; }

  /* Table View */
  .table-wrap {
    overflow-x: auto;
    max-inline-size: 100%;
    container-type: inline-size;
  }
  .nt-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13.5px;
    color: var(--on-surface);
  }
  .nt-table thead th {
    font: 500 12.5px/1 var(--font-body);
    color: var(--nt-subtle);
    text-align: left;
    padding: 8px 10px;
    border-bottom: 1px solid var(--nt-border);
    white-space: nowrap;
  }
  .th-in { display: inline-flex; align-items: center; gap: 5px; }
  .th-in.right { justify-content: flex-end; width: 100%; }

  .nt-row {
    border-bottom: 1px solid var(--nt-border);
    transition: background-color .12s;
  }
  .nt-row:hover { background: var(--nt-hover); }
  .nt-table td, .nt-table tbody th {
    padding: 8px 10px;
    vertical-align: middle;
  }
  .nt-table tbody th { font-weight: 500; text-align: left; }

  .col-name { min-width: 260px; }
  .col-status { width: 120px; }
  .col-date { width: 112px; }
  .col-views { width: 84px; }
  .col-act { width: 76px; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .mono { font-family: var(--font-mono); font-size: 12.5px; color: var(--nt-subtle); }
  .muted { color: var(--nt-subtle); }

  .name-flex {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
  }
  .page-link {
    display: inline-flex; align-items: center; gap: 7px;
    color: var(--on-surface); text-decoration: none; font-weight: 550;
    min-width: 0;
  }
  .doc-ico { color: var(--nt-subtle); display: inline-flex; flex-shrink: 0; }
  .page-title {
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    border-bottom: 1px solid color-mix(in srgb, var(--on-surface) 22%, transparent);
    padding-bottom: 1px;
  }
  .page-link:hover .page-title { border-bottom-color: var(--on-surface); }
  .slug-sub {
    font: 400 11.5px/1.3 var(--font-mono); color: var(--nt-subtle);
    padding-left: 24px; margin-top: 2px;
  }

  .open-pill {
    display: inline-flex; align-items: center; gap: 4px;
    height: 24px; padding: 0 7px; border-radius: 5px;
    border: 1px solid var(--nt-border);
    background: var(--surface); color: var(--nt-subtle);
    font: 600 10.5px/1 var(--font-mono); letter-spacing: .04em;
    text-decoration: none; flex-shrink: 0;
    opacity: 0; transition: opacity .12s, color .12s, background-color .12s;
  }
  .nt-row:hover .open-pill, .open-pill:focus-visible { opacity: 1; }
  .open-pill:hover { background: var(--sc); color: var(--on-surface); }

  /* Status Pills */
  .status-pill {
    display: inline-flex; align-items: center; gap: 6px;
    height: 24px; padding: 0 9px; border-radius: var(--r-full);
    border: 0; font: 500 12.5px/1 var(--font-body);
    background: color-mix(in srgb, var(--on-surface) 9%, transparent);
    color: var(--on-surface-v);
    cursor: pointer; white-space: nowrap;
    transition: filter .15s;
  }
  button.status-pill:hover { filter: brightness(.94); }
  .status-pill.pub {
    background: color-mix(in srgb, #1f8a5b 18%, transparent);
    color: color-mix(in srgb, #1f8a5b 85%, var(--on-surface));
  }
  .dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
  .dot.pub { background: #22a06b; }
  .dot.draft { background: var(--outline); }

  /* Notion-style colored tag pills */
  .tag-list { display: flex; flex-wrap: wrap; gap: 5px; }
  .nt-tag {
    display: inline-flex; align-items: center;
    height: 22px; padding: 0 7px; border-radius: 4px;
    font: 500 12px/1 var(--font-body); white-space: nowrap;
  }
  .tone-0 { background: color-mix(in srgb, #2e7de9 16%, transparent); color: color-mix(in srgb, #2e7de9 85%, var(--on-surface)); }
  .tone-1 { background: color-mix(in srgb, #9854f1 16%, transparent); color: color-mix(in srgb, #9854f1 85%, var(--on-surface)); }
  .tone-2 { background: color-mix(in srgb, #1f8a5b 16%, transparent); color: color-mix(in srgb, #1f8a5b 85%, var(--on-surface)); }
  .tone-3 { background: color-mix(in srgb, #d97706 18%, transparent); color: color-mix(in srgb, #d97706 85%, var(--on-surface)); }
  .tone-4 { background: color-mix(in srgb, #e11d48 15%, transparent); color: color-mix(in srgb, #e11d48 85%, var(--on-surface)); }
  .tone-5 { background: color-mix(in srgb, #0891b2 16%, transparent); color: color-mix(in srgb, #0891b2 85%, var(--on-surface)); }
  .empty-val { color: var(--nt-subtle); opacity: .5; }

  .row-actions {
    display: inline-flex; align-items: center; gap: 2px;
    opacity: .45; transition: opacity .12s;
  }
  .nt-row:hover .row-actions, .row-actions:focus-within { opacity: 1; }
  .icon-act {
    width: 28px; height: 28px; border-radius: 6px; border: 0;
    background: transparent; color: var(--nt-subtle);
    display: grid; place-items: center; cursor: pointer; text-decoration: none;
    transition: background-color .12s, color .12s;
  }
  .icon-act:hover { background: var(--nt-hover); color: var(--on-surface); }
  .icon-act.danger:hover {
    background: color-mix(in srgb, #e11d48 14%, transparent);
    color: #e11d48;
  }

  .empty-row td { padding: 32px 12px; text-align: center; }
  .empty-inline { display: inline-flex; align-items: center; gap: 8px; color: var(--nt-subtle); font-size: 14px; }
  .empty-inline a { color: var(--primary); font-weight: 500; text-decoration: none; }
  .empty-inline a:hover { text-decoration: underline; }

  .new-row-btn {
    display: flex; align-items: center; gap: 7px;
    padding: 9px 10px; border-bottom: 1px solid var(--nt-border);
    color: var(--nt-subtle); font: 500 13.5px/1 var(--font-body);
    text-decoration: none; transition: background-color .12s, color .12s;
  }
  .new-row-btn:hover { background: var(--nt-hover); color: var(--on-surface); }

  /* Board View */
  .board {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    align-items: start;
  }
  .board-col {
    display: flex; flex-direction: column; gap: 10px;
    background: color-mix(in srgb, var(--on-surface) 2.5%, transparent);
    border: 1px solid var(--nt-border);
    border-radius: 10px;
    padding: 12px;
  }
  .col-head { display: flex; align-items: center; gap: 8px; padding: 2px 4px; }
  .col-count { font: 500 12px/1 var(--font-mono); color: var(--nt-subtle); }
  .col-cards { display: flex; flex-direction: column; gap: 8px; }
  .b-card {
    background: var(--surface);
    border: 1px solid var(--nt-border);
    border-radius: 8px;
    box-shadow: 0 1px 2px color-mix(in srgb, var(--shadow) 8%, transparent);
    overflow: hidden;
    transition: border-color .15s, box-shadow .15s;
  }
  .b-card:hover {
    border-color: color-mix(in srgb, var(--on-surface) 22%, transparent);
    box-shadow: 0 3px 10px color-mix(in srgb, var(--shadow) 10%, transparent);
  }
  .b-card-main {
    display: flex; flex-direction: column; gap: 8px;
    padding: 12px 14px; text-decoration: none; color: inherit;
  }
  .b-card-title {
    display: flex; align-items: flex-start; gap: 7px;
    font-weight: 600; font-size: 14.5px; line-height: 1.35; color: var(--on-surface);
  }
  .b-card-title :global(.msr) { color: var(--nt-subtle); margin-top: 1px; flex-shrink: 0; }
  .b-card-excerpt {
    font-size: 13px; line-height: 1.45; color: var(--nt-subtle);
    display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .b-card-foot {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 7px 10px 7px 14px;
    border-top: 1px solid var(--nt-border);
    background: color-mix(in srgb, var(--on-surface) 2%, transparent);
  }
  .b-card-acts { display: flex; align-items: center; gap: 4px; }
  .mini-act {
    height: 24px; padding: 0 8px; border: 0; border-radius: 5px;
    background: transparent; color: var(--nt-subtle);
    font: 500 12px/1 var(--font-body); cursor: pointer;
  }
  .mini-act:hover { background: var(--nt-hover); color: var(--on-surface); }
  .board-new {
    display: flex; align-items: center; gap: 6px;
    padding: 8px 10px; border-radius: 7px;
    color: var(--nt-subtle); font: 500 13px/1 var(--font-body);
    text-decoration: none;
  }
  .board-new:hover { background: var(--nt-hover); color: var(--on-surface); }

  .visually-hidden {
    position: absolute; clip-path: inset(50%); overflow: hidden;
    width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; white-space: nowrap;
  }

  /* Responsive table stacking */
  @container (width < 620px) {
    .nt-table, .nt-table thead, .nt-table tbody, .nt-table tr, .nt-table th, .nt-table td {
      display: block;
    }
    .nt-table thead { display: none; }
    .nt-row {
      padding: 12px; margin-bottom: 8px; border: 1px solid var(--nt-border);
      border-radius: 8px;
    }
    .nt-table tbody th, .nt-table td { padding: 4px 0; text-align: left; }
    .open-pill { opacity: 1; }
    .row-actions { opacity: 1; }
    .col-name, .col-status, .col-date, .col-views, .col-act { width: auto; min-width: 0; }
    .num { text-align: left; }
  }

  /* Native Modal Dialog */
  dialog {
    margin: auto; padding: 0; border: 1px solid var(--nt-border); border-radius: 12px;
    background: var(--surface); color: var(--on-surface);
    max-width: min(420px, calc(100vw - 32px)); width: 100%;
    box-shadow: 0 20px 44px color-mix(in srgb, var(--shadow) 32%, transparent);
  }
  dialog:modal { overscroll-behavior: contain; }
  dialog::backdrop {
    background: color-mix(in srgb, #000 50%, transparent);
    backdrop-filter: blur(3px);
    overflow: hidden;
    overscroll-behavior: contain;
  }
  .dialog-body { padding: 24px; display: flex; flex-direction: column; gap: 12px; }
  .dialog-body h1 { font-size: 18px; font-weight: 700; line-height: 1.25; }
  .dialog-body p { color: var(--on-surface-v); font-size: 14px; line-height: 1.5; }
  .dialog-body code { font-family: var(--font-mono); font-size: 12.5px; background: var(--sc-high); padding: 2px 6px; border-radius: 4px; }
  .dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }

  @media (max-width: 780px) {
    .board { grid-template-columns: minmax(0, 1fr); }
    .inline-search { width: 100%; flex: 1 1 160px; }
  }
</style>
