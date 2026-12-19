<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Icon, appearance, snackbar } from '$lib/v2';
  import { SCHEMES, type SchemeId } from '$lib/v2/stores/appearance.svelte';
  import { liveContent } from '$lib/v2/stores/liveContent.svelte';
  import type { DefaultThemeMode, LanguageItem } from '$lib/content/portfolio-types';
  import type { SkillGroup, SkillLevel } from '$lib/content/skills';

  let { data, form } = $props();

  let defaultTheme = $state<DefaultThemeMode>('light');
  let defaultScheme = $state<SchemeId>('reef');
  let contactEmail = $state('');
  let githubUrl = $state('');
  let linkedinUrl = $state('');
  let seoTitle = $state('');
  let seoDescription = $state('');
  let seoOgImage = $state('/og-image.png');
  let aiSystemPrompt = $state('');
  let languages = $state<LanguageItem[]>([]);
  let skillGroups = $state<SkillGroup[]>([]);
  let saving = $state(false);
  let seeding = $state(false);
  let initialized = $state(false);

  $effect(() => {
    const src = form?.settings ?? data.settings;
    if (!initialized || form?.saved) {
      defaultTheme = src.defaultTheme;
      defaultScheme = src.defaultScheme;
      contactEmail = src.contactEmail;
      githubUrl = src.githubUrl;
      linkedinUrl = src.linkedinUrl;
      seoTitle = src.seoTitle;
      seoDescription = src.seoDescription;
      seoOgImage = src.seoOgImage;
      aiSystemPrompt = src.aiSystemPrompt;
      languages = src.languages.map((l) => ({ ...l }));
      skillGroups = src.skillGroups.map((g) => ({
        ...g,
        skills: g.skills.map((s) => ({ ...s }))
      }));
      initialized = true;
    }
  });

  $effect(() => {
    if (form?.saved) {
      if (form.settings) {
        appearance.applyDefaults({
          defaultTheme: form.settings.defaultTheme,
          defaultScheme: form.settings.defaultScheme
        });
      }
      liveContent.clear();
      snackbar.show('Site settings saved & synced to live site + knowledge base');
    }
    if (form?.seeded) {
      const s = form.seeded;
      snackbar.show(
        `Seeded (${s.backend}): ${s.projects} projects, ${s.trails} trails, ${s.experiences} roles, ${s.blogPosts} posts`
      );
    }
    if (form?.error) snackbar.show(form.error);
  });

  function addLanguage() {
    languages = [...languages, { name: '', note: '' }];
  }

  function removeLanguage(idx: number) {
    languages = languages.filter((_, i) => i !== idx);
  }

  function addGroup() {
    skillGroups = [
      ...skillGroups,
      { category: 'New Category', description: '', skills: [{ name: '', level: 'proficient', note: '' }] }
    ];
  }

  function removeGroup(idx: number) {
    skillGroups = skillGroups.filter((_, i) => i !== idx);
  }

  function addSkill(groupIdx: number) {
    skillGroups = skillGroups.map((g, i) =>
      i === groupIdx ? { ...g, skills: [...g.skills, { name: '', level: 'proficient' as SkillLevel, note: '' }] } : g
    );
  }

  function removeSkill(groupIdx: number, skillIdx: number) {
    skillGroups = skillGroups.map((g, i) =>
      i === groupIdx ? { ...g, skills: g.skills.filter((_, j) => j !== skillIdx) } : g
    );
  }
</script>

<svelte:head>
  <title>Settings · Workspace · Trian Damai</title>
</svelte:head>

<section class="settings-page">
  <header class="db-header">
    <div class="db-title-row">
      <span class="page-icon" aria-hidden="true"><Icon name="tune" size={28} /></span>
      <div>
        <h1>Site Settings</h1>
        <p class="db-desc">Configure default visitor theme, contact info, SEO preview, system &amp; languages, and tech stack. Changes update the live site and knowledge base on demand.</p>
      </div>
    </div>
  </header>

  <form
    method="POST"
    action="?/save"
    class="settings-form"
    use:enhance={() => {
      saving = true;
      return async ({ update }) => {
        saving = false;
        await update({ reset: false });
      };
    }}
  >
    <input type="hidden" name="defaultTheme" value={defaultTheme} />
    <input type="hidden" name="defaultScheme" value={defaultScheme} />
    <input type="hidden" name="languagesJson" value={JSON.stringify(languages)} />
    <input type="hidden" name="skillGroupsJson" value={JSON.stringify(skillGroups)} />

    <!-- 1. Default Visitor Theme & Scheme -->
    <section class="panel">
      <div class="panel-head">
        <h2><Icon name="palette" size={20} />Default Visitor Appearance</h2>
        <p>Applied automatically to first-time visitors before paint. Saving also resets your own browser's theme toggle so you immediately preview the new default.</p>
      </div>

      <div class="field-row">
        <span class="field-label">Default theme mode</span>
        <div class="mode-group" role="radiogroup" aria-label="Default theme mode">
          {#each [
            { value: 'light', label: 'Light (White)', icon: 'light_mode' },
            { value: 'dark', label: 'Dark', icon: 'dark_mode' },
            { value: 'system', label: 'Follow OS', icon: 'contrast' }
          ] as opt (opt.value)}
            <button
              type="button"
              role="radio"
              aria-checked={defaultTheme === opt.value}
              class="mode-btn"
              class:active={defaultTheme === opt.value}
              onclick={() => (defaultTheme = opt.value as DefaultThemeMode)}
            >
              <Icon name={opt.icon} size={18} />
              <span>{opt.label}</span>
            </button>
          {/each}
        </div>
      </div>

      <div class="field-row">
        <span class="field-label">Default color palette</span>
        <div class="scheme-grid" role="radiogroup" aria-label="Default color palette">
          {#each SCHEMES as scheme (scheme.id)}
            <button
              type="button"
              role="radio"
              aria-checked={defaultScheme === scheme.id}
              class="scheme-btn"
              class:active={defaultScheme === scheme.id}
              onclick={() => (defaultScheme = scheme.id)}
            >
              <span
                class="swatch"
                style:background="linear-gradient(120deg, {scheme.stops[0]}, {scheme.stops[1]}, {scheme.stops[2]}, {scheme.stops[3]})"
              ></span>
              <span>{scheme.name}</span>
            </button>
          {/each}
        </div>
      </div>
    </section>

    <!-- 2. Contact & Social Links -->
    <section class="panel">
      <div class="panel-head">
        <h2><Icon name="mail" size={20} />Contact &amp; Social</h2>
        <p>Displayed across the footer, contact page, AI assistant fallback, and knowledge base.</p>
      </div>

      <div class="form-grid">
        <label class="field">
          <span>Contact email</span>
          <input type="email" name="contactEmail" bind:value={contactEmail} required placeholder="you@domain.com" />
        </label>
        <label class="field">
          <span>GitHub URL</span>
          <input type="url" name="githubUrl" bind:value={githubUrl} placeholder="https://github.com/..." />
        </label>
        <label class="field">
          <span>LinkedIn URL</span>
          <input type="url" name="linkedinUrl" bind:value={linkedinUrl} placeholder="https://linkedin.com/in/..." />
        </label>
      </div>
    </section>

    <!-- 3. SEO & URL Preview -->
    <section class="panel">
      <div class="panel-head">
        <h2><Icon name="share" size={20} />Bio, SEO &amp; URL Link Preview</h2>
        <p>Controls your landing hero intro and the Open Graph / Twitter cards shown when your link is shared.</p>
      </div>

      <div class="form-grid">
        <label class="field full">
          <span>Default site title</span>
          <input type="text" name="seoTitle" bind:value={seoTitle} required />
        </label>
        <label class="field full">
          <span>Landing hero intro &amp; meta description</span>
          <textarea name="seoDescription" rows="3" bind:value={seoDescription}></textarea>
        </label>
        <label class="field full">
          <span>OG preview image URL (1200×630 PNG/JPG recommended)</span>
          <input type="text" name="seoOgImage" bind:value={seoOgImage} placeholder="/og-image.png" />
        </label>
      </div>

      {#if seoOgImage}
        <div class="og-preview">
          <img src={seoOgImage} alt="Open Graph preview" />
          <div class="og-meta">
            <span class="og-domain">trian.space</span>
            <strong>{seoTitle}</strong>
            <span>{seoDescription}</span>
          </div>
        </div>
      {/if}
    </section>

    <!-- 4. AI Persona / System Prompt -->
    <section class="panel">
      <div class="panel-head">
        <h2><Icon name="auto_awesome" size={20} />AI Persona &amp; System Prompt</h2>
        <p>Sent with every AI Mode question and embedded at the top of <code>/llms.txt</code> and <code>/knowledge-base.txt</code> so the assistant speaks directly as you in first person.</p>
      </div>

      <label class="field full">
        <span>System prompt</span>
        <textarea name="aiSystemPrompt" rows="6" bind:value={aiSystemPrompt}></textarea>
      </label>
    </section>

    <!-- 5. System & Languages -->
    <section class="panel">
      <div class="panel-head split">
        <div>
          <h2><Icon name="terminal" size={20} />System &amp; Languages</h2>
          <p>Programming languages &amp; systems shown to visitors and indexed by the assistant.</p>
        </div>
        <Button type="button" variant="tonal" size="sm" icon="add" onclick={addLanguage}>Add language</Button>
      </div>

      <div class="repeat-list">
        {#each languages as lang, i (i)}
          <div class="repeat-row lang-row">
            <input type="text" placeholder="Language (e.g. Kotlin)" bind:value={lang.name} aria-label="Language name" />
            <input type="text" placeholder="Short note" bind:value={lang.note} aria-label="Language note" />
            <button type="button" class="icon-act danger" onclick={() => removeLanguage(i)} aria-label="Remove language">
              <Icon name="delete" size={18} />
            </button>
          </div>
        {/each}
      </div>
    </section>

    <!-- 5. Tech Stack -->
    <section class="panel">
      <div class="panel-head split">
        <div>
          <h2><Icon name="layers" size={20} />Tech Stack</h2>
          <p>Grouped technologies with proficiency levels (Daily, Proficient, Exploring).</p>
        </div>
        <Button type="button" variant="tonal" size="sm" icon="add" onclick={addGroup}>Add category</Button>
      </div>

      <div class="group-list">
        {#each skillGroups as group, gi (gi)}
          <div class="group-card">
            <div class="group-top">
              <input type="text" class="group-title-in" bind:value={group.category} placeholder="Category (e.g. Mobile)" aria-label="Category name" />
              <input type="text" class="group-desc-in" bind:value={group.description} placeholder="Short description" aria-label="Category description" />
              <button type="button" class="icon-act danger" onclick={() => removeGroup(gi)} aria-label="Remove category">
                <Icon name="delete" size={18} />
              </button>
            </div>

            <div class="repeat-list">
              {#each group.skills as skill, si (si)}
                <div class="repeat-row skill-row">
                  <input type="text" bind:value={skill.name} placeholder="Tool / Framework" aria-label="Skill name" />
                  <select bind:value={skill.level} aria-label="Skill level">
                    <option value="daily">Daily</option>
                    <option value="proficient">Proficient</option>
                    <option value="exploring">Exploring</option>
                  </select>
                  <input type="text" bind:value={skill.note} placeholder="Note" aria-label="Skill note" />
                  <button type="button" class="icon-act danger" onclick={() => removeSkill(gi, si)} aria-label="Remove skill">
                    <Icon name="close" size={17} />
                  </button>
                </div>
              {/each}
            </div>

            <div class="group-foot">
              <button type="button" class="mini-add" onclick={() => addSkill(gi)}>
                <Icon name="add" size={15} />Add tool to {group.category || 'group'}
              </button>
            </div>
          </div>
        {/each}
      </div>
    </section>

    <div class="save-bar">
      <a class="kb-link" href="/knowledge-base.txt" target="_blank" rel="noopener noreferrer">
        <Icon name="open_in_new" size={16} />Inspect live knowledge-base.txt
      </a>
      <Button type="submit" variant="filled" size="md" icon="save" disabled={saving}>
        {saving ? 'Saving…' : 'Save all settings'}
      </Button>
    </div>
  </form>

  <!-- Data Seeder Panel -->
  <section class="panel seed-panel">
    <div class="panel-head split">
      <div>
        <h2><Icon name="database" size={20} />Seed Existing Portfolio Data</h2>
        <p>Populate <code>site_settings</code>, <code>projects</code>, <code>trails</code>, <code>experiences</code>, and <code>blog_posts</code> from your repo's hardcoded content files. Safe &amp; idempotent — existing records are preserved unless you reset.</p>
      </div>
      <div class="seed-actions">
        <form
          method="POST"
          action="?/seed"
          use:enhance={() => {
            seeding = true;
            return async ({ update }) => {
              seeding = false;
              await update({ reset: false });
            };
          }}
        >
          <input type="hidden" name="overwrite" value="false" />
          <Button type="submit" variant="tonal" size="sm" icon="publish" disabled={seeding}>
            {seeding ? 'Seeding…' : 'Seed missing defaults'}
          </Button>
        </form>
      </div>
    </div>
  </section>
</section>

<style>
  .settings-page {
    --nt-border: color-mix(in srgb, var(--on-surface) 11%, transparent);
    --nt-hover: color-mix(in srgb, var(--on-surface) 4.5%, transparent);
    --nt-subtle: color-mix(in srgb, var(--on-surface) 58%, transparent);
    display: flex;
    flex-direction: column;
    gap: 24px;
    max-width: 1020px;
    width: 100%;
  }

  .db-title-row { display: flex; align-items: flex-start; gap: 14px; }
  .page-icon {
    width: 44px; height: 44px; border-radius: var(--r-md); flex-shrink: 0;
    display: grid; place-items: center; background: var(--sc); color: var(--on-surface);
  }
  h1 { font-size: clamp(1.7rem, 3vw, 2.2rem); font-weight: 750; letter-spacing: -.025em; line-height: 1.15; }
  .db-desc { font-size: 14px; color: var(--nt-subtle); margin-top: 4px; max-width: 68ch; }

  .settings-form { display: flex; flex-direction: column; gap: 20px; }

  .panel {
    background: var(--sc-low);
    border: 1px solid var(--nt-border);
    border-radius: var(--r-xl);
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .panel-head { display: flex; flex-direction: column; gap: 4px; }
  .panel-head.split { flex-direction: row; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .panel-head h2 {
    display: inline-flex; align-items: center; gap: 8px;
    font-size: 17px; font-weight: 700; color: var(--on-surface);
  }
  .panel-head p { font-size: 13.5px; color: var(--nt-subtle); }

  .field-row { display: flex; flex-direction: column; gap: 8px; }
  .field-label { font: 600 12.5px/1.2 var(--font-mono); color: var(--nt-subtle); }

  .mode-group { display: flex; flex-wrap: wrap; gap: 8px; }
  .mode-btn, .scheme-btn {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 10px 14px; border-radius: var(--r-md);
    border: 1px solid var(--nt-border); background: var(--surface);
    color: var(--on-surface); font: 550 13.5px/1 var(--font-body);
    cursor: pointer; transition: border-color .15s, background-color .15s;
  }
  .mode-btn.active, .scheme-btn.active {
    border-color: var(--primary);
    background: var(--primary-c);
    color: var(--on-primary-c);
  }
  .scheme-grid { display: flex; flex-wrap: wrap; gap: 8px; }
  .swatch { width: 18px; height: 18px; border-radius: 50%; flex-shrink: 0; border: 1px solid rgba(0, 0, 0, .12); }

  .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .field.full { grid-column: 1 / -1; }
  .field span { font: 600 12.5px/1.2 var(--font-mono); color: var(--nt-subtle); }

  input[type='text'], input[type='email'], input[type='url'], textarea, select {
    width: 100%; padding: 10px 12px; border-radius: var(--r-sm);
    border: 1px solid var(--nt-border); background: var(--surface);
    color: var(--on-surface); font: 400 14px/1.4 var(--font-body);
  }
  input:focus, textarea:focus, select:focus {
    outline: none; border-color: var(--primary);
  }

  .og-preview {
    display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 14px; align-items: center;
    padding: 12px; border-radius: var(--r-lg); border: 1px solid var(--nt-border); background: var(--surface);
  }
  .og-preview img { width: 100%; aspect-ratio: 1200 / 630; object-fit: cover; border-radius: var(--r-sm); background: var(--sc); }
  .og-meta { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .og-domain { font: 600 11px/1 var(--font-mono); color: var(--nt-subtle); text-transform: uppercase; }
  .og-meta strong { font-size: 15px; line-height: 1.25; }
  .og-meta span:last-child { font-size: 13px; color: var(--nt-subtle); }

  .repeat-list { display: flex; flex-direction: column; gap: 8px; }
  .repeat-row { display: grid; gap: 8px; align-items: center; }
  .lang-row { grid-template-columns: minmax(140px, 220px) minmax(0, 1fr) 34px; }
  .skill-row { grid-template-columns: minmax(130px, 190px) 130px minmax(0, 1fr) 34px; }

  .group-list { display: flex; flex-direction: column; gap: 14px; }
  .group-card {
    background: var(--surface); border: 1px solid var(--nt-border); border-radius: var(--r-lg);
    padding: 16px; display: flex; flex-direction: column; gap: 12px;
  }
  .group-top { display: grid; grid-template-columns: minmax(140px, 220px) minmax(0, 1fr) 34px; gap: 8px; align-items: center; }
  .group-title-in { font-weight: 650 !important; }
  .group-foot { display: flex; justify-content: flex-start; }
  .mini-add {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 6px 10px; border-radius: 6px; border: 1px dashed var(--nt-border);
    background: transparent; color: var(--nt-subtle); font: 550 12.5px/1 var(--font-body);
    cursor: pointer;
  }
  .mini-add:hover { color: var(--on-surface); border-color: var(--primary); }

  .icon-act {
    width: 34px; height: 34px; border-radius: 8px; border: 0;
    background: transparent; color: var(--nt-subtle);
    display: grid; place-items: center; cursor: pointer;
  }
  .icon-act.danger:hover { background: color-mix(in srgb, #e11d48 14%, transparent); color: #e11d48; }

  .save-bar {
    position: sticky; bottom: 16px; z-index: 20;
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    padding: 14px 18px; border-radius: var(--r-xl);
    background: color-mix(in srgb, var(--surface) 92%, transparent);
    border: 1px solid var(--nt-border);
    backdrop-filter: blur(12px);
    box-shadow: 0 8px 24px color-mix(in srgb, var(--shadow) 14%, transparent);
  }
  .kb-link {
    display: inline-flex; align-items: center; gap: 6px;
    font: 550 13px/1 var(--font-mono); color: var(--primary); text-decoration: none;
  }
  .kb-link:hover { text-decoration: underline; }

  @media (max-width: 720px) {
    .form-grid, .og-preview, .lang-row, .skill-row, .group-top {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
