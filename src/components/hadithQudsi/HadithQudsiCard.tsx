import React, { useState } from 'react';
import {
  Heart,
  Bookmark,
  Copy,
  Check,
  Share2,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  BookOpen,
  History,
} from 'lucide-react';
import { HadithQudsiItem } from '../../types';

interface HadithQudsiCardProps {
  hadith: HadithQudsiItem;
  fontSize: number;
  isFavorite: boolean;
  isBookmarked: boolean;
  isLastRead: boolean;
  onToggleFavorite: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onOpenDetails: (hadith: HadithQudsiItem) => void;
  isAr?: boolean;
}

export const HadithQudsiCard: React.FC<HadithQudsiCardProps> = ({
  hadith,
  fontSize,
  isFavorite,
  isBookmarked,
  isLastRead,
  onToggleFavorite,
  onToggleBookmark,
  onOpenDetails,
  isAr = true,
}) => {
  const [copied, setCopied] = useState(false);
  const [showMeaning, setShowMeaning] = useState(false);
  const [showLessons, setShowLessons] = useState(false);

  const buildShareText = () => {
    const numberPart = hadith.hadithNumber ? ` (${hadith.hadithNumber})` : '';
    const chapterPart = hadith.bookOrChapterAr ? `\nالباب: ${hadith.bookOrChapterAr}` : '';
    return `حديث قدسي — ${hadith.titleAr}\n\n${hadith.textAr}\n\nالراوي: ${hadith.narratorAr}\nالمصدر: ${hadith.collectionNameAr}${numberPart}${chapterPart}\nالحكم: ${hadith.gradeAr}\n\nتطبيق ثبات`;
  };

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(buildShareText()).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareText = buildShareText();
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${isAr ? 'حديث قدسي' : 'Hadith Qudsi'}: ${hadith.titleAr}`,
          text: shareText,
        });
        return;
      } catch {}
    }
    handleCopy(e);
  };

  return (
    <article
      id={`hadith-qudsi-card-${hadith.id}`}
      className="bg-[var(--surface)] rounded-2xl p-4 sm:p-5 border border-[var(--border)] shadow-xs transition-all flex flex-col gap-3.5 select-none"
    >
      {/* Top Bar: Small "حديث قدسي" label + status indicators + Favorite & Bookmark */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap min-w-0 pt-0.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-soft-text)] text-[11px] font-bold font-tajawal shrink-0">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{isAr ? 'حديث قدسي' : 'Hadith Qudsi'}</span>
          </span>

          {isLastRead && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--primary)] font-tajawal">
              <History className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'آخر موضع قراءة' : 'Last Read'}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0 -mt-1 -ml-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleBookmark(hadith.id);
            }}
            aria-label={
              isBookmarked
                ? isAr
                  ? 'إزالة العلامة المرجعية'
                  : 'Remove bookmark'
                : isAr
                ? 'حفظ علامة للمتابعة'
                : 'Bookmark Hadith'
            }
            title={
              isBookmarked
                ? isAr
                  ? 'إزالة العلامة المرجعية'
                  : 'Remove bookmark'
                : isAr
                ? 'حفظ علامة للمتابعة'
                : 'Bookmark Hadith'
            }
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
              isBookmarked
                ? 'text-[var(--primary)] bg-[var(--surface-muted)]'
                : 'text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface-muted)]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(hadith.id);
            }}
            aria-label={
              isFavorite
                ? isAr
                  ? 'إزالة من المفضلة'
                  : 'Remove from favorites'
                : isAr
                ? 'إضافة إلى المفضلة'
                : 'Add to favorites'
            }
            title={
              isFavorite
                ? isAr
                  ? 'إزالة من المفضلة'
                  : 'Remove from favorites'
                : isAr
                ? 'إضافة إلى المفضلة'
                : 'Add to favorites'
            }
            className="w-11 h-11 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <Heart
              className={`w-4 h-4 transition-transform active:scale-125 ${
                isFavorite ? 'fill-[var(--danger)] text-[var(--danger)]' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Title & Unboxed Source Attribution (zero-pill metadata discipline) */}
      <div className="space-y-1">
        <h3 className="text-base sm:text-lg font-extrabold text-[var(--text)] font-tajawal leading-snug">
          {isAr ? hadith.titleAr : hadith.titleEn}
        </h3>
        <div className="flex items-center gap-1.5 flex-wrap text-xs text-[var(--text-muted)] font-tajawal">
          <span>
            <strong className="text-[var(--text)]">
              {isAr ? 'الراوي: ' : 'Narrator: '}
            </strong>
            {isAr ? hadith.narratorAr : hadith.narratorEn}
          </span>
          <span aria-hidden="true" className="opacity-50">·</span>
          <span className="font-semibold text-[var(--primary)]">
            {isAr ? hadith.collectionNameAr : hadith.collectionNameEn}
          </span>
          {hadith.hadithNumber && (
            <>
              <span aria-hidden="true" className="opacity-50">·</span>
              <span>{hadith.hadithNumber}</span>
            </>
          )}
          <span aria-hidden="true" className="opacity-50">·</span>
          <span className="font-bold text-[var(--success-soft-text)]">
            {isAr ? hadith.gradeAr : hadith.gradeEn}
          </span>
        </div>
      </div>

      {/* Complete Arabic Hadith Text */}
      <div
        onClick={() => onOpenDetails(hadith)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenDetails(hadith);
          }
        }}
        className="rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] p-4 sm:p-5 cursor-pointer hover:border-[var(--border-strong)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
      >
        <p
          style={{ fontSize: `${fontSize}px`, lineHeight: '2' }}
          dir="rtl"
          className="font-quran text-[var(--text)] text-right tracking-normal"
        >
          {hadith.textAr}
        </p>
        {hadith.bookOrChapterAr && (
          <p className="mt-3 pt-2.5 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)] font-tajawal leading-relaxed">
            {isAr ? hadith.bookOrChapterAr : hadith.bookOrChapterEn || hadith.bookOrChapterAr}
          </p>
        )}
      </div>

      {/* Expandable Sections (Collapsed by Default to Keep Reading Clean) */}
      <div className="space-y-2">
        {/* 1. المعنى الميسّر */}
        <div className="rounded-xl border border-[var(--border)] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMeaning((v) => !v)}
            aria-expanded={showMeaning}
            className="w-full min-h-[44px] px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold font-tajawal text-[var(--text)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <span className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <span>{isAr ? 'المعنى الميسّر' : 'Simplified Meaning'}</span>
            </span>
            {showMeaning ? (
              <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            )}
          </button>

          {showMeaning && (
            <div className="px-3.5 py-3 bg-[var(--surface-muted)] border-t border-[var(--border)] text-xs sm:text-sm text-[var(--text)] leading-relaxed font-tajawal">
              {isAr ? hadith.meaningAr : hadith.meaningEn || hadith.meaningAr}
              {hadith.scholarlyNoteAr && isAr && (
                <p className="mt-2 pt-2 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)]">
                  <strong>تنبيه علمي: </strong>
                  {hadith.scholarlyNoteAr}
                </p>
              )}
            </div>
          )}
        </div>

        {/* 2. ماذا نتعلم من هذا الحديث؟ */}
        <div className="rounded-xl border border-[var(--border)] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowLessons((v) => !v)}
            aria-expanded={showLessons}
            className="w-full min-h-[44px] px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold font-tajawal text-[var(--text)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent-fg)] shrink-0" />
              <span>{isAr ? 'ماذا نتعلم من هذا الحديث؟' : 'Key Lessons & Benefits'}</span>
            </span>
            {showLessons ? (
              <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            )}
          </button>

          {showLessons && (
            <ul className="px-3.5 py-3 bg-[var(--surface-muted)] border-t border-[var(--border)] space-y-2 text-xs sm:text-sm text-[var(--text)] font-tajawal">
              {(isAr ? hadith.lessonsAr : hadith.lessonsEn || hadith.lessonsAr).map((lesson, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] mt-2 shrink-0" />
                  <span className="leading-relaxed">{lesson}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Footer Actions: Copy, Share, Open Full Detail View */}
      <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={isAr ? 'نسخ الحديث' : 'Copy Hadith'}
            title={isAr ? 'نسخ الحديث' : 'Copy Hadith'}
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold font-tajawal text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[var(--primary)]" />
                <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span className="hidden min-[380px]:inline">{isAr ? 'نسخ' : 'Copy'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label={isAr ? 'مشاركة الحديث' : 'Share Hadith'}
            title={isAr ? 'مشاركة الحديث' : 'Share Hadith'}
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold font-tajawal text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden min-[380px]:inline">{isAr ? 'مشاركة' : 'Share'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetails(hadith)}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--surface-muted)] hover:bg-[var(--primary)] hover:text-[var(--on-primary)] text-[var(--primary)] font-bold text-xs font-tajawal flex items-center gap-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <span>{isAr ? 'عرض التفاصيل' : 'Full Details'}</span>
          {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>
    </article>
  );
};

export default HadithQudsiCard;
