'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import en from '@/locales/en.json';
import hi from '@/locales/hi.json';
import type { Locale } from '@/lib/types';

type Dictionary = typeof en;

const DICTIONARIES: Record<Locale, Dictionary> = { en, hi };
const STORAGE_KEY = 'bombay_nx_lang';

interface LanguageContextValue {
  locale: Locale;
  t: Dictionary;
  hasChosenLanguage: boolean;
  isHydrated: boolean;
  setLocale: (lang: Locale) => void;
  toggleLocale: () => void;
  pickLocalized: (enText?: string | null, hiText?: string | null) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en');
  const [hasChosenLanguage, setHasChosenLanguage] = useState<boolean>(true);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (saved === 'en' || saved === 'hi') {
        setLocaleState(saved);
        setHasChosenLanguage(true);
      } else {
        setHasChosenLanguage(false);
      }
    } catch {
      setHasChosenLanguage(false);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setLocale = useCallback((lang: Locale) => {
    setLocaleState(lang);
    setHasChosenLanguage(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'en' ? 'hi' : 'en');
  }, [locale, setLocale]);

  const pickLocalized = useCallback(
    (enText?: string | null, hiText?: string | null) => {
      if (locale === 'hi') {
        return (hiText && hiText.trim()) || (enText && enText.trim()) || '';
      }
      return (enText && enText.trim()) || (hiText && hiText.trim()) || '';
    },
    [locale]
  );

  return (
    <LanguageContext.Provider
      value={{
        locale,
        t: DICTIONARIES[locale],
        hasChosenLanguage,
        isHydrated,
        setLocale,
        toggleLocale,
        pickLocalized,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
