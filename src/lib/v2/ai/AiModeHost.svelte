<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import type { AiContextData } from './types';
  import { aiMode } from './store.svelte';
  import AiFab from './AiFab.svelte';
  import AiComposer from './AiComposer.svelte';
  import AiChatView from './AiChatView.svelte';

  type Props = {
    context: AiContextData;
  };
  let { context }: Props = $props();

  let dockComposer = $state<AiComposer | null>(null);

  function handleWindowKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && aiMode.enabled) {
      aiMode.close();
    }
  }

  function handleSend(prompt: string) {
    void aiMode.send(prompt, context);
  }

  async function handleToggleFab() {
    aiMode.toggle();
    if (aiMode.enabled && !aiMode.hasConversation) {
      if (page.url.pathname !== '/') {
        await goto('/');
      }
      requestAnimationFrame(() => dockComposer?.focus());
    }
  }

  async function handleReset() {
    aiMode.resetConversation();
    if (page.url.pathname !== '/') {
      await goto('/');
    }
    requestAnimationFrame(() => dockComposer?.focus());
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#if !aiMode.enabled}
  <AiFab
    active={false}
    hasConversation={aiMode.hasConversation}
    onclick={handleToggleFab}
  />
{:else if !aiMode.hasConversation}
  <!-- First open: keep the portfolio landing visible as default, with the AI composer docked at the bottom -->
  <div class="landing-dock" role="region" aria-label="AI Mode composer">
    <AiComposer
      bind:this={dockComposer}
      showStarters
      disabled={aiMode.isGenerating}
      onSubmit={handleSend}
      onClose={() => aiMode.close()}
    />
  </div>
{:else}
  <!-- Active conversation: Generative UI chat screen -->
  <AiChatView
    messages={aiMode.messages}
    isGenerating={aiMode.isGenerating}
    {context}
    onSend={handleSend}
    onReset={handleReset}
    onExit={() => aiMode.close()}
    onNavigate={() => aiMode.close()}
  />
{/if}

<style>
  .landing-dock {
    position: fixed;
    left: var(--rail-w);
    right: 0;
    bottom: 0;
    z-index: 65;
    padding: 28px clamp(16px, 3vw, 32px) calc(20px + env(safe-area-inset-bottom, 0px));
    background: linear-gradient(
      to top,
      color-mix(in srgb, var(--surface) 94%, transparent) 55%,
      transparent
    );
    pointer-events: none;
    opacity: 1;
    translate: 0 0;
    transition: opacity .3s ease-out, translate .35s var(--spring-fast);
  }
  .landing-dock > :global(*) {
    pointer-events: auto;
  }
  @starting-style {
    .landing-dock {
      opacity: 0;
      translate: 0 24px;
    }
  }

  @media (max-width: 840px) {
    .landing-dock {
      left: 0;
      bottom: calc(80px + env(safe-area-inset-bottom, 0px));
      padding-bottom: 12px;
    }
  }
</style>
