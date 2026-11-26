import React, { useState } from 'react';
import { Sparkles, Heart, Copy, Check, ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import { HadithItem } from '../../types';

interface HadithOfTheDayCardProps {
  hadith: HadithItem;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onOpenDetails: (hadith: HadithItem) => void;
  isAr?: boolean;
}

export const HadithOfTheDayCard: React.FC<HadithOfTheDayCardProps> = ({
  hadith,
  isFavorite,
  onToggleFavorite,
  onOpenDetails,
  isAr = true,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      const shareText = `حديث اليوم من هدي النبي ﷺ:\n«${hadith.textAr}»\n\nالراوي: ${hadith.narratorAr}\nالمصدر: ${hadith.bookNameAr} (${hadith.hadithNumber})\nالحكم: ${hadith.gradeAr}\n\nتطبيق ثبات`;
      navigator.clipboard.writeText(shareText).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      aria-label={isAr ? 'حديث اليوم المبارك' : 'Hadith of the Day'}
      style={{ backgroundImage: 'var(--hero-bg)' }}
      className="text-[var(--on-hero)] border border-[var(--hero-border)] rounded-3xl p-5 sm:p-6 shadow-md relative overflow-hidden select-none"
    >
      {/* Top Row: Header Badge & Favorite/Copy */}
      <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[var(--hero-pill-bg)] border border-[var(--hero-pill-border)] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-[var(--on-hero)]" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[var(--on-hero)] font-tajawal">
              {isAr ? 'حديث اليوم' : 'Hadith of the Day'}
            </h2>
            <p className="text-[11px] text-[var(--on-hero-muted)] font-tajawal">
              {isAr ? 'من هدي النبوة العاطر' : 'Daily Prophetic Wisdom'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            aria-label={isAr ? 'نسخ حديث اليوم' : 'Copy Hadith of the Day'}
            className="w-11 h-11 rounded-xl bg-[var(--hero-pill-bg)] border border-[var(--hero-pill-border)] hover:opacity-90 active:scale-95 text-[var(--on-hero)] flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[var(--on-hero)]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          {/* Favorite Button */}
          <button
            type="button"
            onClick={() => onToggleFavorite(hadith.id)}
            aria-label={isFavorite ? (isAr ? 'إزالة من المفضلة' : 'Remove from favorites') : (isAr ? 'إضافة إلى المفضلة' : 'Add to favorites')}
            className="w-11 h-11 rounded-xl bg-[var(--hero-pill-bg)] border border-[var(--hero-pill-border)] hover:opacity-90 active:scale-95 text-[var(--on-hero)] flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <Heart
              className={`w-5 h-5 transition-transform active:scale-125 ${
                isFavorite ? 'fill-[var(--danger)] text-[var(--danger)]' : 'text-[var(--on-hero)]'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Narrator */}
      <div className="relative z-10 mt-3.5 text-xs text-[var(--on-hero-muted)] font-tajawal text-right">
        <span>{isAr ? 'عن: ' : 'Narrated by: '}</span>
        <span className="font-semibold text-[var(--on-hero)]">
          {isAr ? hadith.narratorAr : hadith.narratorEn}
        </span>
      </div>

      {/* Hadith Text */}
      <div className="relative z-10 my-3 text-right">
        <p className="font-quran text-lg sm:text-xl md:text-2xl leading-relaxed text-[var(--on-hero)]">
          «{hadith.textAr}»
        </p>
      </div>

      {/* Metadata & Details CTA */}
      <div className="relative z-10 pt-3 border-t border-[var(--hero-pill-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        {/* Unboxed Metadata */}
        <div className="flex items-center gap-2 flex-wrap text-[var(--on-hero-muted)] font-tajawal">
          <span className="font-bold text-[var(--on-hero)]">
            {isAr ? hadith.bookNameAr : hadith.bookNameEn}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">#{hadith.hadithNumber}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[var(--on-hero)] font-semibold">
            {isAr ? hadith.gradeAr : hadith.gradeEn || hadith.gradeAr}
          </span>
          {hadith.verification?.status === 'partial' && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--hero-pill-bg)] text-[var(--hero-pill-text)] border border-[var(--hero-pill-border)] font-tajawal">
              {isAr ? 'شطر معتمد' : 'Verified portion'}
            </span>
          )}
        </div>

        {/* View Details CTA Button (>= 44px touch target) */}
        <button
          type="button"
          onClick={() => onOpenDetails(hadith)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-2)] active:scale-95 text-[var(--text)] border border-[var(--border)] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer font-tajawal focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <BookOpen className="w-4 h-4 text-[var(--primary)] shrink-0" />
          <span>{isAr ? 'قراءة الشرح والفوائد' : 'Read Explanation & Lessons'}</span>
          {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>
    </section>
  );
};

export default HadithOfTheDayCard;
