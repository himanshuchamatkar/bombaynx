import React from 'react';
import { readLocalDb } from '@/lib/local-store';
import { isSupabaseConfigured, supabaseRest } from '@/lib/supabase';
import type { Category, GalleryItem, ShopSettings } from '@/lib/types';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { GalleryPageClient } from '@/components/GalleryPageClient';

export const dynamic = 'force-dynamic';

export default async function GalleryPage() {
  let categories: Category[];
  let gallery_items: GalleryItem[];
  let shop_settings: ShopSettings;

  if (isSupabaseConfigured()) {
    const [cats, gal, settingsArr] = await Promise.all([
      supabaseRest<Category[]>('categories?order=sort_order.asc'),
      supabaseRest<GalleryItem[]>('gallery_items?order=created_at.desc'),
      supabaseRest<ShopSettings[]>('shop_settings?id=eq.1'),
    ]);
    categories = cats;
    gallery_items = gal;
    shop_settings = settingsArr[0];
  } else {
    const db = readLocalDb();
    categories = db.categories;
    gallery_items = db.gallery_items;
    shop_settings = db.shop_settings;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar settings={shop_settings} />
      <main className="flex-1">
        <GalleryPageClient items={gallery_items} />
      </main>
      <Footer categories={categories} settings={shop_settings} />
    </div>
  );
}
