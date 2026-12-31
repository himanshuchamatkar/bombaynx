import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { makeId, readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { Article } from '@/lib/types';

export const dynamic = 'force-dynamic';

function normalizePrice(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100) / 100;
}

function stripMissingColumn(payload: Record<string, unknown>, message: string): boolean {
  const match = message.match(/Could not find the '([^']+)' column/);
  if (match && match[1] in payload) {
    delete payload[match[1]];
    return true;
  }
  return false;
}

export async function GET(req: NextRequest) {
  const isAdmin = isRequestAuthorized(req);
  const redact = (rows: Article[]) =>
    isAdmin
      ? rows
      : rows.map(({ cost_price: _private, ...pub }) => {
          void _private;
          return pub;
        });

  if (isSupabaseConfigured()) {
    const rows = await supabaseAdmin<Article[]>('articles?order=created_at.desc');
    return NextResponse.json(redact(rows));
  }
  const db = readLocalDb();
  return NextResponse.json(redact(db.articles));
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
  const galleryUrls = Array.isArray(body.gallery_urls)
    ? [...new Set(body.gallery_urls.map((u) => u.trim()).filter(Boolean))]
    : [];
  const price = normalizePrice(body.price);
  const costPrice = normalizePrice(body.cost_price);
  const hideQuantity = Boolean(body.hide_quantity);

  if (isSupabaseConfigured()) {
    const payload: Record<string, unknown> = {
      article_number: normalizedNum,
      category_id: body.category_id,
      title_en: body.title_en.trim(),
      title_hi: (body.title_hi || body.title_en).trim(),
      fit_or_type: body.fit_or_type?.trim() || '',
      sizes: Array.isArray(body.sizes) ? body.sizes.filter(Boolean) : [],
      quantity: Math.max(0, Number(body.quantity ?? 0)),
      cost_price: costPrice,
      price,
      hide_quantity: hideQuantity,
      image_url: body.image_url?.trim() || '/images/cat-formal-casual.webp',
      gallery_urls: galleryUrls,
      is_new_arrival: Boolean(body.is_new_arrival),
      is_active: body.is_active ?? true,
    };

    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const [created] = await supabaseAdmin<Article[]>('articles', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        return NextResponse.json(created, { status: 201 });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to create article';
        if (stripMissingColumn(payload, msg)) continue;
        return NextResponse.json(
          { error: msg.includes('23505') ? `Article number ${normalizedNum} already exists` : msg },
          { status: msg.includes('23505') ? 409 : 500 }
        );
      }
    }
    return NextResponse.json({ error: 'Failed to create article' }, { status: 500 });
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
    cost_price: costPrice,
    price,
    hide_quantity: hideQuantity,
    image_url: body.image_url?.trim() || '/images/cat-formal-casual.webp',
    gallery_urls: galleryUrls,
    is_new_arrival: Boolean(body.is_new_arrival),
    is_active: body.is_active ?? true,
    created_at: now,
    updated_at: now,
  };
  db.articles.unshift(newArticle);
  writeLocalDb(db);
  return NextResponse.json(newArticle, { status: 201 });
}
