import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { UgcVideo } from '@/lib/types';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as Partial<UgcVideo>;

  if (isSupabaseConfigured()) {
    const { id: _ignore, created_at: _ignoreCreated, ...patch } = body;
    void _ignore;
    void _ignoreCreated;
    const rows = await supabaseAdmin<UgcVideo[]>(`ugc_videos?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }
    return NextResponse.json(rows[0]);
  }

  const db = readLocalDb();
  const list = db.ugc_videos ?? [];
  const idx = list.findIndex((v) => v.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Video not found' }, { status: 404 });
  }
  list[idx] = { ...list[idx], ...body, id };
  db.ugc_videos = list;
  writeLocalDb(db);
  return NextResponse.json(list[idx]);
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
    await supabaseAdmin<void>(`ugc_videos?id=eq.${id}`, { method: 'DELETE' });
    return new NextResponse(null, { status: 204 });
  }

  const db = readLocalDb();
  db.ugc_videos = (db.ugc_videos ?? []).filter((v) => v.id !== id);
  writeLocalDb(db);
  return new NextResponse(null, { status: 204 });
}
