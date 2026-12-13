<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import type { AiContextData } from './types';
  import { aiMode } from './store.svelte';
  import AiFab from './AiFab.svelte';
  import AiComposer from './AiComposer.svelte';
  import AiChatView from './AiChatView.svelte';
  import AiPrivacyBadge from './AiPrivacyBadge.svelte';

  type Props = {
    context: AiContextData;
    /** 'dock' renders only the sticky landing composer inside the page column; 'overlay' renders the FAB & full chat screen. */
    slot?: 'all' | 'dock' | 'overlay';
  };
  let { context, slot = 'all' }: Props = $props();

  let dockComposer = $state<AiComposer | null>(null);

  function handleWindowKeydown(event: KeyboardEvent) {
    if (slot === 'dock') return;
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

{#if (slot === 'all' || slot === 'overlay') && !aiMode.enabled}
  <AiFab
    active={false}
    hasConversation={aiMode.hasConversation}
    onclick={handleToggleFab}
  />
{/if}

{#if (slot === 'all' || slot === 'dock') && aiMode.enabled && !aiMode.hasConversation}
  <!-- First open: sticky floating composer at the bottom of the landing column with no background container -->
  <div class="landing-dock" role="region" aria-label="AI Mode composer">
    <div class="dock-inner">
      <AiPrivacyBadge align="right" />
      <AiComposer
        bind:this={dockComposer}
        showStarters
        disabled={aiMode.isGenerating}
        onSubmit={handleSend}
        onClose={() => aiMode.close()}
      />
    </div>
  </div>
{/if}

{#if (slot === 'all' || slot === 'overlay') && aiMode.enabled && aiMode.hasConversation}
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
    position: sticky;
    bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    z-index: 65;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    margin-top: auto;
    padding: 0;
    background: transparent;
    pointer-events: none;
    opacity: 1;
    translate: 0 0;
    transition: opacity .3s ease-out, translate .35s var(--spring-fast);
  }
  .dock-inner {
    width: 100%;
    max-width: 760px;
    min-width: 0;
    margin-inline: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    pointer-events: none;
  }
  @starting-style {
    .landing-dock {
      opacity: 0;
      translate: 0 20px;
    }
  }
</style>
