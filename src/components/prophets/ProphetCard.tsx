import React from 'react';
import { ChevronLeft, ChevronRight, ScrollText } from 'lucide-react';
import type { ResolvedProphet } from '../../lib/prophetsIndex';

interface ProphetCardProps {
  prophet: ResolvedProphet;
  isAr: boolean;
  onSelect: (id: string) => void;
}

export const ProphetCard: React.FC<ProphetCardProps> = ({ prophet, isAr, onSelect }) => {
  const count = prophet.shownVerses.length;
  const label = isAr ? prophet.nameAr : prophet.nameEn;
  const hasStatusPill = count === 0 || prophet.hasUnreviewed;

  const countText =
    count > 0
      ? isAr
        ? `${count} آية`
        : `${count} ${count === 1 ? 'verse' : 'verses'}`
      : null;

  const statusText = isAr ? 'قيد المراجعة' : 'Under review';

  return (
    <button
      type="button"
      onClick={() => onSelect(prophet.id)}
      aria-label={label}
      className="bg-[var(--surface)] min-h-[72px] h-full w-full p-3.5 rounded-2xl flex flex-col items-start justify-between gap-2 border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] min-w-0"
    >
      <div className="w-full flex items-center justify-between gap-2">
        <div className="w-9 h-9 min-[340px]:w-10 min-[340px]:h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <ScrollText className="w-4 h-4 min-[340px]:w-5 min-[340px]:h-5" />
        </div>
        <span className="text-[var(--text-muted)] group-hover:text-[var(--primary)] transition-colors shrink-0">
          {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </span>
      </div>

      <div className="w-full min-w-0 text-start space-y-1">
        <span
          lang={isAr ? 'ar' : 'en'}
          className="block w-full min-w-0 text-sm min-[340px]:text-base font-bold text-[var(--text)] font-tajawal leading-snug break-normal [overflow-wrap:normal] [word-break:normal] [hyphens:none]"
        >
          {label}
        </span>

        {countText && (
          <span className="block w-full min-w-0 text-xs text-[var(--text-muted)] font-tajawal">
            {countText}
          </span>
        )}

        {hasStatusPill && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--accent-soft)] text-[var(--accent-soft-text)] font-tajawal whitespace-nowrap">
            {statusText}
          </span>
        )}
      </div>
    </button>
  );
};
