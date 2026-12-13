<script lang="ts">
  import { Button, Icon, snackbar } from '$lib/v2';
  import { EMAIL, GITHUB, LINKEDIN, RESUMES } from '$lib/v2/content';

  type Props = {
    includeResume?: boolean;
    onNavigate?: () => void;
  };
  let { includeResume = true, onNavigate }: Props = $props();

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      snackbar.show(`Copied ${EMAIL}`);
    } catch {
      snackbar.show(EMAIL);
    }
  }
</script>

<div class="contact-card">
  <div class="primary-row">
    <div>
      <div class="k">direct email</div>
      <div class="email">{EMAIL}</div>
    </div>
    <div class="btns">
      <Button variant="filled" size="sm" icon="content_copy" onclick={copyEmail}>Copy email</Button>
      <Button variant="tonal" size="sm" icon="mail" href="mailto:{EMAIL}">Email</Button>
    </div>
  </div>

  <div class="links">
    <a class="link-tile" href={GITHUB} target="_blank" rel="noopener noreferrer">
      <Icon name="code" />
      <span>GitHub</span>
      <span class="arrow">↗</span>
    </a>
    <a class="link-tile" href={LINKEDIN} target="_blank" rel="noopener noreferrer">
      <Icon name="work" />
      <span>LinkedIn</span>
      <span class="arrow">↗</span>
    </a>
    <a class="link-tile" href="/contact" onclick={onNavigate}>
      <Icon name="chat" />
      <span>Contact page</span>
      <span class="arrow">→</span>
    </a>
  </div>

  {#if includeResume}
    <div class="resumes">
      <div class="k">résumé pdfs</div>
      <div class="resume-btns">
        {#each RESUMES as r (r.href)}
          <Button variant="outlined" size="sm" icon="download" href={r.href} target="_blank" rel="noopener noreferrer">
            {r.label}
          </Button>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .contact-card {
    background: var(--sc-low);
    border-radius: var(--r-xl);
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .primary-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .k {
    font: 600 11px/1.2 var(--font-mono);
    color: var(--on-surface-v);
    text-transform: uppercase;
    letter-spacing: .04em;
  }
  .email {
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 700;
    margin-top: 2px;
  }
  .btns {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .links {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .link-tile {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 14px;
    border-radius: var(--r-lg);
    background: var(--sc);
    text-decoration: none;
    font-size: 14px;
    font-weight: 600;
    transition: background-color .2s;
  }
  .link-tile:hover { background: var(--sc-high); }
  .link-tile :global(.msr) { font-size: 18px; color: var(--primary); }
  .arrow { margin-left: auto; color: var(--on-surface-v); font-family: var(--font-mono); }

  .resumes {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid var(--outline-v);
  }
  .resume-btns {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  @media (max-width: 680px) {
    .links { grid-template-columns: minmax(0, 1fr); }
  }
</style>
