import React from 'react';
import { BookOpen } from 'lucide-react';
import type { ProphetStoryBook } from '../../data/prophets/stories';

interface ProphetBookCoverProps {
  book: ProphetStoryBook;
  chaptersCount: number;
  pagesCount: number;
  savedPageIndex: number;
  onResumeSaved?: () => void;
}

export const ProphetBookCover: React.FC<ProphetBookCoverProps> = ({
  book,
  chaptersCount,
  pagesCount,
  savedPageIndex,
  onResumeSaved,
}) => {
  const chaptersLabel = chaptersCount === 1 ? 'فصل واحد' : `${chaptersCount} فصول`;
  const pagesLabel = pagesCount === 1 ? 'صفحة واحدة' : `${pagesCount} صفحات`;

  return (
    <section
      dir="rtl"
      lang="ar"
      className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4"
    >
      {/* Subtle Islamic geometric corner ornament using theme CSS tokens */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute -top-4 -left-4 w-28 h-28 text-[var(--accent-fg)] opacity-15"
      >
        <g fill="none" stroke="currentColor" strokeWidth="1.5">
          <polygon points="60,8 76,44 112,60 76,76 60,112 44,76 8,60 44,44" />
          <polygon points="60,20 71,49 100,60 71,71 60,100 49,71 20,60 49,49" />
          <circle cx="60" cy="60" r="14" />
        </g>
      </svg>

      {/* Book Header */}
      <div className="relative space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--primary)] font-tajawal">
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>سلسلة قصص الأنبياء</span>
          <span aria-hidden="true" className="opacity-50">·</span>
          <span className="tabular-nums text-[var(--text-muted)] font-medium">
            {chaptersLabel} · {pagesLabel}
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-black text-[var(--text)] font-tajawal leading-snug">
          {book.bookTitleAr}
        </h1>

        <p className="text-xs sm:text-sm font-bold text-[var(--accent-fg)] font-tajawal leading-relaxed">
          {book.subtitleAr}
        </p>
      </div>

      {/* Story Introduction */}
      <p className="relative text-sm leading-[1.9] text-[var(--text)] font-tajawal bg-[var(--surface-muted)] rounded-2xl p-4 border border-[var(--border)]">
        {book.introductionAr}
      </p>

      {/* Authenticity Note & Resume Trigger */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[11px] sm:text-xs leading-relaxed text-[var(--text-muted)] font-tajawal flex-1 min-w-[200px]">
          {book.authenticityNoteAr}
        </p>

        {savedPageIndex > 0 && onResumeSaved && (
          <button
            type="button"
            onClick={onResumeSaved}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold font-tajawal inline-flex items-center gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">متابعة القراءة (صفحة {savedPageIndex + 1})</span>
          </button>
        )}
      </div>
    </section>
  );
};
