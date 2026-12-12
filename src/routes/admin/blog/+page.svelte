<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Card, Chip, Icon, IconButton, SectionHeader, snackbar } from '$lib/v2';

  let { data, form } = $props();

  type Filter = 'all' | 'published' | 'draft';
  let statusFilter = $state<Filter>('all');
  let query = $state('');
  let pendingDelete = $state<{ slug: string; title: string } | null>(null);
  let deleteDialog = $state<HTMLDialogElement | null>(null);
  let deleting = $state(false);

  const filteredPosts = $derived(
    data.posts.filter((p) => {
      if (statusFilter === 'published' && !p.published) return false;
      if (statusFilter === 'draft' && p.published) return false;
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

  const counts = $derived({
    all: data.posts.length,
    published: data.posts.filter((p) => p.published).length,
    draft: data.posts.filter((p) => !p.published).length
  });

  $effect(() => {
    if (data.deleted) snackbar.show('Post deleted');
  });

  $effect(() => {
    if (form?.deletedSlug) snackbar.show('Post deleted');
    if (form?.toggled) snackbar.show(form.published ? `Published "${form.toggled}"` : `Moved "${form.toggled}" to drafts`);
    if (form?.error) snackbar.show(form.error);
  });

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
  <title>Blog Manager · Admin · Trian Damai</title>
</svelte:head>

<section class="page">
  <SectionHeader
    level={1}
    file="admin/blog"
    title="Blog posts"
    description="Create, edit, publish, and organize articles stored as Markdown."
  >
    {#snippet actions()}
      <Button variant="filled" size="sm" icon="add" href="/admin/blog/new">New post</Button>
    {/snippet}
  </SectionHeader>

  <div class="toolbar">
    <search class="search-wrap">
      <label class="visually-hidden" for="post-search">Search posts</label>
      <Icon name="search" size={20} />
      <input
        id="post-search"
        type="search"
        placeholder="Search title, slug, or tag…"
        bind:value={query}
        autocorrect="off"
        autocapitalize="none"
        spellcheck="false"
      />
    </search>

    <div class="filters" role="group" aria-label="Filter posts by status">
      <Chip kind="filter" selected={statusFilter === 'all'} onclick={() => (statusFilter = 'all')}>
        All ({counts.all})
      </Chip>
      <Chip kind="filter" selected={statusFilter === 'published'} onclick={() => (statusFilter = 'published')}>
        Published ({counts.published})
      </Chip>
      <Chip kind="filter" selected={statusFilter === 'draft'} onclick={() => (statusFilter = 'draft')}>
        Drafts ({counts.draft})
      </Chip>
    </div>
  </div>

  {#if filteredPosts.length === 0}
    <Card variant="filled" radius="var(--r-xl)" class="empty-card">
      <Icon name="edit_note" size={36} />
      <h2>{data.posts.length === 0 ? 'No posts yet' : 'No matching posts'}</h2>
      <p class="muted">
        {data.posts.length === 0
          ? 'Write your first article and publish it straight to your portfolio.'
          : 'Try adjusting your search query or status filter.'}
      </p>
      {#if data.posts.length === 0}
        <Button variant="filled" size="sm" icon="add" href="/admin/blog/new">Create first post</Button>
      {/if}
    </Card>
  {:else}
    <div class="post-list">
      {#each filteredPosts as post (post.slug)}
        <Card variant="filled" radius="var(--r-xl)" class="post-row">
          <div class="post-info">
            <div class="post-meta">
              <span class="status" class:published={post.published}>
                <Icon name={post.published ? 'check_circle' : 'edit_document'} size={15} />
                {post.published ? 'Published' : 'Draft'}
              </span>
              <span class="mono muted">{post.date}</span>
              <span class="mono muted">· {post.views.toLocaleString()} {post.views === 1 ? 'view' : 'views'}</span>
            </div>

            <a class="post-title" href="/admin/blog/{post.slug}">{post.title}</a>

            {#if post.excerpt}
              <p class="excerpt">{post.excerpt}</p>
            {/if}

            <div class="tags">
              <span class="slug mono">/blog/{post.slug}</span>
              {#each post.tags as tag (tag)}
                <Chip size="sm">#{tag}</Chip>
              {/each}
            </div>
          </div>

          <div class="post-actions">
            <form method="POST" action="?/togglePublish" use:enhance>
              <input type="hidden" name="slug" value={post.slug} />
              <input type="hidden" name="published" value={post.published ? 'false' : 'true'} />
              <Button type="submit" variant="outlined" size="xs" icon={post.published ? 'unpublished' : 'publish'}>
                {post.published ? 'Unpublish' : 'Publish'}
              </Button>
            </form>

            <Button variant="tonal" size="xs" icon="edit" href="/admin/blog/{post.slug}">Edit</Button>

            <IconButton
              icon="open_in_new"
              label="Preview {post.title}"
              href="/blog/{post.slug}"
              target="_blank"
              rel="noopener noreferrer"
            />

            <IconButton
              icon="delete"
              label="Delete {post.title}"
              onclick={() => confirmDelete({ slug: post.slug, title: post.title })}
            />
          </div>
        </Card>
      {/each}
    </div>
  {/if}
</section>

<!-- Native modal dialog for confirming post deletion -->
<dialog bind:this={deleteDialog} aria-labelledby="delete-dialog-title" onclose={handleDialogClose}>
  <div class="dialog-body">
    <h1 id="delete-dialog-title">Delete post?</h1>
    <p>
      This will permanently remove <strong>{pendingDelete?.title}</strong> (<code>{pendingDelete?.slug}.md</code>). This action cannot be undone.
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
          {deleting ? 'Deleting…' : 'Delete post'}
        </Button>
      </form>
    </div>
  </div>
</dialog>

<style>
  .page { display: flex; flex-direction: column; gap: 24px; }
  .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .search-wrap {
    flex: 1 1 260px; max-width: 420px; position: relative;
    display: flex; align-items: center; gap: 10px;
    background: var(--sc-low); border-radius: var(--r-full);
    padding-inline: 16px; min-height: 44px;
    box-shadow: inset 0 0 0 1px var(--outline-v);
    color: var(--on-surface-v);
  }
  .search-wrap:focus-within { box-shadow: inset 0 0 0 2px var(--primary); }
  .search-wrap input {
    width: 100%; border: 0; background: transparent; color: var(--on-surface);
    font: 400 max(1rem, 1em)/1.4 var(--font-body); outline: none;
  }
  .filters { display: flex; gap: 6px; flex-wrap: wrap; }

  .visually-hidden {
    position: absolute; clip-path: inset(50%); overflow: hidden;
    width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; white-space: nowrap;
  }

  :global(.empty-card) {
    padding: 48px 24px; align-items: center; text-align: center; gap: 12px;
    color: var(--on-surface-v);
  }
  :global(.empty-card) h2 { color: var(--on-surface); font-size: 22px; font-weight: 700; }

  .post-list { display: flex; flex-direction: column; gap: 12px; }
  :global(.post-row) {
    padding: clamp(18px, 2.5vw, 24px);
    flex-direction: row; align-items: center; justify-content: space-between; gap: 20px;
  }
  .post-info { display: flex; flex-direction: column; gap: 8px; min-width: 0; flex: 1; }
  .post-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .status {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 4px 10px; border-radius: var(--r-full);
    font: 600 12px/1 var(--font-mono);
    background: var(--sc-highest); color: var(--on-surface-v);
  }
  .status.published { background: var(--primary-c); color: var(--on-primary-c); }
  .post-title {
    font-family: var(--font-display); font-size: clamp(20px, 2.5vw, 26px);
    line-height: 1.15; font-weight: 750; color: var(--on-surface); text-decoration: none;
    letter-spacing: -.015em;
  }
  .post-title:hover { color: var(--primary); }
  .excerpt { color: var(--on-surface-v); font-size: 14.5px; line-height: 1.5; max-width: 66ch; }
  .tags { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 2px; }
  .slug { font-size: 12.5px; color: var(--secondary); margin-right: 4px; }
  .mono { font-family: var(--font-mono); font-size: 13px; }
  .muted { color: var(--on-surface-v); }

  .post-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; flex-wrap: wrap; }

  /* Native Modal Dialog */
  dialog {
    margin: auto; padding: 0; border: 0; border-radius: var(--r-xl);
    background: var(--sc-low); color: var(--on-surface);
    max-width: min(440px, calc(100vw - 32px)); width: 100%;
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
  .dialog-body code { font-family: var(--font-mono); font-size: 13px; background: var(--sc-high); padding: 2px 6px; border-radius: var(--r-xs); }
  .dialog-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }

  @media (max-width: 840px) {
    :global(.post-row) { flex-direction: column; align-items: stretch; }
    .post-actions { justify-content: flex-start; }
  }
</style>
