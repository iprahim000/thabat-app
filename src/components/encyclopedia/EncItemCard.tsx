import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  CircleDot,
  Copy,
  Check,
  Share2,
  Bookmark,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { toArabicNumeral } from '../../lib/quranApi';
import { EncItem } from '../../data/encyclopedia/types';

export interface EncItemCardProps {
  item: EncItem;
  index: number;
  sectionTitle?: string;
  showSectionName?: boolean;
  isActive?: boolean;
  isSaved?: boolean;
  onStartCounting?: (item: EncItem) => void;
  onToggleSave?: (item: EncItem) => void;
  onShare?: (item: EncItem) => void;
  onCopy?: (item: EncItem) => void;
}

export const EncItemCard: React.FC<EncItemCardProps> = ({
  item,
  index,
  sectionTitle,
  showSectionName = true,
  isActive = false,
  isSaved = false,
  onStartCounting,
  onToggleSave,
  onShare,
  onCopy,
}) => {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  const [isSourceExpanded, setIsSourceExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const fullText = `${item.titleAr}\n\n${item.textAr}\n\n${isAr ? 'المصدر: ' : 'Source: '}${item.source}`;
    if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(fullText);
    }
    setCopied(true);
    onCopy?.(item);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleShare = async () => {
    if (onShare) {
      onShare(item);
      return;
    }
    const title = isAr ? item.titleAr : item.titleEn;
    const fullText = `${title}\n\n${item.textAr}\n\n${isAr ? 'المصدر: ' : 'Source: '}${item.source}\n\n— عبر تطبيق ثبات`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: fullText,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    handleCopy();
  };

  const hasRepeat = typeof item.repeat === 'number' && item.repeat > 1;
  const fadlText = item.fadl;

  return (
    <article
      className={`rounded-2xl border bg-[var(--surface)] p-4 flex flex-col gap-3 transition-colors ${
        isActive
          ? 'border-[var(--color-brand-accent)] ring-1 ring-[var(--color-brand-accent)]'
          : 'border-[var(--border)]'
      }`}
    >
      {/* 1) Header Row */}
      <header className="flex items-center gap-2 min-w-0">
        {/* Number badge (28px circle, neutral surface-muted background) */}
        <span className="w-7 h-7 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)] flex items-center justify-center text-xs font-semibold shrink-0 select-none">
          {toArabicNumeral(index + 1)}
        </span>

        {/* Section name (only place it appears; hidden in section view where already known from page header) */}
        {showSectionName && sectionTitle ? (
          <span className="text-xs text-[var(--text-muted)] truncate flex-1 min-w-0">
            {sectionTitle}
          </span>
        ) : (
          <span className="flex-1 min-w-0" />
        )}

        {/* Chips at logical end (consistent 28px/h-7 height and rounded-full) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {item.grade && (
            <span className="h-7 px-2.5 rounded-full text-xs font-medium bg-[var(--success-soft)] text-[var(--success-soft-text)] flex items-center justify-center select-none shrink-0">
              {item.grade}
            </span>
          )}

          {hasRepeat && (
            <span className="h-7 px-2.5 rounded-full text-xs font-medium bg-[var(--accent-soft)] text-[var(--accent-soft-text)] flex items-center gap-1 select-none shrink-0">
              <span>×{toArabicNumeral(item.repeat!)}</span>
              <span className="hidden min-[380px]:inline">
                {isAr ? 'مرات' : 'times'}
              </span>
            </span>
          )}
        </div>
      </header>

      {/* 2) Text Block */}
      <p className="font-amiri text-[19px] min-[400px]:text-xl leading-[2.2] text-start select-text break-words text-[var(--color-surface-text-primary)]">
        {item.textAr}
      </p>

      {/* 3) Source line (collapsed by default, single 44px row) */}
      {item.source && (
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => setIsSourceExpanded((prev) => !prev)}
            aria-expanded={isSourceExpanded}
            aria-controls={`source-${item.id}`}
            className="w-full min-h-[44px] flex items-center gap-2 text-start text-xs text-[var(--text-muted)] hover:text-[var(--color-surface-text-primary)] transition-colors cursor-pointer bg-transparent border-0 p-0"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span className="font-semibold shrink-0">
              {isAr ? 'المصدر:' : 'Source:'}
            </span>
            <span className="line-clamp-1 flex-1 min-w-0 text-start">
              {item.source}
            </span>
            <ChevronDown
              className={`w-4 h-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                isSourceExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isSourceExpanded && (
            <div
              id={`source-${item.id}`}
              className="text-xs text-[var(--text-muted)] leading-relaxed pt-2 border-t border-[var(--border)] mt-2 flex flex-col gap-2 select-text"
            >
              <p className="break-words">
                <span className="font-semibold text-[var(--color-surface-text-primary)] me-1">
                  {isAr ? 'المصدر والتخريج:' : 'Source & Reference:'}
                </span>
                {item.source}
              </p>
              {fadlText && (
                <p className="break-words pt-1.5 border-t border-[var(--border)]/60">
                  <span className="font-semibold text-[var(--color-surface-text-primary)] me-1">
                    {isAr ? 'فضل الذكر وثوابه:' : 'Virtue & Reward:'}
                  </span>
                  {fadlText}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4) Action Row: single clean row, balanced 44px tap targets */}
      <footer className="flex items-center justify-between gap-1.5 pt-2 border-t border-[var(--border)] w-full">
        {/* Logical start: "تسبيح في السبحة" button */}
        <button
          type="button"
          onClick={() => onStartCounting?.(item)}
          className="min-h-[44px] h-11 px-3 sm:px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] hover:bg-[var(--surface)] hover:border-[var(--primary)] text-[var(--color-surface-text-primary)] text-xs font-semibold flex items-center gap-1.5 sm:gap-2 cursor-pointer transition-all active:scale-[0.98] min-w-0 flex-1 sm:flex-initial"
          title={isAr ? 'تسبيح في السبحة' : 'Tasbeeh in Misbaha'}
          aria-label={isAr ? 'تسبيح في السبحة' : 'Tasbeeh in Misbaha'}
        >
          <CircleDot className="w-4 h-4 text-[var(--primary)] shrink-0" />
          <span className="whitespace-nowrap truncate font-tajawal">
            {isAr ? 'تسبيح في السبحة' : 'Tasbeeh in Misbaha'}
          </span>
        </button>

        {/* Logical end: compact 44x44px action buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Bookmark / Save */}
          <button
            type="button"
            onClick={() => onToggleSave?.(item)}
            aria-pressed={isSaved}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center cursor-pointer transition-all active:scale-95 shrink-0 ${
              isSaved
                ? 'border-[var(--color-brand-accent)]/50 bg-[var(--accent-soft)] text-[var(--color-brand-accent)]'
                : 'border-[var(--border)] bg-transparent text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface-muted)]'
            }`}
            title={
              isSaved
                ? isAr
                  ? 'إزالة من المحفوظات'
                  : 'Remove from saved'
                : isAr
                ? 'حفظ في المفضلة'
                : 'Save to favorites'
            }
            aria-label={
              isSaved
                ? isAr
                  ? 'إزالة من المحفوظات'
                  : 'Remove from saved'
                : isAr
                ? 'حفظ في المفضلة'
                : 'Save to favorites'
            }
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>

          {/* Copy */}
          <button
            type="button"
            onClick={handleCopy}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-[var(--border)] bg-transparent text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface-muted)] flex items-center justify-center cursor-pointer transition-all active:scale-95 shrink-0"
            title={isAr ? 'نسخ النص' : 'Copy text'}
            aria-label={isAr ? 'نسخ النص' : 'Copy text'}
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          {/* Share */}
          <button
            type="button"
            onClick={handleShare}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-[var(--border)] bg-transparent text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface-muted)] flex items-center justify-center cursor-pointer transition-all active:scale-95 shrink-0"
            title={isAr ? 'مشاركة' : 'Share'}
            aria-label={isAr ? 'مشاركة' : 'Share'}
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </article>
  );
};

