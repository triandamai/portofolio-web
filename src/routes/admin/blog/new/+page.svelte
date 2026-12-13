<script lang="ts">
  import PostEditor, { type PostFormValues } from '$lib/v2/admin/PostEditor.svelte';

  let { data, form } = $props();

  const initial: PostFormValues = $derived(
    form && 'values' in form && form.values
      ? (form.values as PostFormValues)
      : {
          title: '',
          slug: '',
          date: data.today,
          tags: '',
          excerpt: '',
          published: false,
          content: ''
        }
  );
</script>

<svelte:head>
  <title>Untitled · Blog · Trian Damai</title>
</svelte:head>

<PostEditor mode="create" {initial} error={form?.error} />
