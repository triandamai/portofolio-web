import crypto from 'node:crypto';

/**
 * Verifies the `X-Nomi-Signature` header (`sha256=<lowercase-hex-hmac-sha256>`)
 * against the exact raw UTF-8 request body bytes using timing-safe comparison.
 */
export function verifyNomiSignature(
  rawBody: Buffer | string,
  signatureHeader: string | null | undefined,
  secret: string | null | undefined
): boolean {
  if (!secret || !signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }

  const receivedHex = signatureHeader.slice('sha256='.length).trim();
  if (!receivedHex || receivedHex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(receivedHex)) {
    return false;
  }

  const expectedHex = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  const received = Buffer.from(receivedHex, 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (received.length !== expected.length) {
    return false;
  }

  return crypto.timingSafeEqual(received, expected);
}
