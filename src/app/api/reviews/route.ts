import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { makeId, readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { Review } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (isSupabaseConfigured()) {
    const rows = await supabaseAdmin<Review[]>('reviews?order=created_at.desc');
    return NextResponse.json(rows);
  }
  const db = readLocalDb();
  return NextResponse.json(db.reviews);
}

export async function POST(req: NextRequest) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as Partial<Review>;
  if (!body.customer_name || !body.comment_en) {
    return NextResponse.json(
      { error: 'Customer name and review comment are required' },
      { status: 400 }
    );
  }

  if (isSupabaseConfigured()) {
    const [created] = await supabaseAdmin<Review[]>('reviews', {
      method: 'POST',
      body: JSON.stringify({
        customer_name: body.customer_name.trim(),
        rating: Math.min(5, Math.max(1, Number(body.rating ?? 5))),
        comment_en: body.comment_en.trim(),
        comment_hi: body.comment_hi?.trim() || '',
        customer_photo_url: body.customer_photo_url?.trim() || null,
        permission_granted: Boolean(body.permission_granted),
        is_featured: body.is_featured ?? true,
      }),
    });
    return NextResponse.json(created, { status: 201 });
  }

  const db = readLocalDb();
  const review: Review = {
    id: makeId('rev'),
    customer_name: body.customer_name.trim(),
    rating: Math.min(5, Math.max(1, Number(body.rating ?? 5))),
    comment_en: body.comment_en.trim(),
    comment_hi: body.comment_hi?.trim() || '',
    customer_photo_url: body.customer_photo_url?.trim() || null,
    permission_granted: Boolean(body.permission_granted),
    is_featured: body.is_featured ?? true,
    created_at: new Date().toISOString(),
  };
  db.reviews.unshift(review);
  writeLocalDb(db);
  return NextResponse.json(review, { status: 201 });
}
