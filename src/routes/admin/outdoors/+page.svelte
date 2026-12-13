<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Icon, snackbar } from '$lib/v2';
  import type { ManagedTrail } from '$lib/content/portfolio-types';

  let { data, form } = $props();

  let editing = $state(false);
  let originalId = $state('');
  let id = $state('');
  let name = $state('');
  let location = $state('');
  let region = $state('Java');
  let elevation = $state('');
  let distance = $state('');
  let date = $state(String(new Date().getFullYear()));
  let description = $state('');
  let tagsText = $state('');
  let photosText = $state('');
  let sortOrder = $state(0);
  let saving = $state(false);

  $effect(() => {
    if (form?.saved) {
      snackbar.show(`Saved "${form.saved}"`);
      editing = false;
    }
    if (form?.deleted) snackbar.show(`Deleted trail "${form.deleted}"`);
    if (form?.error) snackbar.show(form.error);
  });

  function startNew() {
    originalId = '';
    id = '';
    name = '';
    location = '';
    region = 'Java';
    elevation = '';
    distance = '';
    date = String(new Date().getFullYear());
    description = '';
    tagsText = '';
    photosText = '';
    sortOrder = data.trails.length;
    editing = true;
  }

  function startEdit(t: ManagedTrail) {
    originalId = t.id;
    id = t.id;
    name = t.name;
    location = t.location;
    region = t.region;
    elevation = t.elevation ?? '';
    distance = t.distance ?? '';
    date = t.date;
    description = t.description;
    tagsText = t.tags.join(', ');
    photosText = t.photos.join('\n');
    sortOrder = t.sortOrder;
    editing = true;
  }

  function autoId() {
    if (originalId) return;
    id = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
</script>

<svelte:head>
  <title>Outdoors · Workspace · Trian Damai</title>
</svelte:head>

<section class="mgr-page">
  <header class="mgr-header">
    <div class="title-row">
      <span class="page-icon"><Icon name="landscape" size={28} /></span>
      <div>
        <h1>Outdoors Log</h1>
        <p class="desc">Manage hikes, volcano summits, trail stories, and photos shown in <code>/outdoors</code> and the knowledge base.</p>
      </div>
    </div>
    <Button variant="filled" size="sm" icon="add" onclick={startNew}>New trail</Button>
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
        <h2>{originalId ? `Edit "${name}"` : 'New trail'}</h2>
        <Button type="button" variant="outlined" size="sm" icon="close" onclick={() => (editing = false)}>Cancel</Button>
      </div>

      <input type="hidden" name="originalId" value={originalId} />

      <div class="form-grid">
        <label class="field">
          <span>Mountain / Trail name</span>
          <input type="text" name="name" bind:value={name} oninput={autoId} required placeholder="Gunung Slamet" />
        </label>
        <label class="field">
          <span>ID / Slug (/outdoors/...)</span>
          <input type="text" name="id" bind:value={id} required placeholder="gunung-slamet" pattern="[a-z0-9]+(-[a-z0-9]+)*" />
        </label>
        <label class="field">
          <span>Location</span>
          <input type="text" name="location" bind:value={location} required placeholder="Purbalingga, Jawa Tengah" />
        </label>
        <label class="field">
          <span>Region</span>
          <input type="text" name="region" bind:value={region} required placeholder="Java" />
        </label>
        <label class="field">
          <span>Elevation (optional)</span>
          <input type="text" name="elevation" bind:value={elevation} placeholder="3,428 m" />
        </label>
        <label class="field">
          <span>Distance (optional)</span>
          <input type="text" name="distance" bind:value={distance} placeholder="~28 km" />
        </label>
        <label class="field">
          <span>Year / Date</span>
          <input type="text" name="date" bind:value={date} required placeholder="2025" />
        </label>
        <label class="field">
          <span>Sort order</span>
          <input type="number" name="sortOrder" bind:value={sortOrder} min="0" />
        </label>
        <label class="field full">
          <span>Story / Trail log</span>
          <textarea name="description" rows="6" bind:value={description} required placeholder="Write about the trip…"></textarea>
        </label>
        <label class="field full">
          <span>Tags (comma separated)</span>
          <input type="text" name="tags" bind:value={tagsText} placeholder="volcano, summit, overnight, Java" />
        </label>
        <label class="field full">
          <span>Photo URLs (one URL per line, optional)</span>
          <textarea name="photos" rows="3" bind:value={photosText} placeholder="https://...&#10;/photos/slamet.webp"></textarea>
        </label>
      </div>

      <div class="editor-foot">
        <Button type="button" variant="outlined" size="sm" onclick={() => (editing = false)}>Cancel</Button>
        <Button type="submit" variant="filled" size="md" icon="save" disabled={saving}>
          {saving ? 'Saving…' : 'Save trail'}
        </Button>
      </div>
    </form>
  {/if}

  <div class="list-grid">
    {#each data.trails as trail (trail.id)}
      <article class="item-card">
        <div class="card-top">
          <div>
            <h3>{trail.name}</h3>
            <p class="sub">{trail.location} · {trail.region}</p>
          </div>
          <span class="pill">{trail.date}</span>
        </div>

        <div class="specs">
          {#if trail.elevation}<span><Icon name="landscape" size={15} />{trail.elevation}</span>{/if}
          {#if trail.distance}<span><Icon name="route" size={15} />{trail.distance}</span>{/if}
          <span>#{trail.sortOrder}</span>
        </div>

        <p class="card-desc">{trail.description}</p>

        {#if trail.tags.length}
          <div class="tags">
            {#each trail.tags.slice(0, 5) as tag (tag)}<span class="tag">#{tag}</span>{/each}
          </div>
        {/if}

        <div class="card-actions">
          <Button type="button" variant="tonal" size="sm" icon="edit" onclick={() => startEdit(trail)}>Edit</Button>
          <a class="ext-link" href="/outdoors/{trail.id}" target="_blank" rel="noopener noreferrer" aria-label="View live">
            <Icon name="open_in_new" size={16} />
          </a>
          <form method="POST" action="?/delete" use:enhance class="del-form">
            <input type="hidden" name="id" value={trail.id} />
            <button
              type="submit"
              class="icon-act danger"
              aria-label="Delete {trail.name}"
              onclick={(e) => {
                if (!confirm(`Delete trail "${trail.name}"?`)) e.preventDefault();
              }}
            >
              <Icon name="delete" size={17} />
            </button>
          </form>
        </div>
      </article>
    {/each}
  </div>
</section>

<style>
  .mgr-page {
    --nt-border: color-mix(in srgb, var(--on-surface) 11%, transparent);
    --nt-subtle: color-mix(in srgb, var(--on-surface) 58%, transparent);
    display: flex; flex-direction: column; gap: 22px; max-width: 1120px; width: 100%;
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

  .list-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 14px; }
  .item-card {
    background: var(--sc-low); border: 1px solid var(--nt-border); border-radius: var(--r-xl);
    padding: 18px 20px; display: flex; flex-direction: column; gap: 10px;
  }
  .card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
  .card-top h3 { font-size: 17px; font-weight: 700; }
  .sub { font-size: 13px; color: var(--nt-subtle); margin-top: 2px; }
  .pill { font: 600 11.5px/1 var(--font-mono); padding: 5px 9px; border-radius: var(--r-full); background: var(--secondary-c); color: var(--on-secondary-c); }
  .specs { display: flex; flex-wrap: wrap; gap: 12px; font: 500 12.5px/1 var(--font-mono); color: var(--nt-subtle); }
  .specs span { display: inline-flex; align-items: center; gap: 4px; }
  .card-desc { font-size: 13.5px; color: var(--nt-subtle); display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .tags { display: flex; flex-wrap: wrap; gap: 5px; }
  .tag { font: 500 11.5px/1 var(--font-mono); padding: 4px 8px; border-radius: var(--r-full); background: var(--sc-highest); }
  .card-actions { display: flex; align-items: center; gap: 6px; margin-top: auto; padding-top: 6px; }
  .del-form { margin-left: auto; }
  .ext-link, .icon-act {
    width: 34px; height: 34px; border-radius: 8px; border: 0; background: transparent;
    color: var(--nt-subtle); display: grid; place-items: center; cursor: pointer; text-decoration: none;
  }
  .ext-link:hover, .icon-act:hover { background: var(--sc); color: var(--on-surface); }
  .icon-act.danger:hover { background: color-mix(in srgb, #e11d48 14%, transparent); color: #e11d48; }

  @media (max-width: 720px) { .form-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
