import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { makeId, readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { UgcVideo } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (isSupabaseConfigured()) {
    try {
      const rows = await supabaseAdmin<UgcVideo[]>(
        'ugc_videos?order=sort_order.asc,created_at.desc'
      );
      return NextResponse.json(rows || []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('ugc_videos') && msg.includes('schema cache')) {
        return NextResponse.json([]);
      }
      return NextResponse.json({ error: msg || 'Failed to load UGC videos' }, { status: 500 });
    }
  }
  const db = readLocalDb();
  return NextResponse.json(db.ugc_videos ?? []);
}

export async function POST(req: NextRequest) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as Partial<UgcVideo>;
  if (!body.video_url?.trim()) {
    return NextResponse.json({ error: 'Video URL is required' }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    try {
      const [created] = await supabaseAdmin<UgcVideo[]>('ugc_videos', {
        method: 'POST',
        body: JSON.stringify({
          video_url: body.video_url.trim(),
          title_en: body.title_en?.trim() || '',
          title_hi: body.title_hi?.trim() || '',
          article_id: body.article_id || null,
          article_number: body.article_number || null,
          is_active: body.is_active ?? true,
          sort_order: typeof body.sort_order === 'number' ? body.sort_order : 0,
        }),
      });
      return NextResponse.json(created, { status: 201 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to add video';
      return NextResponse.json(
        {
          error:
            msg.includes('ugc_videos') && msg.includes('schema cache')
              ? 'ugc_videos table is not created in Supabase yet. Please run the SQL snippet from schema.sql.'
              : msg,
        },
        { status: 500 }
      );
    }
  }

  const db = readLocalDb();
  const item: UgcVideo = {
    id: makeId('ugc'),
    video_url: body.video_url.trim(),
    title_en: body.title_en?.trim() || '',
    title_hi: body.title_hi?.trim() || '',
    article_id: body.article_id || null,
    article_number: body.article_number || null,
    is_active: body.is_active ?? true,
    sort_order: typeof body.sort_order === 'number' ? body.sort_order : 0,
    created_at: new Date().toISOString(),
  };
  db.ugc_videos = [item, ...(db.ugc_videos ?? [])];
  writeLocalDb(db);
  return NextResponse.json(item, { status: 201 });
}
