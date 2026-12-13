<script lang="ts">
  import TrailEditor, { type TrailFormValues } from '$lib/v2/admin/TrailEditor.svelte';

  let { data, form } = $props();

  const initial: TrailFormValues = $derived(
    form && 'values' in form && form.values
      ? (form.values as TrailFormValues)
      : {
          name: '',
          id: '',
          location: '',
          region: 'Java',
          elevation: '',
          distance: '',
          date: data.currentYear,
          tags: '',
          photos: '',
          sortOrder: data.nextOrder,
          description: ''
        }
  );
</script>

<svelte:head>
  <title>Untitled · Outdoors · Trian Damai</title>
</svelte:head>

<TrailEditor mode="create" {initial} error={form?.error} />
