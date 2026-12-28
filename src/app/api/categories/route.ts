import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { makeId, readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { Category } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (isSupabaseConfigured()) {
    const rows = await supabaseAdmin<Category[]>('categories?order=sort_order.asc');
    return NextResponse.json(rows);
  }
  const db = readLocalDb();
  return NextResponse.json([...db.categories].sort((a, b) => a.sort_order - b.sort_order));
}

export async function POST(req: NextRequest) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as Partial<Category>;
  if (!body.slug || !body.name_en) {
    return NextResponse.json({ error: 'Slug and English name are required' }, { status: 400 });
  }
  const cleanSlug = body.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');

  if (isSupabaseConfigured()) {
    try {
      const [created] = await supabaseAdmin<Category[]>('categories', {
        method: 'POST',
        body: JSON.stringify({
          slug: cleanSlug,
          name_en: body.name_en.trim(),
          name_hi: (body.name_hi || body.name_en).trim(),
          description_en: body.description_en?.trim() || '',
          description_hi: body.description_hi?.trim() || '',
          cover_image_url: body.cover_image_url?.trim() || '/images/cat-formal-casual.webp',
          is_special_section: Boolean(body.is_special_section),
          is_visible: body.is_visible ?? true,
          sort_order: typeof body.sort_order === 'number' ? body.sort_order : 10,
        }),
      });
      return NextResponse.json(created, { status: 201 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create category';
      return NextResponse.json({ error: msg }, { status: msg.includes('23505') ? 409 : 500 });
    }
  }

  const db = readLocalDb();
  if (db.categories.some((c) => c.slug === cleanSlug)) {
    return NextResponse.json({ error: 'Category slug already exists' }, { status: 409 });
  }
  const newCategory: Category = {
    id: makeId('cat'),
    slug: cleanSlug,
    name_en: body.name_en.trim(),
    name_hi: (body.name_hi || body.name_en).trim(),
    description_en: body.description_en?.trim() || '',
    description_hi: body.description_hi?.trim() || '',
    cover_image_url: body.cover_image_url?.trim() || '/images/cat-formal-casual.webp',
    is_special_section: Boolean(body.is_special_section),
    is_visible: body.is_visible ?? true,
    sort_order: typeof body.sort_order === 'number' ? body.sort_order : db.categories.length + 1,
    created_at: new Date().toISOString(),
  };
  db.categories.push(newCategory);
  writeLocalDb(db);
  return NextResponse.json(newCategory, { status: 201 });
}
