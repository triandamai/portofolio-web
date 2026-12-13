<script lang="ts">
  import ExperienceEditor, { type ExperienceFormValues } from '$lib/v2/admin/ExperienceEditor.svelte';

  let { form } = $props();

  const initial: ExperienceFormValues = $derived(
    form && 'values' in form && form.values
      ? (form.values as ExperienceFormValues)
      : {
          id: '',
          company: '',
          role: '',
          period: '',
          location: 'Jakarta, Indonesia',
          sortOrder: 0,
          highlights: ['']
        }
  );
</script>

<svelte:head>
  <title>Untitled · Experience · Trian Damai</title>
</svelte:head>

<ExperienceEditor mode="create" {initial} error={form?.error} />
