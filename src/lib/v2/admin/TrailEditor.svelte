<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon } from '$lib/v2';
  import NotionMarkdownArea from './NotionMarkdownArea.svelte';

  export interface TrailFormValues {
    name: string;
    id: string;
    location: string;
    region: string;
    elevation: string;
    distance: string;
    date: string;
    tags: string;
    photos: string;
    sortOrder: number;
    description: string;
  }

  type Props = {
    mode: 'create' | 'edit';
    initial: TrailFormValues;
    error?: string;
    action?: string;
    onDeleteClick?: () => void;
  };

  let { mode, initial, error, action, onDeleteClick }: Props = $props();

  let name = $state('');
  let id = $state('');
  let location = $state('');
  let region = $state('Java');
  let elevation = $state('');
  let distance = $state('');
  let date = $state('');
  let tagList = $state<string[]>([]);
  let tagDraft = $state('');
  let photoList = $state<string[]>([]);
  let photoDraft = $state('');
  let sortOrder = $state(0);
  let description = $state('');
  let idTouched = $state(false);
  let view = $state<'write' | 'preview'>('write');
  let saving = $state(false);

  $effect(() => {
    name = initial.name;
    id = initial.id;
    location = initial.location;
    region = initial.region;
    elevation = initial.elevation;
    distance = initial.distance;
    date = initial.date;
    tagList = [...new Set(initial.tags.split(',').map((t) => t.trim()).filter(Boolean))];
    tagDraft = '';
    photoList = initial.photos.split(/\r?\n/).map((p) => p.trim()).filter(Boolean);
    photoDraft = '';
    sortOrder = initial.sortOrder;
    description = initial.description;
    idTouched = mode === 'edit';
  });

  const tagsSerialized = $derived(tagList.join(', '));
  const photosSerialized = $derived(photoList.join('\n'));
  const wordCount = $derived(description.trim() ? description.trim().split(/\s+/).length : 0);

  function toSlug(raw: string): string {
    return raw.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function handleNameInput() {
    if (mode === 'create' && !idTouched) id = toSlug(name);
  }

  function tagTone(tag: string): number {
    let h = 0;
    for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) | 0;
    return Math.abs(h) % 6;
  }

  function commitTag() {
    const cleaned = tagDraft.replace(/,/g, '').trim();
    if (cleaned && !tagList.includes(cleaned)) tagList = [...tagList, cleaned];
    tagDraft = '';
  }

  function handleTagKeydown(e: KeyboardEvent) {
    if (e.isComposing) return;
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commitTag();
    } else if (e.key === 'Backspace' && !tagDraft && tagList.length > 0) {
      tagList = tagList.slice(0, -1);
    }
  }

  function addPhoto() {
    const url = photoDraft.trim();
    if (url && !photoList.includes(url)) {
      photoList = [...photoList, url];
    }
    photoDraft = '';
  }

  function handlePhotoKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addPhoto();
    }
  }
</script>

<form
  method="POST"
  {action}
  class="notion-editor"
  use:enhance={() => {
    commitTag();
    addPhoto();
    saving = true;
    return async ({ update }) => {
      saving = false;
      await update({ reset: false });
    };
  }}
>
  <input type="hidden" name="tags" value={tagsSerialized} />
  <input type="hidden" name="photos" value={photosSerialized} />

  <header class="page-bar">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a class="crumb-link" href="/admin/outdoors">
        <Icon name="landscape" size={16} />
        <span>Outdoors</span>
      </a>
      <span class="crumb-sep" aria-hidden="true">/</span>
      <span class="crumb-current">{name.trim() || 'Untitled'}</span>
    </nav>

    <div class="bar-right">
      <span class="word-stat">{wordCount} words</span>

      <div class="mode-seg" role="group" aria-label="Editor mode">
        <button type="button" class="seg-btn" class:active={view === 'write'} onclick={() => (view = 'write')}>Edit</button>
        <button type="button" class="seg-btn" class:active={view === 'preview'} onclick={() => (view = 'preview')}>Preview</button>
      </div>

      {#if mode === 'edit' && id}
        <a class="bar-icon" href="/outdoors/{id}" target="_blank" rel="noopener noreferrer" title="View live page" aria-label="View live page">
          <Icon name="open_in_new" size={17} />
        </a>
      {/if}

      {#if mode === 'edit' && onDeleteClick}
        <button type="button" class="bar-icon danger" title="Delete trail" aria-label="Delete trail" onclick={onDeleteClick}>
          <Icon name="delete" size={17} />
        </button>
      {/if}

      <button type="submit" class="save-btn" disabled={saving}>
        <Icon name="check" size={16} />
        <span>{saving ? 'Saving…' : mode === 'create' ? 'Create' : 'Save'}</span>
      </button>
    </div>
  </header>

  {#if error}
    <div class="nt-alert" role="alert">
      <Icon name="error" size={18} />
      <span>{error}</span>
    </div>
  {/if}

  <div class="canvas">
    {#if photoList[0]}
      <div class="page-cover">
        <img src={photoList[0]} alt="{name || 'Trail'} cover" />
      </div>
    {/if}

    <div class="title-block">
      <label class="visually-hidden" for="trail-name">Trail name</label>
      <input
        id="trail-name"
        name="name"
        type="text"
        required
        class="title-input"
        bind:value={name}
        oninput={handleNameInput}
        placeholder="Untitled trail"
      />
    </div>

    <div class="props" role="region" aria-label="Trail properties">
      <div class="prop-row">
        <label class="prop-key" for="trail-id"><Icon name="link" size={16} /><span>Slug</span></label>
        <div class="prop-val slug-val">
          <span class="slug-prefix">/outdoors/</span>
          <input id="trail-id" name="id" type="text" required pattern="[a-z0-9]+(-[a-z0-9]+)*" autocapitalize="none" spellcheck="false" class="prop-input mono" bind:value={id} oninput={() => (idTouched = true)} placeholder="gunung-slamet" />
        </div>
      </div>

      <div class="prop-row">
        <label class="prop-key" for="trail-loc"><Icon name="location_on" size={16} /><span>Location</span></label>
        <div class="prop-val">
          <input id="trail-loc" name="location" type="text" required class="prop-input" bind:value={location} placeholder="Purbalingga, Jawa Tengah" />
        </div>
      </div>

      <div class="prop-row">
        <label class="prop-key" for="trail-reg"><Icon name="public" size={16} /><span>Region</span></label>
        <div class="prop-val split-val">
          <input id="trail-reg" name="region" type="text" required class="prop-input" bind:value={region} placeholder="Java" />
          <label class="inline-sub" for="trail-date">Date</label>
          <input id="trail-date" name="date" type="text" required class="prop-input mono num-sm" bind:value={date} placeholder="2025" />
          <label class="inline-sub" for="trail-ord">Order</label>
          <input id="trail-ord" name="sortOrder" type="number" min="0" class="prop-input mono num-xs" bind:value={sortOrder} />
        </div>
      </div>

      <div class="prop-row">
        <label class="prop-key" for="trail-elev"><Icon name="landscape" size={16} /><span>Summit</span></label>
        <div class="prop-val split-val">
          <input id="trail-elev" name="elevation" type="text" class="prop-input mono" bind:value={elevation} placeholder="3,428 m" />
          <label class="inline-sub" for="trail-dist">Distance</label>
          <input id="trail-dist" name="distance" type="text" class="prop-input mono" bind:value={distance} placeholder="~28 km" />
        </div>
      </div>

      <div class="prop-row">
        <label class="prop-key" for="trail-tags"><Icon name="sell" size={16} /><span>Tags</span></label>
        <div class="prop-val tags-val">
          {#each tagList as tag (tag)}
            <span class="nt-tag tone-{tagTone(tag)}">
              <span>{tag}</span>
              <button type="button" class="tag-x" aria-label="Remove {tag}" onclick={() => (tagList = tagList.filter((t) => t !== tag))}>×</button>
            </span>
          {/each}
          <input id="trail-tags" type="text" class="tag-draft" bind:value={tagDraft} onkeydown={handleTagKeydown} onblur={commitTag} placeholder={tagList.length === 0 ? 'Add tags (press Enter)…' : 'Add tag…'} />
        </div>
      </div>

      <div class="prop-row">
        <label class="prop-key" for="trail-photo"><Icon name="photo_library" size={16} /><span>Photos</span></label>
        <div class="prop-val photos-val">
          {#if photoList.length > 0}
            <div class="photo-chips">
              {#each photoList as url, i (url)}
                <span class="photo-chip">
                  <img src={url} alt="" />
                  <span class="mono">{url.split('/').pop()?.slice(0, 22) || `photo-${i + 1}`}</span>
                  <button type="button" class="tag-x" aria-label="Remove photo" onclick={() => (photoList = photoList.filter((p) => p !== url))}>×</button>
                </span>
              {/each}
            </div>
          {/if}
          <input id="trail-photo" type="url" class="prop-input mono" bind:value={photoDraft} onkeydown={handlePhotoKeydown} onblur={addPhoto} placeholder="Paste photo URL and press Enter…" />
        </div>
      </div>
    </div>

    <hr class="canvas-divider" />

    <NotionMarkdownArea
      name="description"
      bind:value={description}
      {view}
      required
      rows={16}
      label="Trail story"
      placeholder="Type '/' for commands, or write the trail story…"
    />
  </div>
</form>

<style>
  .notion-editor {
    --nt-border: color-mix(in srgb, var(--on-surface) 11%, transparent);
    --nt-hover: color-mix(in srgb, var(--on-surface) 4.5%, transparent);
    --nt-subtle: color-mix(in srgb, var(--on-surface) 55%, transparent);
    display: flex; flex-direction: column; gap: 20px; width: 100%;
  }
  .page-bar { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 8px 0 12px; background: color-mix(in srgb, var(--surface) 92%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--nt-border); }
  .crumbs { display: flex; align-items: center; gap: 6px; min-width: 0; font-size: 13.5px; }
  .crumb-link { display: inline-flex; align-items: center; gap: 5px; padding: 4px 7px; border-radius: 6px; color: var(--nt-subtle); text-decoration: none; font-weight: 500; }
  .crumb-link:hover { background: var(--nt-hover); color: var(--on-surface); }
  .crumb-sep { color: var(--nt-subtle); opacity: .5; }
  .crumb-current { font-weight: 550; color: var(--on-surface); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 28ch; }

  .bar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .word-stat { font: 400 12px/1 var(--font-mono); color: var(--nt-subtle); margin-right: 4px; }
  .mode-seg { display: inline-flex; padding: 2px; border-radius: 7px; background: var(--nt-hover); border: 1px solid var(--nt-border); }
  .seg-btn { height: 26px; padding: 0 10px; border: 0; border-radius: 5px; background: transparent; color: var(--nt-subtle); font: 500 12.5px/1 var(--font-body); cursor: pointer; }
  .seg-btn.active { background: var(--surface); color: var(--on-surface); font-weight: 600; box-shadow: 0 1px 2px color-mix(in srgb, var(--shadow) 14%, transparent); }
  .bar-icon { width: 30px; height: 30px; border-radius: 6px; border: 0; background: transparent; color: var(--nt-subtle); display: grid; place-items: center; cursor: pointer; text-decoration: none; }
  .bar-icon:hover { background: var(--nt-hover); color: var(--on-surface); }
  .bar-icon.danger:hover { background: color-mix(in srgb, #e11d48 14%, transparent); color: #e11d48; }
  .save-btn { display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 12px 0 9px; border: 0; border-radius: 6px; background: var(--primary); color: var(--on-primary); font: 600 13px/1 var(--font-body); cursor: pointer; }
  .save-btn:disabled { opacity: .5; }

  .nt-alert { max-width: 780px; width: 100%; margin-inline: auto; display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 8px; background: color-mix(in srgb, #e11d48 12%, transparent); color: color-mix(in srgb, #e11d48 85%, var(--on-surface)); font-size: 13.5px; }
  .canvas { max-width: 780px; width: 100%; margin-inline: auto; padding-top: 8px; padding-bottom: 80px; display: flex; flex-direction: column; gap: 16px; }
  .page-cover { width: 100%; aspect-ratio: 16 / 6; border-radius: 12px; overflow: hidden; border: 1px solid var(--nt-border); background: var(--sc-low); }
  .page-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }

  .title-input { width: 100%; border: 0; background: transparent; color: var(--on-surface); font-family: var(--font-body); font-size: clamp(1.9rem, 4vw, 2.6rem); font-weight: 780; letter-spacing: -.03em; line-height: 1.18; padding: 4px 2px; outline: none; }
  .title-input::placeholder { color: color-mix(in srgb, var(--on-surface) 22%, transparent); }

  .props { display: flex; flex-direction: column; gap: 2px; }
  .prop-row { display: grid; grid-template-columns: 140px minmax(0, 1fr); align-items: center; gap: 8px; min-height: 34px; border-radius: 6px; }
  .prop-key { display: inline-flex; align-items: center; gap: 7px; padding: 5px 8px; border-radius: 5px; color: var(--nt-subtle); font: 450 13.5px/1 var(--font-body); user-select: none; }
  .prop-val { min-width: 0; display: flex; align-items: center; padding: 3px 8px; border-radius: 5px; min-height: 32px; transition: background-color .12s; }
  .prop-val:hover, .prop-val:focus-within { background: var(--nt-hover); }
  .prop-input { width: 100%; border: 0; background: transparent; color: var(--on-surface); font: 400 13.5px/1.4 var(--font-body); outline: none; padding: 2px 0; }
  .prop-input.mono { font-family: var(--font-mono); font-size: 13px; }
  .prop-input::placeholder { color: color-mix(in srgb, var(--on-surface) 30%, transparent); }
  .slug-val { gap: 2px; }
  .slug-prefix { font: 400 13px/1 var(--font-mono); color: var(--nt-subtle); flex-shrink: 0; }
  .split-val { gap: 10px; }
  .inline-sub { font: 500 12px/1 var(--font-mono); color: var(--nt-subtle); flex-shrink: 0; }
  .num-sm { width: 92px !important; flex-shrink: 0; }
  .num-xs { width: 64px !important; flex-shrink: 0; }

  .tags-val { flex-wrap: wrap; gap: 5px; }
  .nt-tag { display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 4px 0 7px; border-radius: 4px; font: 500 12px/1 var(--font-body); }
  .tag-x { border: 0; background: transparent; color: inherit; opacity: .65; cursor: pointer; font-size: 14px; line-height: 1; padding: 0 2px; }
  .tone-0 { background: color-mix(in srgb, #2e7de9 16%, transparent); color: color-mix(in srgb, #2e7de9 85%, var(--on-surface)); }
  .tone-1 { background: color-mix(in srgb, #9854f1 16%, transparent); color: color-mix(in srgb, #9854f1 85%, var(--on-surface)); }
  .tone-2 { background: color-mix(in srgb, #1f8a5b 16%, transparent); color: color-mix(in srgb, #1f8a5b 85%, var(--on-surface)); }
  .tone-3 { background: color-mix(in srgb, #d97706 18%, transparent); color: color-mix(in srgb, #d97706 85%, var(--on-surface)); }
  .tone-4 { background: color-mix(in srgb, #e11d48 15%, transparent); color: color-mix(in srgb, #e11d48 85%, var(--on-surface)); }
  .tone-5 { background: color-mix(in srgb, #0891b2 16%, transparent); color: color-mix(in srgb, #0891b2 85%, var(--on-surface)); }
  .tag-draft { flex: 1 1 110px; min-width: 90px; border: 0; background: transparent; color: var(--on-surface); font: 400 13px/1.4 var(--font-body); outline: none; }

  .photos-val { flex-direction: column; align-items: flex-start; gap: 6px; padding-block: 5px; }
  .photo-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .photo-chip { display: inline-flex; align-items: center; gap: 6px; padding: 2px 6px 2px 3px; border-radius: 6px; background: var(--sc); font-size: 11.5px; }
  .photo-chip img { width: 22px; height: 22px; object-fit: cover; border-radius: 4px; }

  .canvas-divider { border: 0; height: 1px; background: var(--nt-border); margin: 4px 0; }
  .visually-hidden { position: absolute; clip-path: inset(50%); overflow: hidden; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; white-space: nowrap; }

  @media (max-width: 640px) {
    .prop-row { grid-template-columns: minmax(0, 1fr); gap: 2px; }
    .split-val { flex-wrap: wrap; }
  }
</style>
