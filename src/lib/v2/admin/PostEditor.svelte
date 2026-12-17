<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon, Prose } from '$lib/v2';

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

  interface SlashCommand {
    id: string;
    label: string;
    desc: string;
    icon: string;
    keywords: string[];
    snippet: string;
    cursorOffset?: number;
  }

  const SLASH_COMMANDS: SlashCommand[] = [
    {
      id: 'h2',
      label: 'Heading 2',
      desc: 'Large section heading',
      icon: 'format_h2',
      keywords: ['h2', 'heading', 'title', 'section'],
      snippet: '## '
    },
    {
      id: 'h3',
      label: 'Heading 3',
      desc: 'Smaller sub-section heading',
      icon: 'format_h3',
      keywords: ['h3', 'subheading', 'heading'],
      snippet: '### '
    },
    {
      id: 'list',
      label: 'Bulleted list',
      desc: 'Create a simple bulleted list',
      icon: 'format_list_bulleted',
      keywords: ['list', 'bullet', 'ul'],
      snippet: '- '
    },
    {
      id: 'quote',
      label: 'Quote',
      desc: 'Capture a pull quote',
      icon: 'format_quote',
      keywords: ['quote', 'blockquote'],
      snippet: '> '
    },
    {
      id: 'callout',
      label: 'Callout',
      desc: 'Highlight an important note',
      icon: 'lightbulb',
      keywords: ['callout', 'note', 'tip', 'info'],
      snippet: '> **Note:** '
    },
    {
      id: 'code',
      label: 'Code block',
      desc: 'Syntax-highlighted code snippet',
      icon: 'code_blocks',
      keywords: ['code', 'snippet', 'pre', 'block'],
      snippet: '```ts\n\n```',
      cursorOffset: 6
    },
    {
      id: 'divider',
      label: 'Divider',
      desc: 'Visually divide blocks',
      icon: 'horizontal_rule',
      keywords: ['divider', 'hr', 'line', 'separator'],
      snippet: '---\n\n'
    },
    {
      id: 'table',
      label: 'Table',
      desc: 'Add a simple 2-column table',
      icon: 'table_chart',
      keywords: ['table', 'grid', 'columns'],
      snippet: '| Column 1 | Column 2 |\n| --- | --- |\n| Cell 1 | Cell 2 |\n'
    },
    {
      id: 'image',
      label: 'Image',
      desc: 'Embed an image by URL or path',
      icon: 'image',
      keywords: ['image', 'img', 'photo', 'picture'],
      snippet: '![Alt text](/path/to/image.png)',
      cursorOffset: 2
    }
  ];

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
  let textareaEl = $state<HTMLTextAreaElement | null>(null);

  // Slash command menu state
  let slashOpen = $state(false);
  let slashStart = $state(-1);
  let slashQuery = $state('');
  let slashIndex = $state(0);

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

  const filteredCommands = $derived(
    slashQuery.trim()
      ? SLASH_COMMANDS.filter((cmd) => {
          const q = slashQuery.trim().toLowerCase();
          return (
            cmd.label.toLowerCase().includes(q) ||
            cmd.keywords.some((k) => k.includes(q))
          );
        })
      : SLASH_COMMANDS
  );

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

  function setActiveBody(next: string) {
    if (editLang === 'id') {
      contentId = next;
    } else {
      content = next;
    }
  }

  function wrapSelection(before: string, after = '', placeholder = 'text') {
    const el = textareaEl;
    if (!el) return;
    const cur = activeBody;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = cur.slice(start, end) || placeholder;
    setActiveBody(cur.slice(0, start) + before + selected + after + cur.slice(end));
    slashOpen = false;
    queueMicrotask(() => {
      el.focus();
      const cursorStart = start + before.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  }

  function handleContentInput() {
    const el = textareaEl;
    if (!el) return;
    const cur = activeBody;
    const pos = el.selectionStart;
    const lineStart = cur.lastIndexOf('\n', pos - 1) + 1;
    const linePrefix = cur.slice(lineStart, pos);
    const match = linePrefix.match(/(?:^|\s)\/([a-z0-9]*)$/i);

    if (match) {
      slashOpen = true;
      slashStart = pos - match[1].length - 1;
      slashQuery = match[1];
      slashIndex = 0;
    } else {
      slashOpen = false;
      slashQuery = '';
      slashStart = -1;
    }
  }

  function applySlashCommand(cmd: SlashCommand) {
    const el = textareaEl;
    if (!el) return;
    const cur = activeBody;
    const pos = el.selectionStart;
    const replaceFrom = slashOpen && slashStart >= 0 ? slashStart : pos;
    const before = cur.slice(0, replaceFrom);
    const after = cur.slice(pos);
    const needsNewline = before.length > 0 && !before.endsWith('\n') && !slashOpen;
    const prefix = needsNewline ? '\n' : '';
    setActiveBody(before + prefix + cmd.snippet + after);

    const nextCursor =
      replaceFrom + prefix.length + (cmd.cursorOffset ?? cmd.snippet.length);
    slashOpen = false;
    slashQuery = '';
    slashStart = -1;

    queueMicrotask(() => {
      el.focus();
      el.setSelectionRange(nextCursor, nextCursor);
    });
  }

  function handleContentKeydown(e: KeyboardEvent) {
    if (!slashOpen || filteredCommands.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      slashIndex = (slashIndex + 1) % filteredCommands.length;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      slashIndex = (slashIndex - 1 + filteredCommands.length) % filteredCommands.length;
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      applySlashCommand(filteredCommands[slashIndex] ?? filteredCommands[0]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      slashOpen = false;
    }
  }

  function toggleSlashMenu() {
    if (view === 'preview') view = 'write';
    slashOpen = !slashOpen;
    slashQuery = '';
    slashStart = -1;
    slashIndex = 0;
    queueMicrotask(() => textareaEl?.focus());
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
        <button type="button" class="seg-btn" class:active={editLang === 'en'} onclick={() => { editLang = 'en'; slashOpen = false; }}>
          EN
        </button>
        <button type="button" class="seg-btn id-tab" class:active={editLang === 'id'} onclick={() => { editLang = 'id'; slashOpen = false; }}>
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

    <!-- Subtle Format & Block Bar -->
    {#if view === 'write'}
      <div class="block-bar" role="toolbar" aria-label="Formatting and blocks">
        <button type="button" class="plus-block" onclick={toggleSlashMenu} aria-expanded={slashOpen}>
          <Icon name="add" size={16} />
          <span>Insert block</span>
          <kbd>/</kbd>
        </button>

        <div class="fmt-group">
          <button type="button" class="fmt-ico" title="Bold" onclick={() => wrapSelection('**', '**', 'bold')}><strong>B</strong></button>
          <button type="button" class="fmt-ico" title="Italic" onclick={() => wrapSelection('*', '*', 'italic')}><em>I</em></button>
          <button type="button" class="fmt-ico mono" title="Inline code" onclick={() => wrapSelection('`', '`', 'code')}>&lt;/&gt;</button>
          <button type="button" class="fmt-ico" title="Link" onclick={() => wrapSelection('[', '](https://)', 'link text')}>
            <Icon name="link" size={16} />
          </button>
        </div>

        {#if slashOpen}
          <div class="slash-menu" role="listbox" aria-label="Insert block commands">
            <div class="slash-head">
              <span>Basic blocks</span>
              {#if slashQuery}<span class="mono">/{slashQuery}</span>{/if}
            </div>
            {#if filteredCommands.length === 0}
              <div class="slash-empty">No matching blocks</div>
            {:else}
              {#each filteredCommands as cmd, i (cmd.id)}
                <button
                  type="button"
                  role="option"
                  aria-selected={i === slashIndex}
                  class="slash-item"
                  class:selected={i === slashIndex}
                  onmouseenter={() => (slashIndex = i)}
                  onclick={() => applySlashCommand(cmd)}
                >
                  <span class="slash-ico"><Icon name={cmd.icon} size={18} /></span>
                  <span class="slash-text">
                    <strong>{cmd.label}</strong>
                    <small>{cmd.desc}</small>
                  </span>
                </button>
              {/each}
            {/if}
          </div>
        {/if}
      </div>

      <!-- Borderless Writing Canvas -->
      <div class="body-wrap">
        <label class="visually-hidden" for="post-content">Page content</label>
        {#if editLang === 'en'}
          <textarea
            bind:this={textareaEl}
            id="post-content"
            required
            class="body-input"
            bind:value={content}
            oninput={handleContentInput}
            onkeydown={handleContentKeydown}
            rows={20}
            placeholder="Type '/' for commands, or start writing…"
          ></textarea>
        {:else}
          <textarea
            bind:this={textareaEl}
            id="post-content"
            class="body-input"
            bind:value={contentId}
            oninput={handleContentInput}
            onkeydown={handleContentKeydown}
            rows={20}
            placeholder="Ketik '/' untuk perintah blok, atau mulai menulis versi Bahasa Indonesia (kosongkan jika hanya English)…"
          ></textarea>
        {/if}
      </div>
    {:else}
      <div class="preview-canvas">
        {#if activeBody.trim()}
          <Prose content={activeBody} />
        {:else}
          <p class="preview-empty">
            {editLang === 'id'
              ? 'Belum ada versi Bahasa Indonesia. Kembali ke Edit untuk menulis.'
              : 'Nothing written yet. Switch back to Edit to start writing.'}
          </p>
        {/if}
      </div>
    {/if}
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

  /* Subtle Block & Format Toolbar */
  .block-bar {
    position: relative;
    display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  }
  .plus-block {
    display: inline-flex; align-items: center; gap: 6px;
    height: 28px; padding: 0 9px; border: 1px solid var(--nt-border); border-radius: 6px;
    background: transparent; color: var(--nt-subtle);
    font: 500 12.5px/1 var(--font-body); cursor: pointer;
    transition: background-color .12s, color .12s;
  }
  .plus-block:hover { background: var(--nt-hover); color: var(--on-surface); }
  .plus-block kbd {
    font: 600 11px/1 var(--font-mono); padding: 2px 5px; border-radius: 4px;
    background: var(--nt-hover); color: var(--nt-subtle);
  }

  .fmt-group { display: flex; align-items: center; gap: 2px; }
  .fmt-ico {
    min-width: 28px; height: 28px; padding: 0 6px; border: 0; border-radius: 5px;
    background: transparent; color: var(--nt-subtle);
    font: 500 13px/1 var(--font-body); display: inline-grid; place-items: center; cursor: pointer;
  }
  .fmt-ico.mono { font-family: var(--font-mono); font-size: 11.5px; }
  .fmt-ico:hover { background: var(--nt-hover); color: var(--on-surface); }

  /* Floating Notion Slash Command Palette */
  .slash-menu {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 30;
    width: min(300px, calc(100vw - 32px));
    max-height: 320px;
    overflow-y: auto;
    background: var(--surface);
    border: 1px solid var(--nt-border);
    border-radius: 10px;
    padding: 6px;
    box-shadow: 0 12px 32px color-mix(in srgb, var(--shadow) 22%, transparent);
    display: flex; flex-direction: column; gap: 2px;
  }
  .slash-head {
    display: flex; justify-content: space-between; align-items: center;
    padding: 4px 8px 6px; font-size: 11.5px; font-weight: 600;
    color: var(--nt-subtle); text-transform: uppercase; letter-spacing: .04em;
  }
  .slash-empty { padding: 12px 8px; font-size: 13px; color: var(--nt-subtle); text-align: center; }
  .slash-item {
    display: flex; align-items: center; gap: 10px;
    width: 100%; padding: 6px 8px; border: 0; border-radius: 6px;
    background: transparent; color: var(--on-surface); text-align: left; cursor: pointer;
  }
  .slash-item.selected, .slash-item:hover { background: var(--nt-hover); }
  .slash-ico {
    width: 34px; height: 34px; border-radius: 6px; flex-shrink: 0;
    display: grid; place-items: center;
    background: var(--surface); border: 1px solid var(--nt-border);
    color: var(--on-surface-v);
  }
  .slash-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .slash-text strong { font-size: 13.5px; font-weight: 550; line-height: 1.2; }
  .slash-text small { font-size: 12px; color: var(--nt-subtle); line-height: 1.2; }

  /* Borderless Writing Canvas */
  .body-input {
    width: 100%;
    min-height: 55vh;
    border: 0;
    background: transparent;
    color: var(--on-surface);
    font: 400 16px/1.75 var(--font-body);
    resize: vertical;
    outline: none;
    padding: 4px 2px;
  }
  .body-input::placeholder { color: color-mix(in srgb, var(--on-surface) 28%, transparent); }

  .preview-canvas { min-height: 45vh; padding: 4px 2px; }
  .preview-empty { color: var(--nt-subtle); font-size: 15px; }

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
