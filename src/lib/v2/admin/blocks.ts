export type EditorBlockType =
  | 'paragraph'
  | 'heading'
  | 'bullet_list'
  | 'ordered_list'
  | 'quote'
  | 'callout'
  | 'code'
  | 'image'
  | 'table'
  | 'divider'
  | 'raw_html';

export type EditorBlock =
  | { id: string; type: 'paragraph'; text: string }
  | { id: string; type: 'heading'; level: 1 | 2 | 3; text: string }
  | { id: string; type: 'bullet_list'; items: string[] }
  | { id: string; type: 'ordered_list'; items: string[] }
  | { id: string; type: 'quote'; text: string }
  | { id: string; type: 'callout'; label: string; text: string }
  | { id: string; type: 'code'; lang: string; code: string }
  | { id: string; type: 'image'; url: string; alt: string }
  | { id: string; type: 'table'; headers: string[]; rows: string[][] }
  | { id: string; type: 'divider' }
  | { id: string; type: 'raw_html'; html: string };

export const CODE_LANG_OPTIONS = [
  'text',
  'typescript',
  'javascript',
  'rust',
  'java',
  'kotlin',
  'go',
  'python',
  'bash',
  'sql',
  'json',
  'yaml',
  'toml',
  'docker',
  'svelte',
  'html',
  'css',
  'markdown',
  'diff',
  'c',
  'cpp'
] as const;

let blockCounter = 0;

export function makeBlockId(): string {
  blockCounter += 1;
  return `blk_${Date.now().toString(36)}_${blockCounter.toString(36)}`;
}

export function createBlock(
  type: EditorBlockType,
  overrides: Record<string, unknown> = {}
): EditorBlock {
  const id = typeof overrides.id === 'string' && overrides.id ? overrides.id : makeBlockId();
  switch (type) {
    case 'heading': {
      const level = overrides.level === 1 || overrides.level === 2 || overrides.level === 3 ? overrides.level : 2;
      return { id, type: 'heading', level, text: String(overrides.text ?? '') };
    }
    case 'bullet_list': {
      const items = Array.isArray(overrides.items) ? overrides.items.map(String) : [''];
      return { id, type: 'bullet_list', items: items.length > 0 ? items : [''] };
    }
    case 'ordered_list': {
      const items = Array.isArray(overrides.items) ? overrides.items.map(String) : [''];
      return { id, type: 'ordered_list', items: items.length > 0 ? items : [''] };
    }
    case 'quote':
      return { id, type: 'quote', text: String(overrides.text ?? '') };
    case 'callout':
      return {
        id,
        type: 'callout',
        label: String(overrides.label ?? 'Note'),
        text: String(overrides.text ?? '')
      };
    case 'code':
      return {
        id,
        type: 'code',
        lang: String(overrides.lang ?? 'typescript'),
        code: String(overrides.code ?? '')
      };
    case 'image':
      return {
        id,
        type: 'image',
        url: String(overrides.url ?? ''),
        alt: String(overrides.alt ?? '')
      };
    case 'table': {
      const headers = Array.isArray(overrides.headers)
        ? overrides.headers.map(String)
        : ['Column 1', 'Column 2'];
      const rows = Array.isArray(overrides.rows)
        ? (overrides.rows as unknown[][]).map((r) => r.map(String))
        : [['', '']];
      return { id, type: 'table', headers, rows };
    }
    case 'divider':
      return { id, type: 'divider' };
    case 'raw_html':
      return { id, type: 'raw_html', html: String(overrides.html ?? '') };
    case 'paragraph':
    default:
      return { id, type: 'paragraph', text: String(overrides.text ?? '') };
  }
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim();
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return inner.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?$/.test(line.trim());
}

export function markdownToBlocks(md: string): EditorBlock[] {
  const normalized = md.replace(/\r\n/g, '\n');
  if (!normalized.trim()) {
    return [createBlock('paragraph', { text: '' })];
  }

  const lines = normalized.split('\n');
  const blocks: EditorBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Skip blank lines
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^```([^\r\n`]*)$/);
    if (fenceMatch) {
      const lang = fenceMatch[1].trim().split(/\s+/)[0]?.toLowerCase() || 'text';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing fence
      blocks.push(createBlock('code', { lang, code: codeLines.join('\n') }));
      continue;
    }

    // Horizontal divider
    if (/^---+\s*$/.test(line.trim())) {
      blocks.push(createBlock('divider'));
      i += 1;
      continue;
    }

    // Heading (#, ##, ###)
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      blocks.push(createBlock('heading', { level, text: headingMatch[2].trim() }));
      i += 1;
      continue;
    }

    // Blockquote / Callout (> **Label:** text)
    if (line.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].startsWith('> ')) {
        quoteLines.push(lines[i].slice(2));
        i += 1;
      }
      const joined = quoteLines.join('\n').trim();
      const calloutMatch = joined.match(/^\*\*([^*\n:]+):\*\*\s*([\s\S]*)$/);
      if (calloutMatch) {
        blocks.push(
          createBlock('callout', {
            label: calloutMatch[1].trim(),
            text: calloutMatch[2].trim()
          })
        );
      } else {
        blocks.push(createBlock('quote', { text: joined }));
      }
      continue;
    }

    // Table
    if (line.trim().startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const row = splitTableRow(lines[i]);
        while (row.length < headers.length) row.push('');
        rows.push(row.slice(0, headers.length));
        i += 1;
      }
      blocks.push(createBlock('table', { headers, rows: rows.length > 0 ? rows : [headers.map(() => '')] }));
      continue;
    }

    // Image (![alt](url))
    const imgMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      blocks.push(createBlock('image', { alt: imgMatch[1], url: imgMatch[2] }));
      i += 1;
      continue;
    }

    // Bullet list
    if (/^- /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^- /.test(lines[i])) {
        items.push(lines[i].replace(/^- /, ''));
        i += 1;
      }
      blocks.push(createBlock('bullet_list', { items }));
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(createBlock('ordered_list', { items }));
      continue;
    }

    // Standalone raw HTML block (e.g., <img ... />)
    if (/^<[a-zA-Z][\s\S]*>$/.test(line.trim())) {
      blocks.push(createBlock('raw_html', { html: line.trim() }));
      i += 1;
      continue;
    }

    // Paragraph (join contiguous plain lines until blank line or next block marker)
    const paraLines: string[] = [line];
    i += 1;
    while (i < lines.length && lines[i].trim()) {
      const next = lines[i];
      if (
        /^```/.test(next) ||
        /^---+\s*$/.test(next.trim()) ||
        /^#{1,3}\s+/.test(next) ||
        next.startsWith('> ') ||
        /^- /.test(next) ||
        /^\d+\.\s+/.test(next) ||
        /^!\[[^\]]*\]\([^)]+\)$/.test(next.trim()) ||
        /^<[a-zA-Z][\s\S]*>$/.test(next.trim()) ||
        (next.trim().startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push(createBlock('paragraph', { text: paraLines.join('\n') }));
  }

  return blocks.length > 0 ? blocks : [createBlock('paragraph', { text: '' })];
}

export function blocksToMarkdown(blocks: EditorBlock[]): string {
  const parts: string[] = [];

  for (const block of blocks) {
    switch (block.type) {
      case 'heading': {
        const text = block.text.trim();
        if (!text) break;
        parts.push(`${'#'.repeat(block.level)} ${text}`);
        break;
      }
      case 'paragraph': {
        const text = block.text.trim();
        if (!text) break;
        parts.push(text);
        break;
      }
      case 'bullet_list': {
        const items = block.items.map((it) => it.trim()).filter(Boolean);
        if (items.length === 0) break;
        parts.push(items.map((it) => `- ${it}`).join('\n'));
        break;
      }
      case 'ordered_list': {
        const items = block.items.map((it) => it.trim()).filter(Boolean);
        if (items.length === 0) break;
        parts.push(items.map((it, idx) => `${idx + 1}. ${it}`).join('\n'));
        break;
      }
      case 'quote': {
        const text = block.text.trim();
        if (!text) break;
        parts.push(
          text
            .split('\n')
            .map((l) => `> ${l}`)
            .join('\n')
        );
        break;
      }
      case 'callout': {
        const label = block.label.trim() || 'Note';
        const text = block.text.trim();
        parts.push(`> **${label}:** ${text}`);
        break;
      }
      case 'code': {
        const lang = block.lang.trim() === 'text' ? '' : block.lang.trim();
        parts.push(`\`\`\`${lang}\n${block.code.replace(/\r\n/g, '\n')}\n\`\`\``);
        break;
      }
      case 'image': {
        if (!block.url.trim()) break;
        parts.push(`![${block.alt.trim()}](${block.url.trim()})`);
        break;
      }
      case 'table': {
        const cols = Math.max(1, block.headers.length);
        const headers = block.headers.slice(0, cols).map((h) => h.trim() || ' ');
        const headerLine = `| ${headers.join(' | ')} |`;
        const sepLine = `| ${headers.map(() => '---').join(' | ')} |`;
        const bodyLines = block.rows.map((r) => {
          const cells: string[] = [];
          for (let c = 0; c < cols; c++) cells.push((r[c] ?? '').trim());
          return `| ${cells.join(' | ')} |`;
        });
        parts.push([headerLine, sepLine, ...bodyLines].join('\n'));
        break;
      }
      case 'divider':
        parts.push('---');
        break;
      case 'raw_html': {
        const html = block.html.trim();
        if (!html) break;
        parts.push(html);
        break;
      }
    }
  }

  return parts.join('\n\n');
}

function escInlineHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeInlineHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^(https?:|mailto:)/i.test(trimmed)) return trimmed;
  return '#';
}

export function inlineMarkdownToHtml(md: string): string {
  const codeSpans: string[] = [];
  let text = escInlineHtml(md).replace(/`([^`\n]+)`/g, (_, code: string) => {
    const idx = codeSpans.push(`<code>${code}</code>`) - 1;
    return `\x00IC${idx}\x00`;
  });

  text = text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label: string, href: string) => {
      const safe = escInlineHtml(sanitizeInlineHref(href));
      return `<a href="${safe}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    })
    .replace(/\n/g, '<br>');

  return text.replace(/\x00IC(\d+)\x00/g, (_, idx) => codeSpans[Number(idx)] ?? '');
}

export function domNodeToInlineMarkdown(root: Node): string {
  function walk(node: Node): string {
    if (node.nodeType === 3 /* TEXT_NODE */) {
      return (node.nodeValue ?? '').replace(/\u00a0/g, ' ');
    }
    if (node.nodeType !== 1 /* ELEMENT_NODE */) {
      return '';
    }
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === 'br') return '\n';

    const inner = [...el.childNodes].map(walk).join('');
    if (tag === 'strong' || tag === 'b') {
      return inner ? `**${inner}**` : '';
    }
    if (tag === 'em' || tag === 'i') {
      return inner ? `*${inner}*` : '';
    }
    if (tag === 'code') {
      return inner ? `\`${inner}\`` : '';
    }
    if (tag === 'a') {
      const href = el.getAttribute('href') ?? '';
      return href ? `[${inner || href}](${href})` : inner;
    }
    if (tag === 'div' || tag === 'p') {
      return `${inner}\n`;
    }
    return inner;
  }

  return [...root.childNodes].map(walk).join('').replace(/\n+$/, '');
}
