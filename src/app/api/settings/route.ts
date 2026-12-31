import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { deleteCloudinaryUrlIfUnused } from '@/lib/cloudinary';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { ShopSettings } from '@/lib/types';

export const dynamic = 'force-dynamic';

function stripMissingColumn(payload: Record<string, unknown>, message: string): boolean {
  const match = message.match(/Could not find the '([^']+)' column/);
  if (match && match[1] in payload) {
    delete payload[match[1]];
    return true;
  }
  return false;
}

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
    const patch: Record<string, unknown> = {
      ...rest,
      updated_at: new Date().toISOString(),
    };
    if (body.first_order_discount_enabled !== undefined) {
      patch.first_order_discount_enabled = Boolean(body.first_order_discount_enabled);
    }
    if (body.first_order_discount_percent !== undefined) {
      patch.first_order_discount_percent = Math.min(
        100,
        Math.max(0, Math.round(Number(body.first_order_discount_percent) || 0))
      );
    }
    if (body.free_delivery_min_order !== undefined) {
      patch.free_delivery_min_order = Math.max(
        0,
        Math.round(Number(body.free_delivery_min_order) || 0)
      );
    }

    let rows: ShopSettings[] | null = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        rows = await supabaseAdmin<ShopSettings[]>('shop_settings?id=eq.1', {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to save settings';
        if (stripMissingColumn(patch, msg)) continue;
        return NextResponse.json({ error: msg }, { status: 500 });
      }
    }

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

    return NextResponse.json(rows?.[0] ?? null);
  }

  const db = readLocalDb();
  const prevHero = db.shop_settings.hero_media_url;
  const prevMobile = db.shop_settings.hero_mobile_media_url;
  db.shop_settings = {
    ...db.shop_settings,
    ...body,
    id: 1,
    first_order_discount_percent:
      body.first_order_discount_percent !== undefined
        ? Math.min(100, Math.max(0, Math.round(Number(body.first_order_discount_percent) || 0)))
        : db.shop_settings.first_order_discount_percent,
    free_delivery_min_order:
      body.free_delivery_min_order !== undefined
        ? Math.max(0, Math.round(Number(body.free_delivery_min_order) || 0))
        : db.shop_settings.free_delivery_min_order,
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
