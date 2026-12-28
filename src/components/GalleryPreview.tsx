'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { GalleryItem } from '@/lib/types';

interface GalleryPreviewProps {
  items: GalleryItem[];
}

export function GalleryPreview({ items }: GalleryPreviewProps) {
  const { t, pickLocalized } = useLanguage();
  const display = items.slice(0, 6);

  return (
    <section id="gallery" className="py-16 sm:py-24 bg-surface border-y border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.24em] text-accent font-semibold">
              {t.gallery.eyebrow}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-primary mt-2">
              {t.gallery.title}
            </h2>
            <p className="text-sm sm:text-base text-muted mt-2 leading-relaxed">
              {t.gallery.subtitle}
            </p>
          </div>
          <Link
            href="/gallery"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-semibold text-accent hover:text-accent-hover transition-colors self-start sm:self-auto"
          >
            <span>{t.gallery.viewAll}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          {display.map((item, idx) => (
            <Link
              key={item.id}
              href="/gallery"
              className={`group relative overflow-hidden rounded-2xl border border-border bg-background shadow-card ${
                idx === 0 ? 'col-span-2 md:col-span-1 aspect-[16/10] md:aspect-[4/5]' : 'aspect-[4/5]'
              }`}
            >
              <img
                src={item.image_url}
                alt={pickLocalized(item.caption_en, item.caption_hi) || 'BOMBAY NX gallery'}
                loading="lazy"
                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/70 via-black/30 to-transparent">
                <span className="inline-block text-[10px] uppercase tracking-[0.16em] text-white/80 font-medium mb-1">
                  {item.item_type}
                </span>
                <p className="text-xs sm:text-sm text-white font-medium line-clamp-2">
                  {pickLocalized(item.caption_en, item.caption_hi)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
