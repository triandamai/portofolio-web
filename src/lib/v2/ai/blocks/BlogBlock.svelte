<script lang="ts">
  import type { Post } from '$lib/content/blog';
  import { Button, Icon } from '$lib/v2';

  type Props = {
    posts: Post[];
    limit?: number;
    onNavigate?: () => void;
  };
  let { posts, limit = 6, onNavigate }: Props = $props();

  const visiblePosts = $derived(posts.slice(0, limit));
</script>

<div class="blog-wrap">
  {#if visiblePosts.length > 0}
    <ul class="list" aria-label="Blog posts">
      {#each visiblePosts as post (post.slug)}
        <li>
          <a class="post" href="/blog/{post.slug}" onclick={onNavigate}>
            <div class="top">
              <span class="date">{post.date}</span>
              <span class="tags">{post.tags.slice(0, 3).join(' · ')}</span>
            </div>
            <h4>{post.title}</h4>
            {#if post.excerpt}
              <p>{post.excerpt}</p>
            {/if}
            <span class="read">Read article <Icon name="arrow_forward" /></span>
          </a>
        </li>
      {/each}
    </ul>
  {:else}
    <div class="empty">No published posts available yet.</div>
  {/if}

  <div class="footer">
    <Button variant="tonal" size="sm" trailingIcon="arrow_forward" href="/blog" onclick={onNavigate}>
      Browse all writing
    </Button>
  </div>
</div>

<style>
  .blog-wrap {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .post {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 16px 18px;
    background: var(--sc-low);
    border-radius: var(--r-xl);
    text-decoration: none;
    color: inherit;
    transition: background-color .2s, transform .3s var(--spring-fast);
  }
  .post:hover {
    background: var(--sc);
    transform: translateY(-1px);
  }
  .top {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    font: 600 11.5px/1 var(--font-mono);
    color: var(--on-surface-v);
  }
  h4 {
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 750;
    line-height: 1.15;
  }
  p {
    font-size: 13.5px;
    color: var(--on-surface-v);
  }
  .read {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font: 600 12.5px/1 var(--font-mono);
    color: var(--primary);
    margin-top: 4px;
  }
  .read :global(.msr) { font-size: 16px; }
  .empty {
    padding: 18px;
    border-radius: var(--r-xl);
    background: var(--sc-low);
    color: var(--on-surface-v);
    font-size: 14px;
  }
  .footer {
    display: flex;
    justify-content: flex-end;
  }
</style>
