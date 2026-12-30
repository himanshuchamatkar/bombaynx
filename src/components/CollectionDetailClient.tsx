'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, Tag } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { Article, Category, ShopSettings } from '@/lib/types';
import {
  articleMatchesSubcategory,
  getCategorySubcategories,
} from '@/lib/subcategories';
import { ArticleCard } from './ArticleCard';

interface CollectionDetailClientProps {
  category: Category;
  allCategories: Category[];
  articles: Article[];
  settings: ShopSettings;
}

export function CollectionDetailClient({
  category,
  allCategories,
  articles,
  settings,
}: CollectionDetailClientProps) {
  const { t, locale, pickLocalized } = useLanguage();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'in_stock' | 'new'>('all');
  const [selectedSub, setSelectedSub] = useState<string>('all');
  const [highlightedArticle, setHighlightedArticle] = useState<string>('');

  // Auto-scroll & highlight product when arriving from a UGC "Buy Now" link (?article=CW-101)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const target = (params.get('article') || '').trim().toUpperCase();
    if (!target) return;
    setHighlightedArticle(target);
    const timer = setTimeout(() => {
      const el = document.getElementById(`article-${target}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 250);
    return () => clearTimeout(timer);
  }, []);

  const isNewArrivals = category.slug === 'new-arrivals';

  const categoryArticles = useMemo(
    () =>
      articles.filter((a) => {
        if (!a.is_active) return false;
        if (isNewArrivals) {
          return a.is_new_arrival || a.category_id === category.id;
        }
        return a.category_id === category.id;
      }),
    [articles, category.id, isNewArrivals]
  );

  const subcategories = useMemo(
    () => getCategorySubcategories(category, categoryArticles),
    [category, categoryArticles]
  );

  const scopedArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categoryArticles.filter((a) => {
      if (selectedSub !== 'all' && !articleMatchesSubcategory(a, selectedSub)) {
        return false;
      }
      if (filter === 'in_stock' && a.quantity <= 0) return false;
      if (filter === 'new' && !a.is_new_arrival) return false;
      if (!q) return true;
      return (
        a.article_number.toLowerCase().includes(q) ||
        a.title_en.toLowerCase().includes(q) ||
        a.title_hi.toLowerCase().includes(q) ||
        a.fit_or_type.toLowerCase().includes(q)
      );
    });
  }, [categoryArticles, selectedSub, search, filter]);

  const siblingCategories = allCategories
    .filter((c) => c.is_visible)
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <Link
        href="/#collections"
        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] font-semibold text-accent hover:text-accent-hover transition-colors mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{t.collections.backToAll}</span>
      </Link>

      {/* Section Header */}
      <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-card mb-8 grid md:grid-cols-12 items-center">
        <div className="md:col-span-5 aspect-[16/10] md:aspect-auto md:h-full bg-[#F3F1ED] overflow-hidden">
          <img
            src={category.cover_image_url || '/images/cat-formal-casual.webp'}
            alt={pickLocalized(category.name_en, category.name_hi)}
            className="w-full h-full object-cover object-top"
          />
        </div>
        <div className="md:col-span-7 p-6 sm:p-10">
          <p className="text-[11px] uppercase tracking-[0.24em] text-accent font-semibold">
            {category.is_special_section ? t.ramraj.eyebrow : t.collections.eyebrow}
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-primary mt-2">
            {pickLocalized(category.name_en, category.name_hi)}
          </h1>
          <p className="text-sm sm:text-base text-muted mt-3 leading-relaxed max-w-2xl">
            {pickLocalized(category.description_en, category.description_hi)}
          </p>
          <p className="text-xs text-muted mt-4">{t.collections.catalogNote}</p>
        </div>
      </div>

      {/* Category Switcher Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {siblingCategories.map((cat) => (
          <Link
            key={cat.id}
            href={`/collections/${cat.slug}`}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
              cat.id === category.id
                ? 'bg-accent text-white'
                : 'bg-surface border border-border text-primary hover:border-accent/60'
            }`}
          >
            {pickLocalized(cat.name_en, cat.name_hi)}
          </Link>
        ))}
      </div>

      {/* Subcategories Bar on Top of Products */}
      {subcategories.length > 0 && (
        <div className="bg-surface border border-border rounded-2xl p-4 sm:p-5 shadow-card mb-6">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-accent font-semibold mb-3">
            <Tag className="w-3.5 h-3.5" />
            <span>
              {locale === 'hi' ? 'सब-कैटेगरी चुनें' : 'Browse Subcategories'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedSub('all')}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                selectedSub === 'all'
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-background border border-border text-primary hover:border-accent'
              }`}
            >
              {locale === 'hi' ? 'सभी' : 'All'} ({categoryArticles.length})
            </button>
            {subcategories.map((sub) => {
              const count = categoryArticles.filter((a) =>
                articleMatchesSubcategory(a, sub)
              ).length;
              const active = selectedSub === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSub(active ? 'all' : sub)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    active
                      ? 'bg-accent text-white shadow-sm'
                      : 'bg-background border border-border text-primary hover:border-accent'
                  }`}
                >
                  {sub}
                  {count > 0 && (
                    <span
                      className={`ml-1.5 text-[10px] ${
                        active ? 'text-white/85' : 'text-muted'
                      }`}
                    >
                      ({count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-2">
          {([
            { id: 'all', label: t.collections.filterAll },
            { id: 'in_stock', label: t.collections.filterInStock },
            { id: 'new', label: t.collections.filterNew },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                filter === tab.id
                  ? 'bg-primary text-white'
                  : 'bg-surface border border-border text-muted hover:text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.collections.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2 rounded-full border border-border bg-surface text-sm text-primary focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
          />
        </div>
      </div>

      {/* Articles Grid */}
      {scopedArticles.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl p-14 text-center space-y-3">
          <p className="text-muted text-sm">{t.collections.emptyState}</p>
          {selectedSub !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedSub('all')}
              className="px-4 py-2 rounded-full bg-accent text-white text-xs font-semibold"
            >
              {locale === 'hi' ? 'सभी आर्टिकल देखें' : 'Show All in Category'}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {scopedArticles.map((article) => {
            const isHighlighted =
              highlightedArticle &&
              article.article_number.toUpperCase() === highlightedArticle;
            return (
              <div
                key={article.id}
                id={`article-${article.article_number.toUpperCase()}`}
                className={`rounded-2xl transition-all duration-500 ${
                  isHighlighted ? 'ring-2 ring-accent ring-offset-2 ring-offset-background' : ''
                }`}
              >
                <ArticleCard article={article} settings={settings} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
