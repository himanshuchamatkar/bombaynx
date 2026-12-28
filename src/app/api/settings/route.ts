import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { deleteCloudinaryUrlIfUnused } from '@/lib/cloudinary';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { ShopSettings } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (isSupabaseConfigured()) {
    const rows = await supabaseAdmin<ShopSettings[]>('shop_settings?id=eq.1');
    return NextResponse.json(rows[0]);
  }
  const db = readLocalDb();
  return NextResponse.json(db.shop_settings);
}

export async function PATCH(req: NextRequest) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as Partial<ShopSettings>;

  if (isSupabaseConfigured()) {
    const prevRows = await supabaseAdmin<ShopSettings[]>(
      'shop_settings?id=eq.1&select=hero_media_url,hero_mobile_media_url'
    );
    const prev = prevRows?.[0];

    const { id: _ignore, ...rest } = body;
    void _ignore;
    const rows = await supabaseAdmin<ShopSettings[]>('shop_settings?id=eq.1', {
      method: 'PATCH',
      body: JSON.stringify({ ...rest, updated_at: new Date().toISOString() }),
    });

    if (prev?.hero_media_url && body.hero_media_url !== undefined && prev.hero_media_url !== body.hero_media_url) {
      await deleteCloudinaryUrlIfUnused(prev.hero_media_url);
    }
    if (
      prev?.hero_mobile_media_url &&
      body.hero_mobile_media_url !== undefined &&
      prev.hero_mobile_media_url !== body.hero_mobile_media_url
    ) {
      await deleteCloudinaryUrlIfUnused(prev.hero_mobile_media_url);
    }

    return NextResponse.json(rows[0]);
  }

  const db = readLocalDb();
  const prevHero = db.shop_settings.hero_media_url;
  const prevMobile = db.shop_settings.hero_mobile_media_url;
  db.shop_settings = {
    ...db.shop_settings,
    ...body,
    id: 1,
    updated_at: new Date().toISOString(),
  };
  writeLocalDb(db);
  if (prevHero && body.hero_media_url !== undefined && prevHero !== body.hero_media_url) {
    await deleteCloudinaryUrlIfUnused(prevHero);
  }
  if (prevMobile && body.hero_mobile_media_url !== undefined && prevMobile !== body.hero_mobile_media_url) {
    await deleteCloudinaryUrlIfUnused(prevMobile);
  }
  return NextResponse.json(db.shop_settings);
}
