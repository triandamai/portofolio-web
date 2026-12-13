<script lang="ts">
  import { Icon } from '$lib/v2';
  import { aiMode } from './store.svelte';

  type Props = {
    align?: 'left' | 'right' | 'center';
  };
  let { align = 'right' }: Props = $props();

  const MESSAGE = 'This AI mode never collects your data, you stay anonymous';
</script>

<div class="privacy-wrap" data-align={align}>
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
    <span class="copy" aria-hidden={!aiMode.privacyExpanded}>
      <span class="copy-inner">{MESSAGE}</span>
    </span>
  </button>
</div>

<style>
  .privacy-wrap {
    display: flex;
    max-width: 100%;
    min-width: 0;
    pointer-events: none;
  }
  .privacy-wrap[data-align='left'] { justify-content: flex-start; }
  .privacy-wrap[data-align='center'] { justify-content: center; }
  .privacy-wrap[data-align='right'] { justify-content: flex-end; }

  .privacy-pill {
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    min-height: 34px;
    padding: 5px;
    border: 1px solid var(--outline-v);
    border-radius: var(--r-full);
    background: color-mix(in srgb, var(--sc-low) 94%, var(--surface));
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    color: var(--on-surface-v);
    font: 500 12.5px/1.3 var(--font-body);
    text-align: left;
    cursor: pointer;
    box-shadow: 0 4px 14px color-mix(in srgb, var(--shadow) 14%, transparent);
    transition:
      padding .3s var(--spring-fast),
      border-color .2s,
      color .2s,
      background-color .2s;
  }
  .privacy-pill:hover {
    border-color: var(--primary);
    color: var(--on-surface);
  }
  .privacy-pill.expanded {
    padding: 6px 14px 6px 8px;
    color: var(--on-surface);
    border-color: color-mix(in srgb, var(--primary) 45%, var(--outline-v));
  }

  .ico {
    width: 22px;
    height: 22px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    color: var(--primary);
  }
  .ico :global(.msr) {
    font-size: 19px;
  }

  .copy {
    display: grid;
    grid-template-columns: 0fr;
    opacity: 0;
    transition:
      grid-template-columns .32s var(--spring-fast),
      opacity .2s ease,
      margin-left .3s var(--spring-fast);
    margin-left: 0;
  }
  .privacy-pill.expanded .copy {
    grid-template-columns: 1fr;
    opacity: 1;
    margin-left: 8px;
  }
  .copy-inner {
    overflow: hidden;
    white-space: nowrap;
  }

  @media (max-width: 520px) {
    .copy-inner {
      white-space: normal;
      max-width: min(76vw, 300px);
    }
  }
</style>
