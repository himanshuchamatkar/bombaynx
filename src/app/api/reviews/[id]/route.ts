import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { deleteCloudinaryUrlIfUnused } from '@/lib/cloudinary';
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
    const prevRows = await supabaseAdmin<Review[]>(
      `reviews?id=eq.${id}&select=customer_photo_url`
    );
    const oldUrl = prevRows?.[0]?.customer_photo_url;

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
    if (
      oldUrl &&
      body.customer_photo_url !== undefined &&
      oldUrl !== body.customer_photo_url
    ) {
      await deleteCloudinaryUrlIfUnused(oldUrl);
    }
    return NextResponse.json(rows[0]);
  }

  const db = readLocalDb();
  const idx = db.reviews.findIndex((r) => r.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Review not found' }, { status: 404 });
  }
  const oldUrl = db.reviews[idx].customer_photo_url;
  db.reviews[idx] = { ...db.reviews[idx], ...body, id };
  writeLocalDb(db);
  if (
    oldUrl &&
    body.customer_photo_url !== undefined &&
    oldUrl !== body.customer_photo_url
  ) {
    await deleteCloudinaryUrlIfUnused(oldUrl);
  }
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
    const prevRows = await supabaseAdmin<Review[]>(
      `reviews?id=eq.${id}&select=customer_photo_url`
    );
    const oldUrl = prevRows?.[0]?.customer_photo_url;
    await supabaseAdmin<void>(`reviews?id=eq.${id}`, { method: 'DELETE' });
    await deleteCloudinaryUrlIfUnused(oldUrl);
    return new NextResponse(null, { status: 204 });
  }

  const db = readLocalDb();
  const oldUrl = db.reviews.find((r) => r.id === id)?.customer_photo_url;
  db.reviews = db.reviews.filter((r) => r.id !== id);
  writeLocalDb(db);
  await deleteCloudinaryUrlIfUnused(oldUrl);
  return new NextResponse(null, { status: 204 });
}
