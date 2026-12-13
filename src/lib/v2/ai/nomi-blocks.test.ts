import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeNomiBlocks, sanitizeUrl, unwrapNomiPayload } from './nomi-blocks.ts';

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

test('normalizeNomiBlocks and unwrapNomiPayload handle ui.blocks wrapper and JSON-stringified answers', () => {
  const rawJsonString = JSON.stringify({
    answered: true,
    answer: 'Trian Damai adalah seorang Software Engineer.',
    ui: {
      blocks: [
        {
          type: 'HeroIntro',
          props: {
            headline: 'Trian Damai',
            subtitle: 'Software Engineer · Android · Web · Backend — Jakarta, Indonesia',
            badges: ['6+ tahun pengalaman', 'Android Developer at Bank Mandiri']
          }
        }
      ]
    },
    used: ['Profile & Background']
  });

  // Case 1: answer itself is a JSON string containing answer + ui.blocks
  const unwrapped = unwrapNomiPayload({ answer: rawJsonString, ui: null, answered: false });
  assert.equal(unwrapped.answered, true);
  assert.equal(unwrapped.answer, 'Trian Damai adalah seorang Software Engineer.');
  const blocksFromString = normalizeNomiBlocks(unwrapped.ui);
  assert.equal(blocksFromString.length, 1);
  assert.equal(blocksFromString[0].type, 'HeroIntro');

  // Case 2: ui is passed directly as { blocks: [...] }
  const blocksFromObj = normalizeNomiBlocks({
    blocks: [{ type: 'SkillGroup', props: { category: 'Mobile', skills: ['Kotlin', 'Compose'] } }]
  });
  assert.equal(blocksFromObj.length, 1);
  assert.equal(blocksFromObj[0].type, 'SkillGroup');
});

test('unwrapNomiPayload recovers answer and ui.blocks from truncated JSON responses', () => {
  const truncated = `{"answered": false, "answer": "Maaf, saya belum punya dokumentasi tentang daftar blog terbarunya.", "ui": {"blocks": [{"type": "LinkList", "props": {"items": [{"label": "Blog: lets-get-rusty", "url": "/blog/lets-get-rusty"}]}}]}, "used": [], "draft_title": "Doc", "draft_body": "Outline:\\n1. Purpose — cut off mid sentence`;

  const unwrapped = unwrapNomiPayload({ answer: truncated, ui: null, answered: false });
  assert.equal(unwrapped.answered, false);
  assert.equal(
    unwrapped.answer,
    'Maaf, saya belum punya dokumentasi tentang daftar blog terbarunya.'
  );
  const blocks = normalizeNomiBlocks(unwrapped.ui);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].type, 'LinkList');
});

test('normalizeNomiBlocks validates rich HeroIntro props including actions, highlights, and icon/URL sanitization', () => {
  const blocks = normalizeNomiBlocks([
    {
      type: 'HeroIntro',
      props: {
        monogram: 'td',
        eyebrow: 'Software Engineer · Jakarta, ID',
        headline: 'Trian Damai',
        bio: 'Building Android banking apps by day and Rust tools by night.',
        badges: ['6+ yrs'],
        actions: [
          { label: 'Full story', url: '/about', icon: 'person' },
          { label: 'Bad CTA', url: 'javascript:alert(1)', icon: 'bad<script>' },
          { label: 'Résumé', url: '/resume/Trian_Damai_Resume_Software_Engineer.pdf', icon: 'description' }
        ],
        highlights: [
          { label: 'day job', value: 'Android features at Bank Mandiri', icon: 'account_balance' },
          { label: 'off-screen', value: 'Hiking volcanoes across Java →', icon: 'landscape', url: '/outdoors' },
          { label: 'unsafe link', value: 'Still renders text', icon: 'INVALID ICON!', url: 'javascript:void(0)' }
        ]
      }
    }
  ]);

  assert.equal(blocks.length, 1);
  assert.deepEqual(blocks[0], {
    type: 'HeroIntro',
    props: {
      headline: 'Trian Damai',
      eyebrow: 'Software Engineer · Jakarta, ID',
      subtitle: '',
      bio: 'Building Android banking apps by day and Rust tools by night.',
      monogram: 'TD',
      badges: ['6+ yrs'],
      actions: [
        { label: 'Full story', url: '/about', icon: 'person' },
        { label: 'Résumé', url: '/resume/Trian_Damai_Resume_Software_Engineer.pdf', icon: 'description' }
      ],
      highlights: [
        { label: 'day job', value: 'Android features at Bank Mandiri', icon: 'account_balance', url: undefined },
        { label: 'off-screen', value: 'Hiking volcanoes across Java →', icon: 'landscape', url: '/outdoors' },
        { label: 'unsafe link', value: 'Still renders text', icon: undefined, url: undefined }
      ]
    }
  });
});

test('normalizeNomiBlocks validates FollowUpPrompts with object items, string items, deduplication, and cap', () => {
  const blocks = normalizeNomiBlocks([
    {
      type: 'FollowUpPrompts',
      props: {
        title: 'Ask next',
        items: [
          { label: 'Featured projects', prompt: 'Show featured projects' },
          { label: 'Duplicate', prompt: 'show featured projects' },
          'What tech stack does Trian use?',
          { label: 'Only label' },
          { label: '', prompt: '' },
          'Fourth question',
          'Fifth question',
          'Sixth question should be capped'
        ]
      }
    }
  ]);

  assert.equal(blocks.length, 1);
  assert.deepEqual(blocks[0], {
    type: 'FollowUpPrompts',
    props: {
      title: 'Ask next',
      items: [
        { label: 'Featured projects', prompt: 'Show featured projects' },
        { label: 'What tech stack does Trian use?', prompt: 'What tech stack does Trian use?' },
        { label: 'Only label', prompt: 'Only label' },
        { label: 'Fourth question', prompt: 'Fourth question' },
        { label: 'Fifth question', prompt: 'Fifth question' }
      ]
    }
  });
});
