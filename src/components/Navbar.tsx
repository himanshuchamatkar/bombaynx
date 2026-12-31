'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X, Phone, MapPin } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import type { ShopSettings } from '@/lib/types';
import { LogoMark } from './LogoMark';

interface NavbarProps {
  settings: ShopSettings;
}

export function Navbar({ settings }: NavbarProps) {
  const { locale, setLocale, t, pickLocalized } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/#home', label: t.nav.home },
    { href: '/#about', label: t.nav.about },
    { href: '/#collections', label: t.nav.collections },
    { href: '/#ramraj', label: t.nav.ramraj },
    { href: '/gallery', label: t.nav.gallery },
    { href: '/#contact', label: t.nav.contact },
  ];

  const freeDeliveryAmt =
    typeof settings.free_delivery_min_order === 'number'
      ? Math.max(0, Math.round(settings.free_delivery_min_order))
      : 999;
  const freeDeliveryLabelEn =
    freeDeliveryAmt > 0 ? `Free Delivery Above ₹${freeDeliveryAmt.toLocaleString('en-IN')}  •  ` : '';
  const freeDeliveryLabelHi =
    freeDeliveryAmt > 0 ? `₹${freeDeliveryAmt.toLocaleString('en-IN')} से अधिक पर फ्री डिलीवरी  •  ` : '';

  const policyNotice =
    locale === 'hi'
      ? `${freeDeliveryLabelHi}कोई रिटर्न नहीं  •  कोई एक्सचेंज उपलब्ध नहीं  •  COD उपलब्ध नहीं`
      : `${freeDeliveryLabelEn}No Return  •  No Exchange Available  •  No COD`;

  return (
    <header className="sticky top-0 z-50 bg-surface/95 backdrop-blur-md border-b border-border">
      {/* Scrolling Left-to-Right Policy Strip (pauses on hover) */}
      <div className="policy-marquee-wrap bg-accent text-white text-[10px] sm:text-[11px] uppercase tracking-[0.18em] font-semibold overflow-hidden border-b border-white/15 select-none">
        <div className="policy-marquee-track py-1.5">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center shrink-0" aria-hidden={dup === 1}>
              {Array.from({ length: 4 }).map((_, i) => (
                <span key={i} className="mx-8 whitespace-nowrap">
                  {policyNotice}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Top Announcement Bar */}
      <div className="bg-primary text-white text-[11px] sm:text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0 truncate">
            <span className="tracking-wide font-medium truncate">
              {pickLocalized(settings.announcement_en, settings.announcement_hi)}
            </span>
            <span className="hidden md:inline text-white/40">|</span>
            <a
              href={`tel:+91${settings.phone_primary}`}
              className="hidden md:inline-flex items-center gap-1 text-white/85 hover:text-white transition-colors"
            >
              <Phone className="w-3 h-3" />
              +91 {settings.phone_primary}
            </a>
            {settings.phone_secondary && (
              <a
                href={`tel:+91${settings.phone_secondary}`}
                className="hidden lg:inline text-white/85 hover:text-white transition-colors"
              >
                / {settings.phone_secondary}
              </a>
            )}
            <span className="hidden xl:inline text-white/40">|</span>
            <a
              href={settings.maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden xl:inline-flex items-center gap-1 text-white/80 hover:text-white transition-colors"
            >
              <MapPin className="w-3 h-3" />
              {t.hero.locationHint}
            </a>
          </div>

          <div className="flex items-center gap-3 shrink-0 ml-auto">
            {/* Persistent Language Switcher */}
            <div
              className="inline-flex items-center rounded-full bg-white/10 p-0.5"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
                  locale === 'en'
                    ? 'bg-accent text-white'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale('hi')}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium font-devanagari transition-colors ${
                  locale === 'hi'
                    ? 'bg-accent text-white'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                हिंदी
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
        <LogoMark compact={false} />

        <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-primary/85 hover:text-accent transition-colors whitespace-nowrap"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/#collections"
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs uppercase tracking-[0.14em] font-semibold transition-colors shadow-sm"
          >
            {t.nav.viewCatalog}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-border text-primary hover:bg-background transition-colors"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-border bg-surface shadow-soft">
          <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-3 rounded-lg text-sm font-medium text-primary hover:bg-background hover:text-accent transition-colors"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-3 mt-2 border-t border-border flex flex-col gap-2">
              <Link
                href="/#collections"
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 rounded-full bg-accent hover:bg-accent-hover text-white text-center text-xs uppercase tracking-[0.16em] font-semibold transition-colors"
              >
                {t.nav.viewCatalog}
              </Link>
              <a
                href={`tel:+91${settings.phone_primary}`}
                className="w-full py-2.5 rounded-full border border-border text-primary text-center text-xs font-medium flex items-center justify-center gap-2"
              >
                <Phone className="w-3.5 h-3.5 text-accent" />
                +91 {settings.phone_primary}
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
