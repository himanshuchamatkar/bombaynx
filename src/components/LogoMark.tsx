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
        } ${compact ? 'w-9 h-9' : 'w-11 h-11 sm:w-[52px] sm:h-[52px]'}`}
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
          className={`font-editorial font-black tracking-[0.12em] sm:tracking-[0.15em] ${textColor} ${
            compact ? 'text-sm' : 'text-[19px] sm:text-[26px]'
          }`}
        >
          BOMBAY NX
        </span>
        {!compact && (
          <div className="flex items-center gap-1.5 mt-1">
            <span className={`text-[10px] sm:text-[11px] uppercase tracking-[0.12em] font-extrabold ${dark ? 'text-white/90' : 'text-primary/90'}`}>
              Men&apos;s Wear
            </span>
            <span className={`text-[10px] sm:text-[11px] font-extrabold ${dark ? 'text-white/45' : 'text-muted/70'}`}>•</span>
            <span className={`text-[10px] sm:text-[11px] tracking-[0.12em] font-extrabold ${accentColor}`}>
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
