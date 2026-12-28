'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import type { Category, ShopSettings } from '@/lib/types';
import { LogoMark } from './LogoMark';

interface FooterProps {
  categories: Category[];
  settings: ShopSettings;
}

export function Footer({ categories, settings }: FooterProps) {
  const { t, pickLocalized } = useLanguage();
  const visibleCats = categories.filter((c) => c.is_visible).sort((a, b) => a.sort_order - b.sort_order);

  return (
    <footer className="bg-primary text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <LogoMark dark href="/" />
            <p className="text-sm text-white/75 mt-4 leading-relaxed max-w-xs">
              {t.footer.note}
            </p>
            <p className="text-xs text-[#D6B89A] mt-3 font-medium">
              {t.brand.since} • {t.brand.legacy}
            </p>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-[0.2em] text-white/60 font-semibold mb-4">
              {t.footer.quickLinks}
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li><Link href="/#home" className="hover:text-white transition-colors">{t.nav.home}</Link></li>
              <li><Link href="/#about" className="hover:text-white transition-colors">{t.nav.about}</Link></li>
              <li><Link href="/#collections" className="hover:text-white transition-colors">{t.nav.collections}</Link></li>
              <li><Link href="/#ramraj" className="hover:text-white transition-colors">{t.nav.ramraj}</Link></li>
              <li><Link href="/gallery" className="hover:text-white transition-colors">{t.nav.gallery}</Link></li>
              <li><Link href="/#contact" className="hover:text-white transition-colors">{t.nav.contact}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-[0.2em] text-white/60 font-semibold mb-4">
              {t.footer.collectionsTitle}
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              {visibleCats.slice(0, 7).map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/collections/${cat.slug}`}
                    className="hover:text-white transition-colors"
                  >
                    {pickLocalized(cat.name_en, cat.name_hi)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-[0.2em] text-white/60 font-semibold mb-4">
              {t.footer.visitTitle}
            </h3>
            <a
              href={settings.maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-sm text-white/80 hover:text-white leading-relaxed transition-colors"
            >
              {pickLocalized(settings.address_en, settings.address_hi)}
            </a>
            <div className="mt-3 space-y-1 text-sm text-white/90 font-medium">
              <a href={`tel:+91${settings.phone_primary}`} className="block hover:text-[#D6B89A]">
                +91 {settings.phone_primary}
              </a>
              {settings.phone_secondary && (
                <a href={`tel:+91${settings.phone_secondary}`} className="block hover:text-[#D6B89A]">
                  +91 {settings.phone_secondary}
                </a>
              )}
            </div>
            <p className="text-xs text-white/60 mt-3">
              {pickLocalized(settings.store_hours_en, settings.store_hours_hi)}
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
          <span>© {new Date().getFullYear()} BOMBAY NX, Wardha. {t.footer.rights}</span>
          <span>Exclusive Men&apos;s Wear Collection • Since 1995</span>
        </div>
      </div>
    </footer>
  );
}
