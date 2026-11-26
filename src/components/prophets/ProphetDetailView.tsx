import React, { useState, useMemo } from 'react';
import { ArrowLeft, ArrowRight, Info, ChevronDown } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  groupProphetVersesBySurah,
  type ResolvedProphet,
} from '../../lib/prophetsIndex';
import { getProphetStoryBook } from '../../data/prophets/stories';
import { ProphetBookReader } from './ProphetBookReader';
import { ProphetVerseCard } from './ProphetVerseCard';

interface ProphetDetailViewProps {
  prophet: ResolvedProphet;
  onBack: () => void;
  onOpenPageInMushaf: (page: number) => void;
}

const PAGE_BATCH_SIZE = 20;

export const ProphetDetailView: React.FC<ProphetDetailViewProps> = ({
  prophet,
  onBack,
  onOpenPageInMushaf,
}) => {
  const { lang, isRTL, t } = useApp();
  const isAr = lang === 'ar';

  const storyBook = useMemo(() => getProphetStoryBook(prophet.id), [prophet.id]);
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_BATCH_SIZE);

  // Primary Storybook Reading Experience for all 25 Prophets
  if (storyBook) {
    return (
      <ProphetBookReader
        book={storyBook}
        prophet={prophet}
        onBack={onBack}
        onOpenPageInMushaf={onOpenPageInMushaf}
      />
    );
  }

  // Fallback verse index only if a prophet story book is not found
  const visibleVerses = prophet.shownVerses.slice(0, visibleLimit);
  const groupedSurahs = groupProphetVersesBySurah(visibleVerses);
  const remainingCount = Math.max(0, prophet.shownVerses.length - visibleLimit);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-5 min-w-0">
      <div>
        <button
          type="button"
          onClick={onBack}
          aria-label={isAr ? 'العودة إلى قائمة الأنبياء' : 'Back to prophets list'}
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text)] font-tajawal inline-flex items-center gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          {isRTL ? <ArrowRight className="w-4 h-4 shrink-0" /> : <ArrowLeft className="w-4 h-4 shrink-0" />}
          <span>{isAr ? 'كل الأنبياء' : 'All Prophets'}</span>
        </button>
      </div>

      <section className="bg-[var(--surface)] rounded-3xl p-4 sm:p-5 border border-[var(--border)] space-y-3">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-black text-[var(--text)] font-tajawal">
            {isAr ? prophet.nameAr : prophet.nameEn}
          </h2>
          <p className="text-xs sm:text-sm font-bold text-[var(--primary)] font-tajawal">
            {isAr
              ? `مواضع ورود الاسم في القرآن الكريم (${prophet.shownVerses.length} آية)`
              : `Occurrences of this name in the Noble Quran (${prophet.shownVerses.length} verses)`}
          </p>
        </div>

        <div className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] p-3 flex items-start gap-2.5 text-xs leading-relaxed text-[var(--text-muted)] font-tajawal">
          <Info className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p>{t('prophetsScopeNotice')}</p>
            {prophet.hasUnreviewed && (
              <p className="font-bold text-[var(--accent-soft-text)]">
                {t('prophetsMayExistNote')}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="space-y-5">
        {groupedSurahs.map((group) => (
          <div key={group.surahNumber} className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm sm:text-base font-bold text-[var(--primary)] font-tajawal">
                {isAr ? group.surahNameAr : `${group.surahNameEn} (${group.surahNameAr})`}
              </h3>
              <span className="text-xs text-[var(--text-muted)] font-tajawal">
                {isAr ? `${group.verses.length} مواضع` : `${group.verses.length} refs`}
              </span>
            </div>

            <div className="space-y-3">
              {group.verses.map((v) => (
                <ProphetVerseCard
                  key={v.key}
                  verse={v}
                  surahNameAr={group.surahNameAr}
                  surahNameEn={group.surahNameEn}
                  onOpenInMushaf={onOpenPageInMushaf}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {remainingCount > 0 && (
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleLimit((prev) => prev + PAGE_BATCH_SIZE)}
            aria-label={t('showMore')}
            className="min-h-[44px] px-6 py-2.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border-strong)] text-sm font-bold text-[var(--primary)] font-tajawal inline-flex items-center gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <span>
              {t('showMore')} ({remainingCount})
            </span>
            <ChevronDown className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}
    </div>
  );
};
