<script lang="ts">
  import { domNodeToInlineMarkdown, inlineMarkdownToHtml, type EditorBlockType } from './blocks';

  export type InlineFormat = 'bold' | 'italic' | 'code' | 'link';

  type Props = {
    value: string;
    placeholder?: string;
    class?: string;
    enableTransforms?: boolean;
    onChange: (next: string) => void;
    onEnter?: () => void;
    onBackspaceEmpty?: () => void;
    onArrowUp?: () => void;
    onArrowDown?: () => void;
    onTransform?: (type: EditorBlockType, meta?: Record<string, unknown>) => void;
    onSlash?: (query: string) => void;
    onSlashClose?: () => void;
    onSlashKey?: (key: 'ArrowDown' | 'ArrowUp' | 'Enter' | 'Tab' | 'Escape') => boolean;
    onPasteMarkdown?: (text: string) => void;
    onFocus?: () => void;
  };

  let {
    value,
    placeholder = 'Type something, or "/" for blocks…',
    class: cls = '',
    enableTransforms = true,
    onChange,
    onEnter,
    onBackspaceEmpty,
    onArrowUp,
    onArrowDown,
    onTransform,
    onSlash,
    onSlashClose,
    onSlashKey,
    onPasteMarkdown,
    onFocus
  }: Props = $props();

  let el = $state<HTMLDivElement | null>(null);
  let lastSynced = '';

  $effect(() => {
    if (!el) return;
    if (value !== lastSynced) {
      el.innerHTML = inlineMarkdownToHtml(value);
      lastSynced = value;
    }
  });

  export function focus(atEnd = true) {
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(!atEnd);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  export function applyFormat(format: InlineFormat) {
    if (!el) return;
    if (document.activeElement !== el) {
      el.focus();
    }
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    if (format === 'bold') {
      document.execCommand('bold', false);
    } else if (format === 'italic') {
      document.execCommand('italic', false);
    } else if (format === 'code') {
      const range = sel.getRangeAt(0);
      const selected = range.toString();
      const parentCode =
        range.startContainer.parentElement?.closest('code') ?? null;
      if (parentCode && el.contains(parentCode)) {
        const textNode = document.createTextNode(parentCode.textContent ?? '');
        parentCode.replaceWith(textNode);
      } else {
        const code = document.createElement('code');
        code.textContent = selected || 'code';
        range.deleteContents();
        range.insertNode(code);
        const after = document.createRange();
        after.setStartAfter(code);
        after.collapse(true);
        sel.removeAllRanges();
        sel.addRange(after);
      }
    } else if (format === 'link') {
      const range = sel.getRangeAt(0);
      const selected = range.toString();
      const url = window.prompt('Enter link URL (https:// or /path):', 'https://');
      if (!url || !url.trim()) return;
      const safe = url.trim();
      const anchor = document.createElement('a');
      anchor.href = safe;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.textContent = selected || safe;
      range.deleteContents();
      range.insertNode(anchor);
      const after = document.createRange();
      after.setStartAfter(anchor);
      after.collapse(true);
      sel.removeAllRanges();
      sel.addRange(after);
    }

    syncFromDom();
  }

  function syncFromDom() {
    if (!el) return;
    const next = domNodeToInlineMarkdown(el);
    lastSynced = next;
    onChange(next);
  }

  function getTextBeforeCaret(): string {
    if (!el) return '';
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return '';
    const range = sel.getRangeAt(0).cloneRange();
    range.selectNodeContents(el);
    range.setEnd(sel.getRangeAt(0).startContainer, sel.getRangeAt(0).startOffset);
    return range.toString();
  }

  function handleInput() {
    if (!el) return;
    const rawText = (el.textContent ?? '').replace(/\u00a0/g, ' ');

    if (enableTransforms && onTransform) {
      if (rawText === '# ') {
        el.innerHTML = '';
        lastSynced = '';
        onTransform('heading', { level: 1, text: '' });
        return;
      }
      if (rawText === '## ') {
        el.innerHTML = '';
        lastSynced = '';
        onTransform('heading', { level: 2, text: '' });
        return;
      }
      if (rawText === '### ') {
        el.innerHTML = '';
        lastSynced = '';
        onTransform('heading', { level: 3, text: '' });
        return;
      }
      if (rawText === '- ' || rawText === '* ') {
        el.innerHTML = '';
        lastSynced = '';
        onTransform('bullet_list', { items: [''] });
        return;
      }
      if (rawText === '1. ') {
        el.innerHTML = '';
        lastSynced = '';
        onTransform('ordered_list', { items: [''] });
        return;
      }
      if (rawText === '> ') {
        el.innerHTML = '';
        lastSynced = '';
        onTransform('quote', { text: '' });
        return;
      }
      if (rawText === '---') {
        el.innerHTML = '';
        lastSynced = '';
        onTransform('divider');
        return;
      }
      const codeMatch = rawText.match(/^```([a-z0-9_+#-]*)\s$/i);
      if (codeMatch) {
        el.innerHTML = '';
        lastSynced = '';
        onTransform('code', { lang: codeMatch[1] || 'typescript', code: '' });
        return;
      }
    }

    syncFromDom();

    if (onSlash) {
      const before = getTextBeforeCaret();
      const slashMatch = before.match(/^\/([a-z0-9]*)$/i);
      if (slashMatch) {
        onSlash(slashMatch[1]);
      } else {
        onSlashClose?.();
      }
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.isComposing) return;

    if (
      onSlashKey &&
      (e.key === 'ArrowDown' ||
        e.key === 'ArrowUp' ||
        e.key === 'Enter' ||
        e.key === 'Tab' ||
        e.key === 'Escape')
    ) {
      if (onSlashKey(e.key)) {
        e.preventDefault();
        return;
      }
    }

    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      applyFormat('bold');
      return;
    }
    if (mod && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      applyFormat('italic');
      return;
    }
    if (mod && e.key.toLowerCase() === 'e') {
      e.preventDefault();
      applyFormat('code');
      return;
    }

    if (e.key === 'Enter' && !e.shiftKey && onEnter) {
      e.preventDefault();
      syncFromDom();
      onEnter();
      return;
    }

    if (e.key === 'Backspace' && onBackspaceEmpty) {
      const text = (el?.textContent ?? '').trim();
      if (!text) {
        e.preventDefault();
        onBackspaceEmpty();
        return;
      }
    }

    if (e.key === 'ArrowUp' && onArrowUp && !getTextBeforeCaret().includes('\n')) {
      const sel = window.getSelection();
      if (sel && sel.isCollapsed && getTextBeforeCaret().length === 0) {
        e.preventDefault();
        onArrowUp();
        return;
      }
    }

    if (e.key === 'ArrowDown' && onArrowDown && el) {
      const fullLen = (el.textContent ?? '').length;
      const beforeLen = getTextBeforeCaret().length;
      if (beforeLen >= fullLen) {
        e.preventDefault();
        onArrowDown();
      }
    }
  }

  function handlePaste(e: ClipboardEvent) {
    const plain = e.clipboardData?.getData('text/plain') ?? '';
    if (!plain) return;
    if (onPasteMarkdown && (plain.includes('\n\n') || /^(#{1,3} |```|- |\d+\. |> |\||---)/m.test(plain))) {
      e.preventDefault();
      onPasteMarkdown(plain);
      return;
    }
    e.preventDefault();
    document.execCommand('insertText', false, plain);
    syncFromDom();
  }
</script>

<div
  bind:this={el}
  contenteditable="true"
  role="textbox"
  tabindex="0"
  aria-multiline="true"
  aria-placeholder={placeholder}
  data-placeholder={placeholder}
  class="rt-block {cls}"
  oninput={handleInput}
  onkeydown={handleKeydown}
  onpaste={handlePaste}
  onfocus={() => onFocus?.()}
  onblur={syncFromDom}
></div>

<style>
  .rt-block {
    outline: none;
    white-space: pre-wrap;
    word-break: break-word;
    min-height: 1.5em;
    width: 100%;
  }
  .rt-block:empty::before {
    content: attr(data-placeholder);
    color: color-mix(in srgb, var(--on-surface) 28%, transparent);
    pointer-events: none;
  }
  .rt-block :global(strong) { font-weight: 680; color: var(--on-surface); }
  .rt-block :global(em) { font-style: italic; }
  .rt-block :global(code) {
    font: 500 .88em/1 var(--font-mono);
    background: var(--sc-high);
    padding: 2px 6px;
    border-radius: 5px;
    color: var(--on-surface);
  }
  .rt-block :global(a) {
    color: var(--primary);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
