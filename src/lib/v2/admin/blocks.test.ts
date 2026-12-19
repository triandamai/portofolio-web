import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseFrontmatter } from '../../utils/markdown.ts';
import { blocksToMarkdown, inlineMarkdownToHtml, markdownToBlocks } from './blocks.ts';

test('markdownToBlocks and blocksToMarkdown round-trip all block types', () => {
  const md = [
    '## Hello World',
    '',
    'Paragraph with **bold**, *italic*, and `inline`.',
    '',
    '> **Note:** Remember to run tests.',
    '',
    '> A plain pull quote.',
    '',
    '```rust',
    'fn main() {',
    '    println!("hi *not italic*");',
    '}',
    '```',
    '',
    '- first',
    '- second',
    '',
    '1. alpha',
    '2. beta',
    '',
    '| Key | Value |',
    '| --- | --- |',
    '| a | 1 |',
    '| b | 2 |',
    '',
    '![Preview](/screenshots/shipyard/landing.webp)',
    '',
    '---',
    '',
    '<img src="/custom.png" alt="custom" />'
  ].join('\n');

  const blocks = markdownToBlocks(md);
  assert.deepEqual(
    blocks.map((b) => b.type),
    [
      'heading',
      'paragraph',
      'callout',
      'quote',
      'code',
      'bullet_list',
      'ordered_list',
      'table',
      'image',
      'divider',
      'raw_html'
    ]
  );

  const back = blocksToMarkdown(blocks);
  assert.equal(back, md);
});

test('markdownToBlocks preserves real blog post lets-get-rusty.md cleanly', () => {
  const raw = readFileSync(new URL('../../content/posts/lets-get-rusty.md', import.meta.url), 'utf8');
  const { body } = parseFrontmatter(raw);
  const blocks = markdownToBlocks(body);

  assert.ok(blocks.some((b) => b.type === 'callout' && b.label === 'Disclaimer'));
  assert.ok(blocks.some((b) => b.type === 'code' && b.lang === 'java' && b.code.includes('interface UserRepository')));
  assert.ok(blocks.some((b) => b.type === 'code' && b.lang === 'rust' && b.code.includes('fn say_hello')));
  assert.ok(blocks.some((b) => b.type === 'raw_html' && b.html.includes('<img')));
  assert.ok(blocks.some((b) => b.type === 'bullet_list' && b.items.length === 4));

  const serialized = blocksToMarkdown(blocks);
  const reparsed = markdownToBlocks(serialized);
  assert.equal(reparsed.length, blocks.length);
  assert.deepEqual(
    reparsed.map((b) => b.type),
    blocks.map((b) => b.type)
  );
});

test('inlineMarkdownToHtml safely escapes HTML while formatting inline markdown', () => {
  const html = inlineMarkdownToHtml('Use `<T>` with **bold**, *em*, and [docs](https://example.com) or [bad](javascript:alert(1)).');
  assert.ok(html.includes('<code>&lt;T&gt;</code>'));
  assert.ok(html.includes('<strong>bold</strong>'));
  assert.ok(html.includes('<em>em</em>'));
  assert.ok(html.includes('<a href="https://example.com" target="_blank" rel="noopener noreferrer">docs</a>'));
  assert.ok(html.includes('<a href="#" target="_blank" rel="noopener noreferrer">bad</a>'));
});
