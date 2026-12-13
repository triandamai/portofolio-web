<script lang="ts">
  import { tick } from 'svelte';
  import { Button, Icon, LoadingIndicator, Shape } from '$lib/v2';
  import type { AiContextData, ChatMessage } from './types';
  import BlockRenderer from './blocks/BlockRenderer.svelte';
  import AiComposer from './AiComposer.svelte';

  type Props = {
    messages: ChatMessage[];
    isGenerating: boolean;
    context: AiContextData;
    onSend: (prompt: string) => void;
    onReset: () => void;
    onExit: () => void;
    onNavigate: () => void;
  };
  let { messages, isGenerating, context, onSend, onReset, onExit, onNavigate }: Props = $props();

  let scrollEl = $state<HTMLDivElement | null>(null);
  let composerRef = $state<AiComposer | null>(null);
  let positionedInitially = false;

  // Lock background page scroll while chat overlay is active (prevents iOS Safari rubber-band overlap)
  $effect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  });

  // On mount / resume, snap directly to the bottom synchronously before paint so the
  // user immediately sees the latest messages instead of starting at the top and scrolling down.
  $effect(() => {
    const el = scrollEl;
    const count = messages.length;
    const lastStatus = messages[count - 1]?.status;
    if (!el || count === 0) return;
    void lastStatus;

    if (!positionedInitially) {
      el.scrollTop = el.scrollHeight;
      positionedInitially = true;
      return;
    }

    tick().then(() => {
      if (scrollEl) {
        scrollEl.scrollTo({ top: scrollEl.scrollHeight, behavior: 'smooth' });
      }
    });
  });

  /**
   * Splits simple **bold** spans safely into text/strong segments without {@html}.
   */
  function parseInline(text: string): { text: string; bold: boolean }[] {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts
      .filter(Boolean)
      .map((part) =>
        part.startsWith('**') && part.endsWith('**')
          ? { text: part.slice(2, -2), bold: true }
          : { text: part, bold: false }
      );
  }
</script>

<div class="chat-screen" role="region" aria-label="AI portfolio assistant">
  <header class="chat-header">
    <div class="brand">
      <Shape name="cookie9" size="30px" color="var(--grad)" motion="spin" speed={20}>
        <span class="brand-ico"><Icon name="auto_awesome" fill /></span>
      </Shape>
      <div class="brand-text">
        <span class="title"><b>trian</b>.ai</span>
      </div>
    </div>

    <div class="header-actions">
      <Button variant="tonal" size="sm" icon="home" onclick={onReset} disabled={isGenerating}>
        Landing
      </Button>
      <Button variant="outlined" size="sm" icon="close" onclick={onExit}>
        Exit AI
      </Button>
    </div>
  </header>

  <div class="thread" bind:this={scrollEl} role="log" aria-live="polite" aria-relevant="additions text">
    <div class="thread-inner">
      {#each messages as msg (msg.id)}
        {#if msg.role === 'user'}
          <div class="turn user">
            <div class="user-bubble">{msg.text}</div>
          </div>
        {:else}
          <div class="turn assistant">
            <div class="assistant-head">
              <span class="ai-dot"><Icon name="auto_awesome" fill /></span>
              <span class="ai-name">trian.ai</span>
              {#if msg.status === 'thinking'}
                <span class="thinking-label">{msg.thinkingLabel ?? 'Thinking…'}</span>
              {/if}
            </div>

            {#if msg.status === 'thinking'}
              <div class="thinking-card">
                <LoadingIndicator label={msg.thinkingLabel ?? 'Thinking'} />
                <span>{msg.thinkingLabel ?? 'Thinking…'}</span>
              </div>
            {:else}
              {#if msg.text}
                <p class="prose" class:error={msg.status === 'error'}>
                  {#each parseInline(msg.text) as seg, i (i)}
                    {#if seg.bold}<strong>{seg.text}</strong>{:else}{seg.text}{/if}
                  {/each}
                </p>
              {/if}

              {#if msg.blocks?.length}
                <div class="blocks">
                  {#each msg.blocks as block, idx (idx)}
                    <BlockRenderer
                      {block}
                      {context}
                      {onNavigate}
                      {onSend}
                      disabled={isGenerating}
                    />
                  {/each}
                </div>
              {/if}

              {#if msg.suggestions?.length}
                <div class="followups" role="group" aria-label="Follow-up questions">
                  {#each msg.suggestions as s (s)}
                    <button
                      type="button"
                      class="followup"
                      disabled={isGenerating}
                      onclick={() => onSend(s)}
                    >
                      <Icon name="subdirectory_arrow_right" />
                      <span>{s}</span>
                    </button>
                  {/each}
                </div>
              {/if}
            {/if}
          </div>
        {/if}
      {/each}
    </div>

    <div class="sticky-composer">
      <AiComposer
        bind:this={composerRef}
        disabled={isGenerating}
        placeholder="Ask anything"
        onSubmit={onSend}
      />
    </div>
  </div>
</div>

<style>
  .chat-screen {
    position: fixed;
    inset: 0;
    width: 100%;
    max-width: 100%;
    height: 100dvh;
    max-height: 100dvh;
    z-index: 70;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--surface);
    color: var(--on-surface);
    opacity: 1;
    translate: 0 0;
    transition: opacity .3s ease-out, translate .35s var(--spring-fast);
  }
  @starting-style {
    .chat-screen {
      opacity: 0;
      translate: 0 18px;
    }
  }

  .chat-header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: calc(12px + env(safe-area-inset-top, 0px)) clamp(12px, 3vw, 32px) 12px;
    border-bottom: 1px solid var(--outline-v);
    background: color-mix(in srgb, var(--surface) 90%, transparent);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .brand-ico {
    display: grid;
    place-items: center;
    color: var(--hero-ink);
  }
  .brand-ico :global(.msr) { font-size: 16px; }
  .brand-text {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
  }
  .title {
    font: 500 15px/1 var(--font-mono);
    color: var(--on-surface-v);
  }
  .title b { color: var(--on-surface); font-weight: 700; }
  .header-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .thread {
    flex: 1;
    min-height: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
    padding: 24px clamp(12px, 3vw, 32px) 0;
  }
  .thread-inner {
    flex: 1 0 auto;
    width: 100%;
    max-width: 820px;
    min-width: 0;
    margin-inline: auto;
    display: flex;
    flex-direction: column;
    gap: 28px;
    padding-bottom: 24px;
  }

  .turn { min-width: 0; }
  .turn.user {
    display: flex;
    justify-content: flex-end;
  }
  .user-bubble {
    max-width: min(86%, 560px);
    padding: 12px 16px;
    border-radius: var(--r-xl) var(--r-xl) var(--r-sm) var(--r-xl);
    background: var(--grad);
    color: var(--hero-ink);
    font: 550 15.5px/1.45 var(--font-body);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .turn.assistant {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .assistant-head {
    display: flex;
    align-items: center;
    gap: 8px;
    font: 600 12.5px/1 var(--font-mono);
    color: var(--on-surface-v);
  }
  .ai-dot {
    width: 24px;
    height: 24px;
    border-radius: var(--r-full);
    background: var(--primary-c);
    color: var(--on-primary-c);
    display: grid;
    place-items: center;
  }
  .ai-dot :global(.msr) { font-size: 14px; }
  .thinking-label {
    color: var(--primary);
  }

  .thinking-card {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 12px 18px;
    border-radius: var(--r-xl);
    background: var(--sc-low);
    color: var(--on-surface-v);
    font: 500 14px/1.3 var(--font-mono);
    width: fit-content;
    max-width: 100%;
  }

  .prose {
    font-size: 16px;
    line-height: 1.55;
    max-width: 68ch;
  }
  .prose.error {
    color: var(--on-surface-v);
  }

  .blocks {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .followups {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding-top: 2px;
  }
  .followup {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 12px;
    border-radius: var(--r-full);
    border: 1px solid var(--outline-v);
    background: transparent;
    color: var(--on-surface-v);
    font: 500 13px/1.2 var(--font-body);
    cursor: pointer;
    transition: background-color .2s, color .2s, border-color .2s;
  }
  .followup:hover:not(:disabled) {
    background: var(--sc);
    color: var(--on-surface);
    border-color: var(--primary);
  }
  .followup :global(.msr) { font-size: 16px; color: var(--primary); }

  /* Sticky floating composer with NO background container around it */
  .sticky-composer {
    position: sticky;
    bottom: 0;
    z-index: 10;
    width: 100%;
    padding: 8px 0 calc(14px + env(safe-area-inset-bottom, 0px));
    background: transparent;
    pointer-events: none;
  }

  @media (max-width: 640px) {
    .thread { padding-top: 18px; }
  }
</style>
