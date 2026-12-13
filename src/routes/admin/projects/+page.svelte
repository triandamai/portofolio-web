<script lang="ts">
  import { enhance } from '$app/forms';
  import { Button, Icon, snackbar } from '$lib/v2';
  import type { ManagedProject, ThumbnailType } from '$lib/content/portfolio-types';

  let { data, form } = $props();

  let editing = $state(false);
  let originalSlug = $state('');
  let slug = $state('');
  let title = $state('');
  let description = $state('');
  let content = $state('');
  let techText = $state('');
  let repo = $state('');
  let demo = $state('');
  let year = $state(new Date().getFullYear());
  let featured = $state(true);
  let thumbnailType = $state<ThumbnailType>('image');
  let thumbnailUrl = $state('');
  let sortOrder = $state(0);
  let saving = $state(false);
  let uploading = $state(false);
  let search = $state('');

  const filtered = $derived(
    data.projects.filter((p) => {
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.tech.some((t) => t.toLowerCase().includes(q))
      );
    })
  );

  $effect(() => {
    if (form?.saved) {
      snackbar.show(`Saved "${form.saved}"`);
      editing = false;
    }
    if (form?.deleted) snackbar.show(`Deleted project "${form.deleted}"`);
    if (form?.error) snackbar.show(form.error);
  });

  function startNew() {
    originalSlug = '';
    slug = '';
    title = '';
    description = '';
    content = '';
    techText = '';
    repo = '';
    demo = '';
    year = new Date().getFullYear();
    featured = true;
    thumbnailType = 'image';
    thumbnailUrl = '';
    sortOrder = data.projects.length;
    editing = true;
  }

  function startEdit(p: ManagedProject) {
    originalSlug = p.slug;
    slug = p.slug;
    title = p.title;
    description = p.description;
    content = p.content;
    techText = p.tech.join(', ');
    repo = p.repo;
    demo = p.demo;
    year = p.year;
    featured = p.featured;
    thumbnailType = p.thumbnailType;
    thumbnailUrl = p.thumbnailUrl;
    sortOrder = p.sortOrder;
    editing = true;
  }

  function autoSlug() {
    if (originalSlug) return;
    slug = title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async function handleFileUpload(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      snackbar.show('Please choose an image file.');
      return;
    }

    uploading = true;
    try {
      const bitmap = await createImageBitmap(file);
      const maxWidth = 1200;
      const scale = Math.min(1, maxWidth / bitmap.width);
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(bitmap, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/webp', 0.82);
      if (dataUrl.length > 740_000) {
        thumbnailUrl = canvas.toDataURL('image/jpeg', 0.72);
      } else {
        thumbnailUrl = dataUrl;
      }
      thumbnailType = 'image';
      snackbar.show('Image compressed & ready to save');
    } catch {
      snackbar.show('Could not process image file. Try a smaller image or paste a URL.');
    } finally {
      uploading = false;
      input.value = '';
    }
  }

  const effectiveLiveUrl = $derived(thumbnailUrl.trim() || demo.trim());
</script>

<svelte:head>
  <title>Work &amp; Projects · Workspace · Trian Damai</title>
</svelte:head>

<section class="mgr-page">
  <header class="mgr-header">
    <div class="title-row">
      <span class="page-icon"><Icon name="deployed_code" size={28} /></span>
      <div>
        <h1>Work &amp; Projects</h1>
        <p class="desc">Manage shipped projects, case studies, and thumbnails (image URL, uploaded image, or live URL preview).</p>
      </div>
    </div>
    <div class="header-actions">
      <input type="search" class="search-in" placeholder="Filter projects…" bind:value={search} />
      <Button variant="filled" size="sm" icon="add" onclick={startNew}>New project</Button>
    </div>
  </header>

  {#if editing}
    <form
      method="POST"
      action="?/save"
      class="editor-card"
      use:enhance={() => {
        saving = true;
        return async ({ update }) => {
          saving = false;
          await update({ reset: false });
        };
      }}
    >
      <div class="editor-head">
        <h2>{originalSlug ? `Edit "${title}"` : 'New project'}</h2>
        <Button type="button" variant="outlined" size="sm" icon="close" onclick={() => (editing = false)}>Cancel</Button>
      </div>

      <input type="hidden" name="originalSlug" value={originalSlug} />
      <input type="hidden" name="thumbnailType" value={thumbnailType} />

      <div class="form-grid">
        <label class="field">
          <span>Title</span>
          <input type="text" name="title" bind:value={title} oninput={autoSlug} required placeholder="Shipyard" />
        </label>
        <label class="field">
          <span>Slug (URL: /projects/...)</span>
          <input type="text" name="slug" bind:value={slug} required placeholder="shipyard" pattern="[a-z0-9]+(-[a-z0-9]+)*" />
        </label>
        <label class="field">
          <span>Year</span>
          <input type="number" name="year" bind:value={year} min="2000" max="2100" required />
        </label>
        <label class="field">
          <span>Sort order (lower shows first)</span>
          <input type="number" name="sortOrder" bind:value={sortOrder} min="0" />
        </label>
        <label class="field full">
          <span>Short summary</span>
          <textarea name="description" rows="2" bind:value={description} required placeholder="One-liner shown on project cards and SEO preview"></textarea>
        </label>
        <label class="field full">
          <span>Tech stack (comma separated)</span>
          <input type="text" name="tech" bind:value={techText} placeholder="Rust, SvelteKit, Docker, PostgreSQL" />
        </label>
        <label class="field">
          <span>Live / Demo URL</span>
          <input type="url" name="demo" bind:value={demo} placeholder="https://example.com" />
        </label>
        <label class="field">
          <span>Source / Repo URL</span>
          <input type="url" name="repo" bind:value={repo} placeholder="https://github.com/..." />
        </label>
      </div>

      <label class="check-row">
        <input type="checkbox" name="featured" bind:checked={featured} />
        <span>Feature in Home page bento grid</span>
      </label>

      <!-- Thumbnail Picker -->
      <div class="thumb-section">
        <span class="sec-label">Thumbnail</span>
        <div class="mode-group" role="radiogroup" aria-label="Thumbnail source">
          {#each [
            { value: 'image', label: 'Image (URL or Upload)', icon: 'image' },
            { value: 'live_url', label: 'Live Website URL', icon: 'web' },
            { value: 'none', label: 'Gradient Placeholder', icon: 'auto_awesome' }
          ] as opt (opt.value)}
            <button
              type="button"
              role="radio"
              aria-checked={thumbnailType === opt.value}
              class="mode-btn"
              class:active={thumbnailType === opt.value}
              onclick={() => {
                thumbnailType = opt.value as ThumbnailType;
                if (opt.value === 'live_url' && !thumbnailUrl && demo) {
                  thumbnailUrl = demo;
                }
              }}
            >
              <Icon name={opt.icon} size={17} />
              <span>{opt.label}</span>
            </button>
          {/each}
        </div>

        {#if thumbnailType === 'image'}
          <div class="thumb-inputs">
            <label class="field">
              <span>Image URL or path (e.g. /screenshots/shipyard/landing.webp or https://...)</span>
              <input type="text" name="thumbnailUrl" bind:value={thumbnailUrl} placeholder="/screenshots/... or https://..." />
            </label>
            <label class="upload-btn">
              <Icon name="upload" size={17} />
              <span>{uploading ? 'Processing…' : 'Upload image'}</span>
              <input type="file" accept="image/*" onchange={handleFileUpload} disabled={uploading} />
            </label>
          </div>
          {#if thumbnailUrl}
            <div class="thumb-preview">
              <img src={thumbnailUrl} alt="Thumbnail preview" />
            </div>
          {/if}
        {:else if thumbnailType === 'live_url'}
          <label class="field">
            <span>Live URL for preview (defaults to Demo URL if left blank)</span>
            <input type="url" name="thumbnailUrl" bind:value={thumbnailUrl} placeholder={demo || 'https://...'} />
          </label>
          {#if effectiveLiveUrl}
            <div class="thumb-preview live-box">
              <iframe src={effectiveLiveUrl} title="Live preview" sandbox="allow-scripts allow-same-origin" loading="lazy"></iframe>
              <span class="hint">Note: sites that send <code>X-Frame-Options: DENY</code> will fall back to the gradient card; switch to Image if needed.</span>
            </div>
          {/if}
        {:else}
          <input type="hidden" name="thumbnailUrl" value="" />
        {/if}
      </div>

      <label class="field full">
        <span>Case study (Markdown)</span>
        <textarea name="content" rows="10" class="mono-ta" bind:value={content} placeholder="Write the full project write-up in Markdown…"></textarea>
      </label>

      <div class="editor-foot">
        <Button type="button" variant="outlined" size="sm" onclick={() => (editing = false)}>Cancel</Button>
        <Button type="submit" variant="filled" size="md" icon="save" disabled={saving}>
          {saving ? 'Saving…' : 'Save project'}
        </Button>
      </div>
    </form>
  {/if}

  <div class="cards-grid">
    {#each filtered as project (project.slug)}
      <article class="item-card">
        <div class="card-thumb">
          {#if project.thumbnailType === 'image' && project.thumbnailUrl}
            <img src={project.thumbnailUrl} alt={project.title} loading="lazy" />
          {:else if project.thumbnailType === 'live_url' && (project.thumbnailUrl || project.demo)}
            <div class="mini-live">
              <Icon name="web" size={24} />
              <span>Live URL preview</span>
              <code>{project.thumbnailUrl || project.demo}</code>
            </div>
          {:else}
            <div class="mini-placeholder">
              <Icon name="deployed_code" size={24} />
              <span>Gradient cover</span>
            </div>
          {/if}
          {#if project.featured}
            <span class="feat-badge">Featured</span>
          {/if}
        </div>

        <div class="card-body">
          <div class="card-top">
            <h3>{project.title}</h3>
            <span class="mono">{project.year} · #{project.sortOrder}</span>
          </div>
          <p class="card-desc">{project.description}</p>
          <div class="tags">
            {#each project.tech as t (t)}<span class="tag">{t}</span>{/each}
          </div>
          <div class="card-actions">
            <Button type="button" variant="tonal" size="sm" icon="edit" onclick={() => startEdit(project)}>Edit</Button>
            <a class="ext-link" href="/projects/{project.slug}" target="_blank" rel="noopener noreferrer" aria-label="View live">
              <Icon name="open_in_new" size={16} />
            </a>
            <form method="POST" action="?/delete" use:enhance class="del-form">
              <input type="hidden" name="slug" value={project.slug} />
              <button
                type="submit"
                class="icon-act danger"
                aria-label="Delete {project.title}"
                onclick={(e) => {
                  if (!confirm(`Delete project "${project.title}"?`)) e.preventDefault();
                }}
              >
                <Icon name="delete" size={17} />
              </button>
            </form>
          </div>
        </div>
      </article>
    {/each}
  </div>
</section>

<style>
  .mgr-page {
    --nt-border: color-mix(in srgb, var(--on-surface) 11%, transparent);
    --nt-subtle: color-mix(in srgb, var(--on-surface) 58%, transparent);
    display: flex; flex-direction: column; gap: 22px; max-width: 1120px; width: 100%;
  }
  .mgr-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .title-row { display: flex; align-items: flex-start; gap: 14px; }
  .page-icon { width: 44px; height: 44px; border-radius: var(--r-md); display: grid; place-items: center; background: var(--sc); flex-shrink: 0; }
  h1 { font-size: clamp(1.7rem, 3vw, 2.2rem); font-weight: 750; letter-spacing: -.025em; line-height: 1.15; }
  .desc { font-size: 14px; color: var(--nt-subtle); margin-top: 4px; }
  .header-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .search-in {
    height: 38px; padding: 0 12px; border-radius: var(--r-md); border: 1px solid var(--nt-border);
    background: var(--sc-low); color: var(--on-surface); font: 400 13.5px/1 var(--font-body); width: 200px;
  }

  .editor-card {
    background: var(--sc-low); border: 1px solid var(--nt-border); border-radius: var(--r-xl);
    padding: 22px 24px; display: flex; flex-direction: column; gap: 18px;
  }
  .editor-head, .editor-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .editor-head h2 { font-size: 18px; font-weight: 700; }
  .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .field.full { grid-column: 1 / -1; }
  .field span, .sec-label { font: 600 12px/1.2 var(--font-mono); color: var(--nt-subtle); }

  input[type='text'], input[type='url'], input[type='number'], textarea {
    width: 100%; padding: 10px 12px; border-radius: var(--r-sm);
    border: 1px solid var(--nt-border); background: var(--surface);
    color: var(--on-surface); font: 400 14px/1.45 var(--font-body);
  }
  .mono-ta { font-family: var(--font-mono) !important; font-size: 13px !important; }
  .check-row { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 550; cursor: pointer; }

  .thumb-section { display: flex; flex-direction: column; gap: 10px; padding: 14px; border-radius: var(--r-lg); background: var(--surface); border: 1px solid var(--nt-border); }
  .mode-group { display: flex; flex-wrap: wrap; gap: 8px; }
  .mode-btn {
    display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border-radius: var(--r-md);
    border: 1px solid var(--nt-border); background: var(--sc-low); color: var(--on-surface);
    font: 550 13px/1 var(--font-body); cursor: pointer;
  }
  .mode-btn.active { border-color: var(--primary); background: var(--primary-c); color: var(--on-primary-c); }
  .thumb-inputs { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; }
  .thumb-inputs .field { flex: 1 1 280px; }
  .upload-btn {
    display: inline-flex; align-items: center; gap: 6px; height: 42px; padding: 0 14px;
    border-radius: var(--r-sm); background: var(--secondary-c); color: var(--on-secondary-c);
    font: 600 13px/1 var(--font-body); cursor: pointer; position: relative; overflow: hidden;
  }
  .upload-btn input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .thumb-preview { max-width: 420px; border-radius: var(--r-md); overflow: hidden; border: 1px solid var(--nt-border); }
  .thumb-preview img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; display: block; }
  .live-box { position: relative; max-width: 480px; }
  .live-box iframe { width: 100%; aspect-ratio: 16 / 10; border: 0; display: block; background: var(--sc); }
  .hint { display: block; padding: 8px 10px; font-size: 12px; color: var(--nt-subtle); background: var(--sc-low); }

  .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr)); gap: 14px; }
  .item-card {
    background: var(--sc-low); border: 1px solid var(--nt-border); border-radius: var(--r-xl);
    overflow: hidden; display: flex; flex-direction: column;
  }
  .card-thumb { position: relative; aspect-ratio: 16 / 10; background: var(--sc); overflow: hidden; }
  .card-thumb img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
  .mini-live, .mini-placeholder {
    width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 6px; padding: 16px; text-align: center; background: var(--grad); color: var(--hero-ink);
    font-weight: 650; font-size: 13px;
  }
  .mini-live code { font-family: var(--font-mono); font-size: 11px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: .85; }
  .feat-badge {
    position: absolute; top: 10px; left: 10px; padding: 4px 9px; border-radius: var(--r-full);
    background: var(--primary); color: var(--on-primary); font: 700 10.5px/1 var(--font-mono); text-transform: uppercase;
  }
  .card-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
  .card-top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .card-top h3 { font-size: 17px; font-weight: 700; }
  .mono { font: 500 12px/1 var(--font-mono); color: var(--nt-subtle); }
  .card-desc { font-size: 13.5px; color: var(--nt-subtle); display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .tags { display: flex; flex-wrap: wrap; gap: 5px; }
  .tag { font: 500 11.5px/1 var(--font-mono); padding: 4px 8px; border-radius: var(--r-full); background: var(--sc-highest); }
  .card-actions { display: flex; align-items: center; gap: 6px; margin-top: auto; padding-top: 6px; }
  .del-form { margin-left: auto; }
  .ext-link, .icon-act {
    width: 34px; height: 34px; border-radius: 8px; border: 0; background: transparent;
    color: var(--nt-subtle); display: grid; place-items: center; cursor: pointer; text-decoration: none;
  }
  .ext-link:hover, .icon-act:hover { background: var(--sc); color: var(--on-surface); }
  .icon-act.danger:hover { background: color-mix(in srgb, #e11d48 14%, transparent); color: #e11d48; }

  @media (max-width: 720px) { .form-grid { grid-template-columns: minmax(0, 1fr); } }
</style>
