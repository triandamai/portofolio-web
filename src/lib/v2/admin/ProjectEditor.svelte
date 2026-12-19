<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon, snackbar } from '$lib/v2';
  import { livePreviewImageUrl } from '$lib/v2/content';
  import type { ThumbnailType } from '$lib/content/portfolio-types';
  import NotionMarkdownArea from './NotionMarkdownArea.svelte';

  export interface ProjectFormValues {
    title: string;
    slug: string;
    description: string;
    tech: string;
    repo: string;
    demo: string;
    year: number;
    featured: boolean;
    thumbnailType: ThumbnailType;
    thumbnailUrl: string;
    sortOrder: number;
    content: string;
  }

  type Props = {
    mode: 'create' | 'edit';
    initial: ProjectFormValues;
    error?: string;
    action?: string;
    onDeleteClick?: () => void;
  };

  let { mode, initial, error, action, onDeleteClick }: Props = $props();

  let title = $state('');
  let slug = $state('');
  let description = $state('');
  let techList = $state<string[]>([]);
  let techDraft = $state('');
  let repo = $state('');
  let demo = $state('');
  let lastSyncedDemo = $state('');
  let year = $state(new Date().getFullYear());
  let featured = $state(true);
  let thumbnailType = $state<ThumbnailType>('image');
  let thumbnailUrl = $state('');
  let sortOrder = $state(0);
  let content = $state('');
  let slugTouched = $state(false);
  let view = $state<'write' | 'preview'>('write');
  let saving = $state(false);
  let uploading = $state(false);

  $effect(() => {
    title = initial.title;
    slug = initial.slug;
    description = initial.description;
    techList = [
      ...new Set(
        initial.tech
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      )
    ];
    techDraft = '';
    repo = initial.repo;
    demo = initial.demo;
    lastSyncedDemo = initial.demo;
    year = initial.year;
    featured = initial.featured;
    thumbnailType = initial.thumbnailType;
    thumbnailUrl = initial.thumbnailUrl;
    sortOrder = initial.sortOrder;
    content = initial.content;
    slugTouched = mode === 'edit';
  });

  const techSerialized = $derived(techList.join(', '));
  const wordCount = $derived(content.trim() ? content.trim().split(/\s+/).length : 0);
  const effectiveLiveUrl = $derived(thumbnailUrl.trim() || demo.trim());
  const liveCoverImg = $derived(livePreviewImageUrl(effectiveLiveUrl));
  let livePreviewFailed = $state(false);
  $effect(() => {
    void liveCoverImg;
    livePreviewFailed = false;
  });

  function toSlug(raw: string): string {
    return raw
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function handleTitleInput() {
    if (mode === 'create' && !slugTouched) {
      slug = toSlug(title);
    }
  }

  function tagTone(tag: string): number {
    let h = 0;
    for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) | 0;
    return Math.abs(h) % 6;
  }

  function commitTech() {
    const cleaned = techDraft.replace(/,/g, '').trim();
    if (cleaned && !techList.includes(cleaned)) {
      techList = [...techList, cleaned];
    }
    techDraft = '';
  }

  function handleTechKeydown(e: KeyboardEvent) {
    if (e.isComposing) return;
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commitTech();
    } else if (e.key === 'Backspace' && !techDraft && techList.length > 0) {
      techList = techList.slice(0, -1);
    }
  }

  function removeTech(item: string) {
    techList = techList.filter((t) => t !== item);
  }

  async function handleFileUpload(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      snackbar.show('Please choose an image file.');
      return;
    }

    uploading = true;
    try {
      const bitmap = await createImageBitmap(file);
      const maxWidth = 1200;
      const scale = Math.min(1, maxWidth / bitmap.width);
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(bitmap, 0, 0, w, h);
      const webp = canvas.toDataURL('image/webp', 0.82);
      thumbnailUrl = webp.length > 740_000 ? canvas.toDataURL('image/jpeg', 0.72) : webp;
      thumbnailType = 'image';
      snackbar.show('Cover image compressed & attached');
    } catch {
      snackbar.show('Could not process image. Try a smaller image or paste an image URL.');
    } finally {
      uploading = false;
      input.value = '';
    }
  }
</script>

<form
  method="POST"
  {action}
  class="notion-editor"
  use:enhance={() => {
    commitTech();
    saving = true;
    return async ({ update }) => {
      saving = false;
      await update({ reset: false });
    };
  }}
>
  <input type="hidden" name="featured" value={featured ? 'true' : 'false'} />
  <input type="hidden" name="tech" value={techSerialized} />
  <input type="hidden" name="thumbnailType" value={thumbnailType} />

  <!-- Sticky Notion Breadcrumb Bar -->
  <header class="page-bar">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a class="crumb-link" href="/admin/projects">
        <Icon name="deployed_code" size={16} />
        <span>Work</span>
      </a>
      <span class="crumb-sep" aria-hidden="true">/</span>
      <span class="crumb-current">{title.trim() || 'Untitled'}</span>
    </nav>

    <div class="bar-right">
      <span class="word-stat">{wordCount} words</span>

      <div class="mode-seg" role="group" aria-label="Editor mode">
        <button type="button" class="seg-btn" class:active={view === 'write'} onclick={() => (view = 'write')}>Edit</button>
        <button type="button" class="seg-btn" class:active={view === 'preview'} onclick={() => (view = 'preview')}>Preview</button>
      </div>

      {#if mode === 'edit' && slug}
        <a class="bar-icon" href="/projects/{slug}" target="_blank" rel="noopener noreferrer" title="View live page" aria-label="View live page">
          <Icon name="open_in_new" size={17} />
        </a>
      {/if}

      {#if mode === 'edit' && onDeleteClick}
        <button type="button" class="bar-icon danger" title="Delete project" aria-label="Delete project" onclick={onDeleteClick}>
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

  <!-- Centered Notion Page Canvas -->
  <div class="canvas">
    <!-- Notion-style Cover Banner -->
    {#if thumbnailType === 'image' && thumbnailUrl}
      <div class="page-cover">
        <img src={thumbnailUrl} alt="{title || 'Project'} cover" />
        <div class="cover-controls">
          <label class="cover-pill">
            <Icon name="upload" size={14} />
            <span>{uploading ? 'Uploading…' : 'Change cover'}</span>
            <input type="file" accept="image/*" onchange={handleFileUpload} disabled={uploading} />
          </label>
          <button type="button" class="cover-pill" onclick={() => { thumbnailType = 'none'; thumbnailUrl = ''; }}>
            Remove
          </button>
        </div>
      </div>
    {:else if thumbnailType === 'live_url' && liveCoverImg}
      <div class="page-cover live-cover">
        {#if !livePreviewFailed}
          <img
            src={liveCoverImg}
            alt="{title || 'Project'} live preview"
            loading="lazy"
            onerror={() => (livePreviewFailed = true)}
          />
          <span class="live-chip">Live screenshot preview</span>
        {:else}
          <div class="live-fallback">
            <Icon name="language" size={20} />
            <span>Live preview unavailable for {effectiveLiveUrl} — card will fall back to default cover</span>
          </div>
        {/if}
      </div>
    {/if}

    <!-- Huge Borderless Title -->
    <div class="title-block">
      <label class="visually-hidden" for="proj-title">Project title</label>
      <input
        id="proj-title"
        name="title"
        type="text"
        required
        class="title-input"
        bind:value={title}
        oninput={handleTitleInput}
        placeholder="Untitled"
      />
    </div>

    <!-- Notion Properties Table -->
    <div class="props" role="region" aria-label="Project properties">
      <!-- Featured -->
      <div class="prop-row">
        <div class="prop-key">
          <Icon name="star" size={16} />
          <span>Spotlight</span>
        </div>
        <div class="prop-val">
          <button type="button" class="status-pill" class:pub={featured} onclick={() => (featured = !featured)}>
            <span class="dot" class:pub={featured} class:draft={!featured}></span>
            <span>{featured ? 'Featured' : 'Standard'}</span>
          </button>
        </div>
      </div>

      <!-- Slug -->
      <div class="prop-row">
        <label class="prop-key" for="proj-slug">
          <Icon name="link" size={16} />
          <span>Slug</span>
        </label>
        <div class="prop-val slug-val">
          <span class="slug-prefix">/projects/</span>
          <input
            id="proj-slug"
            name="slug"
            type="text"
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            class="prop-input mono"
            bind:value={slug}
            oninput={() => (slugTouched = true)}
            placeholder="my-project"
          />
        </div>
      </div>

      <!-- Year & Sort Order -->
      <div class="prop-row">
        <label class="prop-key" for="proj-year">
          <Icon name="calendar_today" size={16} />
          <span>Year</span>
        </label>
        <div class="prop-val split-val">
          <input id="proj-year" name="year" type="number" min="2000" max="2100" required class="prop-input mono num-sm" bind:value={year} />
          <label class="inline-sub" for="proj-order">Order</label>
          <input id="proj-order" name="sortOrder" type="number" min="0" class="prop-input mono num-sm" bind:value={sortOrder} />
        </div>
      </div>

      <!-- Tech Stack -->
      <div class="prop-row">
        <label class="prop-key" for="tech-input">
          <Icon name="sell" size={16} />
          <span>Tech</span>
        </label>
        <div class="prop-val tags-val">
          {#each techList as item (item)}
            <span class="nt-tag tone-{tagTone(item)}">
              <span>{item}</span>
              <button type="button" class="tag-x" aria-label="Remove {item}" onclick={() => removeTech(item)}>×</button>
            </span>
          {/each}
          <input
            id="tech-input"
            type="text"
            class="tag-draft"
            bind:value={techDraft}
            onkeydown={handleTechKeydown}
            onblur={commitTech}
            autocorrect="off"
            spellcheck="false"
            placeholder={techList.length === 0 ? 'Add tech (press Enter)…' : 'Add…'}
          />
        </div>
      </div>

      <!-- Demo URL -->
      <div class="prop-row">
        <label class="prop-key" for="proj-demo">
          <Icon name="language" size={16} />
          <span>Live URL</span>
        </label>
        <div class="prop-val">
          <input
            id="proj-demo"
            name="demo"
            type="url"
            class="prop-input mono"
            bind:value={demo}
            oninput={() => {
              if (thumbnailType === 'live_url' && (!thumbnailUrl || thumbnailUrl === lastSyncedDemo)) {
                thumbnailUrl = demo;
              }
              lastSyncedDemo = demo;
            }}
            placeholder="https://..."
          />
        </div>
      </div>

      <!-- Repo URL -->
      <div class="prop-row">
        <label class="prop-key" for="proj-repo">
          <Icon name="code" size={16} />
          <span>Repo URL</span>
        </label>
        <div class="prop-val">
          <input id="proj-repo" name="repo" type="url" class="prop-input mono" bind:value={repo} placeholder="https://github.com/..." />
        </div>
      </div>

      <!-- Thumbnail Mode & Source -->
      <div class="prop-row">
        <div class="prop-key">
          <Icon name="image" size={16} />
          <span>Cover</span>
        </div>
        <div class="prop-val cover-prop">
          <div class="thumb-pills">
            {#each [
              { id: 'image', label: 'Image' },
              { id: 'live_url', label: 'Live URL' },
              { id: 'none', label: 'Gradient' }
            ] as opt (opt.id)}
              <button
                type="button"
                class="t-pill"
                class:active={thumbnailType === opt.id}
                onclick={() => {
                  thumbnailType = opt.id as ThumbnailType;
                  if (opt.id === 'live_url' && !thumbnailUrl && demo) thumbnailUrl = demo;
                }}
              >
                {opt.label}
              </button>
            {/each}
            {#if thumbnailType === 'image'}
              <label class="t-pill upload">
                <Icon name="upload" size={13} />
                <span>{uploading ? '…' : 'Upload'}</span>
                <input type="file" accept="image/*" onchange={handleFileUpload} disabled={uploading} />
              </label>
            {/if}
          </div>
          {#if thumbnailType !== 'none'}
            <input
              name="thumbnailUrl"
              type="text"
              class="prop-input mono"
              bind:value={thumbnailUrl}
              placeholder={thumbnailType === 'live_url' ? demo || 'https://live-site.com' : '/screenshots/... or https://...'}
            />
          {:else}
            <input type="hidden" name="thumbnailUrl" value="" />
          {/if}
        </div>
      </div>

      <!-- Summary -->
      <div class="prop-row">
        <label class="prop-key" for="proj-desc">
          <Icon name="short_text" size={16} />
          <span>Summary</span>
        </label>
        <div class="prop-val">
          <input id="proj-desc" name="description" type="text" required class="prop-input" bind:value={description} placeholder="One-line summary shown on cards" />
        </div>
      </div>
    </div>

    <hr class="canvas-divider" />

    <!-- Borderless Notion Writing Canvas for Case Study -->
    <NotionMarkdownArea
      name="content"
      bind:value={content}
      {view}
      rows={18}
      label="Project case study"
      placeholder="Type '/' for commands, or write the project case study…"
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

  .page-bar {
    position: sticky; top: 0; z-index: 20;
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    padding: 8px 0 12px;
    background: color-mix(in srgb, var(--surface) 92%, transparent);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--nt-border);
  }
  .crumbs { display: flex; align-items: center; gap: 6px; min-width: 0; font-size: 13.5px; }
  .crumb-link {
    display: inline-flex; align-items: center; gap: 5px; padding: 4px 7px; border-radius: 6px;
    color: var(--nt-subtle); text-decoration: none; font-weight: 500;
  }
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

  .save-btn {
    display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 12px 0 9px;
    border: 0; border-radius: 6px; background: var(--primary); color: var(--on-primary);
    font: 600 13px/1 var(--font-body); cursor: pointer; transition: opacity .15s;
  }
  .save-btn:hover { opacity: .9; }
  .save-btn:disabled { opacity: .5; cursor: default; }

  .nt-alert {
    max-width: 780px; width: 100%; margin-inline: auto; display: flex; align-items: center; gap: 8px;
    padding: 10px 14px; border-radius: 8px;
    background: color-mix(in srgb, #e11d48 12%, transparent);
    color: color-mix(in srgb, #e11d48 85%, var(--on-surface)); font-size: 13.5px;
  }

  .canvas {
    max-width: 780px; width: 100%; margin-inline: auto; padding-top: 8px; padding-bottom: 80px;
    display: flex; flex-direction: column; gap: 16px;
  }

  /* Notion Page Cover */
  .page-cover {
    position: relative; width: 100%; aspect-ratio: 16 / 6.5; border-radius: 12px;
    overflow: hidden; border: 1px solid var(--nt-border); background: var(--sc-low);
  }
  .page-cover img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
  .live-chip {
    position: absolute; right: 10px; bottom: 10px; padding: 4px 8px; border-radius: 6px;
    background: color-mix(in srgb, var(--surface) 88%, transparent); font: 600 11px/1 var(--font-mono);
    border: 1px solid var(--nt-border);
  }
  .live-fallback {
    width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; gap: 10px;
    padding: 16px; text-align: center; color: var(--nt-subtle); font-size: 13px;
  }
  .cover-controls {
    position: absolute; right: 10px; bottom: 10px; display: flex; gap: 6px;
    opacity: 0; transition: opacity .15s;
  }
  .page-cover:hover .cover-controls, .page-cover:focus-within .cover-controls { opacity: 1; }
  .cover-pill {
    display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 9px;
    border-radius: 6px; border: 1px solid var(--nt-border);
    background: color-mix(in srgb, var(--surface) 92%, transparent); color: var(--on-surface);
    font: 550 12px/1 var(--font-body); cursor: pointer; position: relative; overflow: hidden;
  }
  .cover-pill input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }

  .title-input {
    width: 100%; border: 0; background: transparent; color: var(--on-surface);
    font-family: var(--font-body); font-size: clamp(1.9rem, 4vw, 2.6rem); font-weight: 780;
    letter-spacing: -.03em; line-height: 1.18; padding: 4px 2px; outline: none;
  }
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
  .split-val { gap: 12px; }
  .num-sm { width: 84px !important; flex-shrink: 0; }
  .inline-sub { font: 500 12px/1 var(--font-mono); color: var(--nt-subtle); }

  .cover-prop { flex-direction: column; align-items: flex-start; gap: 6px; padding-block: 5px; }
  .thumb-pills { display: flex; flex-wrap: wrap; gap: 4px; }
  .t-pill {
    display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 9px;
    border-radius: 5px; border: 1px solid var(--nt-border); background: transparent;
    color: var(--nt-subtle); font: 500 12px/1 var(--font-body); cursor: pointer; position: relative; overflow: hidden;
  }
  .t-pill.active { background: var(--primary-c); color: var(--on-primary-c); border-color: transparent; font-weight: 600; }
  .t-pill.upload { background: var(--sc); color: var(--on-surface); }
  .t-pill input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }

  .status-pill {
    display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 9px; border-radius: var(--r-full);
    border: 0; font: 500 12.5px/1 var(--font-body);
    background: color-mix(in srgb, var(--on-surface) 9%, transparent); color: var(--on-surface-v); cursor: pointer;
  }
  .status-pill.pub { background: color-mix(in srgb, #1f8a5b 18%, transparent); color: color-mix(in srgb, #1f8a5b 85%, var(--on-surface)); }
  .dot { width: 7px; height: 7px; border-radius: 50%; }
  .dot.pub { background: #22a06b; }
  .dot.draft { background: var(--outline); }

  .tags-val { flex-wrap: wrap; gap: 5px; }
  .nt-tag { display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 4px 0 7px; border-radius: 4px; font: 500 12px/1 var(--font-body); }
  .tag-x { border: 0; background: transparent; color: inherit; opacity: .65; cursor: pointer; font-size: 14px; line-height: 1; padding: 0 2px; }
  .tag-x:hover { opacity: 1; }
  .tone-0 { background: color-mix(in srgb, #2e7de9 16%, transparent); color: color-mix(in srgb, #2e7de9 85%, var(--on-surface)); }
  .tone-1 { background: color-mix(in srgb, #9854f1 16%, transparent); color: color-mix(in srgb, #9854f1 85%, var(--on-surface)); }
  .tone-2 { background: color-mix(in srgb, #1f8a5b 16%, transparent); color: color-mix(in srgb, #1f8a5b 85%, var(--on-surface)); }
  .tone-3 { background: color-mix(in srgb, #d97706 18%, transparent); color: color-mix(in srgb, #d97706 85%, var(--on-surface)); }
  .tone-4 { background: color-mix(in srgb, #e11d48 15%, transparent); color: color-mix(in srgb, #e11d48 85%, var(--on-surface)); }
  .tone-5 { background: color-mix(in srgb, #0891b2 16%, transparent); color: color-mix(in srgb, #0891b2 85%, var(--on-surface)); }
  .tag-draft { flex: 1 1 110px; min-width: 90px; border: 0; background: transparent; color: var(--on-surface); font: 400 13px/1.4 var(--font-body); outline: none; }
  .tag-draft::placeholder { color: color-mix(in srgb, var(--on-surface) 30%, transparent); }

  .canvas-divider { border: 0; height: 1px; background: var(--nt-border); margin: 4px 0; }
  .visually-hidden { position: absolute; clip-path: inset(50%); overflow: hidden; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; white-space: nowrap; }

  @media (max-width: 640px) {
    .prop-row { grid-template-columns: minmax(0, 1fr); gap: 2px; }
    .prop-key { padding-bottom: 0; }
  }
</style>
