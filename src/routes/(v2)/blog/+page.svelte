<script lang="ts">
  import { Card, Chip, Icon, SectionHeader, SeoHead } from '$lib/v2';
  import { liveContent } from '$lib/v2/stores/liveContent.svelte';

  let { data } = $props();

  const settings = $derived(liveContent.settings ?? data.settings);
  const posts = $derived(liveContent.posts ?? data.posts);
</script>

<SeoHead
  title="Writing · Trian Damai"
  description="Notes by Trian Damai on Rust, Android and the things I figured out the hard way."
  image={settings.seoOgImage}
/>

<section>
  <SectionHeader level={1} file="blog/" title="Writing" description="Things I figured out the hard way, written down so I don't have to again." />
  <div class="posts">
    {#each posts as post, i (post.slug)}
      <Card href="/blog/{post.slug}" variant={i === 0 ? 'tertiary' : 'filled'} radius="var(--r-xxl) var(--r-xxl) var(--r-xxl) var(--r-sm)" class="post">
        <div class="meta-row">
          <span class="date">{post.date}</span>
          {#if post.hasIndonesian}<span class="lang-pill">EN · ID</span>{/if}
        </div>
        <h2>{post.title}</h2>
        <p>{post.excerpt}</p>
        <div class="foot">
          <div class="chips">{#each post.tags as t (t)}<Chip size="sm">#{t}</Chip>{/each}</div>
          <span class="read">Read <Icon name="arrow_forward" size={20} /></span>
        </div>
      </Card>
    {/each}
  </div>
</section>

<style>
  section { display: flex; flex-direction: column; gap: 28px; }
  .posts { display: flex; flex-direction: column; gap: 12px; }
  .posts :global(.post) { padding: clamp(24px, 3.5vw, 40px); gap: 12px; }
  .meta-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .date { font: 600 13px/1 var(--font-mono); opacity: .75; }
  .lang-pill {
    font: 700 11px/1 var(--font-mono);
    letter-spacing: .04em;
    padding: 4px 9px;
    border-radius: var(--r-full);
    background: color-mix(in srgb, currentColor 12%, transparent);
  }
  h2 { font-family: var(--font-display); font-size: clamp(28px, 4vw, 44px); line-height: 1; letter-spacing: -.02em; font-weight: 800; font-variation-settings: 'wdth' 60, 'wght' 800, 'opsz' 72; }
  p { max-width: 62ch; opacity: .85; }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chips :global(.chip) { color: inherit; box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 30%, transparent); }
  .read { display: inline-flex; align-items: center; gap: 6px; font-weight: 650; }
</style>
