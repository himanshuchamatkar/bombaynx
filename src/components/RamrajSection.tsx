'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { Article, Category, ShopSettings } from '@/lib/types';
import { ArticleCard } from './ArticleCard';

interface RamrajSectionProps {
  category?: Category;
  articles: Article[];
  settings: ShopSettings;
}

export function RamrajSection({ category, articles, settings }: RamrajSectionProps) {
  const { t } = useLanguage();
  if (category && !category.is_visible) return null;

  const ramrajArticles = articles
    .filter((a) => a.is_active && category && a.category_id === category.id)
    .slice(0, 4);

  return (
    <section
      id="ramraj"
      className="py-16 sm:py-24 bg-[#F5F1EB] border-y border-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-12">
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden shadow-soft border border-border bg-surface aspect-[4/3]">
              <img
                src={category?.cover_image_url || '/images/ramraj-classic.webp'}
                alt="Discover Ramraj Clothing at BOMBAY NX Wardha"
                loading="lazy"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>

          <div className="lg:col-span-6">
            <p className="text-[11px] uppercase tracking-[0.24em] text-accent font-semibold">
              {t.ramraj.eyebrow}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold text-primary mt-2 leading-tight">
              {t.ramraj.title}
            </h2>
            <p className="text-sm sm:text-base text-muted mt-4 leading-relaxed">
              {t.ramraj.subtitle}
            </p>

            <div className="grid grid-cols-2 gap-3 mt-6">
              {t.ramraj.highlights.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 bg-surface/80 border border-border rounded-xl px-3.5 py-2.5 text-sm font-medium text-primary"
                >
                  <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <Link
              href={`/collections/${category?.slug || 'ramraj-clothing'}`}
              className="mt-8 inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.16em] font-semibold transition-colors shadow-sm"
            >
              <span>{t.ramraj.exploreCta}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {ramrajArticles.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {ramrajArticles.map((article) => (
              <ArticleCard key={article.id} article={article} settings={settings} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
