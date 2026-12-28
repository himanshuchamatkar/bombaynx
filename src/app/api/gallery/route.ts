import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { makeId, readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { GalleryItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (isSupabaseConfigured()) {
    const rows = await supabaseAdmin<GalleryItem[]>('gallery_items?order=created_at.desc');
    return NextResponse.json(rows);
  }
  const db = readLocalDb();
  return NextResponse.json(db.gallery_items);
}

export async function POST(req: NextRequest) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as Partial<GalleryItem>;
  if (!body.image_url) {
    return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const [created] = await supabaseAdmin<GalleryItem[]>('gallery_items', {
      method: 'POST',
      body: JSON.stringify({
        image_url: body.image_url.trim(),
        caption_en: body.caption_en?.trim() || '',
        caption_hi: body.caption_hi?.trim() || '',
        item_type: body.item_type ?? 'store',
      }),
    });
    return NextResponse.json(created, { status: 201 });
  }

  const db = readLocalDb();
  const item: GalleryItem = {
    id: makeId('gal'),
    image_url: body.image_url.trim(),
    caption_en: body.caption_en?.trim() || '',
    caption_hi: body.caption_hi?.trim() || '',
    item_type: body.item_type ?? 'store',
    created_at: new Date().toISOString(),
  };
  db.gallery_items.unshift(item);
  writeLocalDb(db);
  return NextResponse.json(item, { status: 201 });
}
