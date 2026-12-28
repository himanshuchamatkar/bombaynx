'use client';

import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import type { ShopSettings } from '@/lib/types';

interface AboutSectionProps {
  settings: ShopSettings;
}

export function AboutSection({ settings }: AboutSectionProps) {
  const { t } = useLanguage();

  const stats = [
    { value: t.about.stat1Value, label: t.about.stat1Label },
    { value: t.about.stat2Value, label: t.about.stat2Label },
    { value: t.about.stat3Value, label: t.about.stat3Label },
    { value: t.about.stat4Value, label: t.about.stat4Label },
  ];

  return (
    <section id="about" className="py-16 sm:py-24 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <p className="text-[11px] uppercase tracking-[0.24em] text-accent font-semibold">
              {t.about.eyebrow}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-primary mt-2 leading-tight">
              {t.about.title}
            </h2>
            <p className="text-sm sm:text-base text-muted mt-5 leading-relaxed">
              {t.about.body1}
            </p>
            <p className="text-sm sm:text-base text-muted mt-4 leading-relaxed">
              {t.about.body2}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-8">
              {stats.map((s) => (
                <div
                  key={s.label}
                  className="bg-surface border border-border rounded-xl p-4 text-center shadow-card"
                >
                  <div className="font-editorial text-2xl sm:text-3xl font-semibold text-accent">
                    {s.value}
                  </div>
                  <div className="text-[11px] text-muted mt-1 leading-snug">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2">
            <div className="relative rounded-2xl overflow-hidden border border-border shadow-soft bg-surface aspect-[16/10]">
              <img
                src="/images/store-interior.webp"
                alt="BOMBAY NX Showroom Interior at Bade Chowk, Wardha"
                loading="lazy"
                className="w-full h-full object-cover object-center"
              />
              <a
                href={settings.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-4 left-4 right-4 sm:right-auto bg-surface/95 backdrop-blur-sm border border-border hover:border-accent rounded-xl px-4 py-3 shadow-sm transition-colors group"
              >
                <p className="text-[10px] uppercase tracking-[0.2em] text-accent font-semibold">
                  {t.brand.legacy}
                </p>
                <p className="font-editorial text-base font-semibold text-primary group-hover:text-accent transition-colors">
                  BOMBAY NX • Bade Chowk, Wardha
                </p>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
