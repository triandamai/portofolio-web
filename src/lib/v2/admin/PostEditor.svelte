<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon } from '$lib/v2';
  import NotionMarkdownArea from './NotionMarkdownArea.svelte';

  export interface PostFormValues {
    title: string;
    slug: string;
    date: string;
    tags: string;
    excerpt: string;
    published: boolean;
    content: string;
    titleId?: string;
    excerptId?: string;
    contentId?: string;
  }

  type Props = {
    mode: 'create' | 'edit';
    initial: PostFormValues;
    error?: string;
    action?: string;
    onDeleteClick?: () => void;
  };

  let { mode, initial, error, action, onDeleteClick }: Props = $props();

  let title = $state('');
  let slug = $state('');
  let date = $state('');
  let tagList = $state<string[]>([]);
  let tagDraft = $state('');
  let excerpt = $state('');
  let published = $state(false);
  let content = $state('');
  let titleId = $state('');
  let excerptId = $state('');
  let contentId = $state('');
  let editLang = $state<'en' | 'id'>('en');
  let slugTouched = $state(false);
  let view = $state<'write' | 'preview'>('write');
  let saving = $state(false);

  $effect(() => {
    title = initial.title;
    slug = initial.slug;
    date = initial.date;
    tagList = [
      ...new Set(
        initial.tags
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
      )
    ];
    tagDraft = '';
    excerpt = initial.excerpt;
    published = initial.published;
    content = initial.content;
    titleId = initial.titleId ?? '';
    excerptId = initial.excerptId ?? '';
    contentId = initial.contentId ?? '';
    slugTouched = mode === 'edit';
  });

  const tagsSerialized = $derived(tagList.join(', '));
  const activeBody = $derived(editLang === 'id' ? contentId : content);
  const wordCount = $derived(activeBody.trim() ? activeBody.trim().split(/\s+/).length : 0);
  const readingTime = $derived(Math.max(1, Math.round(wordCount / 220)));
  const hasIndonesian = $derived(Boolean(contentId.trim()));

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

  function commitTag() {
    const cleaned = tagDraft.replace(/,/g, '').trim().toLowerCase();
    if (cleaned && !tagList.includes(cleaned)) {
      tagList = [...tagList, cleaned];
    }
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

  function removeTag(tag: string) {
    tagList = tagList.filter((t) => t !== tag);
  }
</script>

<form
  method="POST"
  {action}
  class="notion-editor"
  use:enhance={() => {
    commitTag();
    saving = true;
    return async ({ update }) => {
      saving = false;
      await update({ reset: false });
    };
  }}
>
  <input type="hidden" name="published" value={published ? 'true' : 'false'} />
  <input type="hidden" name="tags" value={tagsSerialized} />
  <input type="hidden" name="title" value={title} />
  <input type="hidden" name="excerpt" value={excerpt} />
  <input type="hidden" name="content" value={content} />
  <input type="hidden" name="titleId" value={titleId} />
  <input type="hidden" name="excerptId" value={excerptId} />
  <input type="hidden" name="contentId" value={contentId} />

  <!-- Sticky Notion Breadcrumb Bar -->
  <header class="page-bar">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a class="crumb-link" href="/admin/blog">
        <Icon name="article" size={16} />
        <span>Blog</span>
      </a>
      <span class="crumb-sep" aria-hidden="true">/</span>
      <span class="crumb-current">{title.trim() || 'Untitled'}</span>
    </nav>

    <div class="bar-right">
      <span class="word-stat">{wordCount} words · {readingTime}m</span>

      <div class="mode-seg" role="group" aria-label="Editing language">
        <button type="button" class="seg-btn" class:active={editLang === 'en'} onclick={() => (editLang = 'en')}>
          EN
        </button>
        <button type="button" class="seg-btn id-tab" class:active={editLang === 'id'} onclick={() => (editLang = 'id')}>
          <span>ID</span>
          {#if hasIndonesian}<span class="dot pub"></span>{/if}
        </button>
      </div>

      <div class="mode-seg" role="group" aria-label="Editor mode">
        <button type="button" class="seg-btn" class:active={view === 'write'} onclick={() => (view = 'write')}>
          Edit
        </button>
        <button type="button" class="seg-btn" class:active={view === 'preview'} onclick={() => (view = 'preview')}>
          Preview
        </button>
      </div>

      {#if mode === 'edit' && slug}
        <a class="bar-icon" href="/blog/{slug}" target="_blank" rel="noopener noreferrer" title="View live page" aria-label="View live page">
          <Icon name="open_in_new" size={17} />
        </a>
      {/if}

      {#if mode === 'edit' && onDeleteClick}
        <button type="button" class="bar-icon danger" title="Delete page" aria-label="Delete page" onclick={onDeleteClick}>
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
    <!-- Borderless Page Title -->
    <div class="title-block">
      {#if editLang === 'en'}
        <label class="visually-hidden" for="post-title">Page title (English)</label>
        <input
          id="post-title"
          type="text"
          required
          class="title-input"
          bind:value={title}
          oninput={handleTitleInput}
          placeholder="Untitled"
        />
      {:else}
        <label class="visually-hidden" for="post-title-id">Judul artikel (Bahasa Indonesia)</label>
        <input
          id="post-title-id"
          type="text"
          class="title-input"
          bind:value={titleId}
          placeholder={title || 'Judul Bahasa Indonesia (opsional)'}
        />
      {/if}
    </div>

    <!-- Notion Properties Table -->
    <div class="props" role="region" aria-label="Page properties">
      <!-- Status -->
      <div class="prop-row">
        <div class="prop-key">
          <Icon name="radio_button_checked" size={16} />
          <span>Status</span>
        </div>
        <div class="prop-val">
          <button
            type="button"
            class="status-pill"
            class:pub={published}
            onclick={() => (published = !published)}
          >
            <span class="dot" class:pub={published} class:draft={!published}></span>
            <span>{published ? 'Published' : 'Draft'}</span>
          </button>
        </div>
      </div>

      <!-- Slug -->
      <div class="prop-row">
        <label class="prop-key" for="post-slug">
          <Icon name="link" size={16} />
          <span>Slug</span>
        </label>
        <div class="prop-val slug-val">
          <span class="slug-prefix">/blog/</span>
          <input
            id="post-slug"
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
            placeholder="my-post-slug"
          />
        </div>
      </div>

      <!-- Date -->
      <div class="prop-row">
        <label class="prop-key" for="post-date">
          <Icon name="calendar_today" size={16} />
          <span>Date</span>
        </label>
        <div class="prop-val">
          <input
            id="post-date"
            name="date"
            type="text"
            required
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            class="prop-input mono"
            bind:value={date}
            placeholder="YYYY-MM-DD"
          />
        </div>
      </div>

      <!-- Tags -->
      <div class="prop-row">
        <label class="prop-key" for="tag-input">
          <Icon name="sell" size={16} />
          <span>Tags</span>
        </label>
        <div class="prop-val tags-val">
          {#each tagList as tag (tag)}
            <span class="nt-tag tone-{tagTone(tag)}">
              <span>{tag}</span>
              <button
                type="button"
                class="tag-x"
                aria-label="Remove tag {tag}"
                onclick={() => removeTag(tag)}
              >
                ×
              </button>
            </span>
          {/each}
          <input
            id="tag-input"
            type="text"
            class="tag-draft"
            bind:value={tagDraft}
            onkeydown={handleTagKeydown}
            onblur={commitTag}
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            placeholder={tagList.length === 0 ? 'Add tags (press Enter)…' : 'Add tag…'}
          />
        </div>
      </div>

      <!-- Excerpt -->
      <div class="prop-row">
        <label class="prop-key" for="post-excerpt">
          <Icon name="short_text" size={16} />
          <span>{editLang === 'id' ? 'Ringkasan (ID)' : 'Excerpt'}</span>
        </label>
        <div class="prop-val">
          {#if editLang === 'en'}
            <input
              id="post-excerpt"
              type="text"
              class="prop-input"
              bind:value={excerpt}
              placeholder="Empty"
            />
          {:else}
            <input
              id="post-excerpt"
              type="text"
              class="prop-input"
              bind:value={excerptId}
              placeholder="Ringkasan singkat dalam Bahasa Indonesia"
            />
          {/if}
        </div>
      </div>
    </div>

    <hr class="canvas-divider" />

    <!-- Visual Block Builder & Shiki-Highlighted Preview -->
    {#key editLang}
      {#if editLang === 'en'}
        <NotionMarkdownArea
          name="content_en_proxy"
          bind:value={content}
          {view}
          required
          label="Page content (English)"
          placeholder="Type '/' for blocks, or start writing…"
        />
      {:else}
        <NotionMarkdownArea
          name="content_id_proxy"
          bind:value={contentId}
          {view}
          label="Page content (Bahasa Indonesia)"
          placeholder="Ketik '/' untuk blok, atau mulai menulis versi Bahasa Indonesia (kosongkan jika hanya English)…"
        />
      {/if}
    {/key}
  </div>
</form>

<style>
  .notion-editor {
    --nt-border: color-mix(in srgb, var(--on-surface) 11%, transparent);
    --nt-hover: color-mix(in srgb, var(--on-surface) 4.5%, transparent);
    --nt-subtle: color-mix(in srgb, var(--on-surface) 55%, transparent);
    display: flex;
    flex-direction: column;
    gap: 20px;
    width: 100%;
  }

  /* Sticky Top Breadcrumb Bar */
  .page-bar {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding: 8px 0 12px;
    background: color-mix(in srgb, var(--surface) 92%, transparent);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--nt-border);
  }
  .crumbs {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font-size: 13.5px;
  }
  .crumb-link {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 4px 7px; border-radius: 6px;
    color: var(--nt-subtle); text-decoration: none; font-weight: 500;
  }
  .crumb-link:hover { background: var(--nt-hover); color: var(--on-surface); }
  .crumb-sep { color: var(--nt-subtle); opacity: .5; }
  .crumb-current {
    font-weight: 550; color: var(--on-surface);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    max-width: 28ch;
  }

  .bar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .word-stat { font: 400 12px/1 var(--font-mono); color: var(--nt-subtle); margin-right: 4px; }

  .mode-seg {
    display: inline-flex; padding: 2px; border-radius: 7px;
    background: var(--nt-hover); border: 1px solid var(--nt-border);
  }
  .seg-btn {
    display: inline-flex; align-items: center; gap: 5px;
    height: 26px; padding: 0 10px; border: 0; border-radius: 5px;
    background: transparent; color: var(--nt-subtle);
    font: 500 12.5px/1 var(--font-body); cursor: pointer;
  }
  .seg-btn.active {
    background: var(--surface); color: var(--on-surface); font-weight: 600;
    box-shadow: 0 1px 2px color-mix(in srgb, var(--shadow) 14%, transparent);
  }

  .bar-icon {
    width: 30px; height: 30px; border-radius: 6px; border: 0;
    background: transparent; color: var(--nt-subtle);
    display: grid; place-items: center; cursor: pointer; text-decoration: none;
  }
  .bar-icon:hover { background: var(--nt-hover); color: var(--on-surface); }
  .bar-icon.danger:hover {
    background: color-mix(in srgb, #e11d48 14%, transparent);
    color: #e11d48;
  }

  .save-btn {
    display: inline-flex; align-items: center; gap: 5px;
    height: 30px; padding: 0 12px 0 9px; border: 0; border-radius: 6px;
    background: var(--primary); color: var(--on-primary);
    font: 600 13px/1 var(--font-body); cursor: pointer;
    transition: opacity .15s;
  }
  .save-btn:hover { opacity: .9; }
  .save-btn:disabled { opacity: .5; cursor: default; }

  .nt-alert {
    max-width: 780px; width: 100%; margin-inline: auto;
    display: flex; align-items: center; gap: 8px;
    padding: 10px 14px; border-radius: 8px;
    background: color-mix(in srgb, #e11d48 12%, transparent);
    color: color-mix(in srgb, #e11d48 85%, var(--on-surface));
    font-size: 13.5px;
  }

  /* Centered Notion Page Canvas */
  .canvas {
    max-width: 780px;
    width: 100%;
    margin-inline: auto;
    padding-top: 12px;
    padding-bottom: 80px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  /* Huge Borderless Title */
  .title-input {
    width: 100%;
    border: 0;
    background: transparent;
    color: var(--on-surface);
    font-family: var(--font-body);
    font-size: clamp(1.9rem, 4vw, 2.6rem);
    font-weight: 780;
    letter-spacing: -.03em;
    line-height: 1.18;
    padding: 4px 2px;
    outline: none;
  }
  .title-input::placeholder { color: color-mix(in srgb, var(--on-surface) 22%, transparent); }

  /* Notion Properties Table */
  .props { display: flex; flex-direction: column; gap: 2px; }
  .prop-row {
    display: grid;
    grid-template-columns: 140px minmax(0, 1fr);
    align-items: center;
    gap: 8px;
    min-height: 34px;
    border-radius: 6px;
  }
  .prop-key {
    display: inline-flex; align-items: center; gap: 7px;
    padding: 5px 8px; border-radius: 5px;
    color: var(--nt-subtle); font: 450 13.5px/1 var(--font-body);
    user-select: none;
  }
  .prop-val {
    min-width: 0; display: flex; align-items: center;
    padding: 3px 8px; border-radius: 5px; min-height: 32px;
    transition: background-color .12s;
  }
  .prop-val:hover, .prop-val:focus-within { background: var(--nt-hover); }

  .prop-input {
    width: 100%; border: 0; background: transparent;
    color: var(--on-surface); font: 400 13.5px/1.4 var(--font-body);
    outline: none; padding: 2px 0;
  }
  .prop-input.mono { font-family: var(--font-mono); font-size: 13px; }
  .prop-input::placeholder { color: color-mix(in srgb, var(--on-surface) 30%, transparent); }
  .prop-input:user-invalid { color: #e11d48; }

  .slug-val { gap: 2px; }
  .slug-prefix { font: 400 13px/1 var(--font-mono); color: var(--nt-subtle); flex-shrink: 0; }

  /* Status Pill */
  .status-pill {
    display: inline-flex; align-items: center; gap: 6px;
    height: 24px; padding: 0 9px; border-radius: var(--r-full);
    border: 0; font: 500 12.5px/1 var(--font-body);
    background: color-mix(in srgb, var(--on-surface) 9%, transparent);
    color: var(--on-surface-v); cursor: pointer;
  }
  .status-pill.pub {
    background: color-mix(in srgb, #1f8a5b 18%, transparent);
    color: color-mix(in srgb, #1f8a5b 85%, var(--on-surface));
  }
  .dot { width: 7px; height: 7px; border-radius: 50%; }
  .dot.pub { background: #22a06b; }
  .dot.draft { background: var(--outline); }

  /* Inline Multi-select Tags */
  .tags-val { flex-wrap: wrap; gap: 5px; }
  .nt-tag {
    display: inline-flex; align-items: center; gap: 4px;
    height: 22px; padding: 0 4px 0 7px; border-radius: 4px;
    font: 500 12px/1 var(--font-body);
  }
  .tag-x {
    border: 0; background: transparent; color: inherit; opacity: .65;
    cursor: pointer; font-size: 14px; line-height: 1; padding: 0 2px;
  }
  .tag-x:hover { opacity: 1; }
  .tone-0 { background: color-mix(in srgb, #2e7de9 16%, transparent); color: color-mix(in srgb, #2e7de9 85%, var(--on-surface)); }
  .tone-1 { background: color-mix(in srgb, #9854f1 16%, transparent); color: color-mix(in srgb, #9854f1 85%, var(--on-surface)); }
  .tone-2 { background: color-mix(in srgb, #1f8a5b 16%, transparent); color: color-mix(in srgb, #1f8a5b 85%, var(--on-surface)); }
  .tone-3 { background: color-mix(in srgb, #d97706 18%, transparent); color: color-mix(in srgb, #d97706 85%, var(--on-surface)); }
  .tone-4 { background: color-mix(in srgb, #e11d48 15%, transparent); color: color-mix(in srgb, #e11d48 85%, var(--on-surface)); }
  .tone-5 { background: color-mix(in srgb, #0891b2 16%, transparent); color: color-mix(in srgb, #0891b2 85%, var(--on-surface)); }

  .tag-draft {
    flex: 1 1 110px; min-width: 90px; border: 0; background: transparent;
    color: var(--on-surface); font: 400 13px/1.4 var(--font-body); outline: none;
  }
  .tag-draft::placeholder { color: color-mix(in srgb, var(--on-surface) 30%, transparent); }

  .canvas-divider { border: 0; height: 1px; background: var(--nt-border); margin: 4px 0; }

  .mono { font-family: var(--font-mono); }
  .visually-hidden {
    position: absolute; clip-path: inset(50%); overflow: hidden;
    width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; white-space: nowrap;
  }

  @media (max-width: 640px) {
    .prop-row { grid-template-columns: 104px minmax(0, 1fr); }
    .word-stat { display: none; }
  }
</style>
