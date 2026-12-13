<script lang="ts">
  import { Icon, Prose } from '$lib/v2';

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
    { id: 'h2', label: 'Heading 2', desc: 'Large section heading', icon: 'format_h2', keywords: ['h2', 'heading', 'title', 'section'], snippet: '## ' },
    { id: 'h3', label: 'Heading 3', desc: 'Smaller sub-section heading', icon: 'format_h3', keywords: ['h3', 'subheading', 'heading'], snippet: '### ' },
    { id: 'list', label: 'Bulleted list', desc: 'Create a simple bulleted list', icon: 'format_list_bulleted', keywords: ['list', 'bullet', 'ul'], snippet: '- ' },
    { id: 'quote', label: 'Quote', desc: 'Capture a pull quote', icon: 'format_quote', keywords: ['quote', 'blockquote'], snippet: '> ' },
    { id: 'callout', label: 'Callout', desc: 'Highlight an important note', icon: 'lightbulb', keywords: ['callout', 'note', 'tip', 'info'], snippet: '> **Note:** ' },
    { id: 'code', label: 'Code block', desc: 'Syntax-highlighted code snippet', icon: 'code_blocks', keywords: ['code', 'snippet', 'pre', 'block'], snippet: '```ts\n\n```', cursorOffset: 6 },
    { id: 'divider', label: 'Divider', desc: 'Visually divide blocks', icon: 'horizontal_rule', keywords: ['divider', 'hr', 'line', 'separator'], snippet: '---\n\n' },
    { id: 'table', label: 'Table', desc: 'Add a simple 2-column table', icon: 'table_chart', keywords: ['table', 'grid', 'columns'], snippet: '| Column 1 | Column 2 |\n| --- | --- |\n| Cell 1 | Cell 2 |\n' },
    { id: 'image', label: 'Image', desc: 'Embed an image by URL or path', icon: 'image', keywords: ['image', 'img', 'photo', 'picture'], snippet: '![Alt text](/path/to/image.png)', cursorOffset: 2 }
  ];

  type Props = {
    name: string;
    value: string;
    view?: 'write' | 'preview';
    required?: boolean;
    rows?: number;
    placeholder?: string;
    label?: string;
  };

  let {
    name,
    value = $bindable(''),
    view = 'write',
    required = false,
    rows = 16,
    placeholder = "Type '/' for commands, or start writing…",
    label = 'Page content'
  }: Props = $props();

  let textareaEl = $state<HTMLTextAreaElement | null>(null);
  let slashOpen = $state(false);
  let slashStart = $state(-1);
  let slashQuery = $state('');
  let slashIndex = $state(0);

  const filteredCommands = $derived(
    slashQuery.trim()
      ? SLASH_COMMANDS.filter((cmd) => {
          const q = slashQuery.trim().toLowerCase();
          return cmd.label.toLowerCase().includes(q) || cmd.keywords.some((k) => k.includes(q));
        })
      : SLASH_COMMANDS
  );

  function wrapSelection(before: string, after = '', fallback = 'text') {
    const el = textareaEl;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || fallback;
    value = value.slice(0, start) + before + selected + after + value.slice(end);
    slashOpen = false;
    queueMicrotask(() => {
      el.focus();
      const cursorStart = start + before.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  }

  function handleInput() {
    const el = textareaEl;
    if (!el) return;
    const pos = el.selectionStart;
    const lineStart = value.lastIndexOf('\n', pos - 1) + 1;
    const linePrefix = value.slice(lineStart, pos);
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

  function applyCommand(cmd: SlashCommand) {
    const el = textareaEl;
    if (!el) return;
    const pos = el.selectionStart;
    const replaceFrom = slashOpen && slashStart >= 0 ? slashStart : pos;
    const before = value.slice(0, replaceFrom);
    const after = value.slice(pos);
    const needsNewline = before.length > 0 && !before.endsWith('\n') && !slashOpen;
    const prefix = needsNewline ? '\n' : '';
    value = before + prefix + cmd.snippet + after;

    const nextCursor = replaceFrom + prefix.length + (cmd.cursorOffset ?? cmd.snippet.length);
    slashOpen = false;
    slashQuery = '';
    slashStart = -1;

    queueMicrotask(() => {
      el.focus();
      el.setSelectionRange(nextCursor, nextCursor);
    });
  }

  function handleKeydown(e: KeyboardEvent) {
    if (!slashOpen || filteredCommands.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      slashIndex = (slashIndex + 1) % filteredCommands.length;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      slashIndex = (slashIndex - 1 + filteredCommands.length) % filteredCommands.length;
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      applyCommand(filteredCommands[slashIndex] ?? filteredCommands[0]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      slashOpen = false;
    }
  }

  function toggleSlashMenu() {
    slashOpen = !slashOpen;
    slashQuery = '';
    slashStart = -1;
    slashIndex = 0;
    queueMicrotask(() => textareaEl?.focus());
  }
</script>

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
              onclick={() => applyCommand(cmd)}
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

  <div class="body-wrap">
    <label class="visually-hidden" for="notion-body-{name}">{label}</label>
    <textarea
      bind:this={textareaEl}
      id="notion-body-{name}"
      {name}
      {required}
      class="body-input"
      bind:value
      oninput={handleInput}
      onkeydown={handleKeydown}
      {rows}
      {placeholder}
    ></textarea>
  </div>
{:else}
  <input type="hidden" {name} {value} />
  <div class="preview-canvas">
    {#if value.trim()}
      <Prose content={value} />
    {:else}
      <p class="preview-empty">Nothing written yet. Switch back to Edit to start writing.</p>
    {/if}
  </div>
{/if}

<style>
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
    display: inline-grid; place-items: center; cursor: pointer;
    font: 500 13px/1 var(--font-body);
  }
  .fmt-ico.mono { font-family: var(--font-mono); font-size: 12px; }
  .fmt-ico:hover { background: var(--nt-hover); color: var(--on-surface); }

  .slash-menu {
    position: absolute; top: 36px; left: 0; z-index: 30;
    width: min(300px, 100%); max-height: 320px; overflow-y: auto;
    background: var(--surface); border: 1px solid var(--nt-border); border-radius: 10px;
    box-shadow: 0 12px 32px color-mix(in srgb, var(--shadow) 24%, transparent);
    padding: 6px; display: flex; flex-direction: column; gap: 2px;
  }
  .slash-head {
    display: flex; justify-content: space-between; padding: 4px 8px 6px;
    font: 600 11px/1 var(--font-mono); text-transform: uppercase; letter-spacing: .05em;
    color: var(--nt-subtle);
  }
  .slash-empty { padding: 12px; text-align: center; font-size: 13px; color: var(--nt-subtle); }
  .slash-item {
    display: flex; align-items: center; gap: 10px; width: 100%;
    padding: 6px 8px; border: 0; border-radius: 6px;
    background: transparent; color: var(--on-surface); text-align: left; cursor: pointer;
  }
  .slash-item.selected, .slash-item:hover { background: var(--nt-hover); }
  .slash-ico {
    width: 34px; height: 34px; border-radius: 6px; flex-shrink: 0;
    border: 1px solid var(--nt-border); background: var(--sc-low);
    display: grid; place-items: center; color: var(--on-surface-v);
  }
  .slash-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .slash-text strong { font-size: 13.5px; font-weight: 600; line-height: 1.2; }
  .slash-text small { font-size: 12px; color: var(--nt-subtle); line-height: 1.2; }

  .body-wrap { width: 100%; }
  .body-input {
    width: 100%; border: 0; background: transparent; color: var(--on-surface);
    font: 400 16px/1.75 var(--font-body); resize: vertical; outline: none;
    padding: 4px 2px; min-height: 360px;
  }
  .body-input::placeholder { color: color-mix(in srgb, var(--on-surface) 28%, transparent); }

  .preview-canvas { min-height: 280px; padding-top: 4px; }
  .preview-empty { color: var(--nt-subtle); font-style: italic; }

  .visually-hidden {
    position: absolute; clip-path: inset(50%); overflow: hidden;
    width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; white-space: nowrap;
  }
</style>
