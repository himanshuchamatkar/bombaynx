import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getExpectedAdminCredentials,
  isRequestAuthorized,
} from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
  return NextResponse.json({ authenticated: isRequestAuthorized(req) });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    username?: string;
    password?: string;
  };
  const expected = getExpectedAdminCredentials();
  if (body.username !== expected.username || body.password !== expected.password) {
    return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 });
  }

  const token = createSessionToken(expected.username);
  const res = NextResponse.json({ ok: true, token, username: expected.username });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, '', { path: '/', maxAge: 0 });
  return res;
}
