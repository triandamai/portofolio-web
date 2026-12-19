import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractPreviewImageFromHtml,
  isThumResponseValid,
  parsePublicPreviewUrl
} from './preview.ts';

test('parsePublicPreviewUrl accepts valid public http(s) URLs', () => {
  assert.equal(parsePublicPreviewUrl('https://nomi.build')?.toString(), 'https://nomi.build/');
  assert.equal(
    parsePublicPreviewUrl('https://uniflor.ac.id/?lang=id')?.toString(),
    'https://uniflor.ac.id/?lang=id'
  );
});

test('parsePublicPreviewUrl rejects private/loopback hosts and non-http protocols', () => {
  assert.equal(parsePublicPreviewUrl('http://localhost:3000'), null);
  assert.equal(parsePublicPreviewUrl('http://127.0.0.1/secret'), null);
  assert.equal(parsePublicPreviewUrl('http://169.254.169.254/latest/meta-data'), null);
  assert.equal(parsePublicPreviewUrl('http://10.0.0.1'), null);
  assert.equal(parsePublicPreviewUrl('http://192.168.1.1'), null);
  assert.equal(parsePublicPreviewUrl('javascript:alert(1)'), null);
  assert.equal(parsePublicPreviewUrl('file:///etc/passwd'), null);
});

test('isThumResponseValid accepts 2xx/3xx image responses above minimum size', () => {
  const headers = new Headers({
    'content-type': 'image/png',
    thum_status_code: '200'
  });
  assert.equal(isThumResponseValid(headers, 120_000), true);
});

test('isThumResponseValid rejects thum.io error screenshots (0, 403, 502) and tiny images', () => {
  assert.equal(
    isThumResponseValid(new Headers({ 'content-type': 'image/png', thum_status_code: '502' }), 52_000),
    false
  );
  assert.equal(
    isThumResponseValid(new Headers({ 'content-type': 'image/png', thum_status_code: '403' }), 28_000),
    false
  );
  assert.equal(
    isThumResponseValid(new Headers({ 'content-type': 'image/png', thum_status_code: '0' }), 4_800),
    false
  );
  assert.equal(
    isThumResponseValid(new Headers({ 'content-type': 'image/png', thum_status_code: '200' }), 2_000),
    false
  );
});

test('extractPreviewImageFromHtml extracts og:image before twitter:image and blocks private targets', () => {
  const html = `
    <html><head>
      <meta name="twitter:image" content="/tw.png" />
      <meta property="og:image" content="/og-image.png" />
    </head></html>
  `;
  assert.equal(
    extractPreviewImageFromHtml(html, new URL('https://trian.space/')),
    'https://trian.space/og-image.png'
  );

  const privateHtml = `<meta property="og:image" content="http://127.0.0.1/internal.png" />`;
  assert.equal(extractPreviewImageFromHtml(privateHtml, new URL('https://example.com/')), null);
});
