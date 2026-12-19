import type { HighlighterCore } from 'shiki/core';
import { createHighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import tokyoNight from '@shikijs/themes/tokyo-night';
import langTypescript from '@shikijs/langs/typescript';
import langJavascript from '@shikijs/langs/javascript';
import langSvelte from '@shikijs/langs/svelte';
import langJson from '@shikijs/langs/json';
import langMarkdown from '@shikijs/langs/markdown';
import langBash from '@shikijs/langs/bash';
import langRust from '@shikijs/langs/rust';
import langKotlin from '@shikijs/langs/kotlin';
import langJava from '@shikijs/langs/java';
import langHtml from '@shikijs/langs/html';
import langCss from '@shikijs/langs/css';
import langGo from '@shikijs/langs/go';
import langPython from '@shikijs/langs/python';
import langSql from '@shikijs/langs/sql';
import langYaml from '@shikijs/langs/yaml';
import langToml from '@shikijs/langs/toml';
import langDocker from '@shikijs/langs/docker';
import langDiff from '@shikijs/langs/diff';
import langC from '@shikijs/langs/c';
import langCpp from '@shikijs/langs/cpp';

const THEME = 'tokyo-night';

export const SUPPORTED_CODE_LANGS = [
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

const LANG_ALIASES: Record<string, string> = {
  ts: 'typescript',
  tsx: 'typescript',
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  rs: 'rust',
  kt: 'kotlin',
  kts: 'kotlin',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  shellscript: 'bash',
  yml: 'yaml',
  py: 'python',
  md: 'markdown',
  dockerfile: 'docker',
  golang: 'go',
  'c++': 'cpp',
  cc: 'cpp',
  cxx: 'cpp',
  plaintext: 'text',
  txt: 'text',
  text: 'text'
};

export function normalizeCodeLang(raw: string): string {
  const clean = raw.trim().toLowerCase().split(/\s+/)[0] ?? '';
  if (!clean) return 'text';
  if (clean in LANG_ALIASES) return LANG_ALIASES[clean];
  return clean;
}

let highlighterPromise: Promise<HighlighterCore> | null = null;

function getHighlighter(): Promise<HighlighterCore> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [tokyoNight],
      langs: [
        langTypescript,
        langJavascript,
        langSvelte,
        langJson,
        langMarkdown,
        langBash,
        langRust,
        langKotlin,
        langJava,
        langHtml,
        langCss,
        langGo,
        langPython,
        langSql,
        langYaml,
        langToml,
        langDocker,
        langDiff,
        langC,
        langCpp
      ],
      engine: createJavaScriptRegexEngine()
    }).catch((err) => {
      highlighterPromise = null;
      throw err;
    });
  }
  return highlighterPromise;
}

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function wrapCodeBlock(displayLang: string, innerHtml: string): string {
  return (
    `<div class="code-block" data-lang="${escHtml(displayLang)}">` +
    `<div class="code-block__header">` +
    `<div class="code-block__meta">` +
    `<span class="code-block__dots" aria-hidden="true"><span></span><span></span><span></span></span>` +
    `<span class="code-block__lang">${escHtml(displayLang)}</span>` +
    `</div>` +
    `<button type="button" class="code-block__copy" data-copy-code>Copy</button>` +
    `</div>` +
    `${innerHtml}` +
    `</div>`
  );
}

export async function highlight(code: string, lang: string): Promise<string> {
  const hl = await getHighlighter();
  const normalized = normalizeCodeLang(lang);
  const loaded = hl.getLoadedLanguages();
  if (normalized !== 'text' && loaded.includes(normalized)) {
    return hl.codeToHtml(code, { lang: normalized, theme: THEME });
  }
  return `<pre class="code-block__plain"><code>${escHtml(code)}</code></pre>`;
}

export async function processCodeBlocks(md: string): Promise<string> {
  const hl = await getHighlighter();
  const loaded = hl.getLoadedLanguages();

  return md.replace(/```([^\r\n`]*)\r?\n([\s\S]*?)```/g, (_, rawLang: string, code: string) => {
    const trimmed = code.replace(/\r\n/g, '\n').trimEnd();
    const normalized = normalizeCodeLang(rawLang);
    const displayLang = normalized === 'text' ? 'text' : rawLang.trim().split(/\s+/)[0]?.toLowerCase() || normalized;

    if (normalized !== 'text' && loaded.includes(normalized)) {
      const inner = hl.codeToHtml(trimmed, { lang: normalized, theme: THEME });
      return wrapCodeBlock(displayLang, inner);
    }

    return wrapCodeBlock(displayLang, `<pre class="code-block__plain"><code>${escHtml(trimmed)}</code></pre>`);
  });
}

export function languageFromFilename(filename: string): string {
  const ext = filename.split('.').pop() ?? '';
  const map: Record<string, string> = {
    ts: 'typescript', js: 'javascript', svelte: 'svelte',
    json: 'json', md: 'markdown', sh: 'bash', rs: 'rust', kt: 'kotlin', java: 'java',
    go: 'go', py: 'python', sql: 'sql', yml: 'yaml', yaml: 'yaml', toml: 'toml', c: 'c', cpp: 'cpp'
  };
  return map[ext] ?? 'typescript';
}
