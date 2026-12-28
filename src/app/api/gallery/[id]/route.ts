import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { deleteCloudinaryUrlIfUnused } from '@/lib/cloudinary';
import { readLocalDb, writeLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { GalleryItem } from '@/lib/types';

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isRequestAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;

  if (isSupabaseConfigured()) {
    const prevRows = await supabaseAdmin<GalleryItem[]>(
      `gallery_items?id=eq.${id}&select=image_url`
    );
    const oldUrl = prevRows?.[0]?.image_url;
    await supabaseAdmin<void>(`gallery_items?id=eq.${id}`, { method: 'DELETE' });
    await deleteCloudinaryUrlIfUnused(oldUrl);
    return new NextResponse(null, { status: 204 });
  }

  const db = readLocalDb();
  const oldUrl = db.gallery_items.find((g) => g.id === id)?.image_url;
  db.gallery_items = db.gallery_items.filter((g) => g.id !== id);
  writeLocalDb(db);
  await deleteCloudinaryUrlIfUnused(oldUrl);
  return new NextResponse(null, { status: 204 });
}
