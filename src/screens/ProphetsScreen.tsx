import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Search, X, ScrollText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  loadProphetsIndex,
  filterProphetsByQuery,
  type ResolvedProphet,
} from '../lib/prophetsIndex';
import { ProphetCard } from '../components/prophets/ProphetCard';
import { ProphetDetailView } from '../components/prophets/ProphetDetailView';

export const ProphetsScreen: React.FC = () => {
  const { lang, isRTL, t, navigateTo, registerScreenBackHandler } = useApp();
  const isAr = lang === 'ar';

  const [prophets, setProphets] = useState<ResolvedProphet[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedProphetId, setSelectedProphetId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadProphetsIndex()
      .then((list) => {
        if (active) {
          setProphets(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Register internal back step when viewing a prophet detail page
  useEffect(() => {
    if (selectedProphetId) {
      registerScreenBackHandler(() => {
        setSelectedProphetId(null);
        if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return true;
      });
    } else {
      registerScreenBackHandler(null);
    }

    return () => {
      registerScreenBackHandler(null);
    };
  }, [selectedProphetId, registerScreenBackHandler]);

  const selectedProphet = useMemo(
    () => prophets.find((p) => p.id === selectedProphetId) || null,
    [prophets, selectedProphetId]
  );

  const filteredProphets = useMemo(
    () => filterProphetsByQuery(prophets, searchQuery),
    [prophets, searchQuery]
  );

  const handleOpenPageInMushaf = useCallback(
    (page: number) => {
      try {
        localStorage.setItem('thabat_last_quran_page', String(page));
      } catch {
        // ignore storage restrictions
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('thabat_navigate_page', { detail: page }));
      }
      navigateTo('quran');
    },
    [navigateTo]
  );

  const handleSelectProphet = (id: string) => {
    setSelectedProphetId(id);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (selectedProphet) {
    return (
      <div className="space-y-6 pb-8 max-w-3xl mx-auto min-w-0">
        <ProphetDetailView
          prophet={selectedProphet}
          onBack={() => setSelectedProphetId(null)}
          onOpenPageInMushaf={handleOpenPageInMushaf}
        />
      </div>
    );
  }

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-5 pb-8 max-w-3xl mx-auto min-w-0">
      {/* Header */}
      <header className="flex items-center gap-3 pt-1">
        <div className="w-11 h-11 rounded-2xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border)] flex items-center justify-center shrink-0">
          <ScrollText className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black text-[var(--text)] font-tajawal leading-tight">
            {t('prophetsStories')}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal mt-0.5">
            {t('prophetsCardSubtitle')}
          </p>
        </div>
      </header>

      {/* Search bar (tashkeel-insensitive) */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('prophetsSearchPlaceholder')}
          aria-label={t('prophetsSearchPlaceholder')}
          className="w-full min-h-[46px] rtl:pr-10 rtl:pl-11 ltr:pl-10 ltr:pr-11 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-xs sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] font-tajawal focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        />
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute rtl:right-3.5 ltr:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label={isAr ? 'مسح البحث' : 'Clear search'}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] absolute rtl:left-1 ltr:right-1 top-1/2 -translate-y-1/2 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Prophets Grid */}
      {loading ? (
        <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-[72px] rounded-2xl bg-[var(--surface)] border border-[var(--border)] animate-pulse"
            />
          ))}
        </div>
      ) : filteredProphets.length === 0 ? (
        <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border)] p-8 text-center text-xs sm:text-sm text-[var(--text-muted)] font-tajawal">
          {isAr ? 'لا توجد نتائج مطابقة للبحث' : 'No matching prophets found'}
        </div>
      ) : (
        <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-3">
          {filteredProphets.map((prophet, idx) => {
            const isOddLast =
              filteredProphets.length % 2 === 1 && idx === filteredProphets.length - 1;
            return (
              <div key={prophet.id} className={isOddLast ? 'min-[340px]:col-span-2' : ''}>
                <ProphetCard
                  prophet={prophet}
                  isAr={isAr}
                  onSelect={handleSelectProphet}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
