'use client';

import React from 'react';
import { MapPin, Phone, Clock, MessageCircle, ExternalLink } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useLanguage } from '@/context/LanguageContext';
import type { ShopSettings } from '@/lib/types';

interface ContactSectionProps {
  settings: ShopSettings;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const { t, pickLocalized } = useLanguage();

  return (
    <section id="contact" className="py-16 sm:py-24 bg-[#F5F1EB] border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-[11px] uppercase tracking-[0.24em] text-accent font-semibold">
            {t.contact.eyebrow}
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-primary mt-2">
            {t.contact.title}
          </h2>
          <p className="text-sm sm:text-base text-muted mt-2 leading-relaxed">
            {t.contact.subtitle}
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Contact Details + Embedded Map */}
          <div className="lg:col-span-7 bg-surface border border-border rounded-2xl overflow-hidden shadow-card flex flex-col">
            <div className="p-6 sm:p-8 grid sm:grid-cols-2 gap-6">
              <div>
                <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-accent font-semibold mb-2">
                  <MapPin className="w-4 h-4" />
                  <span>{t.contact.addressTitle}</span>
                </div>
                <a
                  href={settings.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-sm text-primary hover:text-accent leading-relaxed font-medium transition-colors"
                >
                  {pickLocalized(settings.address_en, settings.address_hi)}
                </a>
                <a
                  href={settings.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] font-semibold text-accent hover:text-accent-hover transition-colors"
                >
                  <span>{t.contact.directionsCta}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-accent font-semibold mb-2">
                    <Phone className="w-4 h-4" />
                    <span>{t.contact.phoneTitle}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <a
                      href={`tel:+91${settings.phone_primary}`}
                      className="text-base font-semibold text-primary hover:text-accent transition-colors"
                    >
                      +91 {settings.phone_primary}
                    </a>
                    {settings.phone_secondary && (
                      <a
                        href={`tel:+91${settings.phone_secondary}`}
                        className="text-base font-semibold text-primary hover:text-accent transition-colors"
                      >
                        +91 {settings.phone_secondary}
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-accent font-semibold mb-1.5">
                    <Clock className="w-4 h-4" />
                    <span>{t.contact.hoursTitle}</span>
                  </div>
                  <p className="text-sm text-muted">
                    {pickLocalized(settings.store_hours_en, settings.store_hours_hi)}
                  </p>
                </div>
              </div>
            </div>

            {/* Embedded Google Map Preview */}
            <div className="relative h-64 sm:h-72 w-full border-t border-border bg-[#EFECE6]">
              <iframe
                title="Bombay NX Wardha Location Map"
                src="https://maps.google.com/maps?q=Bade%20Chowk%20Main%20Road%20Wardha%20Maharashtra%20442001&t=&z=16&ie=UTF8&iwloc=&output=embed"
                loading="lazy"
                className="w-full h-full border-0"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Instagram & WhatsApp QR Cards */}
          <div className="lg:col-span-5 grid sm:grid-cols-2 lg:grid-cols-1 gap-6">
            {/* Instagram Card */}
            <div className="bg-surface border border-border rounded-2xl p-6 shadow-card flex items-center justify-between gap-5">
              <div className="flex-1 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#F5EFE9] text-accent flex items-center justify-center mb-3">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-5 h-5"
                    aria-hidden="true"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </div>
                <h3 className="font-editorial text-xl font-semibold text-primary">
                  {t.contact.instagramTitle}
                </h3>
                <p className="text-sm font-semibold text-accent mt-0.5">
                  {settings.instagram_handle || '@bombay.nx'}
                </p>
                <p className="text-xs text-muted mt-1.5 leading-relaxed">
                  {t.contact.instagramSub}
                </p>
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary hover:bg-accent text-white text-xs font-semibold transition-colors"
                >
                  <span>{t.contact.instagramCta}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="shrink-0 flex flex-col items-center gap-1.5 bg-background border border-border rounded-xl p-2.5">
                <QRCodeSVG
                  value={settings.instagram_url || 'https://www.instagram.com/bombay.nx?avpt=MXNhamdkMWV4b3ppdA=='}
                  size={92}
                  fgColor="#1F2937"
                  bgColor="#FAFAFA"
                />
                <span className="text-[10px] text-muted text-center">{t.contact.scanQr}</span>
              </div>
            </div>

            {/* WhatsApp Community Card */}
            <div className="bg-surface border border-border rounded-2xl p-6 shadow-card flex items-center justify-between gap-5">
              <div className="flex-1 min-w-0">
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <h3 className="font-editorial text-xl font-semibold text-primary">
                  {t.contact.whatsappTitle}
                </h3>
                <p className="text-xs text-muted mt-1.5 leading-relaxed">
                  {t.contact.whatsappSub}
                </p>
                <a
                  href={settings.whatsapp_community_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors"
                >
                  <span>{t.contact.whatsappCta}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="shrink-0 flex flex-col items-center gap-1.5 bg-background border border-border rounded-xl p-2.5">
                <QRCodeSVG
                  value={
                    settings.whatsapp_community_url ||
                    'https://chat.whatsapp.com/Ko7J6j72JvDDjO3aqfoUjF'
                  }
                  size={92}
                  fgColor="#1F2937"
                  bgColor="#FAFAFA"
                />
                <span className="text-[10px] text-muted text-center">{t.contact.scanQr}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
