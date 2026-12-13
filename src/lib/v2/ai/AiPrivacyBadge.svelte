<script lang="ts">
  import { Icon } from '$lib/v2';
  import { aiMode } from './store.svelte';

  const MESSAGE = 'This AI mode never collects your data, you stay anonymous';
</script>

<div class="privacy-anchor">
  <button
    type="button"
    class="privacy-pill"
    class:expanded={aiMode.privacyExpanded}
    aria-expanded={aiMode.privacyExpanded}
    aria-label={aiMode.privacyExpanded ? MESSAGE : 'AI privacy notice'}
    title={MESSAGE}
    onclick={() => aiMode.togglePrivacy()}
  >
    <span class="ico" aria-hidden="true">
      <Icon name="help" />
    </span>
    {#if aiMode.privacyExpanded}
      <span class="copy">{MESSAGE}</span>
    {/if}
  </button>
</div>

<style>
  .privacy-anchor {
    position: fixed;
    top: calc(68px + env(safe-area-inset-top, 0px));
    right: clamp(12px, 3vw, 28px);
    z-index: 75;
    display: flex;
    justify-content: flex-end;
    max-width: calc(100vw - 24px);
    pointer-events: none;
  }

  .privacy-pill {
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 36px;
    height: 36px;
    max-width: 100%;
    padding: 0;
    border: 1px solid var(--outline-v);
    border-radius: 18px;
    background: color-mix(in srgb, var(--sc-low) 92%, var(--surface));
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    color: var(--on-surface-v);
    font: 500 12.5px/1.35 var(--font-body);
    text-align: left;
    cursor: pointer;
    box-shadow: 0 4px 14px color-mix(in srgb, var(--shadow) 18%, transparent);
    transition:
      border-color .2s,
      color .2s,
      background-color .2s,
      transform .25s var(--spring-fast);
  }
  .privacy-pill:hover {
    border-color: var(--primary);
    color: var(--on-surface);
  }
  .privacy-pill.expanded {
    width: auto;
    height: auto;
    min-height: 36px;
    padding: 8px 14px 8px 10px;
    color: var(--on-surface);
    border-color: color-mix(in srgb, var(--primary) 50%, var(--outline-v));
  }

  .ico {
    width: 20px;
    height: 20px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    color: var(--primary);
  }
  .ico :global(.msr) {
    font-size: 19px;
  }

  .copy {
    min-width: 0;
    max-width: min(74vw, 340px);
    opacity: 1;
    transition: opacity .2s ease;
  }
  @starting-style {
    .copy {
      opacity: 0;
    }
  }
</style>
