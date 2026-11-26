import React, { useState } from 'react';
import {
  Heart,
  Bookmark,
  Share2,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Sparkles,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  Info,
} from 'lucide-react';
import { HadithQudsiItem } from '../../types';
import { ModalShell } from '../ui/ModalShell';

interface HadithQudsiDetailModalProps {
  hadith: HadithQudsiItem | null;
  isOpen: boolean;
  onClose: () => void;
  fontSize: number;
  minFontSize: number;
  maxFontSize: number;
  onChangeFontSize: (size: number) => void;
  isFavorite: boolean;
  isBookmarked: boolean;
  onToggleFavorite: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onNavigatePrev?: () => void;
  onNavigateNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  isAr?: boolean;
}

export const HadithQudsiDetailModal: React.FC<HadithQudsiDetailModalProps> = ({
  hadith,
  isOpen,
  onClose,
  fontSize,
  minFontSize,
  maxFontSize,
  onChangeFontSize,
  isFavorite,
  isBookmarked,
  onToggleFavorite,
  onToggleBookmark,
  onNavigatePrev,
  onNavigateNext,
  hasPrev = false,
  hasNext = false,
  isAr = true,
}) => {
  const [copied, setCopied] = useState(false);

  if (!hadith) return null;

  const buildShareText = () => {
    const numPart = hadith.hadithNumber ? ` (${hadith.hadithNumber})` : '';
    const chapPart = hadith.bookOrChapterAr ? `\nالباب: ${hadith.bookOrChapterAr}` : '';
    return `حديث قدسي — ${hadith.titleAr}\n\n${hadith.textAr}\n\nالراوي: ${hadith.narratorAr}\nالمصدر: ${hadith.collectionNameAr}${numPart}${chapPart}\nالحكم: ${hadith.gradeAr} (${hadith.gradeSourceAr})\n\nتطبيق ثبات`;
  };

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(buildShareText()).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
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
    handleCopy();
  };

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      variant="sheet"
      maxWidthClass="max-w-2xl"
      dir={isAr ? 'rtl' : 'ltr'}
      title={
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-5 h-5 text-[var(--primary)] shrink-0" />
          <span className="font-tajawal font-bold text-sm sm:text-base text-[var(--text)] truncate">
            {isAr ? `حديث قدسي · ${hadith.titleAr}` : `Hadith Qudsi · ${hadith.titleEn}`}
          </span>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-2 w-full pt-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={onNavigatePrev}
              aria-label={isAr ? 'الحديث السابق' : 'Previous Hadith'}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-muted)] disabled:opacity-30 disabled:pointer-events-none text-xs font-bold font-tajawal text-[var(--text)] transition-all flex items-center gap-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span>{isAr ? 'السابق' : 'Prev'}</span>
            </button>

            <button
              type="button"
              disabled={!hasNext}
              onClick={onNavigateNext}
              aria-label={isAr ? 'الحديث التالي' : 'Next Hadith'}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-muted)] disabled:opacity-30 disabled:pointer-events-none text-xs font-bold font-tajawal text-[var(--text)] transition-all flex items-center gap-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <span>{isAr ? 'التالي' : 'Next'}</span>
              {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-bold text-xs font-tajawal hover:bg-[var(--primary-hover)] active:scale-95 shadow-md transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      }
      bodyClassName="p-4 sm:p-6 space-y-5 text-start select-none"
    >
      {/* Top Action Toolbar: Font Size, Copy, Share, Bookmark, Favorite */}
      <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
        <div className="flex items-center gap-1 text-xs text-[var(--text-muted)] font-tajawal">
          <span className="hidden sm:inline px-1">{isAr ? 'حجم الخط:' : 'Font:'}</span>
          <button
            type="button"
            onClick={() => onChangeFontSize(fontSize - 2)}
            disabled={fontSize <= minFontSize}
            aria-label={isAr ? 'تصغير الخط' : 'Decrease font size'}
            className="w-10 h-10 rounded-lg hover:bg-[var(--surface)] disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs w-6 text-center">{fontSize}</span>
          <button
            type="button"
            onClick={() => onChangeFontSize(fontSize + 2)}
            disabled={fontSize >= maxFontSize}
            aria-label={isAr ? 'تكبير الخط' : 'Increase font size'}
            className="w-10 h-10 rounded-lg hover:bg-[var(--surface)] disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={isAr ? 'نسخ الحديث' : 'Copy Hadith'}
            className="w-10 h-10 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--primary)] flex items-center justify-center transition-all cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label={isAr ? 'مشاركة الحديث' : 'Share Hadith'}
            className="w-10 h-10 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--primary)] flex items-center justify-center transition-all cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleBookmark(hadith.id)}
            aria-label={isBookmarked ? (isAr ? 'إزالة العلامة' : 'Remove bookmark') : (isAr ? 'حفظ علامة' : 'Bookmark')}
            className={`w-10 h-10 rounded-xl border transition-all flex items-center justify-center cursor-pointer ${
              isBookmarked
                ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] text-[var(--primary)]'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(hadith.id)}
            aria-label={isFavorite ? (isAr ? 'إزالة من المفضلة' : 'Remove from favorites') : (isAr ? 'إضافة إلى المفضلة' : 'Add to favorites')}
            className={`w-10 h-10 rounded-xl border transition-all flex items-center justify-center cursor-pointer ${
              isFavorite
                ? 'bg-[var(--danger-soft)] border-[var(--danger)]/30 text-[var(--danger)]'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Narrator, Collection & Reference Attribution */}
      <div className="space-y-1.5 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)] font-tajawal">
          <span className="font-bold text-[var(--primary)]">
            {isAr ? 'الراوي:' : 'Narrator:'}
          </span>
          <span className="font-semibold text-[var(--text)]">
            {isAr ? hadith.narratorAr : hadith.narratorEn}
          </span>
          <span aria-hidden="true">·</span>
          <span>{isAr ? hadith.collectionNameAr : hadith.collectionNameEn}</span>
          {hadith.hadithNumber && (
            <>
              <span aria-hidden="true">·</span>
              <span>{hadith.hadithNumber}</span>
            </>
          )}
        </div>

        {hadith.bookOrChapterAr && (
          <p className="text-[11px] text-[var(--text-muted)] font-tajawal">
            <span className="font-semibold text-[var(--primary)]">
              {isAr ? 'الكتاب والباب: ' : 'Book & Chapter: '}
            </span>
            {isAr ? hadith.bookOrChapterAr : hadith.bookOrChapterEn || hadith.bookOrChapterAr}
          </p>
        )}
      </div>

      {/* Full Hadith Text */}
      <div className="bg-[var(--surface-muted)] border border-[var(--border)] rounded-2xl p-5 sm:p-6">
        <p
          style={{ fontSize: `${fontSize}px`, lineHeight: '2' }}
          dir="rtl"
          className="font-quran text-[var(--text)] text-right"
        >
          {hadith.textAr}
        </p>

        {hadith.textEn && (
          <p
            dir="ltr"
            className="text-xs sm:text-sm text-[var(--text-muted)] font-sans mt-4 pt-3 border-t border-[var(--border)] leading-relaxed text-left"
          >
            {hadith.textEn}
          </p>
        )}
      </div>

      {/* Authenticity Grade */}
      <div className="p-3.5 rounded-xl bg-[var(--success-soft)] border border-[var(--border)] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-tajawal">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[var(--success-soft-text)] shrink-0" />
          <span className="font-bold text-[var(--success-soft-text)]">
            {isAr ? `درجة الحديث: ${hadith.gradeAr}` : `Grade: ${hadith.gradeEn}`}
          </span>
        </div>
        <span className="text-[11px] text-[var(--text-muted)]">
          {hadith.gradeSourceAr}
        </span>
      </div>

      {/* Scholarly Note (when applicable) */}
      {hadith.scholarlyNoteAr && (
        <div className="p-3.5 rounded-2xl bg-[var(--accent-soft)] border border-[var(--border)] text-xs space-y-1 font-tajawal">
          <div className="flex items-center gap-2 font-bold text-[var(--accent-soft-text)]">
            <Info className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'بيان علمي مهم:' : 'Scholarly Clarification:'}</span>
          </div>
          <p className="text-[var(--text)] leading-relaxed">
            {hadith.scholarlyNoteAr}
          </p>
        </div>
      )}

      {/* المعنى الميسّر */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--primary)] font-tajawal">
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>{isAr ? 'المعنى الميسّر:' : 'Simplified Meaning:'}</span>
        </div>
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed text-[var(--text)] font-tajawal">
          {isAr ? hadith.meaningAr : hadith.meaningEn || hadith.meaningAr}
        </div>
      </div>

      {/* ماذا نتعلم من هذا الحديث؟ */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--primary)] font-tajawal">
          <Sparkles className="w-4 h-4 text-[var(--accent-fg)] shrink-0" />
          <span>{isAr ? 'ماذا نتعلم من هذا الحديث؟' : 'What We Learn From This Hadith:'}</span>
        </div>
        <ul className="space-y-2 bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 text-xs sm:text-sm text-[var(--text)] font-tajawal">
          {(isAr ? hadith.lessonsAr : hadith.lessonsEn || hadith.lessonsAr).map((lesson, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] mt-2 shrink-0" />
              <span className="leading-relaxed">{lesson}</span>
            </li>
          ))}
        </ul>
      </div>
    </ModalShell>
  );
};

export default HadithQudsiDetailModal;
