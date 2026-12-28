'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { GalleryItem, GalleryItemType } from '@/lib/types';

interface GalleryPageClientProps {
  items: GalleryItem[];
}

export function GalleryPageClient({ items }: GalleryPageClientProps) {
  const { t, pickLocalized } = useLanguage();
  const [filter, setFilter] = useState<'all' | GalleryItemType>('all');
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  const filtered = useMemo(
    () => (filter === 'all' ? items : items.filter((i) => i.item_type === filter)),
    [items, filter]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] font-semibold text-accent hover:text-accent-hover transition-colors mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{t.nav.home}</span>
      </Link>

      <div className="max-w-2xl mb-8">
        <p className="text-[11px] uppercase tracking-[0.24em] text-accent font-semibold">
          {t.gallery.eyebrow}
        </p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-primary mt-2">
          {t.gallery.title}
        </h1>
        <p className="text-sm sm:text-base text-muted mt-3 leading-relaxed">
          {t.gallery.subtitle}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-8">
        {([
          { id: 'all', label: t.gallery.filterAll },
          { id: 'store', label: t.gallery.filterStore },
          { id: 'lookbook', label: t.gallery.filterLookbook },
          { id: 'product', label: t.gallery.filterProduct },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
              filter === tab.id
                ? 'bg-accent text-white'
                : 'bg-surface border border-border text-primary hover:border-accent/60'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setLightbox(item)}
            className="group text-left bg-surface border border-border rounded-2xl overflow-hidden shadow-card hover:shadow-soft transition-all"
          >
            <div className="aspect-[4/5] bg-[#F3F1ED] overflow-hidden">
              <img
                src={item.image_url}
                alt={pickLocalized(item.caption_en, item.caption_hi) || 'BOMBAY NX gallery'}
                loading="lazy"
                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="p-4">
              <span className="text-[10px] uppercase tracking-[0.16em] text-accent font-semibold">
                {item.item_type}
              </span>
              <p className="text-sm text-primary mt-1 leading-snug">
                {pickLocalized(item.caption_en, item.caption_hi)}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-surface rounded-2xl overflow-hidden shadow-soft"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={lightbox.image_url}
              alt={pickLocalized(lightbox.caption_en, lightbox.caption_hi)}
              className="w-full max-h-[75vh] object-contain bg-[#F3F1ED]"
            />
            <div className="p-4 border-t border-border">
              <span className="text-[10px] uppercase tracking-[0.16em] text-accent font-semibold">
                {lightbox.item_type}
              </span>
              <p className="text-sm text-primary mt-1">
                {pickLocalized(lightbox.caption_en, lightbox.caption_hi)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
