import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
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
    quantity:
      body.quantity !== undefined
        ? Math.max(0, Number(body.quantity))
        : db.articles[idx].quantity,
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
  const db = readLocalDb();
  db.articles = db.articles.filter((a) => a.id !== id);
  writeLocalDb(db);
  return new NextResponse(null, { status: 204 });
}
