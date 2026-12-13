<script lang="ts">
  import { Button, Icon, Shape } from '$lib/v2';
  import { RESUMES } from '$lib/v2/content';

  type Props = {
    highlight?: 'bio' | 'now' | 'origin';
    onNavigate?: () => void;
  };
  let { highlight = 'bio', onNavigate }: Props = $props();
</script>

<div class="profile-card">
  <div class="banner">
    <div class="id-row">
      <Shape name="cookie9" size="56px" color="var(--hero-ink)" motion="spin" speed={32}>
        <span class="monogram">TD</span>
      </Shape>
      <div>
        <div class="eyebrow">Software Engineer · Jakarta, ID</div>
        <h3>Trian Damai</h3>
      </div>
    </div>
    <p class="bio">
      Originally from a small village in East Kalimantan, Borneo — started by cracking open APKs and
      tweaking smali, now building production Android banking apps by day and shipping web products,
      Rust agents, and self-hosted tools on the side.
    </p>
    <div class="actions">
      <Button variant="ink" size="sm" icon="person" href="/about" onclick={onNavigate}>Full story</Button>
      <Button variant="ink-outline" size="sm" icon="description" href={RESUMES[0].href} target="_blank" rel="noopener noreferrer">Résumé</Button>
    </div>
  </div>

  <div class="now-grid" data-highlight={highlight}>
    <div class="tile">
      <Shape name="cookie4" size="38px" color="var(--primary-c)">
        <span class="ico c1"><Icon name="account_balance" /></span>
      </Shape>
      <div>
        <div class="k">day job</div>
        <div class="v">Android features at Bank Mandiri</div>
      </div>
    </div>
    <div class="tile">
      <Shape name="clover4" size="38px" color="var(--tertiary-c)">
        <span class="ico c2"><Icon name="bolt" /></span>
      </Shape>
      <div>
        <div class="k">building & learning</div>
        <div class="v">Rust, Axum, Shipyard & Nomi</div>
      </div>
    </div>
    <a class="tile link" href="/outdoors" onclick={onNavigate}>
      <Shape name="flower" size="38px" color="var(--secondary-c)">
        <span class="ico c3"><Icon name="landscape" /></span>
      </Shape>
      <div>
        <div class="k">off-screen</div>
        <div class="v">Hiking volcanoes across Java →</div>
      </div>
    </a>
  </div>
</div>

<style>
  .profile-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .banner {
    background: var(--grad);
    color: var(--hero-ink);
    border-radius: var(--r-xl) var(--r-xl) var(--r-md) var(--r-md);
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .id-row {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .monogram {
    font: 800 18px/1 var(--font-mono);
    color: var(--primary);
    letter-spacing: -.04em;
  }
  .eyebrow {
    font: 600 12px/1.2 var(--font-mono);
    opacity: .85;
  }
  h3 {
    font-family: var(--font-display);
    font-size: 28px;
    font-weight: 800;
    line-height: 1.05;
    letter-spacing: -.025em;
    margin-top: 2px;
  }
  .bio {
    font-size: 15px;
    line-height: 1.5;
    max-width: 60ch;
    opacity: .92;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .now-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
  .tile {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px 16px;
    background: var(--sc-low);
    border-radius: var(--r-lg);
    text-decoration: none;
    color: inherit;
    transition: background-color .2s, border-radius .4s var(--spring);
  }
  .tile.link:hover {
    background: var(--sc);
    border-radius: var(--r-xl);
  }
  .ico { display: grid; place-items: center; }
  .ico :global(.msr) { font-size: 19px; }
  .c1 { color: var(--on-primary-c); }
  .c2 { color: var(--on-tertiary-c); }
  .c3 { color: var(--on-secondary-c); }
  .k { font: 600 11px/1.2 var(--font-mono); color: var(--on-surface-v); }
  .v { font-size: 14px; font-weight: 600; line-height: 1.3; margin-top: 3px; }

  @media (max-width: 720px) {
    .now-grid { grid-template-columns: minmax(0, 1fr); }
  }
</style>
