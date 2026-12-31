'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mail,
  MessageCircle,
  PartyPopper,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { getStockStatus, type Article, type ShopSettings } from '@/lib/types';

interface ArticleCardProps {
  article: Article;
  settings: ShopSettings;
}

type InquiryStep = 'size' | 'details' | 'otp' | 'done';

const VERIFIED_SESSION_KEY = 'bombay_nx_verified_email';

interface VerifiedEmailSession {
  email: string;
  token: string;
  expiresAt: number;
  customerName: string;
  address: string;
  pincode: string;
}

function readVerifiedSession(): VerifiedEmailSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(VERIFIED_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VerifiedEmailSession;
    if (!parsed.token || !parsed.email || Date.now() >= parsed.expiresAt) {
      window.localStorage.removeItem(VERIFIED_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveVerifiedSession(session: VerifiedEmailSession) {
  try {
    window.localStorage.setItem(VERIFIED_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

export function ArticleCard({ article, settings }: ArticleCardProps) {
  const { t, pickLocalized, locale } = useLanguage();
  const status = getStockStatus(article.quantity);
  const title = pickLocalized(article.title_en, article.title_hi);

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
  const safeIdx = photoIdx < photos.length ? photoIdx : 0;

  const hasSizes = article.sizes.length > 0;
  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState<InquiryStep>(hasSizes ? 'size' : 'details');
  const [selectedSize, setSelectedSize] = useState<string>('');

  // Customer details + OTP flow state
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [verifiedSession, setVerifiedSession] = useState<VerifiedEmailSession | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [flowError, setFlowError] = useState('');
  const [result, setResult] = useState<{
    isNewCustomer: boolean;
    discountPercent: number;
  } | null>(null);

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

  const shopDiscountEnabled = settings.first_order_discount_enabled ?? true;
  const shopDiscountPct = Math.min(
    100,
    Math.max(0, Math.round(settings.first_order_discount_percent ?? 10))
  );
  const freeDeliveryMin =
    typeof settings.free_delivery_min_order === 'number'
      ? Math.max(0, Math.round(settings.free_delivery_min_order))
      : 999;
  const activeOfferPct = result?.isNewCustomer ? result.discountPercent : 0;

  const hasPrice = typeof article.price === 'number' && article.price > 0;
  const formattedPrice = hasPrice
    ? `₹${Number(article.price).toLocaleString('en-IN')}`
    : null;
  const discountedPrice =
    hasPrice && activeOfferPct > 0
      ? `₹${Math.round(Number(article.price) * (1 - activeOfferPct / 100)).toLocaleString('en-IN')}`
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

  const buildDraftedWaHref = () => {
    const cleanSize = selectedSize.trim() || 'Not specified';
    // Send final payable price only (discounted when eligible) — without mentioning
    // customer type or discount label inside the editable WhatsApp text.
    const finalPrice =
      hasPrice && activeOfferPct > 0 && discountedPrice
        ? discountedPrice
        : formattedPrice;

    const lines =
      locale === 'hi'
        ? [
            `नमस्ते BOMBAY NX,`,
            `आर्टिकल: #${article.article_number} (${title})`,
            finalPrice ? `कीमत: ${finalPrice}` : null,
            `साइज: ${cleanSize}`,
            ``,
            `नाम: ${customerName.trim()}`,
            `ईमेल: ${email.trim()}`,
            `पता: ${address.trim()}`,
            `पिन कोड: ${pincode.trim()}`,
          ]
        : [
            `Hi BOMBAY NX,`,
            `Article: #${article.article_number} (${title})`,
            finalPrice ? `Price: ${finalPrice}` : null,
            `Size: ${cleanSize}`,
            ``,
            `Name: ${customerName.trim()}`,
            `Email: ${email.trim()}`,
            `Address: ${address.trim()}`,
            `PIN Code: ${pincode.trim()}`,
          ];

    return `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.filter((l) => l !== null).join('\n'))}`;
  };

  const openInquiryModal = () => {
    setFlowError('');
    setResult(null);
    setOtp('');
    setOtpToken('');
    const active = readVerifiedSession();
    setVerifiedSession(active);
    if (active) {
      if (!customerName) setCustomerName(active.customerName);
      if (!address) setAddress(active.address);
      if (!pincode) setPincode(active.pincode);
      if (!email) setEmail(active.email);
    }
    setStep(hasSizes ? 'size' : 'details');
    setModalOpen(true);
  };

  const activeMatchingSession =
    verifiedSession &&
    Date.now() < verifiedSession.expiresAt &&
    verifiedSession.email.toLowerCase() === email.trim().toLowerCase()
      ? verifiedSession
      : null;

  const minutesLeft = activeMatchingSession
    ? Math.max(1, Math.ceil((activeMatchingSession.expiresAt - Date.now()) / 60000))
    : 0;

  const submitWithVerifiedSession = async (session: VerifiedEmailSession) => {
    setVerifyingOtp(true);
    setFlowError('');
    try {
      const res = await fetch('/api/inquiries/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          verifiedEmailToken: session.token,
          email: email.trim(),
          customerName: customerName.trim(),
          address: address.trim(),
          pincode: pincode.trim(),
          articleId: article.id,
          articleNumber: article.article_number,
          articleTitle: title,
          articlePrice: hasPrice ? Number(article.price) : null,
          size: selectedSize.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requiresOtp) {
          window.localStorage.removeItem(VERIFIED_SESSION_KEY);
          setVerifiedSession(null);
        }
        throw new Error(data.error || 'Verification expired. Please request a new OTP.');
      }
      setResult({
        isNewCustomer: Boolean(data.isNewCustomer),
        discountPercent: Number(data.discountPercent || 0),
      });
      setStep('done');
    } catch (err) {
      setFlowError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSendOtp = async (e?: React.FormEvent, forceResend = false) => {
    e?.preventDefault();
    setFlowError('');
    if (!customerName.trim() || !address.trim() || !pincode.trim() || !email.trim()) {
      setFlowError(
        locale === 'hi'
          ? 'कृपया नाम, पता, पिन कोड और ईमेल आईडी भरें।'
          : 'Please fill in your name, address, PIN code, and email ID.'
      );
      return;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setFlowError(
        locale === 'hi'
          ? 'कृपया सही 6 अंकों का पिन कोड डालें।'
          : 'Please enter a valid 6-digit PIN code.'
      );
      return;
    }

    // Skip sending a new OTP if this same email was verified within the last 10 minutes
    if (!forceResend && activeMatchingSession) {
      await submitWithVerifiedSession(activeMatchingSession);
      return;
    }

    setSendingOtp(true);
    try {
      const res = await fetch('/api/inquiries/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          address: address.trim(),
          pincode: pincode.trim(),
          email: email.trim(),
          articleNumber: article.article_number,
          articleTitle: title,
          size: selectedSize.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send OTP.');
      setOtpToken(data.otpToken);
      setStep('otp');
    } catch (err) {
      setFlowError(err instanceof Error ? err.message : 'Failed to send OTP.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFlowError('');
    if (!/^\d{6}$/.test(otp.trim())) {
      setFlowError(
        locale === 'hi'
          ? 'कृपया ईमेल पर मिला 6 अंकों का OTP डालें।'
          : 'Please enter the 6-digit OTP sent to your email.'
      );
      return;
    }

    setVerifyingOtp(true);
    try {
      const res = await fetch('/api/inquiries/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          otpToken,
          otp: otp.trim(),
          email: email.trim(),
          customerName: customerName.trim(),
          address: address.trim(),
          pincode: pincode.trim(),
          articleId: article.id,
          articleNumber: article.article_number,
          articleTitle: title,
          articlePrice: hasPrice ? Number(article.price) : null,
          size: selectedSize.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'OTP verification failed.');
      if (data.verifiedEmailToken && data.verifiedExpiresAt) {
        const session: VerifiedEmailSession = {
          email: data.verifiedEmail || email.trim().toLowerCase(),
          token: data.verifiedEmailToken,
          expiresAt: Number(data.verifiedExpiresAt),
          customerName: customerName.trim(),
          address: address.trim(),
          pincode: pincode.trim(),
        };
        saveVerifiedSession(session);
        setVerifiedSession(session);
      }
      setResult({
        isNewCustomer: Boolean(data.isNewCustomer),
        discountPercent: Number(data.discountPercent || 0),
      });
      setStep('done');
    } catch (err) {
      setFlowError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setVerifyingOtp(false);
    }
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

          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-primary/90 backdrop-blur-sm text-white text-[11px] font-semibold tracking-wider uppercase">
            #{article.article_number}
          </span>

          {article.is_new_arrival && (
            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-accent text-white text-[10px] uppercase tracking-[0.14em] font-semibold">
              {t.collections.newBadge}
            </span>
          )}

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
            {!article.hide_quantity && (
              <span
                className={`inline-flex items-center self-start px-2.5 py-1 rounded-full border text-[11px] font-medium ${badgeStyle}`}
              >
                {statusText}
              </span>
            )}

            <button
              type="button"
              onClick={openInquiryModal}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-border hover:border-accent hover:bg-accent hover:text-white text-primary text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{t.collections.askWhatsapp}</span>
            </button>

            {freeDeliveryMin > 0 && (
              <p className="flex items-center justify-center gap-1 text-[10px] sm:text-[11px] text-muted text-center leading-tight pt-0.5">
                <Truck className="w-3 h-3 text-accent shrink-0" />
                <span>
                  {locale === 'hi'
                    ? `₹${freeDeliveryMin.toLocaleString('en-IN')} से अधिक के ऑर्डर पर फ्री डिलीवरी`
                    : `Free delivery above order ₹${freeDeliveryMin.toLocaleString('en-IN')}`}
                </span>
              </p>
            )}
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
                  {hasMultiplePhotos
                    ? `${safeIdx + 1} / ${photos.length} photos`
                    : !article.hide_quantity
                    ? statusText
                    : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  openInquiryModal();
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

      {/* Multi-Step Customer Inquiry Modal (Size -> Details -> Email OTP -> 10% Popup & WhatsApp) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-surface border border-border rounded-t-2xl sm:rounded-2xl shadow-soft p-6 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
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
                  <h4 className="text-sm font-semibold text-primary leading-snug line-clamp-2">
                    {title}
                  </h4>
                  {formattedPrice && (
                    <p className="text-xs font-bold text-accent mt-0.5">
                      {formattedPrice}
                      {selectedSize && (
                        <span className="text-muted font-medium"> • Size {selectedSize}</span>
                      )}
                    </p>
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

            {flowError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {flowError}
              </div>
            )}

            {/* STEP 1: SELECT SIZE */}
            {step === 'size' && (
              <div>
                <p className="text-xs font-semibold text-primary mb-2.5">
                  {locale === 'hi'
                    ? 'चरण 1: अपना साइज चुनें'
                    : 'Step 1: Select your size'}
                </p>
                <div className="flex flex-wrap gap-2 mb-5">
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

                <button
                  type="button"
                  onClick={() => {
                    setFlowError('');
                    setStep('details');
                  }}
                  className="w-full py-3 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors"
                >
                  {locale === 'hi' ? 'आगे बढ़ें' : 'Continue to Details'}
                </button>
              </div>
            )}

            {/* STEP 2: CUSTOMER DETAILS */}
            {step === 'details' && (
              <form onSubmit={handleSendOtp} className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-primary">
                    {shopDiscountEnabled && shopDiscountPct > 0
                      ? locale === 'hi'
                        ? `अपना विवरण भरें (पहले ऑर्डर पर ${shopDiscountPct}% छूट पाएं!)`
                        : `Your Details (Get ${shopDiscountPct}% OFF on your first order!)`
                      : locale === 'hi'
                      ? 'अपना विवरण भरें'
                      : 'Enter Your Details'}
                  </p>
                  {hasSizes && (
                    <button
                      type="button"
                      onClick={() => {
                        setFlowError('');
                        setStep('size');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-accent font-semibold hover:underline"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      {locale === 'hi' ? 'साइज' : 'Size'}
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-primary mb-1">
                    {locale === 'hi' ? 'पूरा नाम *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={locale === 'hi' ? 'आपका नाम' : 'Enter your full name'}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-primary mb-1">
                    {locale === 'hi' ? 'पूरा पता *' : 'Full Address *'}
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={locale === 'hi' ? 'गली, एरिया, शहर' : 'House/street, area, city'}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-primary mb-1">
                      {locale === 'hi' ? 'पिन कोड *' : 'PIN Code *'}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="442001"
                      className="w-full px-3.5 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-primary mb-1">
                      {locale === 'hi' ? 'ईमेल आईडी *' : 'Email ID *'}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@gmail.com"
                      className="w-full px-3.5 py-2 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  </div>
                </div>

                {activeMatchingSession && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {locale === 'hi'
                        ? `ईमेल सत्यापित है (अगले ${minutesLeft} मिनट तक OTP की आवश्यकता नहीं)`
                        : `Email verified — no OTP needed for next ${minutesLeft} min`}
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sendingOtp || verifyingOtp}
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3 rounded-full bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors"
                >
                  {sendingOtp || verifyingOtp ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {verifyingOtp
                          ? locale === 'hi'
                            ? 'आगे बढ़ रहे हैं...'
                            : 'Continuing...'
                          : locale === 'hi'
                          ? 'OTP भेजा जा रहा है...'
                          : 'Sending OTP...'}
                      </span>
                    </>
                  ) : activeMatchingSession ? (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {locale === 'hi' ? 'आगे बढ़ें (OTP सत्यापित)' : 'Continue (Email Verified)'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4" />
                      <span>{locale === 'hi' ? 'ईमेल पर OTP भेजें' : 'Send OTP to Email'}</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* STEP 3: EMAIL OTP VERIFICATION */}
            {step === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#F5F1EB] border border-border text-center">
                  <ShieldCheck className="w-6 h-6 text-accent mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-primary">
                    {locale === 'hi' ? 'OTP भेजा गया है!' : 'OTP Sent to Your Email'}
                  </p>
                  <p className="text-[11px] text-muted mt-0.5 break-all">{email}</p>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-primary mb-1.5 text-center">
                    {locale === 'hi' ? '6 अंकों का OTP दर्ज करें' : 'Enter 6-Digit Verification Code'}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="• • • • • •"
                    className="w-full px-4 py-3 rounded-xl border border-border text-center text-2xl font-bold tracking-[0.4em] text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
                  />
                </div>

                <button
                  type="submit"
                  disabled={verifyingOtp}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors"
                >
                  {verifyingOtp ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{locale === 'hi' ? 'सत्यापित हो रहा है...' : 'Verifying...'}</span>
                    </>
                  ) : (
                    <span>{locale === 'hi' ? 'OTP सत्यापित करें' : 'Verify & Continue'}</span>
                  )}
                </button>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setFlowError('');
                      setStep('details');
                    }}
                    className="text-muted hover:text-primary"
                  >
                    ← {locale === 'hi' ? 'विवरण बदलें' : 'Edit details'}
                  </button>
                  <button
                    type="button"
                    disabled={sendingOtp}
                    onClick={() => handleSendOtp(undefined, true)}
                    className="text-accent font-semibold hover:underline disabled:opacity-50"
                  >
                    {sendingOtp
                      ? locale === 'hi'
                        ? 'भेज रहे हैं...'
                        : 'Sending...'
                      : locale === 'hi'
                      ? 'OTP दोबारा भेजें'
                      : 'Resend OTP'}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 4: CONFIRMATION / 10% DISCOUNT POPUP + WHATSAPP */}
            {step === 'done' && result && (
              <div className="space-y-4 text-center">
                {result.isNewCustomer && result.discountPercent > 0 ? (
                  <div className="p-5 rounded-2xl bg-[#F5F1EB] border-2 border-accent">
                    <div className="w-12 h-12 rounded-full bg-accent text-white flex items-center justify-center mx-auto mb-3">
                      <PartyPopper className="w-6 h-6" />
                    </div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-accent font-bold">
                      {locale === 'hi' ? 'बधाई हो!' : 'Congratulations!'}
                    </p>
                    <h4 className="font-editorial text-xl sm:text-2xl font-bold text-primary mt-1 leading-snug">
                      {locale === 'hi'
                        ? `आप अपने पहले ऑर्डर पर ${result.discountPercent}% छूट के पात्र हैं!`
                        : `You are eligible for ${result.discountPercent}% discount on your first order!`}
                    </h4>
                    {formattedPrice && discountedPrice && (
                      <p className="mt-2.5 text-sm text-primary">
                        <span className="line-through text-muted mr-2">{formattedPrice}</span>
                        <span className="font-bold text-accent text-lg">{discountedPrice}</span>
                      </p>
                    )}
                    <p className="text-[11px] text-muted mt-2">
                      {locale === 'hi'
                        ? 'आपका विवरण स्टोर में सुरक्षित कर लिया गया है।'
                        : 'Your details are saved and verified with BOMBAY NX.'}
                    </p>
                  </div>
                ) : (
                  <div className="p-5 rounded-2xl bg-background border border-border">
                    <ShieldCheck className="w-9 h-9 text-accent mx-auto mb-2" />
                    <h4 className="font-editorial text-xl font-semibold text-primary">
                      {result.isNewCustomer
                        ? locale === 'hi'
                          ? 'ईमेल सत्यापित!'
                          : 'Email Verified!'
                        : locale === 'hi'
                        ? 'फिर से स्वागत है!'
                        : 'Welcome Back!'}
                    </h4>
                    <p className="text-xs text-muted mt-1.5 leading-relaxed">
                      {result.isNewCustomer
                        ? locale === 'hi'
                          ? 'आपका ईमेल सत्यापित हो गया है। नीचे बटन दबाकर WhatsApp पर उपलब्धता कन्फर्म करें।'
                          : 'Your email is verified. Tap below to confirm availability on WhatsApp.'
                        : locale === 'hi'
                        ? 'आपका ईमेल सत्यापित हो गया है। नीचे बटन दबाकर WhatsApp पर उपलब्धता कन्फर्म करें।'
                        : 'Your email is verified (returning customer). Tap below to confirm availability on WhatsApp.'}
                    </p>
                  </div>
                )}

                <a
                  href={buildDraftedWaHref()}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setModalOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {locale === 'hi' ? 'WhatsApp पर भेजें' : 'Continue to WhatsApp'}
                  </span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
