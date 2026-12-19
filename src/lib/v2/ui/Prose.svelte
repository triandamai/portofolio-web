<script lang="ts">
  import { renderMarkdown } from '$lib/utils/markdown';

  let { content }: { content: string } = $props();

  /**
   * Retarget legacy markdown section links to their current locations.
   */
  function retarget(html: string): string {
    return html.replace(/<a href="(\/[^"]*)"/g, (match, href: string) => {
      if (/^\/experience\/?$/.test(href)) return `<a href="/#experience"`;
      if (/^\/skills\/?$/.test(href)) return `<a href="/#skills"`;
      if (/^\/resume\/?$/.test(href)) return `<a href="/resume/Trian_Damai_Resume_Software_Engineer.pdf"`;
      return match;
    });
  }

  /**
   * Content files are hard-wrapped at ~90 chars and the shared renderer turns every
   * line into its own <p>. Join soft-wrapped lines back into one paragraph first,
   * while leaving raw fences and pre-highlighted `<div class="code-block">` blocks intact.
   */
  function unwrap(md: string): string {
    const block = /^(#|-|\||!\[|>|```|---|\d+\.\s|<)/;
    const out: string[] = [];
    let fenced = false;
    let inCodeDiv = false;

    for (const line of md.replace(/\r\n/g, '\n').split('\n')) {
      if (line.includes('<div class="code-block"')) {
        inCodeDiv = !line.includes('</pre></div>');
        out.push(line);
        continue;
      }
      if (inCodeDiv) {
        out.push(line);
        if (line.includes('</pre></div>')) inCodeDiv = false;
        continue;
      }

      if (line.startsWith('```')) {
        fenced = !fenced;
        out.push(line);
        continue;
      }
      if (fenced) {
        out.push(line);
        continue;
      }

      if (line.includes('<pre')) {
        inCodeDiv = !line.includes('</pre>');
        out.push(line);
        continue;
      }

      const prev = out[out.length - 1];
      if (prev && line.trim() && !block.test(line) && !block.test(prev) && prev.trim()) {
        out[out.length - 1] = `${prev} ${line.trim()}`;
      } else {
        out.push(line);
      }
    }
    return out.join('\n');
  }

  async function handleProseClick(e: MouseEvent) {
    const target = e.target as HTMLElement | null;
    const btn = target?.closest<HTMLButtonElement>('[data-copy-code]');
    if (!btn) return;
    const codeBlock = btn.closest('.code-block');
    const codeEl = codeBlock?.querySelector('pre code') ?? codeBlock?.querySelector('pre');
    const text = codeEl?.textContent ?? '';
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      const prev = btn.textContent;
      btn.textContent = 'Copied';
      btn.dataset.copied = 'true';
      setTimeout(() => {
        btn.textContent = prev || 'Copy';
        delete btn.dataset.copied;
      }, 1800);
    } catch {
      btn.textContent = 'Failed';
      setTimeout(() => {
        btn.textContent = 'Copy';
      }, 1500);
    }
  }

  let container: HTMLDivElement | null = $state(null);

  $effect(() => {
    const el = container;
    if (!el) return;
    el.addEventListener('click', handleProseClick);
    return () => el.removeEventListener('click', handleProseClick);
  });

  const html = $derived(retarget(renderMarkdown(unwrap(content))));
</script>

<div class="prose" bind:this={container}>
  {@html html}
</div>

<style>
  .prose { max-width: 68ch; font-size: 17px; line-height: 1.7; color: var(--on-surface); min-width: 0; }
  .prose :global(h1) { display: none; }
  .prose :global(h2) {
    font-family: var(--font-display); font-size: 28px; line-height: 1.1; letter-spacing: -.015em;
    font-weight: 750; font-variation-settings: 'wdth' 75, 'wght' 750, 'opsz' 36;
    margin: 48px 0 12px;
  }
  .prose :global(h3) { font: 600 13px/1.2 var(--font-mono); letter-spacing: .04em; color: var(--secondary); text-transform: uppercase; margin: 28px 0 8px; }
  .prose :global(p) { margin: 12px 0; color: var(--on-surface-v); }
  .prose :global(strong) { color: var(--on-surface); font-weight: 650; }
  .prose :global(a) { color: var(--primary); text-decoration-thickness: 2px; text-underline-offset: 3px; text-decoration-color: color-mix(in srgb, var(--primary) 35%, transparent); }
  .prose :global(a:hover) { text-decoration-color: var(--primary); }
  .prose :global(p > code), .prose :global(li > code), .prose :global(td > code), .prose :global(blockquote > code) {
    font: 500 .88em/1 var(--font-mono); background: var(--sc-high); padding: 3px 7px; border-radius: var(--r-sm);
  }
  .prose :global(ul), .prose :global(ol) { padding-left: 0; margin: 14px 0; display: flex; flex-direction: column; gap: 8px; }
  .prose :global(ul) { list-style: none; }
  .prose :global(ul > li) { position: relative; padding-left: 26px; color: var(--on-surface-v); }
  .prose :global(ul > li::before) {
    content: ''; position: absolute; left: 4px; top: .55em; width: 10px; height: 10px;
    background: var(--grad-strong); border-radius: 3px; transform: rotate(45deg);
  }
  .prose :global(ol) { list-style: decimal; padding-left: 24px; color: var(--on-surface-v); }
  .prose :global(ol > li) { padding-left: 4px; color: var(--on-surface-v); }
  .prose :global(ol > li::marker) { color: var(--primary); font: 600 .92em/1 var(--font-mono); }
  .prose :global(blockquote) {
    margin: 12px 0 28px; padding: 4px 0 4px 24px; position: relative;
    font-family: var(--font-display); font-size: clamp(20px, 2.3vw, 26px); line-height: 1.3; letter-spacing: -.01em;
    font-variation-settings: 'wdth' 85, 'wght' 520, 'opsz' 36; color: var(--on-surface);
  }
  .prose :global(blockquote::before) { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 5px; border-radius: var(--r-full); background: var(--grad-strong); }
  .prose :global(hr) { border: 0; height: 1px; background: var(--outline-v); margin: 40px 0; }
  .prose :global(.prose-img) { display: block; width: 100%; height: auto; border-radius: var(--r-xl); margin: 20px 0; background: var(--sc-high); }
  .prose :global(.screenshot-grid) {
    display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory;
    margin: 20px 0; padding-bottom: 8px; max-width: 100%;
  }
  .prose :global(.screenshot-grid .prose-img) {
    flex: 0 0 auto; width: auto; height: 340px; max-width: 85%; margin: 0; object-fit: cover; object-position: top;
    scroll-snap-align: start; border-radius: var(--r-lg);
  }
  .prose :global(.screenshot-grid .prose-img:first-child) { border-radius: var(--r-xxl) var(--r-lg) var(--r-lg) var(--r-xxl); }
  .prose :global(table) { width: 100%; border-collapse: collapse; font-size: 15px; margin: 20px 0; display: block; overflow-x: auto; }
  .prose :global(th) { text-align: left; font: 600 12px/1 var(--font-mono); color: var(--on-surface-v); padding: 10px 12px; border-bottom: 1px solid var(--outline-v); }
  .prose :global(td) { padding: 10px 12px; border-bottom: 1px solid var(--outline-v); color: var(--on-surface-v); }

  /* Tokyo Night Code Blocks */
  .prose :global(.code-block) {
    margin: 24px 0;
    border-radius: var(--r-lg);
    overflow: hidden;
    background: #1a1b26;
    border: 1px solid rgba(169, 177, 214, 0.14);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.16);
  }
  .prose :global(.code-block__header) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 9px 14px;
    background: #16161e;
    border-bottom: 1px solid rgba(169, 177, 214, 0.1);
  }
  .prose :global(.code-block__meta) {
    display: inline-flex;
    align-items: center;
    gap: 10px;
  }
  .prose :global(.code-block__dots) {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .prose :global(.code-block__dots span) {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: rgba(169, 177, 214, 0.25);
  }
  .prose :global(.code-block__dots span:nth-child(1)) { background: #f7768e; opacity: .75; }
  .prose :global(.code-block__dots span:nth-child(2)) { background: #e0af68; opacity: .75; }
  .prose :global(.code-block__dots span:nth-child(3)) { background: #9ece6a; opacity: .75; }
  .prose :global(.code-block__lang) {
    font: 600 11.5px/1 var(--font-mono);
    letter-spacing: .04em;
    text-transform: uppercase;
    color: #9aa5ce;
  }
  .prose :global(.code-block__copy) {
    border: 1px solid rgba(169, 177, 214, 0.18);
    background: rgba(169, 177, 214, 0.06);
    color: #a9b1d6;
    border-radius: 6px;
    padding: 4px 10px;
    font: 550 11.5px/1 var(--font-mono);
    cursor: pointer;
    transition: background-color .15s, color .15s, border-color .15s;
  }
  .prose :global(.code-block__copy:hover) {
    background: rgba(169, 177, 214, 0.16);
    color: #c0caf5;
    border-color: rgba(169, 177, 214, 0.35);
  }
  .prose :global(.code-block__copy[data-copied='true']) {
    background: rgba(158, 206, 106, 0.18);
    color: #9ece6a;
    border-color: rgba(158, 206, 106, 0.4);
  }
  .prose :global(.code-block .shiki),
  .prose :global(.code-block__plain) {
    background: transparent !important;
    margin: 0;
    padding: 16px 18px;
    overflow-x: auto;
    font: 400 13.5px/1.65 var(--font-mono);
    tab-size: 2;
    color: #c0caf5;
  }
  .prose :global(.code-block pre code) {
    background: none !important;
    padding: 0;
    border-radius: 0;
    font: inherit;
    color: inherit;
    display: block;
    white-space: pre;
  }
  .prose :global(.code-block .shiki .line) {
    display: inline-block;
    min-width: 100%;
  }

  @media (max-width: 840px) {
    .prose { font-size: 16px; }
    .prose :global(.screenshot-grid .prose-img) { height: 260px; }
  }
</style>
