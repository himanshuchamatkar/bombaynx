'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  ShoppingBag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { Article, Category, UgcVideo } from '@/lib/types';
import { resolveUgcVideoSources } from '@/lib/ugc-video';

interface UgcSectionProps {
  videos: UgcVideo[];
  articles: Article[];
  categories: Category[];
}

interface ResolvedUgcItem {
  item: UgcVideo;
  article?: Article;
  category?: Category;
}

function SlideVideo({
  data,
  isActive,
  isSingle,
  sectionVisible,
  muted,
  onToggleMute,
  onEnded,
  onSelect,
  position,
}: {
  data: ResolvedUgcItem;
  isActive: boolean;
  isSingle: boolean;
  sectionVisible: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onEnded: () => void;
  onSelect: () => void;
  position: 'center' | 'left' | 'right';
}) {
  const { locale, pickLocalized } = useLanguage();
  const { item, article, category } = data;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [useIframeFallback, setUseIframeFallback] = useState(false);

  const { streamUrl, drivePreviewUrl } = resolveUgcVideoSources(item.video_url);

  // Sync play/pause & mute cleanly — only the active center video plays!
  useEffect(() => {
    const el = videoRef.current;
    if (!el || useIframeFallback) return;
    el.muted = muted;
    if (isActive && sectionVisible) {
      el.currentTime = 0;
      el.play().catch(() => {
        // Browser may wait for user interaction if unmuted
      });
    } else {
      el.pause();
    }
  }, [isActive, sectionVisible, useIframeFallback]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  const title =
    pickLocalized(item.title_en, item.title_hi) ||
    (article ? pickLocalized(article.title_en, article.title_hi) : '');

  const buyHref =
    article && category
      ? `/collections/${category.slug}?article=${encodeURIComponent(article.article_number)}`
      : article
      ? `/#collections`
      : null;

  const hasPrice = article && typeof article.price === 'number' && article.price > 0;

  const positionClasses =
    position === 'center'
      ? 'z-20 scale-100 opacity-100 shadow-soft border-accent/40'
      : position === 'left'
      ? 'z-10 -translate-x-[58%] sm:-translate-x-[78%] md:-translate-x-[96%] scale-[0.78] sm:scale-[0.82] opacity-55 blur-[2px] hover:opacity-80 hover:blur-[1px] cursor-pointer border-border'
      : 'z-10 translate-x-[58%] sm:translate-x-[78%] md:translate-x-[96%] scale-[0.78] sm:scale-[0.82] opacity-55 blur-[2px] hover:opacity-80 hover:blur-[1px] cursor-pointer border-border';

  return (
    <div
      onClick={() => {
        if (!isActive) onSelect();
      }}
      className={`absolute top-0 left-1/2 -translate-x-1/2 w-[70vw] max-w-[290px] sm:w-[290px] md:w-[310px] bg-surface border rounded-2xl overflow-hidden transition-all duration-500 ease-out flex flex-col ${positionClasses}`}
    >
      {/* Vertical 9:16 Video Frame */}
      <div className="relative aspect-[9/16] bg-black overflow-hidden">
        {isActive && useIframeFallback && drivePreviewUrl ? (
          <iframe
            src={drivePreviewUrl}
            title={title || 'BOMBAY NX UGC Video'}
            allow="autoplay; encrypted-media"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <video
            ref={videoRef}
            src={streamUrl}
            muted={muted}
            loop={isSingle}
            playsInline
            preload={isActive ? 'auto' : 'metadata'}
            onEnded={() => {
              if (isActive) onEnded();
            }}
            onError={() => {
              if (drivePreviewUrl) setUseIframeFallback(true);
            }}
            className={`w-full h-full object-cover object-center ${
              !isActive ? 'pointer-events-none' : ''
            }`}
          />
        )}

        {/* Attached Article Badge */}
        {(article?.article_number || item.article_number) && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-primary/90 backdrop-blur-sm text-white text-[10px] font-semibold tracking-wider uppercase">
            #{article?.article_number || item.article_number}
          </span>
        )}

        {/* Unmute / Mute Button (active center video only) */}
        {isActive && !useIframeFallback && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute video' : 'Mute video'}
            className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white text-[11px] font-medium backdrop-blur-sm transition-colors"
          >
            {muted ? (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                <span>{locale === 'hi' ? 'अनम्यूट' : 'Unmute'}</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span>{locale === 'hi' ? 'म्यूट' : 'Mute'}</span>
              </>
            )}
          </button>
        )}

        {/* Subtle play icon overlay on side preview cards */}
        {!isActive && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <div className="w-11 h-11 rounded-full bg-white/85 text-primary flex items-center justify-center shadow">
              <Play className="w-5 h-5 fill-primary ml-0.5" />
            </div>
          </div>
        )}
      </div>

      {/* Product Info + Buy Now Button Below Video */}
      <div className={`p-3.5 sm:p-4 flex flex-col gap-2 ${!isActive ? 'pointer-events-none' : ''}`}>
        {title ? (
          <h3 className="text-sm font-semibold text-primary leading-snug line-clamp-1">
            {title}
          </h3>
        ) : (
          <div className="h-5" />
        )}

        {hasPrice && (
          <p className="text-sm font-bold text-accent leading-none">
            ₹{Number(article!.price).toLocaleString('en-IN')}
          </p>
        )}

        {buyHref && (
          <Link
            href={buyHref}
            tabIndex={isActive ? 0 : -1}
            className="mt-1 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors shadow-sm"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{locale === 'hi' ? 'अभी खरीदें' : 'Buy Now'}</span>
          </Link>
        )}
      </div>
    </div>
  );
}

export function UgcSection({ videos, articles, categories }: UgcSectionProps) {
  const { locale } = useLanguage();
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const [sectionVisible, setSectionVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);

  const resolved: ResolvedUgcItem[] = videos
    .filter((v) => v.is_active)
    .map((item) => {
      const article = articles.find(
        (a) =>
          (item.article_id && a.id === item.article_id) ||
          (item.article_number &&
            a.article_number.toUpperCase() === item.article_number.toUpperCase())
      );
      const category = article
        ? categories.find((c) => c.id === article.category_id)
        : undefined;
      return { item, article, category };
    });

  const count = resolved.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  // Auto-play active center video only while section is visible on screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || count === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setSectionVisible(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [count]);

  if (count === 0) return null;

  const prevIndex = (safeIndex - 1 + count) % count;
  const nextIndex = (safeIndex + 1) % count;

  // Determine the up-to-3 visible spotlight cards (center, left, right)
  const visibleSlots: { idx: number; position: 'center' | 'left' | 'right' }[] = [];
  if (count >= 3) {
    visibleSlots.push({ idx: prevIndex, position: 'left' });
    visibleSlots.push({ idx: nextIndex, position: 'right' });
    visibleSlots.push({ idx: safeIndex, position: 'center' });
  } else if (count === 2) {
    visibleSlots.push({ idx: nextIndex, position: 'right' });
    visibleSlots.push({ idx: safeIndex, position: 'center' });
  } else {
    visibleSlots.push({ idx: safeIndex, position: 'center' });
  }

  return (
    <section
      id="ugc"
      ref={sectionRef}
      className="py-16 sm:py-24 bg-background border-b border-border overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
          <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.24em] text-accent font-semibold">
            <Play className="w-3.5 h-3.5 fill-accent" />
            <span>{locale === 'hi' ? 'स्टाइल इन मोशन' : 'WATCH & SHOP'}</span>
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-primary mt-2">
            {locale === 'hi' ? 'ग्राहक रील्स और लुकबुक' : 'UGC & Real Style Reels'}
          </h2>
          <p className="text-sm sm:text-base text-muted mt-2 leading-relaxed">
            {locale === 'hi'
              ? 'हमारे असली लुक्स देखें — वीडियो खत्म होने पर अगला वीडियो अपने-आप चलेगा।'
              : 'See our latest fits in real motion — auto-advances after each video plays.'}
          </p>
        </div>

        {/* Centered 3-Card Spotlight Stage */}
        <div
          className="relative mx-auto flex items-center justify-center"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (count <= 1 || touchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const delta = endX - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(delta) > 45) {
              if (delta < 0) goNext();
              else goPrev();
            }
          }}
        >
          {/* Fixed responsive height matching centered 9:16 card + info footer */}
          <div className="relative w-full h-[640px] sm:h-[670px] md:h-[700px]">
            {visibleSlots.map(({ idx, position }) => (
              <SlideVideo
                key={resolved[idx].item.id}
                data={resolved[idx]}
                isActive={position === 'center'}
                isSingle={count === 1}
                sectionVisible={sectionVisible}
                muted={muted}
                onToggleMute={() => setMuted((m) => !m)}
                onEnded={() => {
                  if (count === 1) {
                    // Single video: replay smoothly
                    setActiveIndex(0);
                  } else {
                    goNext();
                  }
                }}
                onSelect={() => setActiveIndex(idx)}
                position={position}
              />
            ))}

            {/* Left / Right Navigation Arrows */}
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous video"
                  className="absolute left-1 sm:left-4 md:left-10 top-[38%] -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface/95 hover:bg-accent hover:text-white border border-border text-primary shadow-md flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next video"
                  className="absolute right-1 sm:right-4 md:right-10 top-[38%] -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface/95 hover:bg-accent hover:text-white border border-border text-primary shadow-md flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Dot Indicators */}
        {count > 1 && (
          <div className="mt-2 flex items-center justify-center gap-2">
            {resolved.map((entry, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={entry.item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Play video ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    active ? 'w-7 bg-accent' : 'w-2 bg-border hover:bg-accent/50'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
