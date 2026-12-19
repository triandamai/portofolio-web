export function parseFrontmatter(raw: string): { meta: Record<string, unknown>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw };

  const meta: Record<string, unknown> = {};
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const val = line.slice(colon + 1).trim();
    // arrays like ["a", "b"]
    if (val.startsWith('[')) {
      try { meta[key] = JSON.parse(val); } catch { meta[key] = val; }
    } else if (val === 'true') {
      meta[key] = true;
    } else if (val === 'false') {
      meta[key] = false;
    } else if (!isNaN(Number(val)) && val !== '') {
      meta[key] = Number(val);
    } else {
      meta[key] = val.replace(/^["']|["']$/g, '');
    }
  }

  return { meta, body: match[2] };
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function slugify(str: string): string {
  return str.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
}

function headingId(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
}

function renderRawCodeBlock(rawLang: string, code: string): string {
  const displayLang = rawLang.trim().split(/\s+/)[0]?.toLowerCase() || 'text';
  const trimmed = code.replace(/\r\n/g, '\n').trimEnd();
  return (
    `<div class="code-block" data-lang="${escapeHtml(displayLang)}">` +
    `<div class="code-block__header">` +
    `<div class="code-block__meta">` +
    `<span class="code-block__dots" aria-hidden="true"><span></span><span></span><span></span></span>` +
    `<span class="code-block__lang">${escapeHtml(displayLang)}</span>` +
    `</div>` +
    `<button type="button" class="code-block__copy" data-copy-code>Copy</button>` +
    `</div>` +
    `<pre class="code-block__plain"><code>${escapeHtml(trimmed)}</code></pre>` +
    `</div>`
  );
}

/**
 * Minimal markdown → HTML used by both v1 and v2 renderers.
 * Extracts pre-highlighted `<div class="code-block">...</div>` HTML and raw fenced
 * code blocks BEFORE running markdown transforms so characters like `*`, `#`, `>`,
 * `` ` ``, `-`, and HTML tags inside code are never corrupted.
 */
export function renderMarkdown(md: string): string {
  const preserved: string[] = [];
  const stash = (html: string) => {
    const idx = preserved.push(html) - 1;
    return `\n\x00CODEBLOCK${idx}\x00\n`;
  };

  let text = md.replace(/\r\n/g, '\n');

  // 1. Protect pre-highlighted server-side code blocks
  text = text.replace(/<div class="code-block"[\s\S]*?<\/pre><\/div>/g, (match) => stash(match));

  // 2. Convert & protect raw fenced code blocks
  text = text.replace(/```([^\r\n`]*)\n([\s\S]*?)```/g, (_, lang: string, code: string) =>
    stash(renderRawCodeBlock(lang, code))
  );

  // 3. Protect inline code spans so bold/italic/link regexes never mutate code
  const inlineCodes: string[] = [];
  text = text.replace(/`([^`\n]+)`/g, (_, code: string) => {
    const idx = inlineCodes.push(`<code>${escapeHtml(code)}</code>`) - 1;
    return `\x00INLINECODE${idx}\x00`;
  });

  // 4. Block & inline markdown transforms
  text = text
    .replace(/^### (.+)$/gm, (_, t) => `<h3 id="${headingId(t)}">${t}</h3>`)
    .replace(/^## (.+)$/gm, (_, t) => `<h2 id="${headingId(t)}">${t}</h2>`)
    .replace(/^# (.+)$/gm, (_, t) => `<h1 id="${headingId(t)}">${t}</h1>`)
    .replace(/^---$/gm, '<hr>')
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+?)\*/g, '<em>$1</em>')
    // 2+ consecutive image lines → screenshot grid
    .replace(/((?:!\[[^\]]*\]\([^)]+\)[ \t]*\n?){2,})/g, (block) => {
      const imgs = block
        .trim()
        .split('\n')
        .map((l) => {
          const m = l.match(/!\[([^\]]*)\]\(([^)]+)\)/);
          return m ? `<img src="${escapeHtml(m[2])}" alt="${escapeHtml(m[1])}" class="prose-img" loading="lazy" />` : '';
        })
        .filter(Boolean)
        .join('');
      return `<div class="screenshot-grid">${imgs}</div>`;
    })
    // single images
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" class="prose-img" loading="lazy" />`)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/(\|.+\|\n\|[-| :]+\|\n(?:\|.+\|\n?)+)/g, renderTable)
    .replace(/((?:^- .+\n?)+)/gm, (block) => {
      const items = block
        .trim()
        .split('\n')
        .map((l) => `<li>${l.replace(/^- /, '')}</li>`)
        .join('');
      return `<ul>${items}</ul>`;
    })
    .replace(/((?:^\d+\. .+\n?)+)/gm, (block) => {
      const items = block
        .trim()
        .split('\n')
        .map((l) => `<li>${l.replace(/^\d+\. /, '')}</li>`)
        .join('');
      return `<ol>${items}</ol>`;
    })
    // skip any line already starting with an HTML tag or placeholder
    .replace(/^(?!<|\x00CODEBLOCK)(.+)$/gm, '<p>$1</p>')
    .replace(/<p>(<[huopb])/g, '$1')
    .replace(/(<\/[huopb][^>]*>)<\/p>/g, '$1');

  // 5. Restore inline code spans
  text = text.replace(/\x00INLINECODE(\d+)\x00/g, (_, idx) => inlineCodes[Number(idx)] ?? '');

  // 6. Restore preserved code blocks (stripping any stray <p> wrapper)
  text = text
    .replace(/<p>\x00CODEBLOCK(\d+)\x00<\/p>/g, (_, idx) => preserved[Number(idx)] ?? '')
    .replace(/\x00CODEBLOCK(\d+)\x00/g, (_, idx) => preserved[Number(idx)] ?? '');

  return text;
}

function renderTable(block: string): string {
  const lines = block.trim().split('\n');
  const headers = lines[0]
    .split('|')
    .filter((_, i, arr) => i > 0 && i < arr.length - 1)
    .map((c) => `<th>${c.trim()}</th>`)
    .join('');
  const rows = lines
    .slice(2)
    .map((line) => {
      const cells = line
        .split('|')
        .filter((_, i, arr) => i > 0 && i < arr.length - 1)
        .map((c) => `<td>${c.trim()}</td>`)
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');
  return `<table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>`;
}
