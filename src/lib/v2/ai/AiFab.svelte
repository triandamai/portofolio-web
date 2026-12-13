<script lang="ts">
  import { Icon } from '$lib/v2';

  type Props = {
    active?: boolean;
    hasConversation?: boolean;
    onclick: () => void;
  };
  let { active = false, hasConversation = false, onclick }: Props = $props();
</script>

<button
  type="button"
  class="ai-fab"
  class:active
  aria-pressed={active}
  aria-label={active ? 'Exit AI mode' : 'Open AI mode'}
  title={active ? 'Exit AI mode' : 'Ask AI about this portfolio'}
  {onclick}
>
  <span class="ico">
    <Icon name={active ? 'close' : 'auto_awesome'} fill={!active} />
  </span>
  <span class="label">
    {#if active}
      Exit AI
    {:else if hasConversation}
      Resume AI
    {:else}
      Ask AI
    {/if}
  </span>
</button>

<style>
  .ai-fab {
    position: fixed;
    right: clamp(16px, 2.5vw, 28px);
    bottom: calc(24px + env(safe-area-inset-bottom, 0px));
    z-index: 60;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    height: 56px;
    padding-inline: 18px 22px;
    border: 0;
    border-radius: var(--r-xl);
    background: var(--grad);
    color: var(--hero-ink);
    font: 650 15px/1 var(--font-body);
    cursor: pointer;
    box-shadow:
      0 8px 24px color-mix(in srgb, var(--shadow) 24%, transparent),
      0 2px 6px color-mix(in srgb, var(--shadow) 16%, transparent);
    transition:
      transform .35s var(--spring-fast),
      border-radius .35s var(--spring-fast),
      box-shadow .25s ease;
  }
  .ai-fab:hover {
    transform: translateY(-2px) scale(1.02);
    border-radius: var(--r-full);
    box-shadow:
      0 12px 28px color-mix(in srgb, var(--shadow) 28%, transparent),
      0 4px 10px color-mix(in srgb, var(--shadow) 18%, transparent);
  }
  .ai-fab:active {
    transform: scale(.96);
  }
  .ai-fab.active {
    background: var(--sc-highest);
    color: var(--on-surface);
  }
  .ico {
    display: grid;
    place-items: center;
  }
  .ico :global(.msr) {
    font-size: 22px;
  }

  @media (max-width: 840px) {
    .ai-fab {
      bottom: calc(92px + env(safe-area-inset-bottom, 0px));
      height: 52px;
      padding-inline: 16px 18px;
    }
  }
</style>
