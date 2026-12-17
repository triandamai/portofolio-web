<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, snackbar } from '$lib/v2';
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
          content: data.post.content,
          titleId: data.post.titleId ?? '',
          excerptId: data.post.excerptId ?? '',
          contentId: data.post.contentId ?? ''
        }
  );

  $effect(() => {
    if (data.justSaved || form?.saved) {
      snackbar.show('Saved');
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
  <title>{data.post.title} · Blog · Trian Damai</title>
</svelte:head>

<PostEditor
  mode="edit"
  {initial}
  action="?/save"
  error={form?.error}
  onDeleteClick={openDeleteDialog}
/>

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
          {deleting ? 'Deleting…' : 'Delete'}
        </Button>
      </form>
    </div>
  </div>
</dialog>

<style>
  dialog {
    margin: auto; padding: 0; border: 1px solid color-mix(in srgb, var(--on-surface) 12%, transparent); border-radius: 12px;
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
</style>
