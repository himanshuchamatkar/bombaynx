'use client';

import React from 'react';
import { Star, ExternalLink, Camera } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { Review, ShopSettings } from '@/lib/types';

interface ReviewsSectionProps {
  reviews: Review[];
  settings: ShopSettings;
}

export function ReviewsSection({ reviews, settings }: ReviewsSectionProps) {
  const { t, pickLocalized } = useLanguage();
  const featured = reviews.filter((r) => r.is_featured);
  const avgRating =
    featured.length > 0
      ? (featured.reduce((sum, r) => sum + r.rating, 0) / featured.length).toFixed(1)
      : '4.9';

  return (
    <section id="reviews" className="py-16 sm:py-24 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.24em] text-accent font-semibold">
              {t.reviews.eyebrow}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-primary mt-2">
              {t.reviews.title}
            </h2>
            <p className="text-sm sm:text-base text-muted mt-2 leading-relaxed">
              {t.reviews.subtitle}
            </p>
          </div>

          {/* Overall Google Rating Card */}
          <div className="flex items-center gap-4 bg-surface border border-border rounded-2xl px-5 py-4 shadow-card self-start lg:self-auto">
            <div className="font-editorial text-4xl font-semibold text-primary leading-none">
              {avgRating}
            </div>
            <div>
              <div className="flex items-center gap-0.5 text-amber-500">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-xs text-muted mt-1">{t.reviews.basedOn}</p>
            </div>
          </div>
        </div>

        {/* Review Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {featured.map((review) => (
            <div
              key={review.id}
              className="bg-surface border border-border rounded-2xl p-5 shadow-card flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 ${
                        star <= review.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-border'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[10px] uppercase tracking-[0.14em] text-muted font-medium">
                  Google
                </span>
              </div>

              <p className="text-sm text-primary/90 leading-relaxed flex-1">
                &ldquo;{pickLocalized(review.comment_en, review.comment_hi)}&rdquo;
              </p>

              {/* Show customer photograph ONLY if permission granted */}
              {review.customer_photo_url && review.permission_granted && (
                <div className="mt-4 relative rounded-xl overflow-hidden border border-border aspect-[4/3] bg-background">
                  <img
                    src={review.customer_photo_url}
                    alt={`${review.customer_name} customer look`}
                    loading="lazy"
                    className="w-full h-full object-cover object-top"
                  />
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px]">
                    <Camera className="w-3 h-3" />
                    <span>{t.reviews.customerPhotoBadge}</span>
                  </span>
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                <span className="text-sm font-semibold text-primary">
                  {review.customer_name}
                </span>
                <span className="text-[11px] text-accent font-medium">Wardha</span>
              </div>
            </div>
          ))}
        </div>

        {/* Feedback CTA Box */}
        <div className="mt-10 bg-surface border border-border rounded-2xl p-6 sm:p-8 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h3 className="font-editorial text-2xl font-semibold text-primary">
              {t.reviews.feedbackBoxTitle}
            </h3>
            <p className="text-sm text-muted mt-1.5 max-w-xl">
              {t.reviews.feedbackBoxSub}
            </p>
          </div>
          <a
            href={settings.google_review_url || settings.maps_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors shrink-0"
          >
            <span>{t.reviews.writeReview}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
