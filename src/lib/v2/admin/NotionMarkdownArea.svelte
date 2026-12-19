<script lang="ts">
  import { Prose } from '$lib/v2';
  import NotionBlockEditor from './NotionBlockEditor.svelte';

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
    rows: _rows = 16,
    placeholder = "Type '/' for blocks, or start writing…",
    label = 'Page content'
  }: Props = $props();

  let highlightedContent = $state('');
  let lastRequestedMd = '';
  let highlighting = $state(false);

  $effect(() => {
    if (view !== 'preview') return;
    const md = value;
    if (!md.trim()) {
      highlightedContent = '';
      lastRequestedMd = '';
      return;
    }
    if (md === lastRequestedMd && highlightedContent) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      highlighting = true;
      lastRequestedMd = md;
      try {
        const res = await fetch('/api/admin/highlight', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ markdown: md }),
          signal: controller.signal
        });
        if (res.ok) {
          const data = (await res.json()) as { content?: string };
          if (typeof data.content === 'string') {
            highlightedContent = data.content;
          }
        }
      } catch {
        // Keep raw markdown preview fallback on abort/error
      } finally {
        if (!controller.signal.aborted) {
          highlighting = false;
        }
      }
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  });

  const previewHtml = $derived(
    highlightedContent && lastRequestedMd === value ? highlightedContent : value
  );
  // Keep unused optional prop typed cleanly for callers passing `rows`
  $effect(() => {
    void _rows;
  });
</script>

{#if view === 'write'}
  <input type="hidden" {name} {value} {required} />
  <NotionBlockEditor bind:value {placeholder} {label} />
{:else}
  <input type="hidden" {name} {value} {required} />
  <div class="preview-canvas">
    {#if highlighting && !highlightedContent}
      <p class="preview-status">Highlighting code blocks…</p>
    {/if}
    {#if value.trim()}
      <Prose content={previewHtml} />
    {:else}
      <p class="preview-empty">Nothing written yet. Switch back to Edit to start writing.</p>
    {/if}
  </div>
{/if}

<style>
  .preview-canvas { min-height: 280px; padding-top: 4px; }
  .preview-status {
    font: 500 12px/1 var(--font-mono);
    color: var(--nt-subtle);
    margin-bottom: 12px;
  }
  .preview-empty { color: var(--nt-subtle); font-style: italic; }
</style>
