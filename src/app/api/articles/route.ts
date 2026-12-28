import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { makeId, readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { Article } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (isSupabaseConfigured()) {
    const rows = await supabaseAdmin<Article[]>('articles?order=created_at.desc');
    return NextResponse.json(rows);
  }
  const db = readLocalDb();
  return NextResponse.json(db.articles);
}

export async function POST(req: NextRequest) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as Partial<Article>;
  if (!body.article_number || !body.category_id || !body.title_en) {
    return NextResponse.json(
      { error: 'Article number, category, and English title are required' },
      { status: 400 }
    );
  }
  const normalizedNum = body.article_number.trim().toUpperCase();

  if (isSupabaseConfigured()) {
    try {
      const [created] = await supabaseAdmin<Article[]>('articles', {
        method: 'POST',
        body: JSON.stringify({
          article_number: normalizedNum,
          category_id: body.category_id,
          title_en: body.title_en.trim(),
          title_hi: (body.title_hi || body.title_en).trim(),
          fit_or_type: body.fit_or_type?.trim() || '',
          sizes: Array.isArray(body.sizes) ? body.sizes.filter(Boolean) : [],
          quantity: Math.max(0, Number(body.quantity ?? 0)),
          image_url: body.image_url?.trim() || '/images/cat-formal-casual.webp',
          is_new_arrival: Boolean(body.is_new_arrival),
          is_active: body.is_active ?? true,
        }),
      });
      return NextResponse.json(created, { status: 201 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create article';
      return NextResponse.json(
        { error: msg.includes('23505') ? `Article number ${normalizedNum} already exists` : msg },
        { status: msg.includes('23505') ? 409 : 500 }
      );
    }
  }

  const db = readLocalDb();
  if (db.articles.some((a) => a.article_number.toUpperCase() === normalizedNum)) {
    return NextResponse.json(
      { error: `Article number ${normalizedNum} already exists` },
      { status: 409 }
    );
  }
  const now = new Date().toISOString();
  const newArticle: Article = {
    id: makeId('art'),
    article_number: normalizedNum,
    category_id: body.category_id,
    title_en: body.title_en.trim(),
    title_hi: (body.title_hi || body.title_en).trim(),
    fit_or_type: body.fit_or_type?.trim() || '',
    sizes: Array.isArray(body.sizes) ? body.sizes.filter(Boolean) : [],
    quantity: Math.max(0, Number(body.quantity ?? 0)),
    image_url: body.image_url?.trim() || '/images/cat-formal-casual.webp',
    is_new_arrival: Boolean(body.is_new_arrival),
    is_active: body.is_active ?? true,
    created_at: now,
    updated_at: now,
  };
  db.articles.unshift(newArticle);
  writeLocalDb(db);
  return NextResponse.json(newArticle, { status: 201 });
}
