import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import type { ShopSettings } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = readLocalDb();
  return NextResponse.json(db.shop_settings);
}

export async function PATCH(req: NextRequest) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as Partial<ShopSettings>;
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
