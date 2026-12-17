import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';

export const ADMIN_COOKIE = 'admin_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const DEV_FALLBACK_PASSWORD = 'admin';

function isProd(): boolean {
  return !dev;
}

export function isAdminConfigured(): boolean {
  if (env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.trim().length > 0) return true;
  return !isProd();
}

export function isUsingDefaultPassword(): boolean {
  return !isProd() && (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.trim().length === 0);
}

function getPassword(): string | null {
  const configured = env.ADMIN_PASSWORD?.trim();
  if (configured) return configured;
  return isProd() ? null : DEV_FALLBACK_PASSWORD;
}

function getSigningKey(): string | null {
  const secret = env.ADMIN_SECRET?.trim();
  if (secret) return secret;
  const pwd = getPassword();
  if (!pwd) return null;
  return createHash('sha256').update(`${pwd}:trian-space-admin-session-v1`).digest('hex');
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

export function verifyPassword(candidate: string): boolean {
  const expected = getPassword();
  if (!expected || !candidate) return false;
  return timingSafeEqual(sha256(candidate), sha256(expected));
}

export function createSessionToken(): string | null {
  const key = getSigningKey();
  if (!key) return null;
  const now = Date.now();
  const payload = Buffer.from(JSON.stringify({ iat: now, exp: now + SESSION_TTL_MS })).toString('base64url');
  const sig = createHmac('sha256', key).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const key = getSigningKey();
  if (!key) return false;
  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!sig) return false;

  const expectedSig = createHmac('sha256', key).update(payload).digest('hex');
  if (sig.length !== expectedSig.length) return false;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as { exp?: number };
    return typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function setAdminCookie(cookies: Cookies, token: string): void {
  cookies.set(ADMIN_COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd(),
    maxAge: Math.floor(SESSION_TTL_MS / 1000)
  });
}

export function clearAdminCookie(cookies: Cookies): void {
  cookies.delete(ADMIN_COOKIE, { path: '/' });
}
