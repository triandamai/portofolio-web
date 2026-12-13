import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeNomiBlocks, sanitizeUrl } from './nomi-blocks.ts';

test('sanitizeUrl allows https, http, mailto, and relative paths and rejects unsafe schemes', () => {
  assert.equal(sanitizeUrl('https://trian.space/projects'), 'https://trian.space/projects');
  assert.equal(sanitizeUrl('http://localhost:3000'), 'http://localhost:3000');
  assert.equal(sanitizeUrl('mailto:triandamai@gmail.com'), 'mailto:triandamai@gmail.com');
  assert.equal(sanitizeUrl('/projects/nomi'), '/projects/nomi');

  assert.equal(sanitizeUrl('javascript:alert(1)'), undefined);
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), undefined);
  assert.equal(sanitizeUrl('//evil.example/phish'), undefined);
  assert.equal(sanitizeUrl(''), undefined);
  assert.equal(sanitizeUrl(null), undefined);
});

test('normalizeNomiBlocks enforces allowlist, validates props, and strips unsafe URLs', () => {
  const blocks = normalizeNomiBlocks([
    { type: 'UnknownEvilWidget', props: { html: '<script>x</script>' } },
    {
      type: 'ProjectCard',
      props: {
        title: 'Nomi',
        summary: 'AI workspace platform',
        tags: ['Rust', 123, 'SvelteKit'],
        liveUrl: 'https://nomi.trian.space',
        repoUrl: 'javascript:alert(1)'
      }
    },
    {
      type: 'LinkList',
      props: {
        items: [
          { label: 'Safe', url: '/projects' },
          { label: 'Unsafe', url: 'javascript:void(0)' }
        ]
      }
    }
  ]);

  assert.equal(blocks.length, 2);
  assert.deepEqual(blocks[0], {
    type: 'ProjectCard',
    props: {
      title: 'Nomi',
      summary: 'AI workspace platform',
      tags: ['Rust', 'SvelteKit'],
      liveUrl: 'https://nomi.trian.space',
      repoUrl: undefined
    }
  });
  assert.deepEqual(blocks[1], {
    type: 'LinkList',
    props: {
      items: [{ label: 'Safe', url: '/projects', description: undefined }]
    }
  });
});
