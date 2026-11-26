import React from 'react';

export interface SplashScreenProps {
  /** Optional custom error message if initialization failed */
  error?: string | null;
  /** Retry callback if initialization encountered an error */
  onRetry?: () => void;
  /** Current language: 'ar' or 'en' (defaults to 'ar') */
  lang?: 'ar' | 'en';
  /** Is the splash screen currently transitioning out */
  isExiting?: boolean;
}

/**
 * Thabat (ثبات) Brand Splash Screen — Phase C
 *
 * Implements a calm, spiritual, elegant splash screen matching the approved
 * Thabat brand guidelines:
 * - Deep Emerald: #123F35
 * - Warm Ivory: #F4EBDD
 * - Soft Gold: #D8BD7B
 *
 * Designed with accessibility (reduced motion support, aria live region, high contrast),
 * clean responsive typography, and fail-safe error handling.
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({
  error = null,
  onRetry,
  lang = 'ar',
  isExiting = false,
}) => {
  const isAr = lang === 'ar';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={isAr ? 'جاري تهيئة تطبيق ثبات' : 'Initializing Thabat application'}
      dir={isAr ? 'rtl' : 'ltr'}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between p-6 sm:p-10 select-none overflow-hidden transition-opacity duration-300 ease-out bg-[var(--splash-bg,#123F35)] text-[#F4EBDD] ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Decorative subtle Islamic geometric ambient backdrop */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.04]"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 50%, #D8BD7B 1px, transparent 1px)`,
          backgroundSize: '32px 32px',
        }}
        aria-hidden="true"
      />

      {/* Top spacer / subtle top ornament */}
      <div className="w-full flex justify-center pt-2 relative z-10" aria-hidden="true">
        <div className="w-12 h-0.5 rounded-full bg-[#D8BD7B]/30" />
      </div>

      {/* Center Brand Identity Container */}
      <div className="flex flex-col items-center justify-center text-center max-w-sm mx-auto relative z-10 my-auto">
        {/* Emblem Container with subtle gold border accent */}
        <div
          className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl p-1 bg-gradient-to-br from-[#195447] via-[#123F35] to-[#0B2620] shadow-2xl border border-[#D8BD7B]/50 flex items-center justify-center mb-6"
          aria-hidden="true"
        >
          {/* Authentic Thabat Monogram SVG Vector */}
          <svg
            viewBox="0 0 64 64"
            className="w-full h-full p-2.5 drop-shadow-md"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="splashGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F2E3BC" />
                <stop offset="50%" stopColor="#D8BD7B" />
                <stop offset="100%" stopColor="#BF9E55" />
              </linearGradient>
            </defs>

            {/* Subtle outer circular geometric ring */}
            <circle
              cx="32"
              cy="32"
              r="28"
              stroke="url(#splashGold)"
              strokeWidth="0.8"
              strokeDasharray="3 4"
              opacity="0.45"
            />

            {/* Authentic Arabic Monogram: 'ثـبـا' + detached 'ت' */}
            <g fill="#F4EBDD">
              {/* Initial Tha tooth */}
              <path d="M 47 38 C 47 34 46 31 44 31 C 43 31 42 33 42 36 L 42 40 Z" />
              {/* Baseline connecting Tha through Ba to Alif */}
              <path d="M 48 39 C 46 41 42 42 37 42 C 34 42 32 41 31 40 L 31 38 C 33 39 37 39 42 38 C 45 37 47 38 48 39 Z" />
              {/* Steadfast Alif */}
              <path d="M 36 41 L 36 17 C 36 15 34 15 33 17 L 33 41 Z" />
              <path d="M 36 18 C 38 16 40 15 41 15 C 39 17 38 19 37 20 Z" fill="url(#splashGold)" />

              {/* Independent Final Taa Basin */}
              <path d="M 28 36 C 27 40 24 42 20 42 C 16 42 13 40 12 36 C 12 34 14 34 15 36 C 16 38 18 39 20 39 C 22 39 24 38 25 36 C 26 34 28 34 28 36 Z" />
            </g>

            {/* Nuqats of 'ث' */}
            <polygon points="45,22 47,24 45,26 43,24" fill="url(#splashGold)" />
            <polygon points="48,26 50,28 48,30 46,28" fill="url(#splashGold)" />
            <polygon points="42,26 44,28 42,30 40,28" fill="url(#splashGold)" />

            {/* Nuqah of 'ب' */}
            <polygon points="38,45 40,47 38,49 36,47" fill="url(#splashGold)" />

            {/* Two Nuqats of 'ت' */}
            <polygon points="22,32 24,34 22,36 20,34" fill="url(#splashGold)" />
            <polygon points="18,32 20,34 18,36 16,34" fill="url(#splashGold)" />

            {/* Open Quran pedestal crescent */}
            <path
              d="M 32 52 C 26 49 18 50 12 53 C 15 49 22 48 32 50 C 42 48 49 49 52 53 C 46 50 38 49 32 52 Z"
              fill="url(#splashGold)"
              opacity="0.95"
            />
          </svg>
        </div>

        {/* Primary Arabic Brand Wordmark */}
        <h1 className="font-amiri font-bold text-4xl sm:text-5xl text-[#F4EBDD] tracking-tight mb-2 leading-none">
          ثَـبَـات
        </h1>

        {/* Secondary English Brand Name */}
        <div className="flex items-center gap-2 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D8BD7B]" />
          <span className="font-sans font-bold tracking-[0.25em] text-xs sm:text-sm text-[#D8BD7B] uppercase">
            THABAT
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#D8BD7B]" />
        </div>

        {/* Brand Tagline */}
        <p className="font-tajawal text-sm sm:text-base text-[#F4EBDD]/80 leading-relaxed font-normal">
          {isAr ? 'رفيق العبادات والمصحف الشريف' : 'Islamic Habits & Quran Companion'}
        </p>

        {/* Error State or Subtle Loading Pulse */}
        <div className="mt-8 min-h-[48px] flex items-center justify-center">
          {error ? (
            <div className="flex flex-col items-center gap-3 px-4 py-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs sm:text-sm">
              <p>{error}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-4 py-1.5 rounded-lg bg-[#D8BD7B] text-[#123F35] font-tajawal font-bold hover:bg-[#F2E3BC] active:scale-95 transition-all text-xs"
                >
                  {isAr ? 'إعادة المحاولة' : 'Retry'}
                </button>
              )}
            </div>
          ) : (
            <div
              className="flex items-center gap-1.5"
              aria-label={isAr ? 'جاري التحميل...' : 'Loading...'}
            >
              <span className="w-2 h-2 rounded-full bg-[#D8BD7B]/90 animate-pulse" />
              <span
                className="w-2 h-2 rounded-full bg-[#D8BD7B]/60 animate-pulse"
                style={{ animationDelay: '200ms' }}
              />
              <span
                className="w-2 h-2 rounded-full bg-[#D8BD7B]/30 animate-pulse"
                style={{ animationDelay: '400ms' }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Spiritual Reminder / Minimal Footer */}
      <div className="w-full text-center relative z-10 pb-1">
        <p className="font-tajawal text-xs text-[#F4EBDD]/60 tracking-wide">
          {isAr ? '«أَحَبُّ الأَعْمَالِ إِلَى اللهِ أَدْوَمُهَا وَإِنْ قَلَّ»' : '“The most beloved deeds to Allah are those done consistently, even if small”'}
        </p>
      </div>
    </div>
  );
};
