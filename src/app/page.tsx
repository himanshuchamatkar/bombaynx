import React from 'react';
import { readLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseRest } from '@/lib/supabase';
import type {
  Article,
  Category,
  GalleryItem,
  LocalDatabase,
  Review,
  ShopSettings,
  UgcVideo,
} from '@/lib/types';
import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';
import { TrustPillars } from '@/components/TrustPillars';
import { CategoryGrid } from '@/components/CategoryGrid';
import { RamrajSection } from '@/components/RamrajSection';
import { UgcSection } from '@/components/UgcSection';
import { AboutSection } from '@/components/AboutSection';
import { GalleryPreview } from '@/components/GalleryPreview';
import { ReviewsSection } from '@/components/ReviewsSection';
import { ContactSection } from '@/components/ContactSection';
import { Footer } from '@/components/Footer';

export const dynamic = 'force-dynamic';

async function loadCatalog(): Promise<LocalDatabase> {
  if (isSupabaseConfigured()) {
    const [categories, articles, gallery_items, reviews, settingsArr, ugc_videos] =
      await Promise.all([
        supabaseRest<Category[]>('categories?order=sort_order.asc'),
        supabaseRest<Article[]>('articles?order=created_at.desc'),
        supabaseRest<GalleryItem[]>('gallery_items?order=created_at.desc'),
        supabaseRest<Review[]>('reviews?order=created_at.desc'),
        supabaseRest<ShopSettings[]>('shop_settings?id=eq.1'),
        supabaseRest<UgcVideo[]>('ugc_videos?order=sort_order.asc,created_at.desc').catch(
          () => [] as UgcVideo[]
        ),
      ]);
    return {
      categories,
      articles: articles.map(({ cost_price: _private, ...pub }) => {
        void _private;
        return pub;
      }),
      gallery_items,
      reviews,
      shop_settings: settingsArr[0],
      ugc_videos,
    };
  }
  const db = readLocalDb();
  return {
    ...db,
    // Never expose private purchase cost price in public storefront HTML
    articles: db.articles.map(({ cost_price: _private, ...pub }) => {
      void _private;
      return pub;
    }),
  };
}

export default async function HomePage() {
  const db = await loadCatalog();
  const ramrajCategory = db.categories.find(
    (c) => c.is_special_section || c.slug === 'ramraj-clothing'
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar settings={db.shop_settings} />
      <main className="flex-1">
        <Hero settings={db.shop_settings} />
        <TrustPillars settings={db.shop_settings} />
        <CategoryGrid
          categories={db.categories}
          articles={db.articles}
          settings={db.shop_settings}
        />
        <RamrajSection
          category={ramrajCategory}
          articles={db.articles}
          settings={db.shop_settings}
        />
        <UgcSection
          videos={db.ugc_videos ?? []}
          articles={db.articles}
          categories={db.categories}
        />
        <AboutSection settings={db.shop_settings} />
        <GalleryPreview items={db.gallery_items} />
        <ReviewsSection reviews={db.reviews} settings={db.shop_settings} />
        <ContactSection settings={db.shop_settings} />
      </main>
      <Footer categories={db.categories} settings={db.shop_settings} />
    </div>
  );
}
