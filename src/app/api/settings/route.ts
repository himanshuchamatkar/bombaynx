import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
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
    const { id: _ignore, ...rest } = body;
    void _ignore;
    const rows = await supabaseAdmin<ShopSettings[]>('shop_settings?id=eq.1', {
      method: 'PATCH',
      body: JSON.stringify({ ...rest, updated_at: new Date().toISOString() }),
    });
    return NextResponse.json(rows[0]);
  }

  const db = readLocalDb();
  db.shop_settings = {
    ...db.shop_settings,
    ...body,
    id: 1,
    updated_at: new Date().toISOString(),
  };
  writeLocalDb(db);
  return NextResponse.json(db.shop_settings);
}
