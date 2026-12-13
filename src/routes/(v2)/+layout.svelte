<script lang="ts">
  import '$lib/v2/styles/base.css';
  import { onMount } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import {
    NavRail, NavBar, Fab, IconButton, GradientPicker, ThemeToggle, Snackbar, Shape, appearance, type NavItem
  } from '$lib/v2';
  import { buildPrepaintScript } from '$lib/v2/stores/appearance.svelte';
  import ContactFooter from '$lib/v2/sections/ContactFooter.svelte';
  import { AiModeHost, aiMode } from '$lib/v2/ai';

  let { children, data } = $props();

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
    posts: data.aiPosts,
    contactEmail: data.settings.contactEmail
  });

  onMount(() =>
    appearance.init({
      defaultTheme: data.settings.defaultTheme,
      defaultScheme: data.settings.defaultScheme
    })
  );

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
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,wdth,wght@8..144,25..151,300..1000&display=swap" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,300..600,0..1,0&display=block" />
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

  <div class="column" class:ai-docked={aiMode.enabled && !aiMode.hasConversation}>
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
        email={data.settings.contactEmail}
        github={data.settings.githubUrl}
        linkedin={data.settings.linkedinUrl}
      />
    {/if}

    <AiModeHost slot="dock" context={aiContext} />
  </div>
</div>

{#if !aiMode.enabled}
  <div class="bar-wrap"><NavBar items={NAV} pathname={page.url.pathname} /></div>
{/if}
<AiModeHost slot="overlay" context={aiContext} />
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
