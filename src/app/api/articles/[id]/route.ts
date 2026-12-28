import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { Article } from '@/lib/types';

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
    const { id: _ignore, created_at: _ignoreCreated, ...rest } = body;
    void _ignore;
    void _ignoreCreated;
    const patch: Record<string, unknown> = {
      ...rest,
      updated_at: new Date().toISOString(),
    };
    if (body.article_number) patch.article_number = body.article_number.trim().toUpperCase();
    if (body.quantity !== undefined) patch.quantity = Math.max(0, Number(body.quantity));

    try {
      const rows = await supabaseAdmin<Article[]>(`articles?id=eq.${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (!rows || rows.length === 0) {
        return NextResponse.json({ error: 'Article not found' }, { status: 404 });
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
  const nextNum = body.article_number
    ? body.article_number.trim().toUpperCase()
    : db.articles[idx].article_number;
  if (
    nextNum !== db.articles[idx].article_number &&
    db.articles.some((a) => a.id !== id && a.article_number.toUpperCase() === nextNum)
  ) {
    return NextResponse.json({ error: `Article number ${nextNum} already exists` }, { status: 409 });
  }
  const updated: Article = {
    ...db.articles[idx],
    ...body,
    id: db.articles[idx].id,
    article_number: nextNum,
    quantity: body.quantity !== undefined ? Math.max(0, Number(body.quantity)) : db.articles[idx].quantity,
    updated_at: new Date().toISOString(),
  };
  db.articles[idx] = updated;
  writeLocalDb(db);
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
    await supabaseAdmin<void>(`articles?id=eq.${id}`, { method: 'DELETE' });
    return new NextResponse(null, { status: 204 });
  }

  const db = readLocalDb();
  db.articles = db.articles.filter((a) => a.id !== id);
  writeLocalDb(db);
  return new NextResponse(null, { status: 204 });
}
