<script lang="ts">
  import { Button, Chip, Icon, Shape, snackbar } from '$lib/v2';
  import { isExternalUrl, type NomiCatalogBlock } from '../nomi-blocks';
  import HeroIntroBlock from './HeroIntroBlock.svelte';

  type Props = {
    block: NomiCatalogBlock;
    onNavigate?: () => void;
    onSend?: (prompt: string) => void;
    disabled?: boolean;
  };
  let { block, onNavigate, onSend, disabled = false }: Props = $props();

  async function copyEmail(email: string) {
    try {
      await navigator.clipboard.writeText(email);
      snackbar.show(`Copied ${email}`);
    } catch {
      snackbar.show(email);
    }
  }
</script>

{#if block.type === 'HeroIntro'}
  <HeroIntroBlock props={block.props} {onNavigate} />
{:else if block.type === 'ProjectCard'}
  <article class="project-card">
    <h4>{block.props.title}</h4>
    {#if block.props.summary}<p>{block.props.summary}</p>{/if}
    {#if block.props.tags.length > 0}
      <div class="tags">
        {#each block.props.tags as tag (tag)}
          <Chip size="sm">{tag}</Chip>
        {/each}
      </div>
    {/if}
    {#if block.props.liveUrl || block.props.repoUrl}
      <div class="actions">
        {#if block.props.liveUrl}
          {@const ext = isExternalUrl(block.props.liveUrl)}
          <Button
            variant="filled"
            size="sm"
            trailingIcon={ext ? 'open_in_new' : 'arrow_forward'}
            href={block.props.liveUrl}
            target={ext ? '_blank' : undefined}
            rel={ext ? 'noopener noreferrer' : undefined}
            onclick={ext ? undefined : onNavigate}
          >
            Open
          </Button>
        {/if}
        {#if block.props.repoUrl}
          {@const ext = isExternalUrl(block.props.repoUrl)}
          <Button
            variant="outlined"
            size="sm"
            icon="code"
            href={block.props.repoUrl}
            target={ext ? '_blank' : undefined}
            rel={ext ? 'noopener noreferrer' : undefined}
            onclick={ext ? undefined : onNavigate}
          >
            Source
          </Button>
        {/if}
      </div>
    {/if}
  </article>
{:else if block.type === 'ProjectGrid'}
  <div class="project-grid">
    {#each block.props.items as item (item.title)}
      <article class="project-card">
        <h4>{item.title}</h4>
        {#if item.summary}<p>{item.summary}</p>{/if}
        {#if item.tags.length > 0}
          <div class="tags">
            {#each item.tags as tag (tag)}
              <span class="tag">{tag}</span>
            {/each}
          </div>
        {/if}
        {#if item.liveUrl || item.repoUrl}
          <div class="actions">
            {#if item.liveUrl}
              {@const ext = isExternalUrl(item.liveUrl)}
              <Button
                variant="tonal"
                size="sm"
                trailingIcon={ext ? 'open_in_new' : 'arrow_forward'}
                href={item.liveUrl}
                target={ext ? '_blank' : undefined}
                rel={ext ? 'noopener noreferrer' : undefined}
                onclick={ext ? undefined : onNavigate}
              >
                View
              </Button>
            {/if}
            {#if item.repoUrl}
              {@const ext = isExternalUrl(item.repoUrl)}
              <Button
                variant="outlined"
                size="sm"
                icon="code"
                href={item.repoUrl}
                target={ext ? '_blank' : undefined}
                rel={ext ? 'noopener noreferrer' : undefined}
                onclick={ext ? undefined : onNavigate}
              >
                Code
              </Button>
            {/if}
          </div>
        {/if}
      </article>
    {/each}
  </div>
{:else if block.type === 'Timeline'}
  <ol class="timeline">
    {#each block.props.items as item (item.company + item.period + item.role)}
      <li class="tl-item">
        <div class="tl-head">
          {#if item.period}<span class="period">{item.period}</span>{/if}
          <div class="tl-title">
            <strong>{item.role}</strong>
            {#if item.company}<span>{item.company}</span>{/if}
          </div>
        </div>
        {#if item.highlights.length > 0}
          <ul>
            {#each item.highlights as h (h)}
              <li>{h}</li>
            {/each}
          </ul>
        {/if}
      </li>
    {/each}
  </ol>
{:else if block.type === 'SkillGroup'}
  <section class="skill-card">
    <h4>
      <Shape name="clover4" size="22px" color="var(--primary)" />
      {block.props.category}
    </h4>
    <div class="tags">
      {#each block.props.skills as skill (skill)}
        <span class="skill-pill">{skill}</span>
      {/each}
    </div>
  </section>
{:else if block.type === 'ContactCTA'}
  <section class="contact-cta">
    <div>
      <h4>{block.props.title}</h4>
      {#if block.props.description}<p>{block.props.description}</p>{/if}
    </div>
    <div class="actions">
      {#if block.props.email}
        <Button variant="filled" size="sm" icon="content_copy" onclick={() => copyEmail(block.props.email!)}>
          Copy {block.props.email}
        </Button>
        <Button variant="tonal" size="sm" icon="mail" href="mailto:{block.props.email}">
          Email
        </Button>
      {/if}
      {#if block.props.bookingUrl}
        {@const ext = isExternalUrl(block.props.bookingUrl)}
        <Button
          variant="outlined"
          size="sm"
          trailingIcon={ext ? 'open_in_new' : 'arrow_forward'}
          href={block.props.bookingUrl}
          target={ext ? '_blank' : undefined}
          rel={ext ? 'noopener noreferrer' : undefined}
          onclick={ext ? undefined : onNavigate}
        >
          Schedule
        </Button>
      {/if}
      <Button variant="outlined" size="sm" icon="chat" href="/contact" onclick={onNavigate}>
        Contact page
      </Button>
    </div>
  </section>
{:else if block.type === 'LinkList'}
  <ul class="link-list">
    {#each block.props.items as item (item.url + item.label)}
      {@const ext = isExternalUrl(item.url)}
      <li>
        <a
          class="link-row"
          href={item.url}
          target={ext ? '_blank' : undefined}
          rel={ext ? 'noopener noreferrer' : undefined}
          onclick={ext ? undefined : onNavigate}
        >
          <div class="link-copy">
            <strong>{item.label}</strong>
            {#if item.description}<span>{item.description}</span>{/if}
          </div>
          <span class="link-ico"><Icon name={ext ? 'open_in_new' : 'arrow_forward'} /></span>
        </a>
      </li>
    {/each}
  </ul>
{:else if block.type === 'FollowUpPrompts'}
  <div class="followup-wrap">
    {#if block.props.title}
      <div class="followup-title">{block.props.title}</div>
    {/if}
    <div class="followups" role="group" aria-label={block.props.title ?? 'Follow-up questions'}>
      {#each block.props.items as item (item.prompt)}
        <button
          type="button"
          class="followup-btn"
          disabled={disabled || !onSend}
          onclick={() => onSend?.(item.prompt)}
        >
          <Icon name="subdirectory_arrow_right" />
          <span>{item.label}</span>
        </button>
      {/each}
    </div>
  </div>
{/if}

<style>
  .project-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .project-card,
  .skill-card,
  .contact-cta {
    background: var(--sc-low);
    border-radius: var(--r-xl);
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }
  .project-card h4,
  .skill-card h4,
  .contact-cta h4 {
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 750;
    line-height: 1.15;
  }
  .skill-card h4 {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .project-card p,
  .contact-cta p {
    font-size: 14px;
    color: var(--on-surface-v);
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .tag,
  .skill-pill {
    font: 500 12px/1 var(--font-mono);
    padding: 6px 10px;
    border-radius: var(--r-full);
    background: var(--sc-highest);
    color: var(--on-surface);
  }
  .skill-pill {
    background: var(--primary-c);
    color: var(--on-primary-c);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: auto;
    padding-top: 4px;
  }

  .timeline {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .tl-item {
    background: var(--sc-low);
    border-radius: var(--r-lg);
    padding: 14px 18px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .tl-item:first-child { border-radius: var(--r-xl) var(--r-xl) var(--r-sm) var(--r-sm); }
  .tl-item:last-child { border-radius: var(--r-sm) var(--r-sm) var(--r-xl) var(--r-xl); }
  .tl-head {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 6px 12px;
    align-items: baseline;
  }
  .period {
    font: 500 12px/1.2 var(--font-mono);
    color: var(--on-surface-v);
  }
  .tl-title {
    display: flex;
    flex-direction: column;
  }
  .tl-title strong { font-size: 15.5px; }
  .tl-title span { font-size: 13.5px; color: var(--on-surface-v); }
  .tl-item ul {
    margin: 0;
    padding-left: 18px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 13.5px;
    color: var(--on-surface-v);
  }

  .link-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .link-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
    border-radius: var(--r-xl);
    background: var(--sc-low);
    text-decoration: none;
    color: inherit;
    transition: background-color .2s;
  }
  .link-row:hover { background: var(--sc); }
  .link-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .link-copy strong { font-size: 15px; }
  .link-copy span { font-size: 13px; color: var(--on-surface-v); }
  .link-ico {
    display: grid;
    place-items: center;
    color: var(--primary);
    flex-shrink: 0;
  }
  .link-ico :global(.msr) { font-size: 18px; }

  .followup-wrap {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .followup-title {
    font: 600 11.5px/1.2 var(--font-mono);
    color: var(--on-surface-v);
  }
  .followups {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .followup-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 7px 13px;
    border-radius: var(--r-full);
    border: 1px solid var(--outline-v);
    background: transparent;
    color: var(--on-surface-v);
    font: 500 13px/1.2 var(--font-body);
    text-align: left;
    cursor: pointer;
    transition: background-color .2s, color .2s, border-color .2s;
  }
  .followup-btn:hover:not(:disabled) {
    background: var(--sc);
    color: var(--on-surface);
    border-color: var(--primary);
  }
  .followup-btn:disabled {
    opacity: .5;
    cursor: not-allowed;
  }
  .followup-btn :global(.msr) {
    font-size: 16px;
    color: var(--primary);
    flex-shrink: 0;
  }

  @media (max-width: 720px) {
    .project-grid { grid-template-columns: minmax(0, 1fr); }
  }
</style>
