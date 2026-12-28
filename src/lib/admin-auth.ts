import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { NextRequest } from 'next/server';
import { isSupabaseConfigured, supabaseAdmin } from './supabase';

export const ADMIN_COOKIE_NAME = 'bnx_admin_session';

const LOCAL_AUTH_PATH = path.join(process.cwd(), 'data', 'admin-auth.json');

interface StoredAdminConfig {
  username: string;
  password_hash: string;
  updated_at?: string;
}

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.ADMIN_PASSWORD ||
    'bombaynx1995-local-secret'
  );
}

export function getExpectedAdminCredentials() {
  return {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'bombaynx1995',
  };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

async function readStoredAdminConfig(): Promise<StoredAdminConfig | null> {
  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const rows = await supabaseAdmin<StoredAdminConfig[]>(
        'admin_config?id=eq.1&select=username,password_hash,updated_at'
      );
      if (rows && rows.length > 0 && rows[0].password_hash) {
        return rows[0];
      }
      return null;
    } catch {
      // Table may not exist yet — fall back to env vars gracefully
      return null;
    }
  }

  try {
    if (fs.existsSync(LOCAL_AUTH_PATH)) {
      return JSON.parse(fs.readFileSync(LOCAL_AUTH_PATH, 'utf-8')) as StoredAdminConfig;
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export async function verifyAdminCredentials(
  username: string,
  password: string
): Promise<{ ok: boolean; username: string }> {
  const stored = await readStoredAdminConfig();
  if (stored) {
    const userOk = stored.username.toLowerCase() === username.trim().toLowerCase();
    const passOk = verifyPassword(password, stored.password_hash);
    return { ok: userOk && passOk, username: stored.username };
  }

  const fallback = getExpectedAdminCredentials();
  const ok =
    fallback.username.toLowerCase() === username.trim().toLowerCase() &&
    fallback.password === password;
  return { ok, username: fallback.username };
}

export async function getCurrentAdminUsername(): Promise<string> {
  const stored = await readStoredAdminConfig();
  return stored?.username || getExpectedAdminCredentials().username;
}

export async function updateAdminCredentials(params: {
  currentPassword: string;
  newPassword?: string;
  newUsername?: string;
}): Promise<{ username: string }> {
  const currentUsername = await getCurrentAdminUsername();
  const check = await verifyAdminCredentials(currentUsername, params.currentPassword);
  if (!check.ok) {
    throw new Error('Current password is incorrect.');
  }

  const nextUsername = (params.newUsername || currentUsername).trim();
  if (!nextUsername) {
    throw new Error('Username cannot be empty.');
  }

  const stored = await readStoredAdminConfig();
  const nextPasswordHash = params.newPassword
    ? hashPassword(params.newPassword)
    : stored?.password_hash || hashPassword(params.currentPassword);

  const payload = {
    id: 1,
    username: nextUsername,
    password_hash: nextPasswordHash,
    updated_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    await supabaseAdmin('admin_config?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(payload),
    });
    return { username: nextUsername };
  }

  fs.mkdirSync(path.dirname(LOCAL_AUTH_PATH), { recursive: true });
  fs.writeFileSync(
    LOCAL_AUTH_PATH,
    JSON.stringify(
      {
        username: payload.username,
        password_hash: payload.password_hash,
        updated_at: payload.updated_at,
      },
      null,
      2
    ),
    'utf-8'
  );
  return { username: nextUsername };
}

export function createSessionToken(username: string): string {
  const secret = getSigningSecret();
  const payload = Buffer.from(
    JSON.stringify({ u: username, t: Date.now() })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token?: string | null): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const secret = getSigningSecret();
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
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
