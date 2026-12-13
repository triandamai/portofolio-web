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
    placeholder = 'Ask about Trian’s projects, experience, stack, blog, or hikes…',
    onSubmit,
    onClose
  }: Props = $props();

  let value = $state('');
  let formEl = $state<HTMLFormElement | null>(null);
  let textareaEl = $state<HTMLTextAreaElement | null>(null);

  const inputId = $props.id();
  const canSend = $derived(value.trim().length > 0 && !disabled);

  export function focus() {
    textareaEl?.focus();
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    value = '';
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

  <form bind:this={formEl} class="composer" onsubmit={handleSubmit}>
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
    max-width: 780px;
    margin-inline: auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .starters {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px;
  }
  .starter {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding-inline: 12px 14px;
    border: 1px solid var(--outline-v);
    border-radius: var(--r-full);
    background: color-mix(in srgb, var(--surface) 88%, transparent);
    backdrop-filter: blur(12px);
    color: var(--on-surface);
    font: 550 13px/1 var(--font-body);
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
    gap: 10px;
    padding: 10px 12px 10px 14px;
    border-radius: var(--r-xxl);
    background: color-mix(in srgb, var(--sc-low) 92%, var(--surface));
    border: 1.5px solid var(--outline-v);
    backdrop-filter: blur(16px);
    box-shadow:
      0 12px 32px color-mix(in srgb, var(--shadow) 20%, transparent),
      0 2px 8px color-mix(in srgb, var(--shadow) 12%, transparent);
    transition: border-color .2s, box-shadow .2s;
  }
  .composer:focus-within {
    border-color: var(--primary);
    box-shadow:
      0 14px 36px color-mix(in srgb, var(--shadow) 24%, transparent),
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
    margin-bottom: 1px;
  }
  .badge :global(.msr) { font-size: 19px; }

  textarea {
    flex: 1;
    width: 100%;
    height: auto;
    field-sizing: content;
    min-block-size: 1.5lh;
    max-block-size: 6lh;
    resize: none;
    border: 0;
    background: transparent;
    color: var(--on-surface);
    font: 450 15.5px/1.45 var(--font-body);
    padding: 6px 2px;
    margin: 0;
    outline: none;
  }
  textarea::placeholder {
    color: var(--on-surface-v);
    opacity: .85;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .close-btn,
  .send-btn {
    width: 38px;
    height: 38px;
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
</style>
