import React from 'react';

export interface BrandLogoProps {
  /** Size variant */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Display style: 'icon-only' | 'wordmark' | 'full' */
  variant?: 'icon-only' | 'wordmark' | 'full';
  /** Show tagline underneath when variant is 'full' */
  showTagline?: boolean;
  /** Extra CSS classes */
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  variant = 'full',
  showTagline = false,
  className = '',
}) => {
  // Dimensions mapping
  const iconDimensions = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  const textSizes = {
    sm: { ar: 'text-lg', en: 'text-[10px]', tag: 'text-[9px]' },
    md: { ar: 'text-xl', en: 'text-xs', tag: 'text-[10px]' },
    lg: { ar: 'text-2xl sm:text-3xl', en: 'text-sm', tag: 'text-xs' },
    xl: { ar: 'text-3xl sm:text-4xl', en: 'text-base', tag: 'text-sm' },
  };

  const currentText = textSizes[size];

  // SVG Emblem Icon
  const Emblem = (
    <div
      className={`relative shrink-0 rounded-2xl p-0.5 bg-gradient-to-br from-[#195447] to-[#123F35] shadow-xs border border-[var(--color-brand-gold)]/40 flex items-center justify-center overflow-hidden ${iconDimensions[size]}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full drop-shadow-xs"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="compGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F2E3BC" />
            <stop offset="50%" stopColor="#D8BD7B" />
            <stop offset="100%" stopColor="#BF9E55" />
          </linearGradient>
        </defs>

        {/* Outer subtle 8-pt border accent */}
        <circle cx="32" cy="32" r="28" stroke="url(#compGold)" strokeWidth="0.8" strokeDasharray="3 4" opacity="0.5" />

        {/* Authentic Arabic Monogram: 'ثـبـا' + detached 'ت' */}
        <g fill="#F4EBDD">
          {/* Initial Tha tooth */}
          <path d="M 47 38 C 47 34 46 31 44 31 C 43 31 42 33 42 36 L 42 40 Z" />
          {/* Baseline connecting Tha through Ba to Alif */}
          <path d="M 48 39 C 46 41 42 42 37 42 C 34 42 32 41 31 40 L 31 38 C 33 39 37 39 42 38 C 45 37 47 38 48 39 Z" />
          {/* Steadfast Alif */}
          <path d="M 36 41 L 36 17 C 36 15 34 15 33 17 L 33 41 Z" />
          <path d="M 36 18 C 38 16 40 15 41 15 C 39 17 38 19 37 20 Z" fill="url(#compGold)" />

          {/* Independent Final Taa Basin */}
          <path d="M 28 36 C 27 40 24 42 20 42 C 16 42 13 40 12 36 C 12 34 14 34 15 36 C 16 38 18 39 20 39 C 22 39 24 38 25 36 C 26 34 28 34 28 36 Z" />
        </g>

        {/* Nuqats of 'ث' */}
        <polygon points="45,22 47,24 45,26 43,24" fill="url(#compGold)" />
        <polygon points="48,26 50,28 48,30 46,28" fill="url(#compGold)" />
        <polygon points="42,26 44,28 42,30 40,28" fill="url(#compGold)" />

        {/* Nuqah of 'ب' */}
        <polygon points="38,45 40,47 38,49 36,47" fill="url(#compGold)" />

        {/* Two Nuqats of 'ت' */}
        <polygon points="22,32 24,34 22,36 20,34" fill="url(#compGold)" />
        <polygon points="18,32 20,34 18,36 16,34" fill="url(#compGold)" />

        {/* Open Quran pedestal crescent */}
        <path
          d="M 32 52 C 26 49 18 50 12 53 C 15 49 22 48 32 50 C 42 48 49 49 52 53 C 46 50 38 49 32 52 Z"
          fill="url(#compGold)"
          opacity="0.92"
        />
      </svg>
    </div>
  );

  if (variant === 'icon-only') {
    return (
      <div className={`inline-flex items-center justify-center ${className}`} title="ثبات | Thabat">
        {Emblem}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`} title="ثبات | Thabat">
      {Emblem}

      <div className="flex flex-col text-start select-none">
        <div className="flex items-center gap-1.5 leading-none">
          <span
            className={`font-amiri font-bold tracking-tight text-[var(--color-surface-text-primary)] ${currentText.ar}`}
          >
            ثَـبَـات
          </span>
          <span className="w-1 h-1 rounded-full bg-[var(--color-brand-gold)] opacity-80 hidden min-[400px]:inline" />
          <span
            className={`font-sans font-extrabold tracking-widest text-[var(--color-brand-primary)] dark:text-[var(--color-brand-gold)] opacity-90 hidden min-[400px]:inline ${currentText.en}`}
          >
            THABAT
          </span>
        </div>

        {showTagline && (
          <span
            className={`font-tajawal font-medium text-[var(--color-surface-text-muted)] tracking-normal mt-0.5 ${currentText.tag}`}
          >
            خطوة صغيرة، وعبادة تدوم
          </span>
        )}
      </div>
    </div>
  );
};
