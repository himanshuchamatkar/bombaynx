'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Volume2, VolumeX, ShoppingBag, Play } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { Article, Category, UgcVideo } from '@/lib/types';
import { resolveUgcVideoSources } from '@/lib/ugc-video';

interface UgcSectionProps {
  videos: UgcVideo[];
  articles: Article[];
  categories: Category[];
}

function UgcVideoCard({
  item,
  article,
  category,
  sectionVisible,
}: {
  item: UgcVideo;
  article?: Article;
  category?: Category;
  sectionVisible: boolean;
}) {
  const { locale, pickLocalized } = useLanguage();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);
  const [useIframeFallback, setUseIframeFallback] = useState(false);

  const { streamUrl, drivePreviewUrl } = resolveUgcVideoSources(item.video_url);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || useIframeFallback) return;
    if (sectionVisible) {
      el.play().catch(() => {
        // Autoplay may be blocked until interaction — stays ready
      });
    } else {
      el.pause();
    }
  }, [sectionVisible, useIframeFallback]);

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
      if (!next) {
        videoRef.current.play().catch(() => {});
      }
    }
  };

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

  return (
    <div className="bg-surface border border-border rounded-2xl overflow-hidden shadow-card flex flex-col w-[78vw] max-w-[300px] sm:w-auto sm:max-w-none shrink-0 snap-start">
      {/* Vertical 9:16 Video Frame */}
      <div className="relative aspect-[9/16] bg-black overflow-hidden">
        {useIframeFallback && drivePreviewUrl ? (
          <iframe
            src={drivePreviewUrl}
            title={title || 'BOMBAY NX UGC Video'}
            allow="autoplay; encrypted-media"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <>
            <video
              ref={videoRef}
              src={streamUrl}
              muted={muted}
              loop
              playsInline
              preload="metadata"
              onError={() => {
                if (drivePreviewUrl) setUseIframeFallback(true);
              }}
              className="w-full h-full object-cover object-center"
            />

            {/* Unmute / Mute Button */}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute video' : 'Mute video'}
              className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white text-[11px] font-medium backdrop-blur-sm transition-colors"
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
          </>
        )}

        {/* Attached Article Badge */}
        {(article?.article_number || item.article_number) && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-primary/90 backdrop-blur-sm text-white text-[10px] font-semibold tracking-wider uppercase">
            #{article?.article_number || item.article_number}
          </span>
        )}
      </div>

      {/* Product Info + Buy Now Button Below Video */}
      <div className="p-4 flex-1 flex flex-col gap-2.5">
        {title && (
          <h3 className="text-sm font-semibold text-primary leading-snug line-clamp-2">
            {title}
          </h3>
        )}

        {hasPrice && (
          <p className="text-sm font-bold text-accent">
            ₹{Number(article!.price).toLocaleString('en-IN')}
          </p>
        )}

        {buyHref && (
          <Link
            href={buyHref}
            className="mt-auto w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors shadow-sm"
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
  const [sectionVisible, setSectionVisible] = useState(false);

  const activeVideos = videos.filter((v) => v.is_active);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || activeVideos.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setSectionVisible(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeVideos.length]);

  if (activeVideos.length === 0) return null;

  return (
    <section
      id="ugc"
      ref={sectionRef}
      className="py-16 sm:py-24 bg-background border-b border-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.24em] text-accent font-semibold">
              <Play className="w-3.5 h-3.5 fill-accent" />
              <span>{locale === 'hi' ? 'स्टाइल इन मोशन' : 'WATCH & SHOP'}</span>
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-primary mt-2">
              {locale === 'hi' ? 'ग्राहक रील्स और लुकबुक' : 'UGC & Real Style Reels'}
            </h2>
            <p className="text-sm sm:text-base text-muted mt-2 leading-relaxed">
              {locale === 'hi'
                ? 'हमारे असली लुक्स और फिटिंग देखें — किसी भी वीडियो के नीचे "अभी खरीदें" दबाएं और सीधे उस आर्टिकल पर पहुंचें।'
                : 'See our latest fits in real motion — tap Buy Now below any video to jump straight to that piece.'}
            </p>
          </div>
        </div>

        {/* Horizontal snap scroll on mobile, clean grid on desktop */}
        <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 overflow-x-auto pb-2 snap-x snap-mandatory sm:overflow-visible sm:pb-0">
          {activeVideos.map((vid) => {
            const article = articles.find(
              (a) =>
                (vid.article_id && a.id === vid.article_id) ||
                (vid.article_number &&
                  a.article_number.toUpperCase() === vid.article_number.toUpperCase())
            );
            const category = article
              ? categories.find((c) => c.id === article.category_id)
              : undefined;

            return (
              <UgcVideoCard
                key={vid.id}
                item={vid}
                article={article}
                category={category}
                sectionVisible={sectionVisible}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
