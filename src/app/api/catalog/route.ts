import { NextResponse } from 'next/server';
import { readLocalDb } from '@/lib/local-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = readLocalDb();
  const sortedCategories = [...db.categories].sort((a, b) => a.sort_order - b.sort_order);
  return NextResponse.json({
    ...db,
    categories: sortedCategories,
  });
}
