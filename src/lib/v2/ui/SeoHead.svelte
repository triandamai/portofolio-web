<script lang="ts">
  import { page } from '$app/state';

  const SITE_ORIGIN = 'https://trian.space';
  const SITE_NAME = 'Trian Damai';

  type Props = {
    title: string;
    description: string;
    path?: string;
    image?: string;
    type?: 'website' | 'article';
    publishedTime?: string;
    tags?: string[];
    jsonLd?: Record<string, unknown>;
  };

  let {
    title,
    description,
    path,
    image = '/og-image.png',
    type = 'website',
    publishedTime,
    tags = [],
    jsonLd
  }: Props = $props();

  const resolvedPath = $derived(path ?? page.url.pathname ?? '/');
  const canonicalUrl = $derived(`${SITE_ORIGIN}${resolvedPath === '/' ? '/' : resolvedPath.replace(/\/+$/, '')}`);
  const resolvedImage = $derived.by(() => {
    const raw = (image || '/og-image.png').trim();
    // Social crawlers cannot fetch base64 data URIs — fall back to /og-image.png
    if (!raw || raw.startsWith('data:')) return `${SITE_ORIGIN}/og-image.png`;
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
    return `${SITE_ORIGIN}${raw.startsWith('/') ? raw : `/${raw}`}`;
  });

  const safeJsonLd = $derived(
    jsonLd ? JSON.stringify(jsonLd).replace(/</g, '\\u003c') : ''
  );
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={canonicalUrl} />

  <!-- Open Graph / URL Preview -->
  <meta property="og:type" content={type} />
  <meta property="og:site_name" content={SITE_NAME} />
  <meta property="og:locale" content="en_US" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonicalUrl} />
  <meta property="og:image" content={resolvedImage} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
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

  {#if safeJsonLd}
    {@html `<script type="application/ld+json">${safeJsonLd}</script>`}
  {/if}
</svelte:head>
