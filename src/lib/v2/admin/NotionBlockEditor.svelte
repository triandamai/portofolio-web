<script lang="ts">
  import { Icon, snackbar } from '$lib/v2';
  import {
    CODE_LANG_OPTIONS,
    blocksToMarkdown,
    createBlock,
    markdownToBlocks,
    type EditorBlock,
    type EditorBlockType
  } from './blocks';
  import RichTextBlock, { type InlineFormat } from './RichTextBlock.svelte';

  interface BlockOption {
    id: string;
    label: string;
    desc: string;
    icon: string;
    keywords: string[];
    type: EditorBlockType;
    overrides?: Record<string, unknown>;
  }

  const BLOCK_OPTIONS: BlockOption[] = [
    { id: 'paragraph', label: 'Text', desc: 'Plain paragraph text', icon: 'notes', keywords: ['text', 'paragraph', 'p'], type: 'paragraph' },
    { id: 'h1', label: 'Heading 1', desc: 'Big page heading', icon: 'title', keywords: ['h1', 'heading', 'title'], type: 'heading', overrides: { level: 1 } },
    { id: 'h2', label: 'Heading 2', desc: 'Large section heading', icon: 'format_h2', keywords: ['h2', 'heading', 'section'], type: 'heading', overrides: { level: 2 } },
    { id: 'h3', label: 'Heading 3', desc: 'Sub-section heading', icon: 'format_h3', keywords: ['h3', 'heading', 'sub'], type: 'heading', overrides: { level: 3 } },
    { id: 'bullet_list', label: 'Bulleted list', desc: 'Create a simple bulleted list', icon: 'format_list_bulleted', keywords: ['list', 'bullet', 'ul'], type: 'bullet_list' },
    { id: 'ordered_list', label: 'Numbered list', desc: 'Create an ordered list', icon: 'format_list_numbered', keywords: ['list', 'number', 'ordered', 'ol'], type: 'ordered_list' },
    { id: 'quote', label: 'Quote', desc: 'Capture a pull quote', icon: 'format_quote', keywords: ['quote', 'blockquote'], type: 'quote' },
    { id: 'callout', label: 'Callout', desc: 'Highlight an important note', icon: 'lightbulb', keywords: ['callout', 'note', 'tip', 'disclaimer'], type: 'callout', overrides: { label: 'Note' } },
    { id: 'code', label: 'Code block', desc: 'Syntax-highlighted code snippet', icon: 'code_blocks', keywords: ['code', 'snippet', 'pre', 'shiki'], type: 'code', overrides: { lang: 'typescript', code: '' } },
    { id: 'image', label: 'Image', desc: 'Upload or embed an image', icon: 'image', keywords: ['image', 'img', 'photo', 'picture'], type: 'image' },
    { id: 'table', label: 'Table', desc: 'Visual editable data table', icon: 'table_chart', keywords: ['table', 'grid', 'columns'], type: 'table' },
    { id: 'divider', label: 'Divider', desc: 'Horizontal rule separator', icon: 'horizontal_rule', keywords: ['divider', 'hr', 'line'], type: 'divider' }
  ];

  type Props = {
    value: string;
    placeholder?: string;
    label?: string;
  };

  let {
    value = $bindable(''),
    placeholder = "Type '/' for blocks, or start writing…",
    label = 'Block editor'
  }: Props = $props();

  let blocks = $state<EditorBlock[]>([createBlock('paragraph', { text: '' })]);
  let lastSerialized = '';
  let editorMode = $state<'blocks' | 'raw'>('blocks');
  let activeBlockId = $state<string | null>(null);

  // Menus & DnD
  let slashBlockId = $state<string | null>(null);
  let slashQuery = $state('');
  let slashIndex = $state(0);
  let actionMenuBlockId = $state<string | null>(null);
  let draggingId = $state<string | null>(null);
  let dropTargetId = $state<string | null>(null);

  // Per-code-block Shiki preview cache
  let codePreviewMode = $state<Record<string, boolean>>({});
  let codePreviewHtml = $state<Record<string, string>>({});
  let codePreviewLoading = $state<Record<string, boolean>>({});
  let imageUploading = $state<Record<string, boolean>>({});

  // RichTextBlock refs for focus & toolbar actions
  let rtRefs = new Map<string, RichTextBlock>();

  function bindRt(id: string, node: RichTextBlock | null) {
    if (node) rtRefs.set(id, node);
    else rtRefs.delete(id);
  }

  // Sync external value -> blocks (never resets while editing internally)
  $effect(() => {
    if (value !== lastSerialized) {
      blocks = markdownToBlocks(value);
      lastSerialized = value;
    }
  });

  function commitBlocks(next: EditorBlock[]) {
    const safe = next.length > 0 ? next : [createBlock('paragraph', { text: '' })];
    blocks = safe;
    const md = blocksToMarkdown(safe);
    lastSerialized = md;
    value = md;
  }

  function updateBlock(id: string, updater: (b: EditorBlock) => EditorBlock) {
    commitBlocks(blocks.map((b) => (b.id === id ? updater(b) : b)));
  }

  function focusBlock(id: string, atEnd = true) {
    activeBlockId = id;
    queueMicrotask(() => {
      const rt = rtRefs.get(id);
      if (rt) {
        rt.focus(atEnd);
        return;
      }
      const fallback = document.querySelector<HTMLElement>(`[data-block-id="${id}"] textarea, [data-block-id="${id}"] input`);
      fallback?.focus();
    });
  }

  function insertAfter(targetId: string | null, block: EditorBlock) {
    const idx = targetId ? blocks.findIndex((b) => b.id === targetId) : blocks.length - 1;
    const next = [...blocks];
    next.splice(idx >= 0 ? idx + 1 : next.length, 0, block);
    commitBlocks(next);
    focusBlock(block.id, false);
  }

  function removeBlock(id: string) {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx === -1) return;
    if (blocks.length === 1) {
      const blank = createBlock('paragraph', { text: '' });
      commitBlocks([blank]);
      focusBlock(blank.id, false);
      return;
    }
    const prevId = blocks[Math.max(0, idx - 1)]?.id;
    commitBlocks(blocks.filter((b) => b.id !== id));
    actionMenuBlockId = null;
    if (prevId) focusBlock(prevId, true);
  }

  function duplicateBlock(id: string) {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx === -1) return;
    const orig = blocks[idx];
    const clone = createBlock(orig.type, structuredClone(orig));
    // Give cloned block a fresh ID
    const fresh = createBlock(orig.type, { ...structuredClone(orig), id: undefined });
    void clone;
    const next = [...blocks];
    next.splice(idx + 1, 0, fresh);
    commitBlocks(next);
    actionMenuBlockId = null;
    focusBlock(fresh.id, true);
  }

  function moveBlock(id: string, delta: -1 | 1) {
    const idx = blocks.findIndex((b) => b.id === id);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= blocks.length) return;
    const next = [...blocks];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    commitBlocks(next);
    actionMenuBlockId = null;
  }

  function turnBlockInto(id: string, type: EditorBlockType, overrides: Record<string, unknown> = {}) {
    const existing = blocks.find((b) => b.id === id);
    if (!existing) return;
    const currentText =
      'text' in existing
        ? existing.text
        : existing.type === 'bullet_list' || existing.type === 'ordered_list'
          ? existing.items.join('\n')
          : existing.type === 'code'
            ? existing.code
            : '';

    let nextBlock: EditorBlock;
    if (type === 'bullet_list' || type === 'ordered_list') {
      const items = currentText.trim() ? currentText.split('\n') : [''];
      nextBlock = createBlock(type, { id, items, ...overrides });
    } else if (type === 'code') {
      nextBlock = createBlock('code', { id, lang: 'typescript', code: currentText, ...overrides });
    } else if (type === 'divider' || type === 'table' || type === 'image') {
      nextBlock = createBlock(type, { id, ...overrides });
    } else {
      nextBlock = createBlock(type, { id, text: currentText, ...overrides });
    }

    commitBlocks(blocks.map((b) => (b.id === id ? nextBlock : b)));
    slashBlockId = null;
    slashQuery = '';
    actionMenuBlockId = null;
    focusBlock(id, true);
  }

  function applySlashOption(opt: BlockOption) {
    const targetId = slashBlockId;
    if (!targetId) {
      const created = createBlock(opt.type, opt.overrides);
      insertAfter(activeBlockId, created);
      slashBlockId = null;
      return;
    }
    const existing = blocks.find((b) => b.id === targetId);
    const cleanedText = existing && 'text' in existing ? existing.text.replace(/^\/[a-z0-9]*$/i, '') : '';
    if (existing && (existing.type === 'paragraph' || existing.type === 'heading' || existing.type === 'quote' || existing.type === 'callout') && !cleanedText.trim()) {
      turnBlockInto(targetId, opt.type, { ...opt.overrides, ...(opt.type === 'code' ? { code: '' } : { text: '' }) });
    } else {
      const created = createBlock(opt.type, opt.overrides);
      insertAfter(targetId, created);
    }
    slashBlockId = null;
    slashQuery = '';
  }

  const filteredSlashOptions = $derived(
    slashQuery.trim()
      ? BLOCK_OPTIONS.filter((opt) => {
          const q = slashQuery.trim().toLowerCase();
          return opt.label.toLowerCase().includes(q) || opt.keywords.some((k) => k.includes(q));
        })
      : BLOCK_OPTIONS
  );

  function handleSlashKey(key: 'ArrowDown' | 'ArrowUp' | 'Enter' | 'Tab' | 'Escape'): boolean {
    if (!slashBlockId || filteredSlashOptions.length === 0) return false;
    if (key === 'ArrowDown') {
      slashIndex = (slashIndex + 1) % filteredSlashOptions.length;
      return true;
    }
    if (key === 'ArrowUp') {
      slashIndex = (slashIndex - 1 + filteredSlashOptions.length) % filteredSlashOptions.length;
      return true;
    }
    if (key === 'Enter' || key === 'Tab') {
      applySlashOption(filteredSlashOptions[slashIndex] ?? filteredSlashOptions[0]);
      return true;
    }
    if (key === 'Escape') {
      slashBlockId = null;
      slashQuery = '';
      return true;
    }
    return false;
  }

  function handlePasteMarkdown(targetId: string, pasted: string) {
    const parsed = markdownToBlocks(pasted);
    if (parsed.length === 0) return;
    const idx = blocks.findIndex((b) => b.id === targetId);
    if (idx === -1) return;
    const target = blocks[idx];
    const isEmpty = 'text' in target && !target.text.trim();
    const next = [...blocks];
    if (isEmpty) {
      next.splice(idx, 1, ...parsed);
    } else {
      next.splice(idx + 1, 0, ...parsed);
    }
    commitBlocks(next);
    focusBlock(parsed[parsed.length - 1].id, true);
  }

  function handleFocusRelative(id: string, delta: -1 | 1) {
    const idx = blocks.findIndex((b) => b.id === id);
    const nextBlock = blocks[idx + delta];
    if (nextBlock) focusBlock(nextBlock.id, delta === -1);
  }

  function applyToolbarFormat(fmt: InlineFormat) {
    const targetId = activeBlockId ?? blocks[0]?.id;
    if (!targetId) return;
    const rt = rtRefs.get(targetId);
    rt?.applyFormat(fmt);
  }

  function toggleGlobalAdd() {
    const target = activeBlockId ?? blocks[blocks.length - 1]?.id ?? null;
    if (slashBlockId) {
      slashBlockId = null;
      slashQuery = '';
    } else {
      slashBlockId = target;
      slashQuery = '';
      slashIndex = 0;
      actionMenuBlockId = null;
    }
  }

  // Drag & Drop reordering
  function onDragStart(id: string, e: DragEvent) {
    draggingId = id;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', id);
    }
  }

  function onDragOver(id: string, e: DragEvent) {
    if (!draggingId || draggingId === id) return;
    e.preventDefault();
    dropTargetId = id;
  }

  function onDrop(targetId: string, e: DragEvent) {
    e.preventDefault();
    if (!draggingId || draggingId === targetId) {
      draggingId = null;
      dropTargetId = null;
      return;
    }
    const fromIdx = blocks.findIndex((b) => b.id === draggingId);
    const toIdx = blocks.findIndex((b) => b.id === targetId);
    if (fromIdx >= 0 && toIdx >= 0) {
      const next = [...blocks];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      commitBlocks(next);
    }
    draggingId = null;
    dropTargetId = null;
  }

  function onDragEnd() {
    draggingId = null;
    dropTargetId = null;
  }

  // Code block Shiki highlight toggle
  async function toggleCodePreview(block: Extract<EditorBlock, { type: 'code' }>) {
    const nextState = !codePreviewMode[block.id];
    codePreviewMode = { ...codePreviewMode, [block.id]: nextState };
    if (!nextState) return;

    codePreviewLoading = { ...codePreviewLoading, [block.id]: true };
    try {
      const res = await fetch('/api/admin/highlight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: block.code, lang: block.lang })
      });
      if (res.ok) {
        const data = (await res.json()) as { html?: string };
        if (data.html) {
          codePreviewHtml = { ...codePreviewHtml, [block.id]: data.html };
        }
      }
    } catch {
      // keep plain fallback
    } finally {
      codePreviewLoading = { ...codePreviewLoading, [block.id]: false };
    }
  }

  function handleCodeKeydown(id: string, e: KeyboardEvent) {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const ta = e.currentTarget as HTMLTextAreaElement;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const current = ta.value;
    const updated = `${current.slice(0, start)}  ${current.slice(end)}`;
    updateBlock(id, (b) => (b.type === 'code' ? { ...b, code: updated } : b));
    queueMicrotask(() => {
      ta.setSelectionRange(start + 2, start + 2);
    });
  }

  async function handleImageUpload(blockId: string, e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      snackbar.show('Please choose an image file.');
      return;
    }

    imageUploading = { ...imageUploading, [blockId]: true };
    try {
      const bitmap = await createImageBitmap(file);
      const maxWidth = 1200;
      const scale = Math.min(1, maxWidth / bitmap.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const webp = canvas.toDataURL('image/webp', 0.82);
      const dataUrl = webp.length > 740_000 ? canvas.toDataURL('image/jpeg', 0.72) : webp;
      updateBlock(blockId, (b) => (b.type === 'image' ? { ...b, url: dataUrl } : b));
      snackbar.show('Image compressed & embedded');
    } catch {
      snackbar.show('Could not process image.');
    } finally {
      imageUploading = { ...imageUploading, [blockId]: false };
      input.value = '';
    }
  }

  function handleListItemKey(blockId: string, itemIdx: number, e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      updateBlock(blockId, (b) => {
        if (b.type !== 'bullet_list' && b.type !== 'ordered_list') return b;
        const items = [...b.items];
        items.splice(itemIdx + 1, 0, '');
        return { ...b, items };
      });
      focusBlock(`${blockId}__${itemIdx + 1}`, false);
    } else if (e.key === 'Backspace') {
      const target = blocks.find((b) => b.id === blockId);
      if (target && (target.type === 'bullet_list' || target.type === 'ordered_list') && !target.items[itemIdx]?.trim()) {
        e.preventDefault();
        if (target.items.length === 1) {
          turnBlockInto(blockId, 'paragraph', { text: '' });
        } else {
          updateBlock(blockId, (b) => {
            if (b.type !== 'bullet_list' && b.type !== 'ordered_list') return b;
            return { ...b, items: b.items.filter((_, idx) => idx !== itemIdx) };
          });
          focusBlock(`${blockId}__${Math.max(0, itemIdx - 1)}`, true);
        }
      }
    }
  }

  function addTableRow(id: string) {
    updateBlock(id, (b) =>
      b.type === 'table' ? { ...b, rows: [...b.rows, b.headers.map(() => '')] } : b
    );
  }

  function addTableCol(id: string) {
    updateBlock(id, (b) =>
      b.type === 'table'
        ? {
            ...b,
            headers: [...b.headers, `Column ${b.headers.length + 1}`],
            rows: b.rows.map((r) => [...r, ''])
          }
        : b
    );
  }

  function removeTableRow(id: string, rowIdx: number) {
    updateBlock(id, (b) =>
      b.type === 'table' && b.rows.length > 1
        ? { ...b, rows: b.rows.filter((_, idx) => idx !== rowIdx) }
        : b
    );
  }

  function removeTableCol(id: string, colIdx: number) {
    updateBlock(id, (b) =>
      b.type === 'table' && b.headers.length > 1
        ? {
            ...b,
            headers: b.headers.filter((_, idx) => idx !== colIdx),
            rows: b.rows.map((r) => r.filter((_, idx) => idx !== colIdx))
          }
        : b
    );
  }

  function appendParagraphAndFocus() {
    const p = createBlock('paragraph', { text: '' });
    commitBlocks([...blocks, p]);
    focusBlock(p.id, false);
  }
</script>

<div class="block-editor" aria-label={label}>
  <!-- Compact Toolbar -->
  <div class="be-toolbar" role="toolbar" aria-label="Block editor controls">
    <div class="tb-left">
      {#if editorMode === 'blocks'}
        <button type="button" class="tb-add" onclick={toggleGlobalAdd}>
          <Icon name="add" size={16} />
          <span>Add block</span>
          <kbd>/</kbd>
        </button>

        <div class="tb-fmt">
          <button type="button" class="fmt-btn" title="Bold (⌘/Ctrl+B)" onclick={() => applyToolbarFormat('bold')}><strong>B</strong></button>
          <button type="button" class="fmt-btn" title="Italic (⌘/Ctrl+I)" onclick={() => applyToolbarFormat('italic')}><em>I</em></button>
          <button type="button" class="fmt-btn mono" title="Inline code (⌘/Ctrl+E)" onclick={() => applyToolbarFormat('code')}>&lt;/&gt;</button>
          <button type="button" class="fmt-btn" title="Link" onclick={() => applyToolbarFormat('link')}>
            <Icon name="link" size={15} />
          </button>
        </div>
      {:else}
        <span class="raw-hint mono">Editing raw Markdown directly</span>
      {/if}
    </div>

    <div class="tb-right">
      <span class="blk-count mono">{blocks.length} {blocks.length === 1 ? 'block' : 'blocks'}</span>
      <div class="mode-pills" role="group" aria-label="Editor representation">
        <button type="button" class="m-pill" class:active={editorMode === 'blocks'} onclick={() => (editorMode = 'blocks')}>
          Blocks
        </button>
        <button type="button" class="m-pill" class:active={editorMode === 'raw'} onclick={() => (editorMode = 'raw')}>
          Raw MD
        </button>
      </div>
    </div>
  </div>

  {#if editorMode === 'raw'}
    <textarea
      class="raw-textarea"
      bind:value
      rows={18}
      placeholder="Write Markdown directly…"
    ></textarea>
  {:else}
    <!-- Visual Block Canvas -->
    <div class="be-canvas">
      {#each blocks as block, idx (block.id)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="blk-row"
          class:dragging={draggingId === block.id}
          class:drop-before={dropTargetId === block.id && draggingId !== block.id}
          data-block-id={block.id}
          ondragover={(e) => onDragOver(block.id, e)}
          ondrop={(e) => onDrop(block.id, e)}
        >
          <!-- Left Notion Gutter -->
          <div class="blk-gutter">
            <button
              type="button"
              class="g-btn"
              title="Add block below"
              aria-label="Add block below"
              onclick={() => {
                slashBlockId = slashBlockId === block.id ? null : block.id;
                slashQuery = '';
                slashIndex = 0;
                actionMenuBlockId = null;
              }}
            >
              <Icon name="add" size={16} />
            </button>
            <button
              type="button"
              class="g-btn drag"
              draggable="true"
              title="Drag to reorder or click for block actions"
              aria-label="Block menu"
              ondragstart={(e) => onDragStart(block.id, e)}
              ondragend={onDragEnd}
              onclick={() => {
                actionMenuBlockId = actionMenuBlockId === block.id ? null : block.id;
                slashBlockId = null;
              }}
            >
              <Icon name="drag_indicator" size={16} />
            </button>
          </div>

          <!-- Block Content -->
          <div class="blk-body">
            {#if block.type === 'heading'}
              <RichTextBlock
                bind:this={
                  () => rtRefs.get(block.id),
                  (node) => bindRt(block.id, node ?? null)
                }
                value={block.text}
                placeholder="Heading {block.level}"
                class="blk-h{block.level}"
                onFocus={() => (activeBlockId = block.id)}
                onChange={(text) => updateBlock(block.id, (b) => (b.type === 'heading' ? { ...b, text } : b))}
                onEnter={() => insertAfter(block.id, createBlock('paragraph', { text: '' }))}
                onBackspaceEmpty={() => turnBlockInto(block.id, 'paragraph', { text: '' })}
                onArrowUp={() => handleFocusRelative(block.id, -1)}
                onArrowDown={() => handleFocusRelative(block.id, 1)}
                onTransform={(type, meta) => turnBlockInto(block.id, type, meta)}
                onSlash={(q) => {
                  slashBlockId = block.id;
                  slashQuery = q;
                  slashIndex = 0;
                }}
                onSlashClose={() => {
                  if (slashBlockId === block.id) slashBlockId = null;
                }}
                onSlashKey={handleSlashKey}
                onPasteMarkdown={(md) => handlePasteMarkdown(block.id, md)}
              />
            {:else if block.type === 'paragraph'}
              <RichTextBlock
                bind:this={
                  () => rtRefs.get(block.id),
                  (node) => bindRt(block.id, node ?? null)
                }
                value={block.text}
                placeholder={idx === 0 ? placeholder : "Type '/' for blocks…"}
                class="blk-p"
                onFocus={() => (activeBlockId = block.id)}
                onChange={(text) => updateBlock(block.id, (b) => (b.type === 'paragraph' ? { ...b, text } : b))}
                onEnter={() => insertAfter(block.id, createBlock('paragraph', { text: '' }))}
                onBackspaceEmpty={() => removeBlock(block.id)}
                onArrowUp={() => handleFocusRelative(block.id, -1)}
                onArrowDown={() => handleFocusRelative(block.id, 1)}
                onTransform={(type, meta) => turnBlockInto(block.id, type, meta)}
                onSlash={(q) => {
                  slashBlockId = block.id;
                  slashQuery = q;
                  slashIndex = 0;
                }}
                onSlashClose={() => {
                  if (slashBlockId === block.id) slashBlockId = null;
                }}
                onSlashKey={handleSlashKey}
                onPasteMarkdown={(md) => handlePasteMarkdown(block.id, md)}
              />
            {:else if block.type === 'quote'}
              <div class="blk-quote">
                <RichTextBlock
                  bind:this={
                    () => rtRefs.get(block.id),
                    (node) => bindRt(block.id, node ?? null)
                  }
                  value={block.text}
                  placeholder="Quote text…"
                  onFocus={() => (activeBlockId = block.id)}
                  onChange={(text) => updateBlock(block.id, (b) => (b.type === 'quote' ? { ...b, text } : b))}
                  onEnter={() => insertAfter(block.id, createBlock('paragraph', { text: '' }))}
                  onBackspaceEmpty={() => turnBlockInto(block.id, 'paragraph', { text: '' })}
                  onArrowUp={() => handleFocusRelative(block.id, -1)}
                  onArrowDown={() => handleFocusRelative(block.id, 1)}
                  onTransform={(type, meta) => turnBlockInto(block.id, type, meta)}
                />
              </div>
            {:else if block.type === 'callout'}
              <div class="blk-callout">
                <div class="callout-head">
                  <Icon name="lightbulb" size={16} />
                  <input
                    type="text"
                    class="callout-label"
                    value={block.label}
                    aria-label="Callout label"
                    oninput={(e) =>
                      updateBlock(block.id, (b) =>
                        b.type === 'callout' ? { ...b, label: (e.currentTarget as HTMLInputElement).value } : b
                      )
                    }
                  />
                </div>
                <RichTextBlock
                  bind:this={
                    () => rtRefs.get(block.id),
                    (node) => bindRt(block.id, node ?? null)
                  }
                  value={block.text}
                  placeholder="Highlight an important note…"
                  onFocus={() => (activeBlockId = block.id)}
                  onChange={(text) => updateBlock(block.id, (b) => (b.type === 'callout' ? { ...b, text } : b))}
                  onEnter={() => insertAfter(block.id, createBlock('paragraph', { text: '' }))}
                  onBackspaceEmpty={() => turnBlockInto(block.id, 'paragraph', { text: '' })}
                />
              </div>
            {:else if block.type === 'bullet_list' || block.type === 'ordered_list'}
              <div class="blk-list">
                {#each block.items as item, itemIdx (`${block.id}-${itemIdx}`)}
                  <div class="list-row">
                    <span class="list-marker" class:num={block.type === 'ordered_list'}>
                      {block.type === 'ordered_list' ? `${itemIdx + 1}.` : ''}
                    </span>
                    <div
                      class="list-input-wrap"
                      onkeydowncapture={(e) => handleListItemKey(block.id, itemIdx, e)}
                    >
                      <RichTextBlock
                        bind:this={
                          () => rtRefs.get(`${block.id}__${itemIdx}`),
                          (node) => bindRt(`${block.id}__${itemIdx}`, node ?? null)
                        }
                        value={item}
                        enableTransforms={false}
                        placeholder="List item…"
                        onFocus={() => (activeBlockId = `${block.id}__${itemIdx}`)}
                        onChange={(text) =>
                          updateBlock(block.id, (b) => {
                            if (b.type !== 'bullet_list' && b.type !== 'ordered_list') return b;
                            const items = [...b.items];
                            items[itemIdx] = text;
                            return { ...b, items };
                          })
                        }
                      />
                    </div>
                  </div>
                {/each}
                <button
                  type="button"
                  class="add-inline"
                  onclick={() => {
                    const nextIdx = block.items.length;
                    updateBlock(block.id, (b) =>
                      b.type === 'bullet_list' || b.type === 'ordered_list'
                        ? { ...b, items: [...b.items, ''] }
                        : b
                    );
                    focusBlock(`${block.id}__${nextIdx}`, false);
                  }}
                >
                  <Icon name="add" size={14} /> Add item
                </button>
              </div>
            {:else if block.type === 'code'}
              <div class="blk-code">
                <div class="blk-code-head">
                  <div class="code-left">
                    <span class="code-dots" aria-hidden="true"><span></span><span></span><span></span></span>
                    <select
                      class="code-lang"
                      value={block.lang}
                      aria-label="Code language"
                      onchange={(e) => {
                        const lang = (e.currentTarget as HTMLSelectElement).value;
                        updateBlock(block.id, (b) => (b.type === 'code' ? { ...b, lang } : b));
                        codePreviewMode = { ...codePreviewMode, [block.id]: false };
                      }}
                    >
                      {#each CODE_LANG_OPTIONS as lang (lang)}
                        <option value={lang}>{lang}</option>
                      {/each}
                    </select>
                  </div>
                  <button
                    type="button"
                    class="code-toggle"
                    onclick={() => toggleCodePreview(block)}
                  >
                    {codePreviewMode[block.id] ? 'Edit code' : codePreviewLoading[block.id] ? 'Highlighting…' : 'Preview'}
                  </button>
                </div>

                {#if codePreviewMode[block.id]}
                  <div class="code-shiki-preview">
                    {#if codePreviewHtml[block.id]}
                      {@html codePreviewHtml[block.id]}
                    {:else}
                      <pre class="code-plain"><code>{block.code || '// Empty code block'}</code></pre>
                    {/if}
                  </div>
                {:else}
                  <textarea
                    class="code-ta"
                    value={block.code}
                    rows={Math.max(4, Math.min(20, block.code.split('\n').length + 1))}
                    spellcheck="false"
                    placeholder="// Write or paste code here…"
                    oninput={(e) => {
                      const code = (e.currentTarget as HTMLTextAreaElement).value;
                      updateBlock(block.id, (b) => (b.type === 'code' ? { ...b, code } : b));
                    }}
                    onkeydown={(e) => handleCodeKeydown(block.id, e)}
                  ></textarea>
                {/if}
              </div>
            {:else if block.type === 'image'}
              <div class="blk-image">
                {#if block.url}
                  <div class="img-frame">
                    <img src={block.url} alt={block.alt || 'Embedded image'} loading="lazy" />
                  </div>
                {/if}
                <div class="img-fields">
                  <input
                    type="text"
                    class="img-input mono"
                    value={block.url}
                    placeholder="/screenshots/... or https://..."
                    oninput={(e) =>
                      updateBlock(block.id, (b) =>
                        b.type === 'image' ? { ...b, url: (e.currentTarget as HTMLInputElement).value } : b
                      )
                    }
                  />
                  <input
                    type="text"
                    class="img-input"
                    value={block.alt}
                    placeholder="Alt text / caption"
                    oninput={(e) =>
                      updateBlock(block.id, (b) =>
                        b.type === 'image' ? { ...b, alt: (e.currentTarget as HTMLInputElement).value } : b
                      )
                    }
                  />
                  <label class="img-upload">
                    <Icon name="upload" size={14} />
                    <span>{imageUploading[block.id] ? 'Uploading…' : 'Upload'}</span>
                    <input type="file" accept="image/*" onchange={(e) => handleImageUpload(block.id, e)} disabled={imageUploading[block.id]} />
                  </label>
                </div>
              </div>
            {:else if block.type === 'table'}
              <div class="blk-table-wrap">
                <table class="blk-table">
                  <thead>
                    <tr>
                      {#each block.headers as header, colIdx (`${block.id}-h-${colIdx}`)}
                        <th>
                          <div class="th-cell">
                            <input
                              type="text"
                              value={header}
                              aria-label="Column {colIdx + 1} header"
                              oninput={(e) =>
                                updateBlock(block.id, (b) => {
                                  if (b.type !== 'table') return b;
                                  const headers = [...b.headers];
                                  headers[colIdx] = (e.currentTarget as HTMLInputElement).value;
                                  return { ...b, headers };
                                })
                              }
                            />
                            {#if block.headers.length > 1}
                              <button type="button" class="tbl-del" title="Remove column" onclick={() => removeTableCol(block.id, colIdx)}>×</button>
                            {/if}
                          </div>
                        </th>
                      {/each}
                    </tr>
                  </thead>
                  <tbody>
                    {#each block.rows as row, rowIdx (`${block.id}-r-${rowIdx}`)}
                      <tr>
                        {#each row as cell, colIdx (`${block.id}-c-${rowIdx}-${colIdx}`)}
                          <td>
                            <input
                              type="text"
                              value={cell}
                              aria-label="Row {rowIdx + 1} column {colIdx + 1}"
                              oninput={(e) =>
                                updateBlock(block.id, (b) => {
                                  if (b.type !== 'table') return b;
                                  const rows = b.rows.map((r, ri) =>
                                    ri === rowIdx
                                      ? r.map((cv, ci) =>
                                          ci === colIdx ? (e.currentTarget as HTMLInputElement).value : cv
                                        )
                                      : r
                                  );
                                  return { ...b, rows };
                                })
                              }
                            />
                          </td>
                        {/each}
                        {#if block.rows.length > 1}
                          <td class="tbl-row-del">
                            <button type="button" class="tbl-del" title="Remove row" onclick={() => removeTableRow(block.id, rowIdx)}>×</button>
                          </td>
                        {/if}
                      </tr>
                    {/each}
                  </tbody>
                </table>
                <div class="tbl-actions">
                  <button type="button" class="add-inline" onclick={() => addTableRow(block.id)}>
                    <Icon name="add" size={14} /> Add row
                  </button>
                  <button type="button" class="add-inline" onclick={() => addTableCol(block.id)}>
                    <Icon name="add" size={14} /> Add column
                  </button>
                </div>
              </div>
            {:else if block.type === 'divider'}
              <div class="blk-divider" role="separator"><span></span></div>
            {:else if block.type === 'raw_html'}
              <div class="blk-raw">
                <div class="raw-label mono">HTML block</div>
                <textarea
                  class="raw-block-ta"
                  value={block.html}
                  rows={2}
                  spellcheck="false"
                  oninput={(e) =>
                    updateBlock(block.id, (b) =>
                      b.type === 'raw_html' ? { ...b, html: (e.currentTarget as HTMLTextAreaElement).value } : b
                    )
                  }
                ></textarea>
              </div>
            {/if}

            <!-- Slash Menu anchored to this block -->
            {#if slashBlockId === block.id}
              <div class="popover slash-menu" role="listbox" aria-label="Insert block menu">
                <div class="pop-head">
                  <span>Insert block</span>
                  {#if slashQuery}<span class="mono">/{slashQuery}</span>{/if}
                </div>
                {#if filteredSlashOptions.length === 0}
                  <div class="pop-empty">No matching blocks</div>
                {:else}
                  {#each filteredSlashOptions as opt, i (opt.id)}
                    <button
                      type="button"
                      role="option"
                      aria-selected={i === slashIndex}
                      class="pop-item"
                      class:selected={i === slashIndex}
                      onmouseenter={() => (slashIndex = i)}
                      onclick={() => applySlashOption(opt)}
                    >
                      <span class="pop-ico"><Icon name={opt.icon} size={17} /></span>
                      <span class="pop-text">
                        <strong>{opt.label}</strong>
                        <small>{opt.desc}</small>
                      </span>
                    </button>
                  {/each}
                {/if}
              </div>
            {/if}

            <!-- Block Action / Turn-Into Menu -->
            {#if actionMenuBlockId === block.id}
              <div class="popover action-menu" role="menu" aria-label="Block actions">
                <div class="pop-head"><span>Actions</span></div>
                <button type="button" class="act-item" onclick={() => moveBlock(block.id, -1)} disabled={idx === 0}>
                  <Icon name="arrow_upward" size={16} /> Move up
                </button>
                <button type="button" class="act-item" onclick={() => moveBlock(block.id, 1)} disabled={idx === blocks.length - 1}>
                  <Icon name="arrow_downward" size={16} /> Move down
                </button>
                <button type="button" class="act-item" onclick={() => duplicateBlock(block.id)}>
                  <Icon name="content_copy" size={16} /> Duplicate
                </button>
                <button type="button" class="act-item danger" onclick={() => removeBlock(block.id)}>
                  <Icon name="delete" size={16} /> Delete
                </button>

                <div class="pop-sep"></div>
                <div class="pop-head"><span>Turn into</span></div>
                {#each BLOCK_OPTIONS.filter((o) => o.type !== 'divider' && o.type !== 'table' && o.type !== 'image') as opt (opt.id)}
                  <button type="button" class="act-item" onclick={() => turnBlockInto(block.id, opt.type, opt.overrides)}>
                    <Icon name={opt.icon} size={16} /> {opt.label}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        </div>
      {/each}

      <!-- Bottom Click-to-Add Target -->
      <button type="button" class="canvas-append" onclick={appendParagraphAndFocus}>
        <Icon name="add" size={15} />
        <span>Click to add a block</span>
      </button>
    </div>
  {/if}
</div>

<style>
  .block-editor {
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 100%;
  }

  .be-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--nt-border);
  }
  .tb-left, .tb-right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .tb-add {
    display: inline-flex; align-items: center; gap: 6px;
    height: 28px; padding: 0 9px; border: 1px solid var(--nt-border); border-radius: 6px;
    background: transparent; color: var(--nt-subtle);
    font: 500 12.5px/1 var(--font-body); cursor: pointer;
  }
  .tb-add:hover { background: var(--nt-hover); color: var(--on-surface); }
  .tb-add kbd {
    font: 600 11px/1 var(--font-mono); padding: 2px 5px; border-radius: 4px;
    background: var(--nt-hover); color: var(--nt-subtle);
  }
  .tb-fmt { display: inline-flex; align-items: center; gap: 2px; }
  .fmt-btn {
    min-width: 28px; height: 28px; padding: 0 6px; border: 0; border-radius: 5px;
    background: transparent; color: var(--nt-subtle);
    display: inline-grid; place-items: center; cursor: pointer;
    font: 500 13px/1 var(--font-body);
  }
  .fmt-btn.mono { font-family: var(--font-mono); font-size: 12px; }
  .fmt-btn:hover { background: var(--nt-hover); color: var(--on-surface); }

  .raw-hint, .blk-count { font: 400 12px/1 var(--font-mono); color: var(--nt-subtle); }
  .mono { font-family: var(--font-mono); }

  .mode-pills {
    display: inline-flex; padding: 2px; border-radius: 7px;
    background: var(--nt-hover); border: 1px solid var(--nt-border);
  }
  .m-pill {
    height: 24px; padding: 0 9px; border: 0; border-radius: 5px;
    background: transparent; color: var(--nt-subtle);
    font: 500 12px/1 var(--font-body); cursor: pointer;
  }
  .m-pill.active {
    background: var(--surface); color: var(--on-surface); font-weight: 600;
    box-shadow: 0 1px 2px color-mix(in srgb, var(--shadow) 14%, transparent);
  }

  .raw-textarea {
    width: 100%; border: 1px solid var(--nt-border); border-radius: 10px;
    background: var(--sc-low); color: var(--on-surface);
    font: 400 14px/1.65 var(--font-mono); padding: 14px 16px;
    resize: vertical; outline: none; min-height: 360px;
  }

  /* Block Canvas */
  .be-canvas {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 320px;
    padding-left: 0;
  }

  .blk-row {
    position: relative;
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr);
    align-items: start;
    gap: 4px;
    padding: 3px 0;
    border-radius: 8px;
    transition: opacity .15s;
  }
  .blk-row.dragging { opacity: .4; }
  .blk-row.drop-before::before {
    content: '';
    position: absolute;
    left: 44px;
    right: 0;
    top: -3px;
    height: 2px;
    background: var(--primary);
    border-radius: 2px;
  }

  .blk-gutter {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 1px;
    padding-top: 2px;
    opacity: 0;
    transition: opacity .12s;
  }
  .blk-row:hover .blk-gutter,
  .blk-row:focus-within .blk-gutter { opacity: 1; }

  .g-btn {
    width: 21px; height: 24px; border: 0; border-radius: 4px;
    background: transparent; color: var(--nt-subtle);
    display: grid; place-items: center; padding: 0; cursor: pointer;
  }
  .g-btn:hover { background: var(--nt-hover); color: var(--on-surface); }
  .g-btn.drag { cursor: grab; }
  .g-btn.drag:active { cursor: grabbing; }

  .blk-body { position: relative; min-width: 0; }

  /* Block Typography */
  .blk-body :global(.blk-p) {
    font: 400 16px/1.7 var(--font-body);
    color: var(--on-surface);
    padding: 2px 0;
  }
  .blk-body :global(.blk-h1) {
    font: 800 clamp(1.6rem, 3vw, 2rem)/1.2 var(--font-display);
    letter-spacing: -.025em;
    color: var(--on-surface);
    padding: 8px 0 4px;
  }
  .blk-body :global(.blk-h2) {
    font: 750 1.45rem/1.25 var(--font-display);
    letter-spacing: -.015em;
    color: var(--on-surface);
    padding: 12px 0 2px;
  }
  .blk-body :global(.blk-h3) {
    font: 650 13px/1.3 var(--font-mono);
    letter-spacing: .04em;
    text-transform: uppercase;
    color: var(--secondary);
    padding: 8px 0 2px;
  }

  .blk-quote {
    margin: 4px 0;
    padding: 4px 0 4px 18px;
    border-left: 4px solid var(--primary);
    font: 500 18px/1.45 var(--font-display);
    color: var(--on-surface);
  }

  .blk-callout {
    margin: 6px 0;
    padding: 14px 16px;
    border-radius: 10px;
    background: var(--sc-low);
    border: 1px solid var(--nt-border);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .callout-head {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--primary);
  }
  .callout-label {
    border: 0;
    background: transparent;
    color: var(--primary);
    font: 700 12px/1 var(--font-mono);
    text-transform: uppercase;
    letter-spacing: .05em;
    outline: none;
    width: auto;
    min-width: 8ch;
  }

  /* Lists */
  .blk-list { display: flex; flex-direction: column; gap: 6px; padding: 2px 0; }
  .list-row { display: grid; grid-template-columns: 22px minmax(0, 1fr); align-items: start; gap: 6px; }
  .list-marker {
    width: 8px; height: 8px; margin-top: 10px; margin-left: 6px;
    background: var(--grad-strong); border-radius: 2px; transform: rotate(45deg);
  }
  .list-marker.num {
    width: auto; height: auto; margin: 3px 0 0; background: none; transform: none;
    font: 600 13.5px/1.5 var(--font-mono); color: var(--primary); text-align: right;
  }
  .list-input-wrap { min-width: 0; font: 400 16px/1.65 var(--font-body); }
  .add-inline {
    display: inline-flex; align-items: center; gap: 4px; width: fit-content;
    border: 0; background: transparent; color: var(--nt-subtle);
    font: 500 12px/1 var(--font-body); padding: 4px 6px; border-radius: 5px; cursor: pointer;
  }
  .add-inline:hover { background: var(--nt-hover); color: var(--on-surface); }

  /* Code Block */
  .blk-code {
    margin: 6px 0;
    border-radius: 12px;
    overflow: hidden;
    background: #1a1b26;
    border: 1px solid rgba(169, 177, 214, 0.16);
  }
  .blk-code-head {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 8px 12px; background: #16161e; border-bottom: 1px solid rgba(169, 177, 214, 0.1);
  }
  .code-left { display: inline-flex; align-items: center; gap: 10px; }
  .code-dots { display: inline-flex; gap: 5px; }
  .code-dots span { width: 8px; height: 8px; border-radius: 50%; }
  .code-dots span:nth-child(1) { background: #f7768e; opacity: .75; }
  .code-dots span:nth-child(2) { background: #e0af68; opacity: .75; }
  .code-dots span:nth-child(3) { background: #9ece6a; opacity: .75; }
  .code-lang {
    border: 1px solid rgba(169, 177, 214, 0.18);
    border-radius: 5px;
    background: rgba(169, 177, 214, 0.06);
    color: #c0caf5;
    font: 600 11.5px/1 var(--font-mono);
    padding: 4px 8px;
    cursor: pointer;
  }
  .code-lang option { background: #1a1b26; color: #c0caf5; }
  .code-toggle {
    border: 1px solid rgba(169, 177, 214, 0.18);
    background: rgba(169, 177, 214, 0.06);
    color: #a9b1d6;
    border-radius: 6px;
    padding: 4px 10px;
    font: 550 11.5px/1 var(--font-mono);
    cursor: pointer;
  }
  .code-toggle:hover { background: rgba(169, 177, 214, 0.16); color: #c0caf5; }
  .code-ta {
    width: 100%; border: 0; background: transparent; color: #c0caf5;
    font: 400 13.5px/1.65 var(--font-mono); padding: 14px 16px;
    resize: vertical; outline: none; tab-size: 2;
  }
  .code-shiki-preview :global(.shiki),
  .code-plain {
    background: transparent !important;
    margin: 0; padding: 14px 16px; overflow-x: auto;
    font: 400 13.5px/1.65 var(--font-mono); tab-size: 2; color: #c0caf5;
  }
  .code-shiki-preview :global(code) { display: block; white-space: pre; font: inherit; background: none !important; padding: 0; }

  /* Image Block */
  .blk-image {
    margin: 6px 0; padding: 12px; border-radius: 10px;
    border: 1px solid var(--nt-border); background: var(--sc-low);
    display: flex; flex-direction: column; gap: 10px;
  }
  .img-frame { border-radius: 8px; overflow: hidden; max-height: 360px; background: var(--sc); }
  .img-frame img { width: 100%; height: auto; display: block; object-fit: cover; }
  .img-fields { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .img-input {
    flex: 1 1 180px; border: 1px solid var(--nt-border); border-radius: 6px;
    background: var(--surface); color: var(--on-surface);
    padding: 6px 10px; font: 400 13px/1.4 var(--font-body); outline: none;
  }
  .img-upload {
    position: relative; overflow: hidden; display: inline-flex; align-items: center; gap: 5px;
    height: 32px; padding: 0 11px; border-radius: 6px; border: 1px solid var(--nt-border);
    background: var(--surface); color: var(--on-surface); font: 550 12.5px/1 var(--font-body); cursor: pointer;
  }
  .img-upload input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }

  /* Table Block */
  .blk-table-wrap { margin: 6px 0; overflow-x: auto; border: 1px solid var(--nt-border); border-radius: 10px; padding: 8px; background: var(--sc-low); }
  .blk-table { width: 100%; border-collapse: collapse; }
  .blk-table th, .blk-table td { border: 1px solid var(--nt-border); padding: 4px 6px; }
  .th-cell { display: flex; align-items: center; gap: 4px; }
  .blk-table input {
    width: 100%; border: 0; background: transparent; color: var(--on-surface);
    font: 400 13.5px/1.4 var(--font-body); outline: none; padding: 3px 4px;
  }
  .blk-table th input { font-weight: 650; font-family: var(--font-mono); font-size: 12.5px; }
  .tbl-row-del { width: 28px; text-align: center; border: 0 !important; }
  .tbl-del { border: 0; background: transparent; color: var(--nt-subtle); cursor: pointer; font-size: 15px; line-height: 1; padding: 0 4px; }
  .tbl-del:hover { color: #e11d48; }
  .tbl-actions { display: flex; gap: 8px; margin-top: 6px; }

  /* Divider & Raw HTML */
  .blk-divider { padding: 14px 0; }
  .blk-divider span { display: block; height: 1px; background: var(--nt-border); }
  .blk-raw { margin: 4px 0; padding: 10px; border-radius: 8px; background: var(--sc-low); border: 1px dashed var(--nt-border); }
  .raw-label { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: var(--nt-subtle); margin-bottom: 6px; }
  .raw-block-ta {
    width: 100%; border: 0; background: transparent; color: var(--on-surface);
    font: 400 12.5px/1.5 var(--font-mono); resize: vertical; outline: none;
  }

  /* Popovers (Slash & Block Actions) */
  .popover {
    position: absolute; top: calc(100% + 4px); left: 0; z-index: 40;
    width: min(290px, 100%); max-height: 330px; overflow-y: auto;
    background: var(--surface); border: 1px solid var(--nt-border); border-radius: 10px;
    box-shadow: 0 12px 32px color-mix(in srgb, var(--shadow) 24%, transparent);
    padding: 6px; display: flex; flex-direction: column; gap: 2px;
  }
  .pop-head {
    display: flex; justify-content: space-between; padding: 4px 8px 6px;
    font: 600 11px/1 var(--font-mono); text-transform: uppercase; letter-spacing: .05em;
    color: var(--nt-subtle);
  }
  .pop-empty { padding: 12px; text-align: center; font-size: 13px; color: var(--nt-subtle); }
  .pop-sep { height: 1px; background: var(--nt-border); margin: 4px 0; }
  .pop-item {
    display: flex; align-items: center; gap: 10px; width: 100%;
    padding: 6px 8px; border: 0; border-radius: 6px;
    background: transparent; color: var(--on-surface); text-align: left; cursor: pointer;
  }
  .pop-item.selected, .pop-item:hover { background: var(--nt-hover); }
  .pop-ico {
    width: 32px; height: 32px; border-radius: 6px; flex-shrink: 0;
    border: 1px solid var(--nt-border); background: var(--sc-low);
    display: grid; place-items: center; color: var(--on-surface-v);
  }
  .pop-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .pop-text strong { font-size: 13px; font-weight: 600; line-height: 1.2; }
  .pop-text small { font-size: 11.5px; color: var(--nt-subtle); line-height: 1.2; }

  .act-item {
    display: flex; align-items: center; gap: 8px; width: 100%;
    padding: 6px 8px; border: 0; border-radius: 6px;
    background: transparent; color: var(--on-surface); font: 500 13px/1 var(--font-body);
    cursor: pointer; text-align: left;
  }
  .act-item:hover:not(:disabled) { background: var(--nt-hover); }
  .act-item:disabled { opacity: .4; cursor: default; }
  .act-item.danger:hover {
    background: color-mix(in srgb, #e11d48 14%, transparent);
    color: #e11d48;
  }

  .canvas-append {
    display: inline-flex; align-items: center; gap: 6px;
    margin-left: 48px; margin-top: 8px; padding: 10px 8px; border: 0; border-radius: 8px;
    background: transparent; color: var(--nt-subtle); font: 500 13px/1 var(--font-body);
    cursor: pointer; width: fit-content; opacity: .7; transition: opacity .15s, background-color .15s;
  }
  .canvas-append:hover { opacity: 1; background: var(--nt-hover); color: var(--on-surface); }

  @media (max-width: 640px) {
    .blk-row { grid-template-columns: 28px minmax(0, 1fr); }
    .blk-gutter { flex-direction: column; opacity: .6; }
    .canvas-append { margin-left: 32px; }
  }
</style>
