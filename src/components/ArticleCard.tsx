'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, MessageCircle, Truck, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { getStockStatus, type Article, type ShopSettings } from '@/lib/types';

interface ArticleCardProps {
  article: Article;
  settings: ShopSettings;
}

export function ArticleCard({ article, settings }: ArticleCardProps) {
  const { t, pickLocalized, locale } = useLanguage();
  const status = getStockStatus(article.quantity);
  const title = pickLocalized(article.title_en, article.title_hi);

  // Deduplicated ordered list: primary cover photo + optional additional photos
  const photos = useMemo(() => {
    const raw = [article.image_url, ...(article.gallery_urls ?? [])]
      .map((u) => (u || '').trim())
      .filter(Boolean);
    const unique = [...new Set(raw)];
    return unique.length > 0 ? unique : ['/images/cat-formal-casual.webp'];
  }, [article.image_url, article.gallery_urls]);

  const hasMultiplePhotos = photos.length > 1;
  const [photoIdx, setPhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  // Keep index valid if photos list shrinks
  const safeIdx = photoIdx < photos.length ? photoIdx : 0;

  const hasSizes = article.sizes.length > 0;
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>('');

  const prevPhoto = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setPhotoIdx((i) => (i - 1 + photos.length) % photos.length);
  };

  const nextPhoto = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setPhotoIdx((i) => (i + 1) % photos.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultiplePhotos || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta < 0) nextPhoto();
      else prevPhoto();
    }
  };

  useEffect(() => {
    if (!modalOpen && !lightboxOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
        setLightboxOpen(false);
      } else if (lightboxOpen && hasMultiplePhotos) {
        if (e.key === 'ArrowRight') setPhotoIdx((i) => (i + 1) % photos.length);
        if (e.key === 'ArrowLeft') setPhotoIdx((i) => (i - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [modalOpen, lightboxOpen, hasMultiplePhotos, photos.length]);

  const badgeStyle =
    status === 'in_stock'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'low_stock'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-rose-50 text-rose-700 border-rose-200';

  const hasPrice = typeof article.price === 'number' && article.price > 0;
  const formattedPrice = hasPrice
    ? `₹${Number(article.price).toLocaleString('en-IN')}`
    : null;

  const statusText = article.hide_quantity
    ? status === 'out_of_stock'
      ? t.collections.outOfStockLabel
      : status === 'low_stock'
      ? t.collections.lowStockLabel
      : t.collections.inStockLabel
    : status === 'in_stock'
    ? `${t.collections.inStockLabel}: ${article.quantity} ${t.collections.pcs}`
    : status === 'low_stock'
    ? `${t.collections.lowStockLabel}: ${article.quantity} ${t.collections.pcs}`
    : t.collections.outOfStockLabel;

  const waNumber = (settings.whatsapp_number || `91${settings.phone_primary}`).replace(/\D/g, '');

  const buildWaHref = (sizeChoice?: string) => {
    const cleanSize = sizeChoice?.trim();
    const waText =
      locale === 'hi'
        ? cleanSize
          ? `नमस्ते Bombay NX, क्या आर्टिकल #${article.article_number} (${title}) साइज ${cleanSize} में उपलब्ध है?`
          : `नमस्ते Bombay NX, क्या आर्टिकल #${article.article_number} (${title}) उपलब्ध है?`
        : cleanSize
        ? `Hi Bombay NX, is Article #${article.article_number} (${title}) in Size ${cleanSize} available?`
        : `Hi Bombay NX, is Article #${article.article_number} (${title}) available?`;
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(waText)}`;
  };

  const handleInquiryClick = () => {
    if (!hasSizes) {
      window.open(buildWaHref(), '_blank', 'noopener,noreferrer');
      return;
    }
    setModalOpen(true);
  };

  return (
    <>
      <article className="group bg-surface border border-border rounded-2xl overflow-hidden shadow-card hover:shadow-soft hover:border-accent/40 transition-all duration-200 flex flex-col">
        {/* Product Photo / Carousel */}
        <div
          className="relative aspect-[4/5] bg-[#F5F4F1] overflow-hidden cursor-zoom-in"
          onClick={() => setLightboxOpen(true)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={photos[safeIdx]}
            alt={`${title}${hasMultiplePhotos ? ` — photo ${safeIdx + 1}` : ''}`}
            loading="lazy"
            className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
          />

          {/* Prominent Article Number Badge */}
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-primary/90 backdrop-blur-sm text-white text-[11px] font-semibold tracking-wider uppercase">
            #{article.article_number}
          </span>

          {article.is_new_arrival && (
            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-accent text-white text-[10px] uppercase tracking-[0.14em] font-semibold">
              {t.collections.newBadge}
            </span>
          )}

          {/* Multi-photo controls */}
          {hasMultiplePhotos && (
            <>
              <button
                type="button"
                onClick={prevPhoto}
                aria-label="Previous photo"
                className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-primary shadow flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextPhoto}
                aria-label="Next photo"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-primary shadow flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Dot indicators */}
              <div
                className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/35 backdrop-blur-sm"
                onClick={(e) => e.stopPropagation()}
              >
                {photos.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPhotoIdx(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === safeIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/60 hover:bg-white/90'
                    }`}
                  />
                ))}
              </div>

              <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/55 text-white text-[10px] font-medium">
                {safeIdx + 1}/{photos.length}
              </span>
            </>
          )}
        </div>

        {/* Details */}
        <div className="p-4 sm:p-5 flex-1 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-1.5">
            {article.fit_or_type && (
              <span className="text-[11px] uppercase tracking-[0.12em] text-accent font-medium">
                {article.fit_or_type}
              </span>
            )}
          </div>

          <h3 className="text-sm sm:text-base font-semibold text-primary leading-snug line-clamp-2">
            {title}
          </h3>

          {formattedPrice && (
            <p className="mt-1.5 text-base sm:text-lg font-bold text-primary tracking-tight">
              {formattedPrice}
            </p>
          )}

          {hasSizes && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-muted mr-0.5">{t.collections.sizesLabel}:</span>
              {article.sizes.map((size) => {
                const isSelected = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(isSelected ? '' : size)}
                    className={`px-2 py-0.5 rounded border text-[11px] font-medium transition-colors ${
                      isSelected
                        ? 'border-accent bg-accent text-white'
                        : 'border-border bg-background text-primary hover:border-accent/60'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-auto pt-4 flex flex-col gap-2.5">
            <span
              className={`inline-flex items-center self-start px-2.5 py-1 rounded-full border text-[11px] font-medium ${badgeStyle}`}
            >
              {statusText}
            </span>

            <button
              type="button"
              onClick={handleInquiryClick}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-border hover:border-accent hover:bg-accent hover:text-white text-primary text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{t.collections.askWhatsapp}</span>
            </button>

            <p className="flex items-center justify-center gap-1 text-[10px] sm:text-[11px] text-muted text-center leading-tight pt-0.5">
              <Truck className="w-3 h-3 text-accent shrink-0" />
              <span>
                {locale === 'hi'
                  ? '₹999 से अधिक के ऑर्डर पर फ्री डिलीवरी'
                  : 'Free delivery above order ₹999'}
              </span>
            </p>
          </div>
        </div>
      </article>

      {/* Fullscreen Photo Lightbox Viewer */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[105] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl bg-surface rounded-2xl overflow-hidden shadow-soft flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <div className="min-w-0 pr-3">
                <span className="inline-block px-2 py-0.5 rounded bg-primary text-white text-[10px] font-semibold tracking-wider mr-2">
                  #{article.article_number}
                </span>
                <span className="text-sm font-semibold text-primary truncate">{title}</span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-background flex items-center justify-center text-muted shrink-0"
                aria-label="Close photo viewer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className="relative flex-1 bg-[#F3F1ED] flex items-center justify-center overflow-hidden min-h-[280px]"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <img
                src={photos[safeIdx]}
                alt={`${title} photo ${safeIdx + 1}`}
                className="max-h-[65vh] w-full object-contain"
              />
              {hasMultiplePhotos && (
                <>
                  <button
                    type="button"
                    onClick={prevPhoto}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-primary shadow-md flex items-center justify-center"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={nextPhoto}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-primary shadow-md flex items-center justify-center"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {hasMultiplePhotos && (
              <div className="flex items-center gap-2 overflow-x-auto px-4 py-3 border-t border-border bg-background">
                {photos.map((url, idx) => (
                  <button
                    key={url + idx}
                    type="button"
                    onClick={() => setPhotoIdx(idx)}
                    className={`w-14 h-16 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                      idx === safeIdx ? 'border-accent' : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover object-top" />
                  </button>
                ))}
              </div>
            )}

            <div className="px-4 py-3 border-t border-border flex items-center justify-between gap-3 bg-surface">
              <div className="flex items-center gap-2 text-xs text-muted">
                {formattedPrice && (
                  <span className="font-bold text-primary text-sm">{formattedPrice}</span>
                )}
                <span>
                  {hasMultiplePhotos ? `${safeIdx + 1} / ${photos.length} photos` : statusText}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  handleInquiryClick();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{t.collections.askWhatsapp}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Size Selector Modal before WhatsApp Inquiry */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`size-modal-${article.id}`}
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-sm bg-surface border border-border rounded-t-2xl sm:rounded-2xl shadow-soft p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={photos[0]}
                  alt={title}
                  className="w-12 h-14 rounded-lg object-cover object-top border border-border shrink-0"
                />
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded bg-primary text-white text-[10px] font-semibold tracking-wider mb-1">
                    #{article.article_number}
                  </span>
                  <h4
                    id={`size-modal-${article.id}`}
                    className="text-sm font-semibold text-primary leading-snug line-clamp-2"
                  >
                    {title}
                  </h4>
                  {formattedPrice && (
                    <p className="text-sm font-bold text-accent mt-0.5">{formattedPrice}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-background flex items-center justify-center text-muted shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs font-semibold text-primary mb-2.5">
              {locale === 'hi'
                ? 'उपलब्धता कन्फर्म करने के लिए अपना साइज चुनें:'
                : 'Select your size to confirm availability on WhatsApp:'}
            </p>

            <div className="flex flex-wrap gap-2 mb-4">
              {article.sizes.map((size) => {
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[3.25rem] px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                      active
                        ? 'border-accent bg-accent text-white shadow-sm'
                        : 'border-border bg-background text-primary hover:border-accent'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setSelectedSize('')}
                className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-all ${
                  selectedSize === ''
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-background text-muted hover:text-primary'
                }`}
              >
                {locale === 'hi' ? 'अनिश्चित / कोई भी' : 'Not sure / Any'}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-background border border-border text-[11px] text-muted leading-relaxed mb-4">
              <span className="font-semibold text-primary">
                {locale === 'hi' ? 'मैसेज प्रीव्यू: ' : 'Message preview: '}
              </span>
              {locale === 'hi'
                ? selectedSize
                  ? `"नमस्ते Bombay NX, क्या आर्टिकल #${article.article_number} (${title}) साइज ${selectedSize} में उपलब्ध है?"`
                  : `"नमस्ते Bombay NX, क्या आर्टिकल #${article.article_number} (${title}) उपलब्ध है?"`
                : selectedSize
                ? `"Hi Bombay NX, is Article #${article.article_number} (${title}) in Size ${selectedSize} available?"`
                : `"Hi Bombay NX, is Article #${article.article_number} (${title}) available?"`}
            </div>

            <a
              href={buildWaHref(selectedSize)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setModalOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {locale === 'hi'
                  ? selectedSize
                    ? `साइज ${selectedSize} — WhatsApp पर पूछें`
                    : 'WhatsApp पर पूछें'
                  : selectedSize
                  ? `Ask for Size ${selectedSize} on WhatsApp`
                  : 'Send on WhatsApp'}
              </span>
            </a>

            <p className="text-[10px] text-muted text-center mt-2.5">
              {locale === 'hi'
                ? 'अंतिम साइज उपलब्धता WhatsApp पर कन्फर्म की जाएगी।'
                : 'Exact size availability will be confirmed by the store on WhatsApp.'}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
