import React, { useState } from 'react';
import {
  Heart,
  Share2,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Sparkles,
  Info,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react';
import { HadithItem } from '../../types';
import { ModalShell } from '../ui/ModalShell';

interface HadithDetailModalProps {
  hadith: HadithItem | null;
  isOpen: boolean;
  onClose: () => void;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onNavigatePrev?: () => void;
  onNavigateNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  isAr?: boolean;
}

export const HadithDetailModal: React.FC<HadithDetailModalProps> = ({
  hadith,
  isOpen,
  onClose,
  isFavorite,
  onToggleFavorite,
  onNavigatePrev,
  onNavigateNext,
  hasPrev = false,
  hasNext = false,
  isAr = true,
}) => {
  const [copied, setCopied] = useState(false);
  const [fontSize, setFontSize] = useState<number>(20); // 16 to 28px

  if (!hadith) return null;

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      const shareText = `قال رسول الله ﷺ:\n«${hadith.textAr}»\n\nالراوي: ${hadith.narratorAr}\nالمصدر: ${hadith.bookNameAr}${hadith.chapterAr ? ` - ${hadith.chapterAr}` : ''} (رقم ${hadith.hadithNumber})\nالحكم: ${hadith.gradeAr}${hadith.gradeSourceAr ? ` (${hadith.gradeSourceAr})` : ''}\n\nتطبيق ثبات`;
      navigator.clipboard.writeText(shareText).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    const shareText = `قال رسول الله ﷺ:\n«${hadith.textAr}»\n\nالراوي: ${hadith.narratorAr}\nالمصدر: ${hadith.bookNameAr} (حديث ${hadith.hadithNumber})\nالحكم: ${hadith.gradeAr}\n\nعبر تطبيق ثبات`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: hadith.bookNameAr,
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
        <div className="flex items-center gap-2 text-right">
          <BookOpen className="w-5 h-5 text-[var(--primary)] shrink-0" />
          <span className="font-tajawal font-bold text-sm sm:text-base text-[var(--text)] truncate">
            {isAr ? hadith.bookNameAr : hadith.bookNameEn} · #{hadith.hadithNumber}
          </span>
        </div>
      }
      footer={
        <div className="flex items-center justify-between gap-2 w-full pt-1">
          {/* Navigation Between Hadiths */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={onNavigatePrev}
              aria-label={isAr ? 'الحديث السابق' : 'Previous Hadith'}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-2)] disabled:opacity-30 disabled:pointer-events-none text-xs font-bold font-tajawal text-[var(--text)] transition-all flex items-center gap-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span>{isAr ? 'السابق' : 'Prev'}</span>
            </button>

            <button
              type="button"
              disabled={!hasNext}
              onClick={onNavigateNext}
              aria-label={isAr ? 'الحديث التالي' : 'Next Hadith'}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-2)] disabled:opacity-30 disabled:pointer-events-none text-xs font-bold font-tajawal text-[var(--text)] transition-all flex items-center gap-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <span>{isAr ? 'التالي' : 'Next'}</span>
              {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          {/* Close Action */}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-bold text-xs font-tajawal hover:bg-[var(--primary-hover)] active:scale-95 shadow-md transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      }
      bodyClassName="p-4 sm:p-6 space-y-5 text-right select-none"
    >
      {/* Top Action Toolbar (Font Size, Copy, Share, Favorite) */}
      <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
        {/* Font size adjustments */}
        <div className="flex items-center gap-1 text-xs text-[var(--text-muted)] font-tajawal">
          <span className="hidden sm:inline pl-1">{isAr ? 'حجم الخط:' : 'Font:'}</span>
          <button
            type="button"
            onClick={() => setFontSize((s) => Math.max(16, s - 2))}
            aria-label={isAr ? 'تصغير الخط' : 'Decrease font size'}
            className="w-9 h-9 rounded-lg hover:bg-[var(--surface)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs w-6 text-center text-[var(--text)]">{fontSize}</span>
          <button
            type="button"
            onClick={() => setFontSize((s) => Math.min(28, s + 2))}
            aria-label={isAr ? 'تكبير الخط' : 'Increase font size'}
            className="w-9 h-9 rounded-lg hover:bg-[var(--surface)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            title={isAr ? 'نسخ الحديث' : 'Copy Hadith'}
            aria-label={isAr ? 'نسخ الحديث' : 'Copy Hadith'}
            className="w-10 h-10 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--primary)] flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[var(--success)]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleShare}
            title={isAr ? 'مشاركة الحديث' : 'Share Hadith'}
            aria-label={isAr ? 'مشاركة الحديث' : 'Share Hadith'}
            className="w-10 h-10 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--primary)] flex items-center justify-center transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <Share2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(hadith.id)}
            title={isFavorite ? (isAr ? 'إزالة من المفضلة' : 'Remove from favorites') : (isAr ? 'إضافة إلى المفضلة' : 'Add to favorites')}
            aria-label={isFavorite ? (isAr ? 'إزالة من المفضلة' : 'Remove from favorites') : (isAr ? 'إضافة إلى المفضلة' : 'Add to favorites')}
            className={`w-10 h-10 rounded-xl border transition-all flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
              isFavorite
                ? 'bg-[var(--danger-soft)] border-[var(--danger)]/30 text-[var(--danger)]'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Hadith Sanad / Narrator & Attribution */}
      <div className="space-y-1 pb-2 border-b border-[var(--border)]">
        <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)] font-tajawal">
          <span className="font-bold text-[var(--primary)]">
            {isAr ? 'الراوي:' : 'Narrator:'}
          </span>
          <span className="text-[var(--text)] font-semibold">
            {isAr ? hadith.narratorAr : hadith.narratorEn}
          </span>
          <span aria-hidden="true">·</span>
          <span>{isAr ? hadith.bookNameAr : hadith.bookNameEn}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">#{hadith.hadithNumber}</span>
        </div>

        {hadith.chapterAr && (
          <p className="text-[11px] text-[var(--text-muted)] font-tajawal">
            <span className="font-medium text-[var(--primary)]">
              {isAr ? 'الباب: ' : 'Chapter: '}
            </span>
            {isAr ? hadith.chapterAr : hadith.chapterEn || hadith.chapterAr}
          </p>
        )}
      </div>

      {/* Full Hadith Matn (Prophetic Text) */}
      <div className="bg-[var(--surface-muted)] border border-[var(--border)] rounded-2xl p-5 sm:p-6 shadow-inner text-right">
        <p
          style={{ fontSize: `${fontSize}px`, lineHeight: '1.9' }}
          className="font-quran font-normal text-[var(--text)] tracking-normal"
        >
          «{hadith.textAr}»
        </p>

        {hadith.textEn && (
          <p className="text-xs text-[var(--text-muted)] font-sans mt-4 pt-3 border-t border-[var(--border)] leading-relaxed text-left" dir="ltr">
            "{hadith.textEn}"
          </p>
        )}
      </div>

      {/* Partial Authentication & Verification Warning Card */}
      {hadith.verification?.partial && (
        <div className="p-4 rounded-2xl bg-[var(--warning-soft)] border border-[var(--border)] text-xs space-y-2.5 font-tajawal text-right">
          <div className="flex items-center gap-2 text-[var(--warning-soft-text)] font-bold">
            <Info className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تنبيه الأمانة والتحقيق الحديثي:' : 'Scholarly Verification Notice:'}</span>
          </div>
          <p className="text-[var(--text)] leading-relaxed">
            {isAr
              ? hadith.verification.partial.partialNoteAr
              : hadith.verification.partial.partialNoteEn}
          </p>
          <div className="pt-2 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--success)]/30">
              <span className="font-bold text-[var(--success-soft-text)] block mb-1">
                ✓ {isAr ? 'الشطر الصحيح المعتمد المعروض:' : 'Authentic portion displayed:'}
              </span>
              <p className="font-quran text-xs text-[var(--text)] leading-normal">
                «{hadith.verification.partial.authenticPortionAr}»
              </p>
              <span className="text-[10px] text-[var(--text-muted)] block mt-1.5">
                {isAr
                  ? `المصدر: ${hadith.verification.primaryGrading.referenceAr} (${hadith.verification.primaryGrading.scholarAr})`
                  : `Source: ${hadith.verification.primaryGrading.referenceEn || hadith.verification.primaryGrading.referenceAr}`}
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--danger)]/30">
              <span className="font-bold text-[var(--danger-soft-text)] block mb-1">
                ✗ {isAr ? 'الشطر المستبعد لضعفه الشديد:' : 'Excluded weak addition:'}
              </span>
              <p className="font-quran text-xs text-[var(--text)] line-through opacity-80 leading-normal">
                «{hadith.verification.partial.weakPortionAr}»
              </p>
              <span className="text-[10px] text-[var(--danger-soft-text)] block mt-1.5">
                {isAr
                  ? `الحكم: ${hadith.verification.partial.weakGradeAr} - ${hadith.verification.partial.weakReferenceAr}`
                  : `Grade: ${hadith.verification.partial.weakGradeEn || hadith.verification.partial.weakGradeAr}`}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Under Review Warning */}
      {hadith.verification?.status === 'under_review' && (
        <div className="p-4 rounded-2xl bg-[var(--warning-soft)] border border-[var(--border)] text-xs space-y-1.5 font-tajawal text-right">
          <div className="flex items-center gap-2 text-[var(--warning-soft-text)] font-bold">
            <Info className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تنبيه: الحديث قيد المراجعة العلمية' : 'Notice: Under Scholarly Review'}</span>
          </div>
          <p className="text-[var(--text)] leading-relaxed">
            {isAr
              ? 'هذا الحديث قيد التحقيق والمراجعة الإسنادية؛ وهو مُستبعد من الاختيار اليومي التلقائي حتى يتم التحقق الكامل من طرقه وشواهده.'
              : 'This narration is undergoing scholarly verification and is excluded from daily selection until chains are verified.'}
          </p>
        </div>
      )}

      {/* Weak Narration Warning */}
      {hadith.verification?.status === 'weak' && (
        <div className="p-4 rounded-2xl bg-[var(--danger-soft)] border border-[var(--border)] text-xs space-y-1.5 font-tajawal text-right">
          <div className="flex items-center gap-2 text-[var(--danger-soft-text)] font-bold">
            <Info className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تنبيه حديثي: إسناد ضعيف' : 'Notice: Weak Chain'}</span>
          </div>
          <p className="text-[var(--text)] leading-relaxed">
            {isAr
              ? 'هذا الحديث ضعيف الإسناد ومحفوظ لأغراض التوثيق والتحقيق العلمي فقط، ومُستبعد من الاختيار اليومي لعدم ثبوته.'
              : 'This narration has a weak chain, preserved for scholarly reference only, and excluded from daily selection.'}
          </p>
        </div>
      )}

      {/* Missing Verification Warning */}
      {!hadith.verification && (
        <div className="p-3.5 rounded-2xl bg-[var(--warning-soft)] border border-[var(--border)] text-xs space-y-1 font-tajawal text-right">
          <div className="flex items-center gap-2 text-[var(--warning-soft-text)] font-bold">
            <Info className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تنبيه: قيد التحقيق التوثيقي' : 'Notice: Pending Verification'}</span>
          </div>
          <p className="text-[var(--text)] leading-relaxed">
            {isAr
              ? 'لم يكتمل التوثيق الرقمي المعياري لهذا الحديث بعد، ويجري تدقيقه حالياً.'
              : 'Standard digital verification metadata is pending review.'}
          </p>
        </div>
      )}

      {/* Authenticity Grade Card */}
      <div className="p-3.5 rounded-xl bg-[var(--success-soft)] border border-[var(--border)] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <CheckCircle2 className="w-4 h-4 text-[var(--success-soft-text)] shrink-0" />
          <span className="font-bold text-[var(--success-soft-text)] font-tajawal">
            {isAr ? 'حكم الحديث:' : 'Grade:'} {isAr ? hadith.gradeAr : hadith.gradeEn || hadith.gradeAr}
          </span>
          {hadith.verification?.status === 'partial' && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--warning-soft)] text-[var(--warning-soft-text)] border border-[var(--border)]">
              {isAr ? 'شطر معتمد' : 'Verified portion'}
            </span>
          )}
        </div>
        {hadith.gradeSourceAr && (
          <span className="text-[11px] text-[var(--text-muted)] font-tajawal">
            {hadith.gradeSourceAr}
          </span>
        )}
      </div>

      {/* Explanation / Commentary Section */}
      {hadith.explanationAr && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--primary)] font-tajawal">
            <Info className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'الشرح والبيان المعتمد:' : 'Scholarly Commentary:'}</span>
          </div>
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 text-xs leading-relaxed text-[var(--text-muted)] font-tajawal">
            {hadith.explanationAr}
          </div>
        </div>
      )}

      {/* Practical Lessons & Benefits */}
      {hadith.benefitsAr && hadith.benefitsAr.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--primary)] font-tajawal">
            <Sparkles className="w-4 h-4 text-[var(--accent-fg)] shrink-0" />
            <span>{isAr ? 'الفوائد والدروس المستفادة:' : 'Lessons & Benefits:'}</span>
          </div>
          <ul className="space-y-2 bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 text-xs text-[var(--text-muted)] font-tajawal">
            {hadith.benefitsAr.map((benefit, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] mt-1.5 shrink-0" />
                <span className="leading-relaxed">{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ModalShell>
  );
};

export default HadithDetailModal;
