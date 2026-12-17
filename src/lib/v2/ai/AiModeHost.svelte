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
    hideFab?: boolean;
  };
  let { context, slot = 'all', hideFab = false }: Props = $props();

  let dockComposer = $state<AiComposer | null>(null);

  const isLandingAi = $derived(slot !== 'dock' && aiMode.enabled && !aiMode.hasConversation);

  $effect(() => {
    if (dockComposer && aiMode.enabled && !aiMode.hasConversation) {
      requestAnimationFrame(() => dockComposer?.focus());
    }
  });

  // Lock landing page scroll & hide scrollbar while AI Mode landing dock is active
  $effect(() => {
    if (!isLandingAi || typeof document === 'undefined') return;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    const html = document.documentElement;
    const body = document.body;
    html.classList.add('ai-landing-lock');
    body.classList.add('ai-landing-lock');
    return () => {
      html.classList.remove('ai-landing-lock');
      body.classList.remove('ai-landing-lock');
    };
  });

  function handleWindowKeydown(event: KeyboardEvent) {
    if (slot === 'dock') return;
    if (event.key === 'Escape' && aiMode.enabled) {
      aiMode.close();
    }
  }

  function handleSend(prompt: string) {
    void aiMode.send(prompt, { ...context, pathname: page.url.pathname });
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

{#if !hideFab && (slot === 'all' || slot === 'overlay') && !aiMode.enabled}
  <AiFab
    active={false}
    hasConversation={aiMode.hasConversation}
    onclick={handleToggleFab}
  />
{/if}

{#if (slot === 'all' || slot === 'dock') && aiMode.enabled && !aiMode.hasConversation}
  <!-- Dim the landing page behind the composer so the user focuses immediately on typing -->
  <button
    type="button"
    class="landing-scrim"
    aria-label="Close AI mode"
    onclick={() => aiMode.close()}
  ></button>

  <!-- First open: floating composer at the bottom of the viewport with no background container -->
  <div class="landing-dock" role="region" aria-label="AI Mode composer">
    <AiComposer
      bind:this={dockComposer}
      showStarters
      disabled={aiMode.isGenerating}
      onSubmit={handleSend}
      onClose={() => aiMode.close()}
    />
  </div>
{/if}

{#if (slot === 'all' || slot === 'overlay') && aiMode.enabled}
  <AiPrivacyBadge />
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
  :global(html.ai-landing-lock),
  :global(body.ai-landing-lock) {
    overflow: hidden !important;
    height: 100dvh;
    overscroll-behavior: none;
    scrollbar-width: none;
  }
  :global(html.ai-landing-lock::-webkit-scrollbar),
  :global(body.ai-landing-lock::-webkit-scrollbar) {
    display: none;
  }

  .landing-scrim {
    position: fixed;
    inset: 0;
    z-index: 60;
    border: 0;
    padding: 0;
    margin: 0;
    cursor: default;
    background: linear-gradient(
      180deg,
      color-mix(in srgb, #000 48%, transparent) 0%,
      color-mix(in srgb, #000 66%, transparent) 100%
    );
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    opacity: 1;
    transition: opacity .28s ease-out;
  }
  @starting-style {
    .landing-scrim {
      opacity: 0;
    }
  }

  .landing-dock {
    position: fixed;
    left: var(--rail-w);
    right: 0;
    bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    z-index: 65;
    max-width: 100%;
    min-width: 0;
    padding-inline: clamp(16px, 3vw, 40px) clamp(16px, 4vw, 56px);
    background: transparent;
    pointer-events: none;
    opacity: 1;
    translate: 0 0;
    transition: opacity .3s ease-out, translate .35s var(--spring-fast);
  }
  @media (max-width: 840px) {
    .landing-dock {
      left: 0;
      padding-inline: 16px;
    }
  }
  @starting-style {
    .landing-dock {
      opacity: 0;
      translate: 0 20px;
    }
  }
</style>
