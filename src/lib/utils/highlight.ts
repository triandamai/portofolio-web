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

const THEME = 'tokyo-night';
const LANGS = ['typescript', 'javascript', 'svelte', 'json', 'markdown', 'bash', 'rust', 'kotlin', 'java', 'html', 'css'] as const;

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
        langCss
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
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function highlight(code: string, lang: string): Promise<string> {
  const hl = await getHighlighter();
  const useLang = LANGS.includes(lang as (typeof LANGS)[number]) ? lang : 'typescript';
  return hl.codeToHtml(code, { lang: useLang, theme: THEME });
}

export async function processCodeBlocks(md: string): Promise<string> {
  const hl = await getHighlighter();
  const loaded = hl.getLoadedLanguages();

  return md.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const trimmed = code.trimEnd();
    const header = `<div class="code-block__header"><span class="code-block__lang">${lang || 'text'}</span></div>`;

    if (lang && loaded.includes(lang)) {
      const inner = hl.codeToHtml(trimmed, { lang, theme: THEME });
      return `<div class="code-block">${header}${inner}</div>`;
    }

    return `<div class="code-block">${header}<pre class="code-block__plain"><code>${escHtml(trimmed)}</code></pre></div>`;
  });
}

export function languageFromFilename(filename: string): string {
  const ext = filename.split('.').pop() ?? '';
  const map: Record<string, string> = {
    ts: 'typescript', js: 'javascript', svelte: 'svelte',
    json: 'json', md: 'markdown', sh: 'bash', rs: 'rust', kt: 'kotlin', java: 'java'
  };
  return map[ext] ?? 'typescript';
}
