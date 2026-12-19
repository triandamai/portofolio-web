<script lang="ts">
  import '$lib/v2/styles/base.css';
  import { onMount, type Component } from 'svelte';
  import { afterNavigate, goto } from '$app/navigation';
  import { page } from '$app/state';
  import {
    NavRail, NavBar, Fab, IconButton, GradientPicker, ThemeToggle, Snackbar, Shape, appearance, type NavItem
  } from '$lib/v2';
  import { buildPrepaintScript } from '$lib/v2/stores/appearance.svelte';
  import ContactFooter from '$lib/v2/sections/ContactFooter.svelte';
  import AiFab from '$lib/v2/ai/AiFab.svelte';
  import type { AiContextData } from '$lib/v2/ai/types';
  import { liveContent } from '$lib/v2/stores/liveContent.svelte';

  let { children, data } = $props();

  const settings = $derived(liveContent.settings ?? data.settings);
  const aiPosts = $derived(liveContent.posts ?? data.aiPosts);

  const ROBOTO_FLEX_URL =
    'https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,wdth,wght@8..144,25..151,300..1000&display=swap';
  const MATERIAL_SYMBOLS_URL =
    'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,300..600,0..1,0&icon_names=account_balance,arrow_back,arrow_downward,arrow_forward,arrow_upward,article,auto_awesome,badge,bolt,calendar_month,chat,check,chevron_right,close,code,content_copy,dark_mode,deployed_code,description,download,edit,edit_note,expand_more,favorite,flower,forest,gem,grid_view,help,hiking,history,home,keyboard_arrow_down,landscape,language,light_mode,location_on,mail,north_east,open_in_new,palette,person,play_arrow,route,send,share,smartphone,subdirectory_arrow_right,timeline,view_agenda,work,work_history&display=swap';
  const fontPreloadHtml =
    `<link rel="preload" as="style" href="${ROBOTO_FLEX_URL}" onload="this.onload=null;this.rel='stylesheet'">` +
    `<link rel="preload" as="style" href="${MATERIAL_SYMBOLS_URL}" onload="this.onload=null;this.rel='stylesheet'">` +
    `<noscript><link rel="stylesheet" href="${ROBOTO_FLEX_URL}"><link rel="stylesheet" href="${MATERIAL_SYMBOLS_URL}"></noscript>`;

  type AiHostComponent = Component<{
    context: AiContextData;
    slot?: 'all' | 'dock' | 'overlay';
    hideFab?: boolean;
  }>;
  type AiStoreHandle = {
    enabled: boolean;
    hasConversation: boolean;
    open: () => void;
  };

  let aiHost = $state<AiHostComponent | null>(null);
  let aiStore = $state<AiStoreHandle | null>(null);
  let aiLoading = $state(false);

  const aiEnabled = $derived(Boolean(aiStore?.enabled));
  const aiHasConversation = $derived(Boolean(aiStore?.hasConversation));

  async function handleOpenAi() {
    if (aiLoading) return;
    if (!aiHost || !aiStore) {
      aiLoading = true;
      try {
        const [{ default: Host }, { aiMode }] = await Promise.all([
          import('$lib/v2/ai/AiModeHost.svelte'),
          import('$lib/v2/ai/store.svelte')
        ]);
        aiHost = Host as AiHostComponent;
        aiStore = aiMode;
      } finally {
        aiLoading = false;
      }
    }
    if (aiStore && !aiStore.hasConversation && page.url.pathname !== '/') {
      await goto('/');
    }
    aiStore?.open();
  }

  const NAV: NavItem[] = [
    { href: '/', label: 'Home', icon: 'home' },
    { href: '/projects', label: 'Work', icon: 'deployed_code', match: ['/projects'] },
    { href: '/blog', label: 'Writing', icon: 'edit_note', match: ['/blog'] },
    { href: '/outdoors', label: 'Outdoors', icon: 'landscape', match: ['/outdoors'] },
    { href: '/about', label: 'About', icon: 'person' }
  ];

  // The contact page is the footer's full-size version, so don't show both.
  const showFooter = $derived(page.url.pathname !== '/contact');
  const prepaint = $derived(
    buildPrepaintScript(data.settings.defaultTheme, data.settings.defaultScheme)
  );
  const aiContext = $derived({
    posts: aiPosts,
    contactEmail: settings.contactEmail
  });

  onMount(() => {
    const cleanup = appearance.init({
      defaultTheme: data.settings.defaultTheme,
      defaultScheme: data.settings.defaultScheme
    });
    liveContent.hydrate(data.hasLiveBackend, { force: data.isAdmin });
    return cleanup;
  });

  $effect(() => {
    appearance.syncDefaults({
      defaultTheme: settings.defaultTheme,
      defaultScheme: settings.defaultScheme
    });
  });

  afterNavigate(({ to }) => {
    const pathname = to?.url.pathname;
    if (!pathname) return;
    const payload = JSON.stringify({ path: pathname, referrer: document.referrer || '' });
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/analytics/track', new Blob([payload], { type: 'text/plain' }));
    } else {
      fetch('/api/analytics/track', { method: 'POST', body: payload, keepalive: true }).catch(() => {});
    }
  });
</script>

<svelte:head>
  {@html `<script>${prepaint}</script>`}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  {@html fontPreloadHtml}
</svelte:head>

<a class="skip" href="#content">Skip to content</a>

<div class="shell">
  <div class="rail-wrap">
    <NavRail items={NAV} pathname={page.url.pathname}>
      {#snippet fab()}
        <Fab icon="mail" label="Contact" href="/contact" />
      {/snippet}
      {#snippet footer()}
        <IconButton icon="palette" label="Design system" href="/system" selected={page.url.pathname === '/system'} />
      {/snippet}
    </NavRail>
  </div>

  <div class="column" class:ai-docked={aiEnabled && !aiHasConversation}>
    <header class="topbar">
      <a class="brand" href="/">
        <Shape name="cookie9" size="28px" color="var(--grad)" motion="spin" speed={24} />
        <span><b>trian</b>.space</span>
      </a>
      <div class="tools">
        <div class="picker-full"><GradientPicker /></div>
        <div class="picker-compact"><GradientPicker compact /></div>
        <ThemeToggle />
      </div>
    </header>

    <main id="content" tabindex="-1">
      {@render children()}
    </main>

    {#if showFooter}
      <ContactFooter
        email={settings.contactEmail}
        github={settings.githubUrl}
        linkedin={settings.linkedinUrl}
      />
    {/if}

    {#if aiHost}
      {@const AiHost = aiHost}
      <AiHost slot="dock" hideFab context={aiContext} />
    {/if}
  </div>
</div>

{#if !aiEnabled}
  <div class="bar-wrap"><NavBar items={NAV} pathname={page.url.pathname} /></div>
  <AiFab active={false} hasConversation={aiHasConversation} onclick={handleOpenAi} />
{/if}
{#if aiHost}
  {@const AiHost = aiHost}
  <AiHost slot="overlay" hideFab context={aiContext} />
{/if}
<Snackbar />

<style>
  .skip { position: absolute; left: 16px; top: -100px; z-index: 100; background: var(--primary); color: var(--on-primary); padding: 10px 16px; border-radius: var(--r-full); }
  .skip:focus { top: 16px; }

  .shell { display: grid; grid-template-columns: var(--rail-w) minmax(0, 1fr); min-height: 100dvh; max-width: 100%; }
  .column {
    min-width: 0; max-width: 100%; display: flex; flex-direction: column; gap: 72px;
    padding-inline: clamp(16px, 3vw, 40px) clamp(16px, 4vw, 56px);
    padding-block: calc(20px + env(safe-area-inset-top, 0px)) 48px;
  }
  .column.ai-docked {
    padding-bottom: calc(24px + env(safe-area-inset-bottom, 0px));
  }
  main { display: flex; flex-direction: column; gap: 72px; min-width: 0; }
  main:focus-visible { outline: none; }

  .topbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: -40px; }
  .brand { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; font: 500 15px/1 var(--font-mono); color: var(--on-surface-v); }
  .brand b { color: var(--on-surface); font-weight: 600; }
  .tools { display: flex; align-items: center; gap: 8px; }
  .picker-compact { display: none; }
  .bar-wrap { display: none; }

  @media (max-width: 840px) {
    .shell { grid-template-columns: minmax(0, 1fr); }
    .rail-wrap { display: none; }
    .bar-wrap { display: block; }
    .column { gap: 56px; padding-inline: 16px; padding-bottom: calc(112px + env(safe-area-inset-bottom, 0px)); }
    .column.ai-docked { padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px)); }
    main { gap: 56px; }
    .topbar { margin-bottom: -32px; }
    .picker-full { display: none; }
    .picker-compact { display: block; }
  }
  @media (max-width: 420px) {
    .brand span { display: none; }
  }
</style>
