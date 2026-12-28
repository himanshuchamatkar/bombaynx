import crypto from 'crypto';
import type { NextRequest } from 'next/server';

const SECRET = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || 'bombaynx1995-local-secret';
export const ADMIN_COOKIE_NAME = 'bnx_admin_session';

export function getExpectedAdminCredentials() {
  return {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'bombaynx1995',
  };
}

export function createSessionToken(username: string): string {
  const payload = Buffer.from(JSON.stringify({ u: username, t: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token?: string | null): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function isRequestAuthorized(req: NextRequest): boolean {
  const headerToken = req.headers.get('x-admin-token');
  const cookieToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(headerToken) || verifySessionToken(cookieToken);
}
