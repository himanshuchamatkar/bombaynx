import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getCurrentAdminUsername,
  isRequestAuthorized,
  updateAdminCredentials,
  verifyAdminCredentials,
} from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const authenticated = isRequestAuthorized(req);
  const username = authenticated ? await getCurrentAdminUsername() : undefined;
  return NextResponse.json({ authenticated, username });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    username?: string;
    password?: string;
  };
  if (!body.username || !body.password) {
    return NextResponse.json(
      { error: 'Username and password are required' },
      { status: 400 }
    );
  }

  const check = await verifyAdminCredentials(body.username, body.password);
  if (!check.ok) {
    return NextResponse.json(
      { error: 'Invalid username or password' },
      { status: 401 }
    );
  }

  const token = createSessionToken(check.username);
  const res = NextResponse.json({ ok: true, token, username: check.username });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function PATCH(req: NextRequest) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    currentPassword?: string;
    newPassword?: string;
    newUsername?: string;
  };
  if (!body.currentPassword) {
    return NextResponse.json(
      { error: 'Current password is required.' },
      { status: 400 }
    );
  }
  if (!body.newPassword && !body.newUsername) {
    return NextResponse.json(
      { error: 'Enter a new password or username.' },
      { status: 400 }
    );
  }
  if (body.newPassword && body.newPassword.length < 6) {
    return NextResponse.json(
      { error: 'New password must be at least 6 characters.' },
      { status: 400 }
    );
  }

  try {
    const updated = await updateAdminCredentials({
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
      newUsername: body.newUsername,
    });
    const token = createSessionToken(updated.username);
    const res = NextResponse.json({ ok: true, username: updated.username, token });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update credentials';
    return NextResponse.json(
      { error: message },
      { status: message.includes('incorrect') ? 401 : 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, '', { path: '/', maxAge: 0 });
  return res;
}
