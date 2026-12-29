import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { deleteCloudinaryUrlIfUnused } from '@/lib/cloudinary';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { Article } from '@/lib/types';

function collectRemovedUrls(
  oldPrimary: string | undefined,
  oldGallery: string[] | undefined,
  nextPrimary: string | undefined,
  nextGallery: string[] | undefined
): string[] {
  const oldSet = new Set([oldPrimary, ...(oldGallery ?? [])].filter(Boolean) as string[]);
  const nextSet = new Set([nextPrimary, ...(nextGallery ?? [])].filter(Boolean) as string[]);
  return [...oldSet].filter((u) => !nextSet.has(u));
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;
  const body = (await req.json()) as Partial<Article>;

  if (isSupabaseConfigured()) {
    const prevRows = await supabaseAdmin<Article[]>(
      `articles?id=eq.${id}&select=image_url,gallery_urls`
    ).catch(async () =>
      supabaseAdmin<Article[]>(`articles?id=eq.${id}&select=image_url`)
    );
    const prev = prevRows?.[0];

    const { id: _ignore, created_at: _ignoreCreated, ...rest } = body;
    void _ignore;
    void _ignoreCreated;
    const patch: Record<string, unknown> = {
      ...rest,
      updated_at: new Date().toISOString(),
    };
    if (body.article_number) patch.article_number = body.article_number.trim().toUpperCase();
    if (body.quantity !== undefined) patch.quantity = Math.max(0, Number(body.quantity));
    if (Array.isArray(body.gallery_urls)) {
      patch.gallery_urls = [...new Set(body.gallery_urls.map((u) => u.trim()).filter(Boolean))];
    }

    try {
      let rows: Article[];
      try {
        rows = await supabaseAdmin<Article[]>(`articles?id=eq.${id}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
      } catch (innerErr) {
        const innerMsg = innerErr instanceof Error ? innerErr.message : '';
        if (innerMsg.includes('gallery_urls') && innerMsg.includes('schema cache')) {
          const { gallery_urls: _drop, ...fallbackPatch } = patch;
          void _drop;
          rows = await supabaseAdmin<Article[]>(`articles?id=eq.${id}`, {
            method: 'PATCH',
            body: JSON.stringify(fallbackPatch),
          });
        } else {
          throw innerErr;
        }
      }
      if (!rows || rows.length === 0) {
        return NextResponse.json({ error: 'Article not found' }, { status: 404 });
      }
      if (prev && (body.image_url !== undefined || body.gallery_urls !== undefined)) {
        const removed = collectRemovedUrls(
          prev.image_url,
          prev.gallery_urls,
          rows[0].image_url,
          rows[0].gallery_urls
        );
        await Promise.all(removed.map((u) => deleteCloudinaryUrlIfUnused(u)));
      }
      return NextResponse.json(rows[0]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update article';
      return NextResponse.json(
        { error: msg.includes('23505') ? 'Article number already exists' : msg },
        { status: msg.includes('23505') ? 409 : 500 }
      );
    }
  }

  const db = readLocalDb();
  const idx = db.articles.findIndex((a) => a.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Article not found' }, { status: 404 });
  }
  const prev = db.articles[idx];
  const nextNum = body.article_number
    ? body.article_number.trim().toUpperCase()
    : prev.article_number;
  if (
    nextNum !== prev.article_number &&
    db.articles.some((a) => a.id !== id && a.article_number.toUpperCase() === nextNum)
  ) {
    return NextResponse.json({ error: `Article number ${nextNum} already exists` }, { status: 409 });
  }
  const updated: Article = {
    ...prev,
    ...body,
    id: prev.id,
    article_number: nextNum,
    quantity: body.quantity !== undefined ? Math.max(0, Number(body.quantity)) : prev.quantity,
    gallery_urls: Array.isArray(body.gallery_urls)
      ? [...new Set(body.gallery_urls.map((u) => u.trim()).filter(Boolean))]
      : prev.gallery_urls,
    updated_at: new Date().toISOString(),
  };
  db.articles[idx] = updated;
  writeLocalDb(db);

  if (body.image_url !== undefined || body.gallery_urls !== undefined) {
    const removed = collectRemovedUrls(
      prev.image_url,
      prev.gallery_urls,
      updated.image_url,
      updated.gallery_urls
    );
    await Promise.all(removed.map((u) => deleteCloudinaryUrlIfUnused(u)));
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
    const prevRows = await supabaseAdmin<Article[]>(
      `articles?id=eq.${id}&select=image_url,gallery_urls`
    ).catch(async () =>
      supabaseAdmin<Article[]>(`articles?id=eq.${id}&select=image_url`)
    );
    const prev = prevRows?.[0];
    await supabaseAdmin<void>(`articles?id=eq.${id}`, { method: 'DELETE' });
    const urls = [...new Set([prev?.image_url, ...(prev?.gallery_urls ?? [])].filter(Boolean) as string[])];
    await Promise.all(urls.map((u) => deleteCloudinaryUrlIfUnused(u)));
    return new NextResponse(null, { status: 204 });
  }

  const db = readLocalDb();
  const prev = db.articles.find((a) => a.id === id);
  db.articles = db.articles.filter((a) => a.id !== id);
  writeLocalDb(db);
  const urls = [...new Set([prev?.image_url, ...(prev?.gallery_urls ?? [])].filter(Boolean) as string[])];
  await Promise.all(urls.map((u) => deleteCloudinaryUrlIfUnused(u)));
  return new NextResponse(null, { status: 204 });
}
