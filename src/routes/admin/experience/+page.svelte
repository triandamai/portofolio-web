<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Icon, snackbar } from '$lib/v2';
  import type { ManagedExperience } from '$lib/content/portfolio-types';

  let { data, form } = $props();

  let editing = $state(false);
  let originalId = $state('');
  let id = $state('');
  let company = $state('');
  let role = $state('');
  let period = $state('');
  let location = $state('Jakarta, Indonesia');
  let highlightsText = $state('');
  let sortOrder = $state(0);
  let saving = $state(false);

  $effect(() => {
    if (form?.saved) {
      snackbar.show(`Saved "${form.saved}"`);
      editing = false;
    }
    if (form?.deleted) snackbar.show('Deleted experience entry');
    if (form?.error) snackbar.show(form.error);
  });

  function startNew() {
    originalId = '';
    id = '';
    company = '';
    role = '';
    period = '';
    location = 'Jakarta, Indonesia';
    highlightsText = '';
    sortOrder = 0;
    editing = true;
  }

  function startEdit(exp: ManagedExperience) {
    originalId = exp.id;
    id = exp.id;
    company = exp.company;
    role = exp.role;
    period = exp.period;
    location = exp.location;
    highlightsText = exp.highlights.join('\n');
    sortOrder = exp.sortOrder;
    editing = true;
  }
</script>

<svelte:head>
  <title>Experience · Workspace · Trian Damai</title>
</svelte:head>

<section class="mgr-page">
  <header class="mgr-header">
    <div class="title-row">
      <span class="page-icon"><Icon name="work_history" size={28} /></span>
      <div>
        <h1>Work Experience</h1>
        <p class="desc">Manage career timeline roles, periods, locations, and key highlights. Lower sort order appears at the top.</p>
      </div>
    </div>
    <Button variant="filled" size="sm" icon="add" onclick={startNew}>New role</Button>
  </header>

  {#if editing}
    <form
      method="POST"
      action="?/save"
      class="editor-card"
      use:enhance={() => {
        saving = true;
        return async ({ update }) => {
          saving = false;
          await update({ reset: false });
        };
      }}
    >
      <div class="editor-head">
        <h2>{originalId ? `Edit "${company}"` : 'New experience entry'}</h2>
        <Button type="button" variant="outlined" size="sm" icon="close" onclick={() => (editing = false)}>Cancel</Button>
      </div>

      <input type="hidden" name="originalId" value={originalId} />
      <input type="hidden" name="id" value={id} />

      <div class="form-grid">
        <label class="field">
          <span>Company</span>
          <input type="text" name="company" bind:value={company} required placeholder="Bank Mandiri" />
        </label>
        <label class="field">
          <span>Role</span>
          <input type="text" name="role" bind:value={role} required placeholder="Android Developer" />
        </label>
        <label class="field">
          <span>Period</span>
          <input type="text" name="period" bind:value={period} required placeholder="August 2026 – Present" />
        </label>
        <label class="field">
          <span>Location</span>
          <input type="text" name="location" bind:value={location} required placeholder="Jakarta, Indonesia" />
        </label>
        <label class="field">
          <span>Sort order (0 = top of timeline)</span>
          <input type="number" name="sortOrder" bind:value={sortOrder} min="0" />
        </label>
        <label class="field full">
          <span>Highlights (one bullet per line)</span>
          <textarea name="highlights" rows="5" bind:value={highlightsText} placeholder="Built and shipped Android banking features&#10;Collaborated across mobile, backend, and QA teams"></textarea>
        </label>
      </div>

      <div class="editor-foot">
        <Button type="button" variant="outlined" size="sm" onclick={() => (editing = false)}>Cancel</Button>
        <Button type="submit" variant="filled" size="md" icon="save" disabled={saving}>
          {saving ? 'Saving…' : 'Save role'}
        </Button>
      </div>
    </form>
  {/if}

  <ol class="exp-list">
    {#each data.experiences as exp (exp.id)}
      <li class="exp-card">
        <div class="exp-top">
          <div>
            <div class="exp-meta">
              <span class="period">{exp.period}</span>
              <span class="loc">· {exp.location}</span>
              <span class="order">#{exp.sortOrder}</span>
            </div>
            <h3>{exp.role}</h3>
            <div class="company">{exp.company}</div>
          </div>

          <div class="exp-actions">
            <Button type="button" variant="tonal" size="sm" icon="edit" onclick={() => startEdit(exp)}>Edit</Button>
            <form method="POST" action="?/delete" use:enhance>
              <input type="hidden" name="id" value={exp.id} />
              <button
                type="submit"
                class="icon-act danger"
                aria-label="Delete {exp.company}"
                onclick={(e) => {
                  if (!confirm(`Delete "${exp.role} at ${exp.company}"?`)) e.preventDefault();
                }}
              >
                <Icon name="delete" size={17} />
              </button>
            </form>
          </div>
        </div>

        {#if exp.highlights.length > 0}
          <ul class="hl-list">
            {#each exp.highlights as h (h)}<li>{h}</li>{/each}
          </ul>
        {/if}
      </li>
    {/each}
  </ol>
</section>

<style>
  .mgr-page {
    --nt-border: color-mix(in srgb, var(--on-surface) 11%, transparent);
    --nt-subtle: color-mix(in srgb, var(--on-surface) 58%, transparent);
    display: flex; flex-direction: column; gap: 22px; max-width: 1020px; width: 100%;
  }
  .mgr-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .title-row { display: flex; align-items: flex-start; gap: 14px; }
  .page-icon { width: 44px; height: 44px; border-radius: var(--r-md); display: grid; place-items: center; background: var(--sc); flex-shrink: 0; }
  h1 { font-size: clamp(1.7rem, 3vw, 2.2rem); font-weight: 750; letter-spacing: -.025em; line-height: 1.15; }
  .desc { font-size: 14px; color: var(--nt-subtle); margin-top: 4px; }

  .editor-card {
    background: var(--sc-low); border: 1px solid var(--nt-border); border-radius: var(--r-xl);
    padding: 22px 24px; display: flex; flex-direction: column; gap: 18px;
  }
  .editor-head, .editor-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .editor-head h2 { font-size: 18px; font-weight: 700; }
  .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .field.full { grid-column: 1 / -1; }
  .field span { font: 600 12px/1.2 var(--font-mono); color: var(--nt-subtle); }
  input[type='text'], input[type='number'], textarea {
    width: 100%; padding: 10px 12px; border-radius: var(--r-sm);
    border: 1px solid var(--nt-border); background: var(--surface);
    color: var(--on-surface); font: 400 14px/1.45 var(--font-body);
  }

  .exp-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .exp-card {
    background: var(--sc-low); border: 1px solid var(--nt-border); border-radius: var(--r-xl);
    padding: 18px 22px; display: flex; flex-direction: column; gap: 12px;
  }
  .exp-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .exp-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font: 500 12px/1.2 var(--font-mono); color: var(--nt-subtle); }
  .order { padding: 2px 6px; border-radius: 4px; background: var(--sc); }
  h3 { font-size: 17px; font-weight: 700; margin-top: 4px; }
  .company { font-size: 14.5px; color: var(--nt-subtle); }
  .exp-actions { display: flex; align-items: center; gap: 6px; }
  .hl-list { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; font-size: 13.5px; color: var(--nt-subtle); }
  .icon-act {
    width: 34px; height: 34px; border-radius: 8px; border: 0; background: transparent;
    color: var(--nt-subtle); display: grid; place-items: center; cursor: pointer;
  }
  .icon-act.danger:hover { background: color-mix(in srgb, #e11d48 14%, transparent); color: #e11d48; }

  @media (max-width: 720px) { .form-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
