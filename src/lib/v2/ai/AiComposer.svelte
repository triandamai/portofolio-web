<script lang="ts">
  import { Icon } from '$lib/v2';
  import { STARTER_PROMPTS } from './types';

  type Props = {
    disabled?: boolean;
    showStarters?: boolean;
    placeholder?: string;
    onSubmit: (prompt: string) => void;
    onClose?: () => void;
  };
  let {
    disabled = false,
    showStarters = false,
    placeholder = 'Ask about projects, experience, stack, blog…',
    onSubmit,
    onClose
  }: Props = $props();

  let value = $state('');
  let isMultiline = $state(false);
  let formEl = $state<HTMLFormElement | null>(null);
  let textareaEl = $state<HTMLTextAreaElement | null>(null);

  const inputId = $props.id();
  const canSend = $derived(value.trim().length > 0 && !disabled);

  const MAX_LINES = 5;

  function syncSize() {
    const el = textareaEl;
    if (!el) return;

    const style = getComputedStyle(el);
    const lineHeight = parseFloat(style.lineHeight) || 23;
    const padTop = parseFloat(style.paddingTop) || 0;
    const padBottom = parseFloat(style.paddingBottom) || 0;
    const verticalPad = padTop + padBottom;
    const singleLineHeight = lineHeight + verticalPad;
    const maxHeight = lineHeight * MAX_LINES + verticalPad;

    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${Math.max(nextHeight, singleLineHeight)}px`;

    isMultiline = el.scrollHeight > singleLineHeight + 6 || value.includes('\n');
  }

  $effect(() => {
    void value;
    syncSize();
  });

  export function focus() {
    textareaEl?.focus();
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    value = '';
    isMultiline = false;
    onSubmit(trimmed);
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      // IME-safe check (standard + Safari keyCode 229 fallback)
      if (event.isComposing || event.keyCode === 229) {
        return;
      }
      formEl?.requestSubmit();
    }
  }

  function pickStarter(prompt: string) {
    if (disabled) return;
    value = '';
    isMultiline = false;
    onSubmit(prompt);
  }
</script>

<div class="composer-wrap">
  {#if showStarters}
    <div class="starters" role="group" aria-label="Suggested questions">
      {#each STARTER_PROMPTS as item (item.label)}
        <button
          type="button"
          class="starter"
          {disabled}
          onclick={() => pickStarter(item.prompt)}
        >
          <Icon name={item.icon} />
          <span>{item.label}</span>
        </button>
      {/each}
    </div>
  {/if}

  <form bind:this={formEl} class="composer" class:multiline={isMultiline} onsubmit={handleSubmit}>
    <div class="badge" aria-hidden="true">
      <Icon name="auto_awesome" fill />
    </div>

    <label for={inputId} class="sr-only">Ask AI about Trian’s portfolio</label>
    <textarea
      bind:this={textareaEl}
      id={inputId}
      bind:value
      rows="1"
      {placeholder}
      {disabled}
      oninput={syncSize}
      onkeydown={handleKeydown}
    ></textarea>

    <div class="actions">
      {#if onClose}
        <button
          type="button"
          class="close-btn"
          aria-label="Exit AI mode"
          title="Exit AI mode (Esc)"
          onclick={onClose}
        >
          <Icon name="close" />
        </button>
      {/if}
      <button
        type="submit"
        class="send-btn"
        disabled={!canSend}
        aria-label="Send message"
        title="Send (Enter)"
      >
        <Icon name="arrow_upward" />
      </button>
    </div>
  </form>
</div>

<style>
  .composer-wrap {
    width: 100%;
    max-width: 760px;
    min-width: 0;
    margin-inline: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    pointer-events: auto;
  }

  .starters {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
    min-width: 0;
    max-width: 100%;
  }
  .starter {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    height: 32px;
    padding-inline: 11px 13px;
    border: 1px solid var(--outline-v);
    border-radius: var(--r-full);
    background: color-mix(in srgb, var(--surface) 90%, transparent);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    color: var(--on-surface);
    font: 550 13px/1 var(--font-body);
    white-space: nowrap;
    cursor: pointer;
    transition: background-color .2s, border-color .2s, transform .25s var(--spring-fast);
  }
  .starter:hover:not(:disabled) {
    background: var(--sc);
    border-color: var(--primary);
    transform: translateY(-1px);
  }
  .starter :global(.msr) {
    font-size: 16px;
    color: var(--primary);
  }

  .composer {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    width: 100%;
    min-width: 0;
    padding: 8px 8px 8px 10px;
    border-radius: 28px;
    background: color-mix(in srgb, var(--sc-low) 95%, var(--surface));
    border: 1.5px solid var(--outline-v);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    box-shadow:
      0 10px 28px color-mix(in srgb, var(--shadow) 20%, transparent),
      0 2px 8px color-mix(in srgb, var(--shadow) 12%, transparent);
    transition: border-radius .2s ease, border-color .2s, box-shadow .2s;
  }
  .composer.multiline {
    border-radius: 16px;
  }
  .composer:focus-within {
    border-color: var(--primary);
    box-shadow:
      0 12px 32px color-mix(in srgb, var(--shadow) 24%, transparent),
      0 0 0 3px color-mix(in srgb, var(--primary) 16%, transparent);
  }

  .badge {
    width: 36px;
    height: 36px;
    border-radius: var(--r-full);
    background: var(--grad);
    color: var(--hero-ink);
    display: grid;
    place-items: center;
    flex-shrink: 0;
    align-self: flex-end;
  }
  .badge :global(.msr) { font-size: 18px; }

  textarea {
    flex: 1;
    min-width: 0;
    width: 100%;
    height: auto;
    /* 16px prevents iOS Safari automatic viewport zoom on focus */
    font: 450 16px/1.45 var(--font-body);
    min-block-size: calc(1lh + 12px);
    max-block-size: calc(5lh + 12px);
    max-height: calc(16px * 1.45 * 5 + 12px);
    resize: none;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    -ms-overflow-style: none;
    border: 0;
    background: transparent;
    color: var(--on-surface);
    padding: 6px 2px;
    margin: 0;
    outline: none;
  }
  textarea::-webkit-scrollbar {
    display: none;
    width: 0;
    height: 0;
  }
  textarea::placeholder {
    color: var(--on-surface-v);
    opacity: .85;
  }

  .actions {
    display: flex;
    align-items: center;
    align-self: flex-end;
    gap: 4px;
    flex-shrink: 0;
  }
  .close-btn,
  .send-btn {
    width: 36px;
    height: 36px;
    border: 0;
    border-radius: var(--r-full);
    display: grid;
    place-items: center;
    cursor: pointer;
    transition: transform .25s var(--spring-fast), background-color .2s, opacity .2s;
  }
  .close-btn {
    background: transparent;
    color: var(--on-surface-v);
  }
  .close-btn:hover {
    background: var(--sc-high);
    color: var(--on-surface);
  }
  .send-btn {
    background: var(--grad);
    color: var(--hero-ink);
  }
  .send-btn:hover:not(:disabled) {
    transform: scale(1.06);
  }
  .send-btn:active:not(:disabled) {
    transform: scale(.94);
  }
  .send-btn:disabled {
    opacity: .35;
    cursor: not-allowed;
  }
  .send-btn :global(.msr),
  .close-btn :global(.msr) {
    font-size: 20px;
  }

  @media (max-width: 640px) {
    .starters {
      flex-wrap: nowrap;
      justify-content: flex-start;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      -ms-overflow-style: none;
      padding-inline: 2px;
    }
    .starters::-webkit-scrollbar {
      display: none;
    }
    .composer {
      gap: 6px;
      padding: 6px 6px 6px 8px;
    }
    .badge,
    .close-btn,
    .send-btn {
      width: 34px;
      height: 34px;
    }
  }
</style>
