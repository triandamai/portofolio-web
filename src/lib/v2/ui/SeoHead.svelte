<script lang="ts">
  import { page } from '$app/state';

  const SITE_ORIGIN = 'https://trian.space';
  const SITE_NAME = 'Trian Damai';

  export interface AlternateLink {
    hreflang: string;
    href: string;
  }

  type Props = {
    title: string;
    description: string;
    path?: string;
    image?: string;
    type?: 'website' | 'article';
    locale?: string;
    alternateLocales?: string[];
    alternates?: AlternateLink[];
    publishedTime?: string;
    tags?: string[];
    jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  };

  let {
    title,
    description,
    path,
    image = '/og-image.png',
    type = 'website',
    locale = 'en_US',
    alternateLocales = [],
    alternates = [],
    publishedTime,
    tags = [],
    jsonLd
  }: Props = $props();

  const resolvedPath = $derived.by(() => {
    const raw = path ?? page.url.pathname ?? '/';
    const qIdx = raw.indexOf('?');
    const pathname = qIdx >= 0 ? raw.slice(0, qIdx) : raw;
    const search = qIdx >= 0 ? raw.slice(qIdx) : '';
    const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    return `${cleanPath}${search}`;
  });

  const canonicalUrl = $derived(`${SITE_ORIGIN}${resolvedPath}`);

  const resolvedImage = $derived.by(() => {
    const raw = (image || '/og-image.png').trim();
    // Social crawlers cannot fetch base64 data URIs — fall back to /og-image.png
    if (!raw || raw.startsWith('data:')) return `${SITE_ORIGIN}/og-image.png`;
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
    return `${SITE_ORIGIN}${raw.startsWith('/') ? raw : `/${raw}`}`;
  });

  const isDefaultOgImage = $derived(resolvedImage.endsWith('/og-image.png'));

  const jsonLdBlocks = $derived.by(() => {
    if (!jsonLd) return [];
    const items = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
    return items.map((item) => JSON.stringify(item).replace(/</g, '\\u003c'));
  });
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={canonicalUrl} />

  {#each alternates as alt (alt.hreflang)}
    <link rel="alternate" hreflang={alt.hreflang} href={alt.href.startsWith('http') ? alt.href : `${SITE_ORIGIN}${alt.href}`} />
  {/each}

  <!-- Open Graph / URL Preview -->
  <meta property="og:type" content={type} />
  <meta property="og:site_name" content={SITE_NAME} />
  <meta property="og:locale" content={locale} />
  {#each alternateLocales as altLoc (altLoc)}
    <meta property="og:locale:alternate" content={altLoc} />
  {/each}
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonicalUrl} />
  <meta property="og:image" content={resolvedImage} />
  {#if isDefaultOgImage}
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
  {/if}
  <meta property="og:image:alt" content={title} />

  {#if type === 'article' && publishedTime}
    <meta property="article:published_time" content={publishedTime} />
  {/if}
  {#if type === 'article' && tags.length > 0}
    {#each tags as tag (tag)}
      <meta property="article:tag" content={tag} />
    {/each}
  {/if}

  <!-- Twitter / X -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={resolvedImage} />

  {#each jsonLdBlocks as block, i (i)}
    {@html `<script type="application/ld+json">${block}</script>`}
  {/each}
</svelte:head>
