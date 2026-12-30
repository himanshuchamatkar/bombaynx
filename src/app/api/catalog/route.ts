import { NextResponse } from 'next/server';
import { readLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { Article, Category, GalleryItem, Review, ShopSettings, UgcVideo } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (isSupabaseConfigured()) {
    const [categories, articles, gallery_items, reviews, settingsArr, ugc_videos] =
      await Promise.all([
        supabaseAdmin<Category[]>('categories?order=sort_order.asc'),
        supabaseAdmin<Article[]>('articles?order=created_at.desc'),
        supabaseAdmin<GalleryItem[]>('gallery_items?order=created_at.desc'),
        supabaseAdmin<Review[]>('reviews?order=created_at.desc'),
        supabaseAdmin<ShopSettings[]>('shop_settings?id=eq.1'),
        supabaseAdmin<UgcVideo[]>('ugc_videos?order=sort_order.asc,created_at.desc').catch(
          () => [] as UgcVideo[]
        ),
      ]);
    return NextResponse.json({
      categories,
      articles,
      gallery_items,
      reviews,
      shop_settings: settingsArr[0],
      ugc_videos,
    });
  }

  const db = readLocalDb();
  const sortedCategories = [...db.categories].sort((a, b) => a.sort_order - b.sort_order);
  return NextResponse.json({
    ...db,
    categories: sortedCategories,
    ugc_videos: db.ugc_videos ?? [],
  });
}
