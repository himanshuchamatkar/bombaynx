'use client';

import React from 'react';
import { Award, Layers, HeartHandshake, MapPin, ExternalLink } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { ShopSettings } from '@/lib/types';

const ICONS = [Award, Layers, HeartHandshake, MapPin];

interface TrustPillarsProps {
  settings: ShopSettings;
}

export function TrustPillars({ settings }: TrustPillarsProps) {
  const { t, locale } = useLanguage();

  return (
    <section className="py-12 sm:py-16 bg-background border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-[11px] uppercase tracking-[0.24em] text-accent font-semibold">
            {t.pillars.eyebrow}
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-primary mt-2">
            {t.pillars.title}
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {t.pillars.items.map((item, idx) => {
            const Icon = ICONS[idx % ICONS.length];
            const isLocationCard = idx === 3;

            if (isLocationCard) {
              return (
                <a
                  key={item.title}
                  href={settings.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-card hover:border-accent hover:shadow-soft transition-all flex flex-col cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="w-10 h-10 rounded-full bg-[#F5EFE9] group-hover:bg-accent text-accent group-hover:text-white flex items-center justify-center transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <ExternalLink className="w-4 h-4 text-muted group-hover:text-accent transition-colors shrink-0" />
                  </div>
                  <h3 className="font-editorial text-lg sm:text-xl font-semibold text-primary group-hover:text-accent leading-snug transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted mt-2 leading-relaxed">
                    {item.description}
                  </p>
                  <span className="mt-auto pt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-accent uppercase tracking-[0.12em]">
                    {locale === 'hi' ? 'Google Maps खोलें' : 'Open in Google Maps'}
                  </span>
                </a>
              );
            }

            return (
              <div
                key={item.title}
                className="bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-card hover:border-accent/40 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-[#F5EFE9] text-accent flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-editorial text-lg sm:text-xl font-semibold text-primary leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-muted mt-2 leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
