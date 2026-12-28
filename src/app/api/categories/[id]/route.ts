import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import type { Category } from '@/lib/types';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;
  const body = (await req.json()) as Partial<Category>;
  const db = readLocalDb();
  const idx = db.categories.findIndex((c) => c.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Category not found' }, { status: 404 });
  }
  const updated: Category = {
    ...db.categories[idx],
    ...body,
    id: db.categories[idx].id,
  };
  db.categories[idx] = updated;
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
  db.categories = db.categories.filter((c) => c.id !== id);
  db.articles = db.articles.filter((a) => a.category_id !== id);
  writeLocalDb(db);
  return new NextResponse(null, { status: 204 });
}
