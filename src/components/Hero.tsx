'use client';

import React from 'react';
import { ArrowDown, MapPin, Award } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { ShopSettings } from '@/lib/types';

interface HeroProps {
  settings: ShopSettings;
}

export function Hero({ settings }: HeroProps) {
  const { t } = useLanguage();
  const desktopUrl = settings.hero_media_url || '/images/hero-banner.webp';
  const desktopIsVideo = settings.hero_media_type === 'video';
  const mobileUrl = settings.hero_mobile_media_url?.trim() || desktopUrl;
  const mobileIsVideo = settings.hero_mobile_media_url?.trim()
    ? settings.hero_mobile_media_type === 'video'
    : desktopIsVideo;
  const [eyebrowMain, eyebrowSub] = t.hero.eyebrow.split('•').map((s) => s.trim());

  return (
    <section
      id="home"
      className="relative w-full min-h-[540px] sm:min-h-[620px] lg:min-h-[680px] flex items-center overflow-hidden bg-[#ECE8E1]"
    >
      {/* Background Campaign Media — Separate Mobile & Desktop Support */}
      {mobileIsVideo ? (
        <video
          src={mobileUrl}
          autoPlay
          muted
          loop
          playsInline
          className="sm:hidden absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : (
        <img
          src={mobileUrl}
          alt="BOMBAY NX — Exclusive Men's Wear Collection in Wardha"
          className="sm:hidden absolute inset-0 w-full h-full object-cover object-top"
        />
      )}

      {desktopIsVideo ? (
        <video
          src={desktopUrl}
          autoPlay
          muted
          loop
          playsInline
          className="hidden sm:block absolute inset-0 w-full h-full object-cover object-center"
        />
      ) : (
        <img
          src={desktopUrl}
          alt="BOMBAY NX — Exclusive Men's Wear Collection in Wardha"
          className="hidden sm:block absolute inset-0 w-full h-full object-cover object-center"
        />
      )}

      {/* Refined Warm Off-White / Charcoal Editorial Scrim */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#1f2937]/85 via-[#1f2937]/55 to-[#1f2937]/15 sm:from-[#1f2937]/80 sm:via-[#1f2937]/45 sm:to-transparent" />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2.5 sm:gap-2 px-3.5 py-2 sm:py-1.5 rounded-xl sm:rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-white/95 text-[10px] sm:text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.2em] font-medium leading-tight mb-5 sm:mb-6 max-w-full">
            <Award className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#D6B89A] shrink-0" />
            <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 min-w-0">
              <span>{eyebrowMain}</span>
              {eyebrowSub && (
                <>
                  <span className="hidden sm:inline text-white/50">•</span>
                  <span className="text-[#E6CCB2] sm:text-white/95 font-semibold sm:font-medium">
                    {eyebrowSub}
                  </span>
                </>
              )}
            </div>
          </div>

          <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.08] tracking-tight text-balance">
            {t.hero.heading}
          </h1>

          <p className="mt-5 text-base sm:text-lg text-white/90 max-w-xl leading-relaxed">
            {t.hero.subheading}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3.5">
            <a
              href="#collections"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.16em] font-semibold transition-all shadow-sm"
            >
              <span>{t.hero.exploreCta}</span>
              <ArrowDown className="w-4 h-4" />
            </a>

            <a
              href={settings.maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-white hover:bg-[#F5F1EB] text-primary text-xs uppercase tracking-[0.16em] font-semibold transition-all shadow-sm"
            >
              <MapPin className="w-4 h-4 text-accent" />
              <span>{t.hero.visitCta}</span>
            </a>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-white/80">
            <a
              href={settings.maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white underline-offset-4 hover:underline transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#D6B89A]" />
              <span>{t.hero.locationHint}</span>
            </a>
            <span className="text-white/40">•</span>
            <span>{t.hero.heritageBadge}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
