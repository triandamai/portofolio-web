import assert from 'node:assert/strict';
import test from 'node:test';
import { renderMarkdown } from './markdown.ts';

test('renderMarkdown preserves special characters inside raw fenced code blocks', () => {
  const md = [
    'Before paragraph',
    '',
    '```rust',
    '// # not a heading',
    'let x = a * b * c;',
    'let y = "**not bold**";',
    '- not a list',
    '---',
    '> not a quote',
    'fn generic<T>(v: T) -> T { v }',
    '```',
    '',
    'After paragraph'
  ].join('\n');

  const html = renderMarkdown(md);
  assert.ok(html.includes('class="code-block"'));
  assert.ok(html.includes('data-copy-code'));
  assert.ok(html.includes('// # not a heading'));
  assert.ok(html.includes('let x = a * b * c;'));
  assert.ok(html.includes('let y = &quot;**not bold**&quot;;'));
  assert.ok(html.includes('fn generic&lt;T&gt;(v: T) -&gt; T { v }'));
  assert.equal(html.includes('<em>'), false);
  assert.equal(html.includes('<strong>'), false);
  assert.equal(html.includes('<blockquote>'), false);
  assert.equal(html.includes('<hr>'), false);
  assert.equal(html.includes('<ul>'), false);
  assert.ok(html.includes('<p>Before paragraph</p>'));
  assert.ok(html.includes('<p>After paragraph</p>'));
});

test('renderMarkdown preserves pre-highlighted Shiki code-block HTML verbatim', () => {
  const highlighted =
    '<div class="code-block" data-lang="java"><div class="code-block__header"><span class="code-block__lang">java</span></div>' +
    '<pre class="shiki tokyo-night"><code><span class="line"><span>SELECT * FROM users WHERE a = 1;</span></span>\n' +
    '<span class="line"><span>// **keep** *stars* `ticks`</span></span></code></pre></div>';

  const html = renderMarkdown(`Intro\n\n${highlighted}\n\nOutro`);
  assert.ok(html.includes(highlighted));
  assert.equal(html.includes(`<p>${highlighted}</p>`), false);
  assert.ok(html.includes('<p>Intro</p>'));
  assert.ok(html.includes('<p>Outro</p>'));
});

test('renderMarkdown handles inline formatting, quotes, lists, tables, and raw HTML', () => {
  const md = [
    '## Section One',
    '',
    '> **Note:** important quote with `code`',
    '',
    'Paragraph with **bold**, *italic*, `x * y`, and [link](/about).',
    '',
    '- alpha',
    '- beta',
    '',
    '1. first',
    '2. second',
    '',
    '| Name | Role |',
    '| --- | --- |',
    '| Trian | Engineer |',
    '',
    '<img src="/test.png" alt="raw" />'
  ].join('\n');

  const html = renderMarkdown(md);
  assert.ok(html.includes('<h2 id="section-one">Section One</h2>'));
  assert.ok(html.includes('<blockquote><strong>Note:</strong> important quote with <code>code</code></blockquote>'));
  assert.ok(html.includes('<strong>bold</strong>'));
  assert.ok(html.includes('<em>italic</em>'));
  assert.ok(html.includes('<code>x * y</code>'));
  assert.ok(html.includes('<a href="/about">link</a>'));
  assert.ok(html.includes('<ul><li>alpha</li><li>beta</li></ul>'));
  assert.ok(html.includes('<ol><li>first</li><li>second</li></ol>'));
  assert.ok(html.includes('<table><thead><tr><th>Name</th><th>Role</th></tr></thead><tbody><tr><td>Trian</td><td>Engineer</td></tr></tbody></table>'));
  assert.ok(html.includes('<img src="/test.png" alt="raw" />'));
  assert.equal(html.includes('<p><img'), false);
});
