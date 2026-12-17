<script lang="ts">
  import { replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { Chip, Icon, Prose, SeoHead } from '$lib/v2';

  let { data } = $props();
  const post = $derived(data.post);

  let lang = $state<'en' | 'id'>('en');

  $effect(() => {
    lang = data.initialLang;
  });

  const activeTitle = $derived(lang === 'id' && post.titleId ? post.titleId : post.title);
  const activeExcerpt = $derived(lang === 'id' && post.excerptId ? post.excerptId : post.excerpt);
  const activeContent = $derived(lang === 'id' && data.contentId ? data.contentId : data.content);

  function setLang(next: 'en' | 'id') {
    if (next === 'id' && !post.hasIndonesian) return;
    lang = next;
    try {
      const nextUrl = new URL(page.url);
      if (next === 'id') {
        nextUrl.searchParams.set('lang', 'id');
      } else {
        nextUrl.searchParams.delete('lang');
      }
      replaceState(nextUrl, {});
    } catch {
      // ignore if router state isn't ready
    }
  }
</script>

<SeoHead
  title="{activeTitle} · Trian Damai"
  description={activeExcerpt}
  path={lang === 'id' && post.hasIndonesian ? `/blog/${post.slug}?lang=id` : `/blog/${post.slug}`}
  image={data.settings.seoOgImage}
  type="article"
  locale={lang === 'id' ? 'id_ID' : 'en_US'}
  alternateLocales={post.hasIndonesian ? [lang === 'id' ? 'en_US' : 'id_ID'] : []}
  alternates={post.hasIndonesian
    ? [
        { hreflang: 'en', href: `/blog/${post.slug}` },
        { hreflang: 'id', href: `/blog/${post.slug}?lang=id` },
        { hreflang: 'x-default', href: `/blog/${post.slug}` }
      ]
    : []}
  publishedTime={post.date}
  tags={post.tags}
  jsonLd={[
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: activeTitle,
      description: activeExcerpt,
      datePublished: post.date,
      inLanguage: lang === 'id' ? 'id-ID' : 'en-US',
      image: `https://trian.space${data.settings.seoOgImage.startsWith('/') ? data.settings.seoOgImage : `/${data.settings.seoOgImage}`}`,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `https://trian.space/blog/${post.slug}${lang === 'id' && post.hasIndonesian ? '?lang=id' : ''}`
      },
      keywords: post.tags.join(', '),
      author: { '@type': 'Person', name: 'Trian Damai', url: 'https://trian.space' }
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://trian.space/' },
        { '@type': 'ListItem', position: 2, name: 'Writing', item: 'https://trian.space/blog' },
        { '@type': 'ListItem', position: 3, name: activeTitle, item: `https://trian.space/blog/${post.slug}` }
      ]
    }
  ]}
/>

<article {lang}>
  <header>
    <div class="top-row">
      <a class="back" href="/blog"><Icon name="arrow_back" size={20} />Writing</a>

      {#if post.hasIndonesian}
        <div class="lang-switch" role="group" aria-label="Article language">
          <button
            type="button"
            class="lang-btn"
            class:active={lang === 'en'}
            aria-pressed={lang === 'en'}
            onclick={() => setLang('en')}
          >
            EN
          </button>
          <button
            type="button"
            class="lang-btn"
            class:active={lang === 'id'}
            aria-pressed={lang === 'id'}
            onclick={() => setLang('id')}
          >
            ID · Bahasa
          </button>
        </div>
      {/if}
    </div>

    <span class="date">{post.date}</span>
    <h1>{activeTitle}</h1>
    <p class="excerpt">{activeExcerpt}</p>
    <div class="chips">{#each post.tags as t (t)}<Chip size="sm">#{t}</Chip>{/each}</div>
  </header>
  <Prose content={activeContent} />
</article>

<style>
  article { display: flex; flex-direction: column; gap: 32px; min-width: 0; }
  header { display: flex; flex-direction: column; gap: 14px; padding-bottom: 28px; border-bottom: 1px solid var(--outline-v); }
  .top-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .back { display: inline-flex; align-items: center; gap: 6px; font: 600 14px/1 var(--font-body); text-decoration: none; color: var(--primary); width: fit-content; }

  .lang-switch {
    display: inline-flex;
    align-items: center;
    padding: 3px;
    border-radius: var(--r-full);
    background: var(--sc-low);
    border: 1px solid var(--outline-v);
    gap: 2px;
  }
  .lang-btn {
    border: 0;
    height: 30px;
    padding: 0 12px;
    border-radius: var(--r-full);
    background: transparent;
    color: var(--on-surface-v);
    font: 600 12px/1 var(--font-mono);
    letter-spacing: .02em;
    cursor: pointer;
    transition: background-color .2s, color .2s;
  }
  .lang-btn:hover { color: var(--on-surface); }
  .lang-btn.active {
    background: var(--primary);
    color: var(--on-primary);
  }

  .date { font: 600 13px/1 var(--font-mono); color: var(--secondary); margin-top: 12px; }
  h1 { font-family: var(--font-display); font-size: clamp(2.6rem, 7vw, 5.2rem); line-height: .92; letter-spacing: -.03em; font-weight: 900; font-variation-settings: 'wdth' 40, 'opsz' 144, 'wght' 900; max-width: 18ch; }
  .excerpt { font-size: 19px; color: var(--on-surface-v); max-width: 56ch; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
</style>
