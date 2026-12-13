<script lang="ts">
  import type { AiContextData, GenerativeBlock } from '../types';
  import { isNomiCatalogBlock } from '../nomi-blocks';
  import NomiCatalogBlock from './NomiCatalogBlock.svelte';
  import ProfileBlock from './ProfileBlock.svelte';
  import StatsBlock from './StatsBlock.svelte';
  import ProjectsBlock from './ProjectsBlock.svelte';
  import ExperienceBlock from './ExperienceBlock.svelte';
  import SkillsBlock from './SkillsBlock.svelte';
  import BlogBlock from './BlogBlock.svelte';
  import OutdoorsBlock from './OutdoorsBlock.svelte';
  import ContactBlock from './ContactBlock.svelte';

  type Props = {
    block: GenerativeBlock;
    context: AiContextData;
    onNavigate?: () => void;
    onSend?: (prompt: string) => void;
    disabled?: boolean;
  };
  let { block, context, onNavigate, onSend, disabled = false }: Props = $props();
</script>

<div class="gen-block">
  {#if isNomiCatalogBlock(block)}
    <NomiCatalogBlock {block} {onNavigate} {onSend} {disabled} />
  {:else if block.type === 'profile'}
    <ProfileBlock highlight={block.highlight} {onNavigate} />
  {:else if block.type === 'stats'}
    <StatsBlock />
  {:else if block.type === 'projects'}
    <ProjectsBlock slugs={block.slugs} filter={block.filter} {onNavigate} />
  {:else if block.type === 'project-detail'}
    <ProjectsBlock slug={block.slug} {onNavigate} />
  {:else if block.type === 'experience'}
    <ExperienceBlock company={block.company} limit={block.limit} />
  {:else if block.type === 'skills'}
    <SkillsBlock category={block.category} level={block.level} />
  {:else if block.type === 'blog'}
    <BlogBlock posts={context.posts} limit={block.limit} {onNavigate} />
  {:else if block.type === 'outdoors'}
    <OutdoorsBlock trailId={block.trailId} {onNavigate} />
  {:else if block.type === 'contact'}
    <ContactBlock includeResume={block.includeResume} {onNavigate} />
  {/if}
</div>

<style>
  .gen-block {
    opacity: 1;
    translate: 0 0;
    transition: opacity .35s ease-out, translate .4s var(--spring-fast);
  }
  @starting-style {
    .gen-block {
      opacity: 0;
      translate: 0 12px;
    }
  }
</style>
