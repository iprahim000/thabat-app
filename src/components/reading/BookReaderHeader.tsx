import React from 'react';
import { Bookmark, List, ZoomIn, ZoomOut, AlignJustify } from 'lucide-react';
import type { LibraryLineHeight } from '../../types';

interface BookReaderHeaderProps {
  title: string;
  subtitle?: string;
  progressCurrent?: number;
  progressTotal?: number;
  progressPercent?: number;
  fontSize: number;
  minFontSize: number;
  maxFontSize: number;
  onChangeFontSize: (nextSize: number) => void;
  lineHeight: LibraryLineHeight;
  onToggleLineHeight: () => void;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
  onOpenIndex?: () => void;
  indexLabel?: string;
  isAr: boolean;
}

export const BookReaderHeader: React.FC<BookReaderHeaderProps> = ({
  title,
  subtitle,
  progressCurrent,
  progressTotal,
  progressPercent,
  fontSize,
  minFontSize,
  maxFontSize,
  onChangeFontSize,
  lineHeight,
  onToggleLineHeight,
  isBookmarked = false,
  onToggleBookmark,
  onOpenIndex,
  indexLabel,
  isAr,
}) => {
  const safePercent =
    typeof progressPercent === 'number'
      ? Math.max(0, Math.min(100, Math.round(progressPercent)))
      : progressTotal && progressTotal > 0 && typeof progressCurrent === 'number'
      ? Math.max(0, Math.min(100, Math.round((progressCurrent / progressTotal) * 100)))
      : undefined;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          {subtitle && (
            <p className="text-xs font-bold text-[var(--primary)] font-tajawal">
              {subtitle}
            </p>
          )}
          <h2 className="text-lg sm:text-xl font-black text-[var(--text)] font-tajawal leading-snug">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onToggleBookmark && (
            <button
              type="button"
              onClick={onToggleBookmark}
              aria-pressed={isBookmarked}
              aria-label={isAr ? 'حفظ علامة مرجعية' : 'Toggle bookmark'}
              className={`min-h-[44px] min-w-[44px] px-3 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold font-tajawal transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                isBookmarked
                  ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] text-[var(--primary)]'
                  : 'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline whitespace-nowrap">
                {isBookmarked ? (isAr ? 'محفوظ' : 'Saved') : (isAr ? 'علامة' : 'Save')}
              </span>
            </button>
          )}

          {onOpenIndex && (
            <button
              type="button"
              onClick={onOpenIndex}
              className="min-h-[44px] px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text)] text-xs font-bold font-tajawal flex items-center justify-center gap-1.5 hover:border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <List className="w-4 h-4 text-[var(--primary)]" />
              <span>{indexLabel || (isAr ? 'الفهرس' : 'Index')}</span>
            </button>
          )}
        </div>
      </div>

      {safePercent !== undefined && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] font-tajawal">
            <span>
              {typeof progressCurrent === 'number' && typeof progressTotal === 'number'
                ? isAr
                  ? `التقدم: ${progressCurrent} من ${progressTotal}`
                  : `Progress: ${progressCurrent} of ${progressTotal}`
                : isAr
                ? 'نسبة القراءة'
                : 'Reading Progress'}
            </span>
            <span className="font-mono tabular-nums font-bold text-[var(--primary)]">
              {safePercent}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
            <div
              style={{ width: `${safePercent}%` }}
              className="h-full bg-[var(--primary)] rounded-full transition-all duration-300"
            />
          </div>
        </div>
      )}

      {/* Typography Controls: Font Size & Line Spacing */}
      <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-[var(--text-muted)] font-tajawal">
            {isAr ? 'حجم الخط:' : 'Text size:'}
          </span>
          <button
            type="button"
            onClick={() => onChangeFontSize(fontSize - 2)}
            disabled={fontSize <= minFontSize}
            aria-label={isAr ? 'تصغير الخط' : 'Decrease font size'}
            className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] flex items-center justify-center text-[var(--text)] disabled:opacity-40 cursor-pointer transition-opacity"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="min-w-[42px] text-center text-xs font-mono tabular-nums font-bold text-[var(--text)]">
            {fontSize}px
          </span>
          <button
            type="button"
            onClick={() => onChangeFontSize(fontSize + 2)}
            disabled={fontSize >= maxFontSize}
            aria-label={isAr ? 'تكبير الخط' : 'Increase font size'}
            className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] flex items-center justify-center text-[var(--text)] disabled:opacity-40 cursor-pointer transition-opacity"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleLineHeight}
          className="min-h-[40px] px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-xs font-bold text-[var(--text)] font-tajawal flex items-center gap-1.5 hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
        >
          <AlignJustify className="w-3.5 h-3.5 text-[var(--primary)]" />
          <span>
            {isAr
              ? `تباعد الأسطر: ${lineHeight === 'relaxed' ? 'واسع' : 'مريح'}`
              : `Spacing: ${lineHeight === 'relaxed' ? 'Wide' : 'Comfort'}`}
          </span>
        </button>
      </div>
    </div>
  );
};
