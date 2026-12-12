<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Card, Chip, Icon, Prose, Switch } from '$lib/v2';

  export interface PostFormValues {
    title: string;
    slug: string;
    date: string;
    tags: string;
    excerpt: string;
    published: boolean;
    content: string;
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
  let tags = $state('');
  let excerpt = $state('');
  let published = $state(false);
  let content = $state('');
  let slugTouched = $state(false);
  let view = $state<'write' | 'split' | 'preview'>('split');
  let saving = $state(false);
  let textareaEl = $state<HTMLTextAreaElement | null>(null);

  // Sync form state whenever initial values change (e.g. navigating between posts)
  $effect(() => {
    title = initial.title;
    slug = initial.slug;
    date = initial.date;
    tags = initial.tags;
    excerpt = initial.excerpt;
    published = initial.published;
    content = initial.content;
    slugTouched = mode === 'edit';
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

  const parsedTags = $derived(
    [...new Set(tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))]
  );

  const wordCount = $derived(content.trim() ? content.trim().split(/\s+/).length : 0);
  const readingTime = $derived(Math.max(1, Math.round(wordCount / 220)));

  function insertMarkdown(before: string, after = '', placeholder = 'text') {
    const el = textareaEl;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    content = content.slice(0, start) + before + selected + after + content.slice(end);
    queueMicrotask(() => {
      el.focus();
      const cursorStart = start + before.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  }
</script>

<form
  method="POST"
  {action}
  class="editor-form"
  use:enhance={() => {
    saving = true;
    return async ({ update }) => {
      saving = false;
      await update({ reset: false });
    };
  }}
>
  <div class="top-bar">
    <a class="back" href="/admin/blog"><Icon name="arrow_back" size={18} /> All posts</a>

    <div class="top-actions">
      {#if mode === 'edit' && slug}
        <Button variant="outlined" size="xs" icon="open_in_new" href="/blog/{slug}" target="_blank" rel="noopener noreferrer">
          View post
        </Button>
      {/if}
      {#if mode === 'edit' && onDeleteClick}
        <Button type="button" variant="outlined" size="xs" icon="delete" onclick={onDeleteClick}>
          Delete
        </Button>
      {/if}
      <Button type="submit" variant="filled" size="sm" icon="save" disabled={saving}>
        {saving ? 'Saving…' : mode === 'create' ? 'Create post' : 'Save changes'}
      </Button>
    </div>
  </div>

  {#if error}
    <div class="alert error" role="alert">
      <Icon name="error" size={20} />
      <span>{error}</span>
    </div>
  {/if}

  <!-- Metadata Card -->
  <Card variant="filled" radius="var(--r-xl)" class="meta-card">
    <div class="meta-grid">
      <div class="field span-2">
        <label for="post-title">Title <span aria-hidden="true">*</span></label>
        <input
          id="post-title"
          name="title"
          type="text"
          required
          bind:value={title}
          oninput={handleTitleInput}
          placeholder="e.g. Why I Built My Own PaaS in Rust"
        />
      </div>

      <div class="field">
        <label for="post-slug">Slug <span aria-hidden="true">*</span></label>
        <input
          id="post-slug"
          name="slug"
          type="text"
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
          bind:value={slug}
          oninput={() => (slugTouched = true)}
          aria-describedby="slug-hint"
          placeholder="my-post-slug"
        />
        <span class="hint mono" id="slug-hint">/blog/{slug || 'your-slug'}</span>
      </div>

      <div class="field">
        <label for="post-date">Date <span aria-hidden="true">*</span></label>
        <input
          id="post-date"
          name="date"
          type="text"
          required
          bind:value={date}
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
          aria-describedby="date-hint"
          placeholder="2026-12-12"
        />
        <span class="hint" id="date-hint">Format: YYYY-MM-DD or YYYY-MM</span>
      </div>

      <div class="field span-2">
        <label for="post-excerpt">Excerpt</label>
        <textarea
          id="post-excerpt"
          name="excerpt"
          rows={2}
          bind:value={excerpt}
          placeholder="Short summary shown on the blog index and social previews."
        ></textarea>
      </div>

      <div class="field">
        <label for="post-tags">Tags</label>
        <input
          id="post-tags"
          name="tags"
          type="text"
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
          bind:value={tags}
          placeholder="rust, android, architecture"
          aria-describedby="tags-hint"
        />
        <span class="hint" id="tags-hint">Comma-separated tags</span>
        {#if parsedTags.length > 0}
          <div class="tag-preview">
            {#each parsedTags as t (t)}
              <Chip size="sm">#{t}</Chip>
            {/each}
          </div>
        {/if}
      </div>

      <div class="field publish-field">
        <span class="field-label">Visibility</span>
        <input type="hidden" name="published" value={published ? 'true' : 'false'} />
        <div class="switch-box">
          <Switch bind:checked={published} label={published ? 'Published (visible on site)' : 'Draft (hidden from visitors)'} />
        </div>
      </div>
    </div>
  </Card>

  <!-- Markdown Editor + Live Preview -->
  <Card variant="filled" radius="var(--r-xl)" class="content-card">
    <div class="editor-head">
      <div class="fmt-bar" role="toolbar" aria-label="Markdown formatting">
        <button type="button" class="fmt-btn" title="Heading 2" onclick={() => insertMarkdown('\n## ', '\n', 'Heading')}>H2</button>
        <button type="button" class="fmt-btn" title="Heading 3" onclick={() => insertMarkdown('\n### ', '\n', 'Subheading')}>H3</button>
        <button type="button" class="fmt-btn" title="Bold" onclick={() => insertMarkdown('**', '**', 'bold')}><strong>B</strong></button>
        <button type="button" class="fmt-btn" title="Italic" onclick={() => insertMarkdown('*', '*', 'italic')}><em>I</em></button>
        <button type="button" class="fmt-btn" title="Inline code" onclick={() => insertMarkdown('`', '`', 'code')}>&lt;/&gt;</button>
        <button type="button" class="fmt-btn" title="Code block" onclick={() => insertMarkdown('\n```ts\n', '\n```\n', '// code')}>Block</button>
        <button type="button" class="fmt-btn" title="Quote" onclick={() => insertMarkdown('\n> ', '\n', 'Quote')}>“”</button>
        <button type="button" class="fmt-btn" title="Link" onclick={() => insertMarkdown('[', '](https://)', 'link text')}>Link</button>
        <button type="button" class="fmt-btn" title="Bullet list" onclick={() => insertMarkdown('\n- ', '', 'List item')}>List</button>
      </div>

      <div class="view-tabs" role="group" aria-label="Editor layout">
        <Chip kind="filter" size="sm" selected={view === 'write'} onclick={() => (view = 'write')}>Write</Chip>
        <Chip kind="filter" size="sm" selected={view === 'split'} onclick={() => (view = 'split')}>Split</Chip>
        <Chip kind="filter" size="sm" selected={view === 'preview'} onclick={() => (view = 'preview')}>Preview</Chip>
      </div>
    </div>

    <div class="workspace" data-view={view}>
      <div class="pane write-pane">
        <label class="visually-hidden" for="post-content">Markdown content</label>
        <textarea
          bind:this={textareaEl}
          id="post-content"
          name="content"
          required
          bind:value={content}
          rows={22}
          placeholder="Write your article in Markdown…"
        ></textarea>
      </div>

      <div class="pane preview-pane" aria-label="Live preview">
        {#if content.trim()}
          <Prose {content} />
        {:else}
          <p class="preview-empty">Start writing Markdown to see a live preview here.</p>
        {/if}
      </div>
    </div>

    <div class="editor-foot">
      <span class="mono muted">{wordCount} words · ~{readingTime} min read</span>
      <span class="muted">Code blocks are syntax-highlighted automatically on the live page.</span>
    </div>
  </Card>
</form>

<style>
  .editor-form { display: flex; flex-direction: column; gap: 20px; }
  .top-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .back {
    display: inline-flex; align-items: center; gap: 6px;
    font: 600 14px/1 var(--font-body); color: var(--primary); text-decoration: none;
  }
  .top-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

  .alert.error {
    display: flex; align-items: center; gap: 10px;
    padding: 14px 16px; border-radius: var(--r-md);
    background: var(--tertiary-c); color: var(--on-tertiary-c); font-size: 14px;
  }

  :global(.meta-card) { padding: clamp(20px, 3vw, 28px); }
  .meta-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
  .span-2 { grid-column: span 2; }
  .field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  label, .field-label { font-size: 13.5px; font-weight: 600; color: var(--on-surface); }
  input, textarea {
    width: 100%; font: 400 max(1rem, 1em)/1.5 var(--font-body);
    color: var(--on-surface); background: var(--surface);
    border: 0; border-radius: var(--r-md);
    box-shadow: inset 0 0 0 1px var(--outline);
    padding: 12px 14px;
    transition: box-shadow .2s;
  }
  input { min-height: 48px; }
  textarea { resize: vertical; }
  input:hover, textarea:hover { box-shadow: inset 0 0 0 1px var(--on-surface); }
  input:focus-visible, textarea:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--primary); }
  input:user-invalid, textarea:user-invalid { box-shadow: inset 0 0 0 2px var(--tertiary); }
  .hint { font-size: 12px; color: var(--on-surface-v); }
  .mono { font-family: var(--font-mono); }
  .muted { color: var(--on-surface-v); font-size: 13px; }
  .tag-preview { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
  .switch-box {
    min-height: 48px; display: flex; align-items: center;
    padding: 8px 14px; border-radius: var(--r-md); background: var(--surface);
    box-shadow: inset 0 0 0 1px var(--outline-v);
  }

  /* Content Card */
  :global(.content-card) { padding: clamp(16px, 2.5vw, 24px); gap: 16px; }
  .editor-head {
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    padding-bottom: 12px; border-bottom: 1px solid var(--outline-v);
  }
  .fmt-bar { display: flex; flex-wrap: wrap; gap: 4px; }
  .fmt-btn {
    min-width: 34px; height: 34px; padding-inline: 10px;
    border: 0; border-radius: var(--r-sm); background: var(--sc-high);
    color: var(--on-surface); font: 600 12.5px/1 var(--font-mono);
    cursor: pointer; transition: background-color .15s;
  }
  .fmt-btn:hover { background: var(--primary-c); color: var(--on-primary-c); }
  .view-tabs { display: flex; gap: 6px; }

  .workspace { display: grid; gap: 16px; min-height: 480px; }
  .workspace[data-view='split'] { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .workspace[data-view='write'] { grid-template-columns: minmax(0, 1fr); }
  .workspace[data-view='write'] .preview-pane { display: none; }
  .workspace[data-view='preview'] { grid-template-columns: minmax(0, 1fr); }
  .workspace[data-view='preview'] .write-pane { display: none; }

  .pane { min-width: 0; display: flex; flex-direction: column; }
  .write-pane textarea {
    flex: 1; min-height: 480px;
    font: 400 14.5px/1.65 var(--font-mono);
    padding: 16px;
  }
  .preview-pane {
    background: var(--surface); border-radius: var(--r-md);
    box-shadow: inset 0 0 0 1px var(--outline-v);
    padding: clamp(16px, 2.5vw, 28px);
    overflow: auto; max-height: 680px;
  }
  .preview-empty { color: var(--on-surface-v); font-size: 14.5px; }

  .editor-foot {
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    padding-top: 8px; border-top: 1px solid var(--outline-v);
  }
  .visually-hidden {
    position: absolute; clip-path: inset(50%); overflow: hidden;
    width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; white-space: nowrap;
  }

  @media (max-width: 960px) {
    .workspace[data-view='split'] { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 640px) {
    .meta-grid { grid-template-columns: minmax(0, 1fr); }
    .span-2 { grid-column: auto; }
  }
</style>
