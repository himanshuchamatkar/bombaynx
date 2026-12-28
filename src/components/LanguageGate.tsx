'use client';

import React, { useEffect } from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { LogoMark } from './LogoMark';

export function LanguageGate() {
  const { hasChosenLanguage, isHydrated, setLocale } = useLanguage();

  useEffect(() => {
    if (!isHydrated || hasChosenLanguage) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isHydrated, hasChosenLanguage]);

  if (!isHydrated || hasChosenLanguage) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background/95 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="language-gate-title"
    >
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl shadow-soft p-8 sm:p-10 text-center">
        <div className="flex justify-center mb-6">
          <LogoMark href={null} />
        </div>

        <p className="text-[11px] uppercase tracking-[0.25em] text-accent font-medium mb-2">
          Since 1995 • Wardha
        </p>
        <h1
          id="language-gate-title"
          className="font-editorial text-2xl sm:text-3xl text-primary font-semibold mb-2"
        >
          Welcome / स्वागत है
        </h1>
        <p className="text-sm text-muted leading-relaxed">
          Select your preferred language to explore the collection
        </p>
        <p className="text-sm text-muted font-devanagari mt-1 mb-7">
          कलेक्शन देखने के लिए अपनी पसंदीदा भाषा चुनें
        </p>

        <div className="grid grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() => setLocale('en')}
            className="group flex flex-col items-center justify-center gap-1.5 py-5 px-4 rounded-xl border border-border bg-background hover:bg-accent hover:border-accent hover:text-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-accent/40"
          >
            <span className="font-editorial text-xl font-semibold text-primary group-hover:text-white">
              English
            </span>
            <span className="text-xs text-muted group-hover:text-white/85">
              Continue in English
            </span>
          </button>

          <button
            type="button"
            onClick={() => setLocale('hi')}
            className="group flex flex-col items-center justify-center gap-1.5 py-5 px-4 rounded-xl border border-border bg-background hover:bg-accent hover:border-accent hover:text-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-accent/40"
          >
            <span className="font-devanagari text-xl font-semibold text-primary group-hover:text-white">
              हिंदी
            </span>
            <span className="text-xs text-muted font-devanagari group-hover:text-white/85">
              हिंदी में आगे बढ़ें
            </span>
          </button>
        </div>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-muted">
          <Globe className="w-3.5 h-3.5 text-accent" />
          <span>Switch anytime from the top bar • कभी भी भाषा बदलें</span>
        </div>
      </div>
    </div>
  );
}
