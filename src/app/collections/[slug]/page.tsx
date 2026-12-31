import React from 'react';
import { notFound } from 'next/navigation';
import { readLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseRest } from '@/lib/supabase';
import type { Article, Category, LocalDatabase, ShopSettings } from '@/lib/types';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CollectionDetailClient } from '@/components/CollectionDetailClient';

export const dynamic = 'force-dynamic';

async function loadData(): Promise<Pick<LocalDatabase, 'categories' | 'articles' | 'shop_settings'>> {
  if (isSupabaseConfigured()) {
    const [categories, articles, settingsArr] = await Promise.all([
      supabaseRest<Category[]>('categories?order=sort_order.asc'),
      supabaseRest<Article[]>('articles?order=created_at.desc'),
      supabaseRest<ShopSettings[]>('shop_settings?id=eq.1'),
    ]);
    return {
      categories,
      articles: articles.map(({ cost_price: _private, ...pub }) => {
        void _private;
        return pub;
      }),
      shop_settings: settingsArr[0],
    };
  }
  const db = readLocalDb();
  return {
    categories: db.categories,
    articles: db.articles.map(({ cost_price: _private, ...pub }) => {
      void _private;
      return pub;
    }),
    shop_settings: db.shop_settings,
  };
}

export default async function CollectionSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await loadData();
  const category = db.categories.find((c) => c.slug === slug);

  if (!category) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar settings={db.shop_settings} />
      <main className="flex-1">
        <CollectionDetailClient
          category={category}
          allCategories={db.categories}
          articles={db.articles}
          settings={db.shop_settings}
        />
      </main>
      <Footer categories={db.categories} settings={db.shop_settings} />
    </div>
  );
}
