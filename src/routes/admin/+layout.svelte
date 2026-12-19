<script lang="ts">
  import '$lib/v2/styles/base.css';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import {
    NavRail,
    NavBar,
    Fab,
    IconButton,
    GradientPicker,
    ThemeToggle,
    Snackbar,
    Shape,
    Icon,
    appearance,
    type NavItem
  } from '$lib/v2';
  import { PREPAINT_SCRIPT } from '$lib/v2/stores/appearance.svelte';

  let { data, children } = $props();

  const NAV: NavItem[] = [
    { href: '/admin', label: 'Analytics', icon: 'monitoring' },
    { href: '/admin/shipyard', label: 'Shipyard', icon: 'rocket_launch', match: ['/admin/shipyard'] },
    { href: '/admin/projects', label: 'Work', icon: 'deployed_code', match: ['/admin/projects'] },
    { href: '/admin/experience', label: 'Experience', icon: 'work_history', match: ['/admin/experience'] },
    { href: '/admin/outdoors', label: 'Outdoors', icon: 'landscape', match: ['/admin/outdoors'] },
    { href: '/admin/blog', label: 'Blog', icon: 'edit_note', match: ['/admin/blog'] },
    { href: '/admin/settings', label: 'Settings', icon: 'tune', match: ['/admin/settings'] }
  ];

  const isLogin = $derived(page.url.pathname === '/admin/login');

  onMount(() => appearance.init());
</script>

<svelte:head>
  {@html `<script>${PREPAINT_SCRIPT}</script>`}
  <meta name="robots" content="noindex, nofollow" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,wdth,wght@8..144,25..151,300..1000&display=swap" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,300..600,0..1,0&display=block" />
</svelte:head>

{#if isLogin}
  <div class="auth-shell">
    <header class="auth-bar">
      <a class="brand" href="/">
        <Shape name="cookie9" size="28px" color="var(--grad)" motion="spin" speed={24} />
        <span><b>trian</b>.space</span>
      </a>
      <div class="tools">
        <ThemeToggle />
      </div>
    </header>
    <main class="auth-main">
      {@render children()}
    </main>
  </div>
{:else}
  <a class="skip" href="#admin-content">Skip to content</a>

  <div class="shell">
    <div class="rail-wrap">
      <NavRail items={NAV} pathname={page.url.pathname}>
        {#snippet fab()}
          <Fab icon="add" label="New blog post" href="/admin/blog/new" />
        {/snippet}
        {#snippet footer()}
          <IconButton icon="open_in_new" label="View public site" href="/" />
          <form method="POST" action="/admin/logout">
            <IconButton icon="logout" label="Sign out" type="submit" />
          </form>
        {/snippet}
      </NavRail>
    </div>

    <div class="column">
      <header class="topbar">
        <div class="brand-group">
          <a class="brand" href="/admin">
            <Shape name="cookie9" size="28px" color="var(--grad)" motion="spin" speed={24} />
            <span><b>trian</b>.space</span>
          </a>
          <span class="badge">admin</span>
          <span class="storage-badge" class:supabase={data.storageBackend === 'supabase'} title="Active storage backend">
            <span class="s-dot"></span>{data.storageBackend}
          </span>
        </div>

        <div class="tools">
          <div class="picker-full"><GradientPicker /></div>
          <div class="picker-compact"><GradientPicker compact /></div>
          <ThemeToggle />
          <form method="POST" action="/admin/logout" class="mobile-logout">
            <IconButton icon="logout" label="Sign out" type="submit" />
          </form>
        </div>
      </header>

      {#if data.isUsingDefaultPassword}
        <div class="dev-banner" role="status">
          <Icon name="info" size={18} />
          <span>Using default development password (<code>admin</code>). Set <code>ADMIN_PASSWORD</code> in <code>.env</code> before deploying.</span>
        </div>
      {/if}

      <main id="admin-content" tabindex="-1">
        {@render children()}
      </main>
    </div>
  </div>

  <div class="bar-wrap"><NavBar items={NAV} pathname={page.url.pathname} /></div>
{/if}

<Snackbar />

<style>
  .skip {
    position: absolute; left: 16px; top: -100px; z-index: 100;
    background: var(--primary); color: var(--on-primary);
    padding: 10px 16px; border-radius: var(--r-full);
  }
  .skip:focus { top: 16px; }

  .auth-shell {
    min-height: 100vh; display: flex; flex-direction: column;
    padding: clamp(16px, 3vw, 32px);
  }
  .auth-bar {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
  }
  .auth-main {
    flex: 1; display: grid; place-items: center; padding-block: 32px;
  }

  .shell { display: grid; grid-template-columns: var(--rail-w) minmax(0, 1fr); min-height: 100vh; }
  .column {
    min-width: 0; display: flex; flex-direction: column; gap: 36px;
    padding-inline: clamp(16px, 3vw, 40px) clamp(16px, 4vw, 56px);
    padding-block: calc(20px + env(safe-area-inset-top, 0px)) 56px;
  }
  main { display: flex; flex-direction: column; gap: 32px; min-width: 0; }
  main:focus-visible { outline: none; }

  .topbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .brand-group { display: inline-flex; align-items: center; gap: 10px; }
  .brand { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; font: 500 15px/1 var(--font-mono); color: var(--on-surface-v); }
  .brand b { color: var(--on-surface); font-weight: 600; }
  .badge {
    font: 700 11px/1 var(--font-mono); letter-spacing: .06em; text-transform: uppercase;
    padding: 5px 10px; border-radius: var(--r-full);
    background: var(--primary-c); color: var(--on-primary-c);
  }
  .storage-badge {
    display: inline-flex; align-items: center; gap: 5px;
    font: 600 11px/1 var(--font-mono); letter-spacing: .04em; text-transform: lowercase;
    padding: 5px 9px; border-radius: var(--r-full);
    background: var(--sc); color: var(--on-surface-v);
  }
  .storage-badge.supabase {
    background: color-mix(in srgb, #1f8a5b 16%, transparent);
    color: color-mix(in srgb, #1f8a5b 85%, var(--on-surface));
  }
  .s-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--outline); }
  .storage-badge.supabase .s-dot { background: #22a06b; }
  .tools { display: flex; align-items: center; gap: 8px; }
  .picker-compact { display: none; }
  .bar-wrap { display: none; }
  .mobile-logout { display: none; }

  .dev-banner {
    display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
    background: var(--tertiary-c); color: var(--on-tertiary-c);
    padding: 12px 18px; border-radius: var(--r-lg); font-size: 13.5px;
  }
  .dev-banner code {
    font-family: var(--font-mono); font-size: 12.5px;
    background: color-mix(in srgb, currentColor 12%, transparent);
    padding: 2px 6px; border-radius: var(--r-xs);
  }

  @media (max-width: 840px) {
    .shell { grid-template-columns: minmax(0, 1fr); }
    .rail-wrap { display: none; }
    .bar-wrap { display: block; }
    .bar-wrap :global(.bar) {
      overflow-x: auto;
      justify-content: flex-start;
      gap: 2px;
      scrollbar-width: none;
    }
    .bar-wrap :global(.bar::-webkit-scrollbar) { display: none; }
    .bar-wrap :global(.bar .item) {
      flex: 0 0 auto;
      min-width: 60px;
      font-size: 11px;
    }
    .bar-wrap :global(.bar .ind) {
      width: 44px;
    }
    .mobile-logout { display: block; }
    .column { gap: 28px; padding-inline: 16px; padding-bottom: calc(112px + env(safe-area-inset-bottom, 0px)); }
    .picker-full { display: none; }
    .picker-compact { display: block; }
  }
  @media (max-width: 420px) {
    .brand span { display: none; }
  }
</style>
