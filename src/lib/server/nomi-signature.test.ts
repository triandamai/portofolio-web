import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { verifyNomiSignature } from './nomi-signature.ts';

const SECRET = 'whsec_test_secret_1234567890';
const SAMPLE_BODY = JSON.stringify({
  event: 'support.answer',
  request_id: '7f3c8e2a-1111-4222-8333-444444444444',
  session_id: 'vis_01J9X7K2M8N4P6Q8R0S2T4V6W8',
  answered: true,
  answer: 'Here are two recent Rust and AI projects.',
  ui: [{ type: 'HeroIntro', props: { headline: 'Trian Damai', subtitle: 'Engineer', badges: ['Rust'] } }]
});

function sign(body: Buffer | string, secret: string): string {
  return `sha256=${crypto.createHmac('sha256', secret).update(body).digest('hex')}`;
}

test('verifyNomiSignature accepts valid sha256=<hex> header for string and Buffer bodies', () => {
  const sig = sign(SAMPLE_BODY, SECRET);
  assert.equal(verifyNomiSignature(SAMPLE_BODY, sig, SECRET), true);
  assert.equal(verifyNomiSignature(Buffer.from(SAMPLE_BODY, 'utf8'), sig, SECRET), true);
});

test('verifyNomiSignature rejects tampered body', () => {
  const sig = sign(SAMPLE_BODY, SECRET);
  const tampered = SAMPLE_BODY.replace('Rust and AI', 'Go and Python');
  assert.equal(verifyNomiSignature(tampered, sig, SECRET), false);
});

test('verifyNomiSignature rejects wrong secret', () => {
  const sig = sign(SAMPLE_BODY, 'whsec_wrong_secret');
  assert.equal(verifyNomiSignature(SAMPLE_BODY, sig, SECRET), false);
});

test('verifyNomiSignature rejects missing, empty, or malformed headers', () => {
  const sig = sign(SAMPLE_BODY, SECRET);
  assert.equal(verifyNomiSignature(SAMPLE_BODY, null, SECRET), false);
  assert.equal(verifyNomiSignature(SAMPLE_BODY, '', SECRET), false);
  assert.equal(verifyNomiSignature(SAMPLE_BODY, sig.replace('sha256=', ''), SECRET), false);
  assert.equal(verifyNomiSignature(SAMPLE_BODY, 'sha256=not-hex-zzz', SECRET), false);
  assert.equal(verifyNomiSignature(SAMPLE_BODY, 'sha256=abcd', SECRET), false);
  assert.equal(verifyNomiSignature(SAMPLE_BODY, sig, ''), false);
});
