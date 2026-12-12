<script lang="ts">
  import { SectionHeader } from '$lib/v2';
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
  <title>New Post · Admin · Trian Damai</title>
</svelte:head>

<section class="page">
  <SectionHeader level={1} file="admin/blog/new" title="New blog post" />
  <PostEditor mode="create" {initial} error={form?.error} />
</section>

<style>
  .page { display: flex; flex-direction: column; gap: 20px; }
</style>
