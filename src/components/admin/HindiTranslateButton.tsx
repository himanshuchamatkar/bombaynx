'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Languages, Loader2 } from 'lucide-react';
import { dataService } from '@/lib/data-service';

interface UseAutoTranslateOptions {
  sourceText: string;
  hindiValue: string;
  setHindiValue: (val: string) => void;
  /** True when user has manually typed inside the Hindi field */
  manuallyEdited: boolean;
  /** Optional debounce in ms (defaults to 700ms) */
  delayMs?: number;
}

/**
 * Automatically translates English input into Hindi when the user types in English,
 * as long as they haven't manually customized the Hindi field.
 */
export function useAutoTranslate({
  sourceText,
  hindiValue,
  setHindiValue,
  manuallyEdited,
  delayMs = 700,
}: UseAutoTranslateOptions) {
  const [translating, setTranslating] = useState(false);
  const lastTranslatedRef = useRef<string>(sourceText.trim());
  const mountedRef = useRef(false);

  const translateNow = async (overrideText?: string) => {
    const text = (overrideText ?? sourceText).trim();
    if (!text) return;
    setTranslating(true);
    try {
      const translated = await dataService.translateToHindi(text);
      if (translated) {
        setHindiValue(translated);
        lastTranslatedRef.current = text;
      }
    } catch {
      // Fail silently so user can always type Hindi manually
    } finally {
      setTranslating(false);
    }
  };

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    const trimmed = sourceText.trim();
    if (!trimmed || trimmed === lastTranslatedRef.current) return;
    if (manuallyEdited && hindiValue.trim()) return;

    const timer = setTimeout(() => {
      translateNow(trimmed);
    }, delayMs);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceText, manuallyEdited]);

  return { translating, translateNow };
}

interface TranslateButtonProps {
  onClick: () => void;
  loading: boolean;
  disabled?: boolean;
}

export function TranslateButton({ onClick, loading, disabled }: TranslateButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading || disabled}
      className="inline-flex items-center gap-1 text-[10px] font-semibold text-accent hover:text-accent-hover disabled:opacity-50 transition-colors"
      title="Auto-translate from English to Hindi"
    >
      {loading ? (
        <>
          <Loader2 className="w-3 h-3 animate-spin" />
          <span>Translating...</span>
        </>
      ) : (
        <>
          <Languages className="w-3 h-3" />
          <span>Auto-fill हिंदी</span>
        </>
      )}
    </button>
  );
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
