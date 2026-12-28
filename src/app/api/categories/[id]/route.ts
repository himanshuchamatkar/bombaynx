import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { deleteCloudinaryUrlIfUnused } from '@/lib/cloudinary';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { Article, Category } from '@/lib/types';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;
  const body = (await req.json()) as Partial<Category>;

  if (isSupabaseConfigured()) {
    const prevRows = await supabaseAdmin<Category[]>(
      `categories?id=eq.${id}&select=cover_image_url`
    );
    const oldCover = prevRows?.[0]?.cover_image_url;

    const { id: _ignore, created_at: _ignoreCreated, ...patch } = body;
    void _ignore;
    void _ignoreCreated;
    let rows: Category[];
    try {
      rows = await supabaseAdmin<Category[]>(`categories?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('subcategories') && msg.includes('schema cache')) {
        const { subcategories: _drop, ...fallbackPatch } = patch;
        void _drop;
        rows = await supabaseAdmin<Category[]>(`categories?id=eq.${id}`, {
          method: 'PATCH',
          body: JSON.stringify(fallbackPatch),
        });
      } else {
        throw err;
      }
    }
    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }
    if (oldCover && body.cover_image_url && oldCover !== body.cover_image_url) {
      await deleteCloudinaryUrlIfUnused(oldCover);
    }
    return NextResponse.json(rows[0]);
  }

  const db = readLocalDb();
  const idx = db.categories.findIndex((c) => c.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Category not found' }, { status: 404 });
  }
  const oldCover = db.categories[idx].cover_image_url;
  const updated: Category = { ...db.categories[idx], ...body, id: db.categories[idx].id };
  db.categories[idx] = updated;
  writeLocalDb(db);
  if (oldCover && body.cover_image_url && oldCover !== body.cover_image_url) {
    await deleteCloudinaryUrlIfUnused(oldCover);
  }
  return NextResponse.json(updated);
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
    const [prevCat, childArts] = await Promise.all([
      supabaseAdmin<Category[]>(`categories?id=eq.${id}&select=cover_image_url`),
      supabaseAdmin<Article[]>(`articles?category_id=eq.${id}&select=image_url`),
    ]);
    await supabaseAdmin<void>(`categories?id=eq.${id}`, { method: 'DELETE' });
    const urls = new Set<string>();
    if (prevCat?.[0]?.cover_image_url) urls.add(prevCat[0].cover_image_url);
    for (const a of childArts || []) if (a.image_url) urls.add(a.image_url);
    await Promise.all([...urls].map((u) => deleteCloudinaryUrlIfUnused(u)));
    return new NextResponse(null, { status: 204 });
  }

  const db = readLocalDb();
  const urls = new Set<string>();
  const cat = db.categories.find((c) => c.id === id);
  if (cat?.cover_image_url) urls.add(cat.cover_image_url);
  for (const a of db.articles.filter((art) => art.category_id === id)) {
    if (a.image_url) urls.add(a.image_url);
  }
  db.categories = db.categories.filter((c) => c.id !== id);
  db.articles = db.articles.filter((a) => a.category_id !== id);
  writeLocalDb(db);
  await Promise.all([...urls].map((u) => deleteCloudinaryUrlIfUnused(u)));
  return new NextResponse(null, { status: 204 });
}
