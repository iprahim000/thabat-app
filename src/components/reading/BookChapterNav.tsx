import React from 'react';
import { ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';

interface BookChapterNavProps {
  hasPrev: boolean;
  hasNext: boolean;
  prevLabel?: string;
  nextLabel?: string;
  onPrev: () => void;
  onNext: () => void;
  isCompleted?: boolean;
  onToggleComplete?: () => void;
  completeLabelAr?: string;
  completeLabelEn?: string;
  isAr: boolean;
  isRTL: boolean;
}

export const BookChapterNav: React.FC<BookChapterNavProps> = ({
  hasPrev,
  hasNext,
  prevLabel,
  nextLabel,
  onPrev,
  onNext,
  isCompleted,
  onToggleComplete,
  completeLabelAr = 'تمت قراءة هذا الفصل',
  completeLabelEn = 'Completed chapter',
  isAr,
  isRTL,
}) => {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
      {onToggleComplete && (
        <button
          type="button"
          onClick={onToggleComplete}
          aria-pressed={Boolean(isCompleted)}
          className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold font-tajawal flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            isCompleted
              ? 'bg-[var(--success-soft)] border-[var(--primary)] text-[var(--success-soft-text)]'
              : 'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {isCompleted
              ? isAr
                ? completeLabelAr
                : completeLabelEn
              : isAr
              ? 'تحديد كمقروء'
              : 'Mark as read'}
          </span>
        </button>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onPrev}
          disabled={!hasPrev}
          className="min-h-[46px] px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text)] text-xs sm:text-sm font-bold font-tajawal flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:border-[var(--border-strong)] transition-colors"
        >
          {isRTL ? <ChevronRight className="w-4 h-4 shrink-0" /> : <ChevronLeft className="w-4 h-4 shrink-0" />}
          <span className="truncate">{prevLabel || (isAr ? 'السابق' : 'Previous')}</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!hasNext}
          className="min-h-[46px] px-3 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs sm:text-sm font-bold font-tajawal flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
        >
          <span className="truncate">{nextLabel || (isAr ? 'التالي' : 'Next')}</span>
          {isRTL ? <ChevronLeft className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
        </button>
      </div>
    </div>
  );
};
