<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, SectionHeader, snackbar } from '$lib/v2';
  import PostEditor, { type PostFormValues } from '$lib/v2/admin/PostEditor.svelte';

  let { data, form } = $props();

  let deleteDialog = $state<HTMLDialogElement | null>(null);
  let deleting = $state(false);

  const initial: PostFormValues = $derived(
    form && 'values' in form && form.values
      ? (form.values as PostFormValues)
      : {
          title: data.post.title,
          slug: data.post.slug,
          date: data.post.date,
          tags: data.post.tags.join(', '),
          excerpt: data.post.excerpt,
          published: data.post.published,
          content: data.post.content
        }
  );

  $effect(() => {
    if (data.justSaved || form?.saved) {
      snackbar.show('Post saved');
    }
  });

  function openDeleteDialog() {
    if (!deleteDialog) return;
    deleteDialog.returnValue = '';
    deleteDialog.showModal();
  }

  function handleDialogClose() {
    if (deleteDialog) deleteDialog.returnValue = '';
  }
</script>

<svelte:head>
  <title>Edit: {data.post.title} · Admin · Trian Damai</title>
</svelte:head>

<section class="page">
  <SectionHeader level={1} file="admin/blog/{data.post.slug}" title="Edit post" />
  <PostEditor
    mode="edit"
    {initial}
    action="?/save"
    error={form?.error}
    onDeleteClick={openDeleteDialog}
  />
</section>

<dialog bind:this={deleteDialog} aria-labelledby="delete-post-title" onclose={handleDialogClose}>
  <div class="dialog-body">
    <h1 id="delete-post-title">Delete "{data.post.title}"?</h1>
    <p>This permanently deletes <code>{data.post.slug}.md</code> from your blog. This cannot be undone.</p>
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
        <Button type="submit" variant="filled" size="sm" icon="delete" disabled={deleting}>
          {deleting ? 'Deleting…' : 'Delete post'}
        </Button>
      </form>
    </div>
  </div>
</dialog>

<style>
  .page { display: flex; flex-direction: column; gap: 20px; }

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
</style>
