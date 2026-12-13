<script lang="ts">
  import { enhance } from '$app/forms';
  import { Icon } from '$lib/v2';

  export interface ExperienceFormValues {
    id: string;
    company: string;
    role: string;
    period: string;
    location: string;
    sortOrder: number;
    highlights: string[];
  }

  type Props = {
    mode: 'create' | 'edit';
    initial: ExperienceFormValues;
    error?: string;
    action?: string;
    onDeleteClick?: () => void;
  };

  let { mode, initial, error, action, onDeleteClick }: Props = $props();

  let id = $state('');
  let company = $state('');
  let role = $state('');
  let period = $state('');
  let location = $state('');
  let sortOrder = $state(0);
  let highlights = $state<string[]>(['']);
  let view = $state<'write' | 'preview'>('write');
  let saving = $state(false);

  $effect(() => {
    id = initial.id;
    company = initial.company;
    role = initial.role;
    period = initial.period;
    location = initial.location;
    sortOrder = initial.sortOrder;
    highlights = initial.highlights.length > 0 ? [...initial.highlights] : [''];
  });

  const cleanHighlights = $derived(highlights.map((h) => h.trim()).filter(Boolean));
  const highlightsSerialized = $derived(cleanHighlights.join('\n'));
  const isCurrent = $derived(/present/i.test(period));

  function addBullet(afterIndex?: number) {
    const idx = afterIndex === undefined ? highlights.length : afterIndex + 1;
    const next = [...highlights];
    next.splice(idx, 0, '');
    highlights = next;
    queueMicrotask(() => {
      const el = document.getElementById(`hl-block-${idx}`);
      el?.focus();
    });
  }

  function removeBullet(idx: number) {
    if (highlights.length <= 1) {
      highlights = [''];
      return;
    }
    highlights = highlights.filter((_, i) => i !== idx);
    queueMicrotask(() => {
      const target = document.getElementById(`hl-block-${Math.max(0, idx - 1)}`);
      target?.focus();
    });
  }

  function handleBulletKeydown(e: KeyboardEvent, idx: number) {
    if (e.isComposing) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      addBullet(idx);
    } else if (e.key === 'Backspace' && highlights[idx] === '' && highlights.length > 1) {
      e.preventDefault();
      removeBullet(idx);
    }
  }
</script>

<form
  method="POST"
  {action}
  class="notion-editor"
  use:enhance={() => {
    saving = true;
    return async ({ update }) => {
      saving = false;
      await update({ reset: false });
    };
  }}
>
  <input type="hidden" name="id" value={id} />
  <input type="hidden" name="highlights" value={highlightsSerialized} />

  <header class="page-bar">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a class="crumb-link" href="/admin/experience">
        <Icon name="work_history" size={16} />
        <span>Experience</span>
      </a>
      <span class="crumb-sep" aria-hidden="true">/</span>
      <span class="crumb-current">{company.trim() || role.trim() || 'Untitled'}</span>
    </nav>

    <div class="bar-right">
      <span class="word-stat">{cleanHighlights.length} highlights</span>

      <div class="mode-seg" role="group" aria-label="Editor mode">
        <button type="button" class="seg-btn" class:active={view === 'write'} onclick={() => (view = 'write')}>Edit</button>
        <button type="button" class="seg-btn" class:active={view === 'preview'} onclick={() => (view = 'preview')}>Preview</button>
      </div>

      <a class="bar-icon" href="/#experience" target="_blank" rel="noopener noreferrer" title="View timeline on site" aria-label="View timeline on site">
        <Icon name="open_in_new" size={17} />
      </a>

      {#if mode === 'edit' && onDeleteClick}
        <button type="button" class="bar-icon danger" title="Delete role" aria-label="Delete role" onclick={onDeleteClick}>
          <Icon name="delete" size={17} />
        </button>
      {/if}

      <button type="submit" class="save-btn" disabled={saving}>
        <Icon name="check" size={16} />
        <span>{saving ? 'Saving…' : mode === 'create' ? 'Create' : 'Save'}</span>
      </button>
    </div>
  </header>

  {#if error}
    <div class="nt-alert" role="alert">
      <Icon name="error" size={18} />
      <span>{error}</span>
    </div>
  {/if}

  <div class="canvas">
    <!-- Huge Borderless Role Title -->
    <div class="title-block">
      <label class="visually-hidden" for="exp-role">Role title</label>
      <input
        id="exp-role"
        name="role"
        type="text"
        required
        class="title-input"
        bind:value={role}
        placeholder="Untitled role"
      />
    </div>

    <!-- Notion Properties Table -->
    <div class="props" role="region" aria-label="Role properties">
      <div class="prop-row">
        <div class="prop-key"><Icon name="radio_button_checked" size={16} /><span>Status</span></div>
        <div class="prop-val">
          <span class="status-pill" class:pub={isCurrent}>
            <span class="dot" class:pub={isCurrent} class:draft={!isCurrent}></span>
            <span>{isCurrent ? 'Current role' : 'Past role'}</span>
          </span>
        </div>
      </div>

      <div class="prop-row">
        <label class="prop-key" for="exp-company"><Icon name="business" size={16} /><span>Company</span></label>
        <div class="prop-val">
          <input id="exp-company" name="company" type="text" required class="prop-input" bind:value={company} placeholder="Bank Mandiri" />
        </div>
      </div>

      <div class="prop-row">
        <label class="prop-key" for="exp-period"><Icon name="calendar_today" size={16} /><span>Period</span></label>
        <div class="prop-val">
          <input id="exp-period" name="period" type="text" required class="prop-input mono" bind:value={period} placeholder="August 2026 – Present" />
        </div>
      </div>

      <div class="prop-row">
        <label class="prop-key" for="exp-loc"><Icon name="location_on" size={16} /><span>Location</span></label>
        <div class="prop-val split-val">
          <input id="exp-loc" name="location" type="text" required class="prop-input" bind:value={location} placeholder="Jakarta, Indonesia" />
          <label class="inline-sub" for="exp-ord">Order</label>
          <input id="exp-ord" name="sortOrder" type="number" min="0" class="prop-input mono num-xs" bind:value={sortOrder} />
        </div>
      </div>
    </div>

    <hr class="canvas-divider" />

    {#if view === 'write'}
      <div class="blocks-section">
        <div class="blocks-head">
          <span class="blocks-label">Key Highlights</span>
          <span class="blocks-hint">Press Enter for a new bullet · Backspace on empty to remove</span>
        </div>

        <div class="bullet-list">
          {#each highlights as _, idx (idx)}
            <div class="bullet-row">
              <span class="bullet-dot" aria-hidden="true">•</span>
              <input
                id="hl-block-{idx}"
                type="text"
                class="bullet-input"
                bind:value={highlights[idx]}
                onkeydown={(e) => handleBulletKeydown(e, idx)}
                placeholder="Describe an impact, system built, or milestone…"
                aria-label="Highlight {idx + 1}"
              />
              <button
                type="button"
                class="bullet-x"
                aria-label="Remove highlight"
                onclick={() => removeBullet(idx)}
              >
                <Icon name="close" size={15} />
              </button>
            </div>
          {/each}
        </div>

        <button type="button" class="add-block-btn" onclick={() => addBullet()}>
          <Icon name="add" size={16} />
          <span>Add highlight</span>
        </button>
      </div>
    {:else}
      <div class="preview-card">
        <div class="pv-head">
          <span class="mono">{period || 'Period'}</span>
          <span class="mono">{location || 'Location'}</span>
        </div>
        <h2>{role || 'Untitled role'}</h2>
        <div class="pv-co">{company || 'Company'}</div>
        {#if cleanHighlights.length > 0}
          <ul class="pv-list">
            {#each cleanHighlights as h (h)}<li>{h}</li>{/each}
          </ul>
        {:else}
          <p class="pv-empty">No highlights added yet.</p>
        {/if}
      </div>
    {/if}
  </div>
</form>

<style>
  .notion-editor {
    --nt-border: color-mix(in srgb, var(--on-surface) 11%, transparent);
    --nt-hover: color-mix(in srgb, var(--on-surface) 4.5%, transparent);
    --nt-subtle: color-mix(in srgb, var(--on-surface) 55%, transparent);
    display: flex; flex-direction: column; gap: 20px; width: 100%;
  }
  .page-bar { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 8px 0 12px; background: color-mix(in srgb, var(--surface) 92%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--nt-border); }
  .crumbs { display: flex; align-items: center; gap: 6px; min-width: 0; font-size: 13.5px; }
  .crumb-link { display: inline-flex; align-items: center; gap: 5px; padding: 4px 7px; border-radius: 6px; color: var(--nt-subtle); text-decoration: none; font-weight: 500; }
  .crumb-link:hover { background: var(--nt-hover); color: var(--on-surface); }
  .crumb-sep { color: var(--nt-subtle); opacity: .5; }
  .crumb-current { font-weight: 550; color: var(--on-surface); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 28ch; }

  .bar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .word-stat { font: 400 12px/1 var(--font-mono); color: var(--nt-subtle); margin-right: 4px; }
  .mode-seg { display: inline-flex; padding: 2px; border-radius: 7px; background: var(--nt-hover); border: 1px solid var(--nt-border); }
  .seg-btn { height: 26px; padding: 0 10px; border: 0; border-radius: 5px; background: transparent; color: var(--nt-subtle); font: 500 12.5px/1 var(--font-body); cursor: pointer; }
  .seg-btn.active { background: var(--surface); color: var(--on-surface); font-weight: 600; box-shadow: 0 1px 2px color-mix(in srgb, var(--shadow) 14%, transparent); }
  .bar-icon { width: 30px; height: 30px; border-radius: 6px; border: 0; background: transparent; color: var(--nt-subtle); display: grid; place-items: center; cursor: pointer; text-decoration: none; }
  .bar-icon:hover { background: var(--nt-hover); color: var(--on-surface); }
  .bar-icon.danger:hover { background: color-mix(in srgb, #e11d48 14%, transparent); color: #e11d48; }
  .save-btn { display: inline-flex; align-items: center; gap: 5px; height: 30px; padding: 0 12px 0 9px; border: 0; border-radius: 6px; background: var(--primary); color: var(--on-primary); font: 600 13px/1 var(--font-body); cursor: pointer; }
  .save-btn:disabled { opacity: .5; }

  .nt-alert { max-width: 780px; width: 100%; margin-inline: auto; display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 8px; background: color-mix(in srgb, #e11d48 12%, transparent); color: color-mix(in srgb, #e11d48 85%, var(--on-surface)); font-size: 13.5px; }
  .canvas { max-width: 780px; width: 100%; margin-inline: auto; padding-top: 12px; padding-bottom: 80px; display: flex; flex-direction: column; gap: 16px; }

  .title-input { width: 100%; border: 0; background: transparent; color: var(--on-surface); font-family: var(--font-body); font-size: clamp(1.9rem, 4vw, 2.6rem); font-weight: 780; letter-spacing: -.03em; line-height: 1.18; padding: 4px 2px; outline: none; }
  .title-input::placeholder { color: color-mix(in srgb, var(--on-surface) 22%, transparent); }

  .props { display: flex; flex-direction: column; gap: 2px; }
  .prop-row { display: grid; grid-template-columns: 140px minmax(0, 1fr); align-items: center; gap: 8px; min-height: 34px; border-radius: 6px; }
  .prop-key { display: inline-flex; align-items: center; gap: 7px; padding: 5px 8px; border-radius: 5px; color: var(--nt-subtle); font: 450 13.5px/1 var(--font-body); user-select: none; }
  .prop-val { min-width: 0; display: flex; align-items: center; padding: 3px 8px; border-radius: 5px; min-height: 32px; transition: background-color .12s; }
  .prop-val:hover, .prop-val:focus-within { background: var(--nt-hover); }
  .prop-input { width: 100%; border: 0; background: transparent; color: var(--on-surface); font: 400 13.5px/1.4 var(--font-body); outline: none; padding: 2px 0; }
  .prop-input.mono { font-family: var(--font-mono); font-size: 13px; }
  .split-val { gap: 10px; }
  .inline-sub { font: 500 12px/1 var(--font-mono); color: var(--nt-subtle); flex-shrink: 0; }
  .num-xs { width: 64px !important; flex-shrink: 0; }

  .status-pill { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 9px; border-radius: var(--r-full); font: 500 12.5px/1 var(--font-body); background: color-mix(in srgb, var(--on-surface) 9%, transparent); color: var(--on-surface-v); }
  .status-pill.pub { background: color-mix(in srgb, #1f8a5b 18%, transparent); color: color-mix(in srgb, #1f8a5b 85%, var(--on-surface)); }
  .dot { width: 7px; height: 7px; border-radius: 50%; }
  .dot.pub { background: #22a06b; }
  .dot.draft { background: var(--outline); }

  .canvas-divider { border: 0; height: 1px; background: var(--nt-border); margin: 4px 0; }

  /* Notion-style Bullet Blocks */
  .blocks-section { display: flex; flex-direction: column; gap: 10px; }
  .blocks-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .blocks-label { font: 600 12.5px/1 var(--font-mono); text-transform: uppercase; letter-spacing: .04em; color: var(--nt-subtle); }
  .blocks-hint { font-size: 12px; color: var(--nt-subtle); opacity: .75; }

  .bullet-list { display: flex; flex-direction: column; gap: 4px; }
  .bullet-row { display: flex; align-items: center; gap: 10px; padding: 4px 8px; border-radius: 6px; transition: background-color .12s; }
  .bullet-row:hover, .bullet-row:focus-within { background: var(--nt-hover); }
  .bullet-dot { font-size: 20px; line-height: 1; color: var(--primary); flex-shrink: 0; }
  .bullet-input { flex: 1; min-width: 0; border: 0; background: transparent; color: var(--on-surface); font: 400 15.5px/1.6 var(--font-body); outline: none; padding: 2px 0; }
  .bullet-input::placeholder { color: color-mix(in srgb, var(--on-surface) 28%, transparent); }
  .bullet-x { width: 24px; height: 24px; border: 0; border-radius: 5px; background: transparent; color: var(--nt-subtle); display: grid; place-items: center; cursor: pointer; opacity: 0; transition: opacity .12s; }
  .bullet-row:hover .bullet-x, .bullet-row:focus-within .bullet-x { opacity: 1; }
  .bullet-x:hover { color: #e11d48; background: color-mix(in srgb, #e11d48 12%, transparent); }

  .add-block-btn { display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; padding: 6px 10px; border: 0; border-radius: 6px; background: transparent; color: var(--nt-subtle); font: 500 13.5px/1 var(--font-body); cursor: pointer; }
  .add-block-btn:hover { background: var(--nt-hover); color: var(--on-surface); }

  .preview-card { background: var(--sc-low); border-radius: var(--r-xl); padding: 24px 28px; display: flex; flex-direction: column; gap: 8px; }
  .pv-head { display: flex; justify-content: space-between; gap: 12px; font: 500 12.5px/1 var(--font-mono); color: var(--nt-subtle); }
  .preview-card h2 { font-size: 22px; font-weight: 700; margin-top: 4px; }
  .pv-co { font-size: 15px; color: var(--on-surface-v); }
  .pv-list { margin: 8px 0 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; font-size: 14.5px; color: var(--on-surface-v); }
  .pv-empty { font-style: italic; color: var(--nt-subtle); }
  .mono { font-family: var(--font-mono); }
  .visually-hidden { position: absolute; clip-path: inset(50%); overflow: hidden; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; white-space: nowrap; }

  @media (max-width: 640px) { .prop-row { grid-template-columns: minmax(0, 1fr); gap: 2px; } }
</style>
