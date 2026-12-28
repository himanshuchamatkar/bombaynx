'use client';

import React, { useEffect, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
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

  const hasSizes = article.sizes.length > 0;
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>('');

  useEffect(() => {
    if (!modalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [modalOpen]);

  const badgeStyle =
    status === 'in_stock'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'low_stock'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-rose-50 text-rose-700 border-rose-200';

  const statusText =
    status === 'in_stock'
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
        {/* Product Photo */}
        <div className="relative aspect-[4/5] bg-[#F5F4F1] overflow-hidden">
          <img
            src={article.image_url || '/images/cat-formal-casual.webp'}
            alt={title}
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
          </div>
        </div>
      </article>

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
                  src={article.image_url || '/images/cat-formal-casual.webp'}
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
