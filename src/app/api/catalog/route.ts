import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthorized } from '@/lib/admin-auth';
import { readLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseAdmin } from '@/lib/supabase';
import type { Article, Category, GalleryItem, Review, ShopSettings, UgcVideo } from '@/lib/types';

export const dynamic = 'force-dynamic';

function stripCostPrices(articles: Article[], includePrivate: boolean): Article[] {
  if (includePrivate) return articles;
  return articles.map(({ cost_price: _private, ...pub }) => {
    void _private;
    return pub;
  });
}

export async function GET(req: NextRequest) {
  const isAdmin = isRequestAuthorized(req);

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
      articles: stripCostPrices(articles, isAdmin),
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
    articles: stripCostPrices(db.articles, isAdmin),
    ugc_videos: db.ugc_videos ?? [],
  });
}
