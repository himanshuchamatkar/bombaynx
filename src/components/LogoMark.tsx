import React from 'react';
import Link from 'next/link';

interface LogoMarkProps {
  compact?: boolean;
  dark?: boolean;
  href?: string | null;
}

export function LogoMark({ compact = false, dark = false, href = '/' }: LogoMarkProps) {
  const textColor = dark ? 'text-white' : 'text-primary';
  const subColor = dark ? 'text-white/70' : 'text-muted';
  const accentColor = dark ? 'text-[#D6B89A]' : 'text-accent';
  const frameBorder = dark ? 'border-white/25' : 'border-primary/20';

  const inner = (
    <div className="inline-flex items-center gap-2.5 sm:gap-3 select-none group">
      {/* Original BOMBAY NX Emblem */}
      <div
        className={`relative rounded-lg bg-black border ${frameBorder} overflow-hidden shrink-0 shadow-sm transition-colors duration-200 ${
          dark ? 'group-hover:border-white/60' : 'group-hover:border-accent'
        } ${compact ? 'w-9 h-9' : 'w-10 h-10 sm:w-12 sm:h-12'}`}
      >
        <img
          src="/images/logo.webp"
          alt="BOMBAY NX Logo"
          className="w-full h-full object-cover object-center"
        />
      </div>

      {/* Brand Wordmark */}
      <div className="flex flex-col leading-none">
        <span
          className={`font-editorial font-extrabold tracking-[0.14em] sm:tracking-[0.18em] ${textColor} ${
            compact ? 'text-sm' : 'text-base sm:text-xl'
          }`}
        >
          BOMBAY NX
        </span>
        {!compact && (
          <div className="flex items-center gap-1.5 mt-1">
            <span className={`text-[9px] sm:text-[10px] uppercase tracking-[0.14em] font-bold ${dark ? 'text-white/85' : 'text-primary/80'}`}>
              Men&apos;s Wear
            </span>
            <span className={`text-[9px] sm:text-[10px] font-bold ${dark ? 'text-white/40' : 'text-muted/60'}`}>•</span>
            <span className={`text-[9px] sm:text-[10px] tracking-[0.14em] font-bold ${accentColor}`}>
              SINCE 1995
            </span>
          </div>
        )}
      </div>
    </div>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {inner}
    </Link>
  );
}
