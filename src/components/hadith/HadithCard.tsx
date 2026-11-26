import React, { useState } from 'react';
import { Heart, Share2, Copy, Check, ChevronLeft, ChevronRight, BookOpen } from 'lucide-react';
import { HadithItem } from '../../types';

interface HadithCardProps {
  hadith: HadithItem;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onOpenDetails: (hadith: HadithItem) => void;
  isAr?: boolean;
}

export const HadithCard: React.FC<HadithCardProps> = ({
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
      const shareText = `قال رسول الله ﷺ:\n«${hadith.textAr}»\n\nالراوي: ${hadith.narratorAr}\nالمصدر: ${hadith.bookNameAr} (${hadith.hadithNumber})\nالحكم: ${hadith.gradeAr} - ${hadith.gradeSourceAr || ''}\n\nتطبيق ثبات`;
      navigator.clipboard.writeText(shareText).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareText = `قال رسول الله ﷺ:\n«${hadith.textAr}»\n\nالراوي: ${hadith.narratorAr}\nالمصدر: ${hadith.bookNameAr} (${hadith.hadithNumber})\nالحكم: ${hadith.gradeAr}\n\nعبر تطبيق ثبات`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: hadith.bookNameAr,
          text: shareText,
        });
        return;
      } catch {}
    }
    handleCopy(e);
  };

  // Truncate text for card preview (about 120 chars)
  const previewText =
    hadith.textAr.length > 130 ? `${hadith.textAr.slice(0, 130).trim()}...` : hadith.textAr;

  return (
    <article
      onClick={() => onOpenDetails(hadith)}
      className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-xs hover:border-[var(--border-strong)] hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group relative select-none"
    >
      {/* Top Header: Unboxed metadata (zero-pill discipline) */}
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          <span className="font-bold text-[var(--primary)] font-tajawal truncate">
            {isAr ? hadith.bookNameAr : hadith.bookNameEn}
          </span>
          <span aria-hidden="true" className="opacity-60">·</span>
          <span className="font-mono font-medium">#{hadith.hadithNumber}</span>
          <span aria-hidden="true" className="opacity-60">·</span>
          <span className="text-[var(--success-soft-text)] font-semibold font-tajawal">
            {isAr ? hadith.gradeAr : hadith.gradeEn || hadith.gradeAr}
          </span>
          {hadith.verification?.status === 'partial' && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[var(--warning-soft)] text-[var(--warning-soft-text)] border border-[var(--border)] font-tajawal">
              {isAr ? 'شطر معتمد' : 'Verified portion'}
            </span>
          )}
          {hadith.verification?.status === 'under_review' && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[var(--warning-soft)] text-[var(--warning-soft-text)] border border-[var(--border)] font-tajawal">
              {isAr ? 'قيد المراجعة' : 'Under Review'}
            </span>
          )}
          {hadith.verification?.status === 'weak' && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[var(--danger-soft)] text-[var(--danger-soft-text)] border border-[var(--border)] font-tajawal">
              {isAr ? 'ضعيف' : 'Weak'}
            </span>
          )}
        </div>

        {/* Favorite Action Button (>= 44px tap target) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(hadith.id);
          }}
          aria-label={isFavorite ? (isAr ? 'إزالة من المفضلة' : 'Remove from favorites') : (isAr ? 'إضافة إلى المفضلة' : 'Add to favorites')}
          className="w-11 h-11 -mr-2 -mt-2 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <Heart
            className={`w-5 h-5 transition-transform active:scale-125 ${
              isFavorite
                ? 'fill-[var(--danger)] text-[var(--danger)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          />
        </button>
      </div>

      {/* Narrator */}
      <p className="text-xs text-[var(--text-muted)] font-tajawal mt-2">
        <span className="font-semibold text-[var(--primary)]">
          {isAr ? 'عن: ' : 'From: '}
        </span>
        {isAr ? hadith.narratorAr : hadith.narratorEn}
      </p>

      {/* Hadith Text Preview */}
      <div className="my-3 text-right">
        <p className="font-quran text-base sm:text-lg leading-relaxed text-[var(--text)]">
          {previewText}
        </p>
      </div>

      {/* Bottom Footer: Category & Actions */}
      <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
        <span className="text-[11px] text-[var(--text-muted)] font-tajawal">
          {isAr ? hadith.categoryAr : hadith.categoryEn}
        </span>

        <div className="flex items-center gap-1">
          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            title={isAr ? 'نسخ الحديث' : 'Copy Hadith'}
            aria-label={isAr ? 'نسخ الحديث' : 'Copy Hadith'}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[var(--success)]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          {/* Share Button */}
          <button
            type="button"
            onClick={handleShare}
            title={isAr ? 'مشاركة الحديث' : 'Share Hadith'}
            aria-label={isAr ? 'مشاركة الحديث' : 'Share Hadith'}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <Share2 className="w-4 h-4" />
          </button>

          {/* View Details Prompt */}
          <div className="flex items-center gap-1 text-[var(--primary)] font-bold font-tajawal pr-1 group-hover:translate-x-0.5 transition-transform">
            <span>{isAr ? 'التفاصيل' : 'Details'}</span>
            {isAr ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </div>
        </div>
      </div>
    </article>
  );
};

export default HadithCard;
