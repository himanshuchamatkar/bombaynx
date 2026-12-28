'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { Article, Category, ShopSettings } from '@/lib/types';
import { ArticleCard } from './ArticleCard';

interface CategoryGridProps {
  categories: Category[];
  articles: Article[];
  settings: ShopSettings;
}

export function CategoryGrid({ categories, articles, settings }: CategoryGridProps) {
  const { t, pickLocalized } = useLanguage();
  const [activeTab, setActiveTab] = useState<'all' | 'featured'>('all');
  const [selectedSlug, setSelectedSlug] = useState<string>('all');
  const [search, setSearch] = useState('');

  const visibleCategories = useMemo(
    () =>
      categories
        .filter((c) => c.is_visible && !c.is_special_section)
        .sort((a, b) => a.sort_order - b.sort_order),
    [categories]
  );

  const activeArticles = useMemo(
    () => articles.filter((a) => a.is_active),
    [articles]
  );

  const getCountForCategory = (cat: Category) => {
    if (cat.slug === 'new-arrivals') {
      return activeArticles.filter((a) => a.is_new_arrival || a.category_id === cat.id).length;
    }
    return activeArticles.filter((a) => a.category_id === cat.id).length;
  };

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeArticles.filter((a) => {
      if (selectedSlug === 'new-arrivals') {
        const newCat = categories.find((c) => c.slug === 'new-arrivals');
        if (!a.is_new_arrival && a.category_id !== newCat?.id) return false;
      } else if (selectedSlug !== 'all') {
        const cat = categories.find((c) => c.slug === selectedSlug);
        if (!cat || a.category_id !== cat.id) return false;
      }
      if (!q) return true;
      return (
        a.article_number.toLowerCase().includes(q) ||
        a.title_en.toLowerCase().includes(q) ||
        a.title_hi.toLowerCase().includes(q) ||
        a.fit_or_type.toLowerCase().includes(q)
      );
    });
  }, [activeArticles, categories, selectedSlug, search]);

  return (
    <section id="collections" className="py-16 sm:py-24 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.24em] text-accent font-semibold">
              {t.collections.eyebrow}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-primary mt-2">
              {t.collections.title}
            </h2>
            <p className="text-sm sm:text-base text-muted mt-3 leading-relaxed">
              {t.collections.subtitle}
            </p>
          </div>
          <p className="text-xs text-muted bg-surface border border-border rounded-full px-4 py-2 self-start md:self-auto shrink-0">
            {t.collections.catalogNote}
          </p>
        </div>

        {/* Category Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 mb-16">
          {visibleCategories.map((cat) => {
            const count = getCountForCategory(cat);
            return (
              <Link
                key={cat.id}
                href={`/collections/${cat.slug}`}
                className="group bg-surface border border-border rounded-2xl overflow-hidden shadow-card hover:shadow-soft hover:border-accent/50 transition-all duration-200 flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-[#F3F1ED] overflow-hidden">
                  <img
                    src={cat.cover_image_url || '/images/cat-formal-casual.webp'}
                    alt={pickLocalized(cat.name_en, cat.name_hi)}
                    loading="lazy"
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-surface/95 text-primary text-[11px] font-medium shadow-sm">
                    {count} {t.collections.articlesLabel}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-editorial text-2xl font-semibold text-primary group-hover:text-accent transition-colors">
                    {pickLocalized(cat.name_en, cat.name_hi)}
                  </h3>
                  <p className="text-sm text-muted mt-2 leading-relaxed line-clamp-2">
                    {pickLocalized(cat.description_en, cat.description_hi)}
                  </p>
                  <div className="mt-auto pt-4 flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] font-semibold text-accent">
                    <span>{t.collections.viewSection}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Interactive In-Place Article Browser */}
        <div className="border-t border-border pt-12">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedSlug('all');
                  setActiveTab('all');
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                  selectedSlug === 'all' && activeTab === 'all'
                    ? 'bg-accent text-white'
                    : 'bg-surface border border-border text-primary hover:border-accent/60'
                }`}
              >
                {t.collections.allCategories}
              </button>
              {visibleCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedSlug(cat.slug);
                    setActiveTab('featured');
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                    selectedSlug === cat.slug
                      ? 'bg-accent text-white'
                      : 'bg-surface border border-border text-primary hover:border-accent/60'
                  }`}
                >
                  {pickLocalized(cat.name_en, cat.name_hi)}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.collections.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 rounded-full border border-border bg-surface text-sm text-primary placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
              />
            </div>
          </div>

          {filteredArticles.length === 0 ? (
            <div className="bg-surface border border-border rounded-2xl p-12 text-center text-muted text-sm">
              {t.collections.emptyState}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {filteredArticles.slice(0, selectedSlug === 'all' && !search ? 8 : 24).map((article) => (
                <ArticleCard key={article.id} article={article} settings={settings} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
