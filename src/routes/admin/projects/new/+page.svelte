<script lang="ts">
  import ProjectEditor, { type ProjectFormValues } from '$lib/v2/admin/ProjectEditor.svelte';

  let { data, form } = $props();

  const initial: ProjectFormValues = $derived(
    form && 'values' in form && form.values
      ? (form.values as ProjectFormValues)
      : {
          title: '',
          slug: '',
          description: '',
          tech: '',
          repo: '',
          demo: '',
          year: data.currentYear,
          featured: true,
          thumbnailType: 'image',
          thumbnailUrl: '',
          sortOrder: data.nextOrder,
          content: ''
        }
  );
</script>

<svelte:head>
  <title>Untitled · Work · Trian Damai</title>
</svelte:head>

<ProjectEditor mode="create" {initial} error={form?.error} />
