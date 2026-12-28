import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { Review } from '@/lib/types';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;
  const body = (await req.json()) as Partial<Review>;

  if (isSupabaseConfigured()) {
    const { id: _ignore, created_at: _ignoreCreated, ...patch } = body;
    void _ignore;
    void _ignoreCreated;
    const rows = await supabaseAdmin<Review[]>(`reviews?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }
    return NextResponse.json(rows[0]);
  }

  const db = readLocalDb();
  const idx = db.reviews.findIndex((r) => r.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Review not found' }, { status: 404 });
  }
  db.reviews[idx] = { ...db.reviews[idx], ...body, id };
  writeLocalDb(db);
  return NextResponse.json(db.reviews[idx]);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;

  if (isSupabaseConfigured()) {
    await supabaseAdmin<void>(`reviews?id=eq.${id}`, { method: 'DELETE' });
    return new NextResponse(null, { status: 204 });
  }

  const db = readLocalDb();
  db.reviews = db.reviews.filter((r) => r.id !== id);
  writeLocalDb(db);
  return new NextResponse(null, { status: 204 });
}
