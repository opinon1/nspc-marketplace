import { createHmac, timingSafeEqual } from 'node:crypto';

// Self-contained sessions: HMAC-signed tokens via node:crypto.
// Identity comes from Discord OAuth (see src/lib/discord.ts) — no auth library.

const SESSION_DAYS = 30;

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) {
    throw new Error('AUTH_SECRET is not set');
  }
  return s;
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('hex');
}

/** Token format: <userId>.<expiresMs>.<hmac>. userId is a UUID (no dots). */
export function createSessionToken(userId: string): string {
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = `${userId}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  const [userId, expires, mac] = parts;
  const payload = `${userId}.${expires}`;
  const expected = sign(payload);
  const macBuf = Buffer.from(mac);
  const expBuf = Buffer.from(expected);
  if (macBuf.length !== expBuf.length || !timingSafeEqual(macBuf, expBuf)) {
    return null;
  }
  if (Number(expires) < Date.now()) {
    return null;
  }
  return userId;
}

export const SESSION_COOKIE = 'nspc_session';
export const OAUTH_STATE_COOKIE = 'nspc_oauth_state';

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_DAYS * 24 * 60 * 60,
};

export const stateCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 10 * 60,
};
