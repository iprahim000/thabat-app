import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, Search, X, History } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { loadSeerahEvents } from '../data/stories/loader';
import type { SeerahEvent } from '../data/stories/types';
import { getPageForSurahAyah } from '../data/quranMeta';
import { normalizeQuranSearchText } from '../lib/quranNormalize.mjs';

export const SeerahScreen: React.FC = () => {
  const { lang, isRTL, t, navigateTo } = useApp();
  const isAr = lang === 'ar';

  const [events, setEvents] = useState<SeerahEvent[]>([]);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    let active = true;
    loadSeerahEvents()
      .then((res) => {
        if (active) {
          setEvents(res);
          setLoaded(true);
          if (res.length === 0) {
            navigateTo('thabati');
          }
        }
      })
      .catch(() => {
        if (active) {
          setEvents([]);
          setLoaded(true);
          navigateTo('thabati');
        }
      });
    return () => {
      active = false;
    };
  }, [navigateTo]);

  const filteredEvents = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return events;
    const normQ = normalizeQuranSearchText(trimmed).toLowerCase();
    return events.filter((ev) => {
      const titleMatch =
        normalizeQuranSearchText(ev.title).toLowerCase().includes(normQ) ||
        ev.title.toLowerCase().includes(trimmed.toLowerCase());
      const bodyMatch = ev.paragraphs.some((p) =>
        normalizeQuranSearchText(p).toLowerCase().includes(normQ)
      );
      return titleMatch || bodyMatch;
    });
  }, [events, searchQuery]);

  const handleOpenRef = (verseKey: string) => {
    const [sStr, aStr] = verseKey.split(':');
    const sNum = parseInt(sStr, 10);
    const aNum = parseInt(aStr, 10);
    const page = getPageForSurahAyah(sNum, aNum);
    try {
      localStorage.setItem('thabat_last_quran_page', String(page));
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('thabat_navigate_page', { detail: page }));
    }
    navigateTo('quran');
  };

  if (!loaded || events.length === 0) {
    return null;
  }

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-5 pb-8 max-w-3xl mx-auto min-w-0">
      {/* Header */}
      <header className="flex items-center gap-3 pt-1">
        <div className="w-11 h-11 rounded-2xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border)] flex items-center justify-center shrink-0">
          <History className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black text-[var(--text)] font-tajawal leading-tight">
            {t('propheticSeerah')}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal mt-0.5">
            {t('seerahCardSubtitle')}
          </p>
        </div>
      </header>

      {/* Search bar */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={isAr ? 'ابحث في أحداث السيرة النبوية...' : 'Search Seerah events...'}
          aria-label={isAr ? 'ابحث في أحداث السيرة النبوية' : 'Search Seerah events'}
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

      {/* Vertical Timeline */}
      <div className="space-y-4">
        {filteredEvents.map((ev) => (
          <article
            key={ev.id}
            className="rounded-2xl bg-[var(--surface)] p-4 sm:p-5 border border-[var(--border)] space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-bold text-[var(--text)] font-tajawal">
                {ev.title}
              </h2>
              {(ev.hijriDate || ev.gregorianYear) && (
                <span className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-soft-text)] text-xs font-bold font-tajawal">
                  {[ev.hijriDate, ev.gregorianYear].filter(Boolean).join(' • ')}
                </span>
              )}
            </div>

            <div className="space-y-2">
              {ev.paragraphs.map((para, idx) => (
                <p
                  key={idx}
                  className="text-xs sm:text-sm leading-relaxed text-[var(--text)] font-tajawal"
                >
                  {para}
                </p>
              ))}
            </div>

            {ev.quranRefs && ev.quranRefs.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {ev.quranRefs.map((refKey) => (
                  <button
                    key={refKey}
                    type="button"
                    onClick={() => handleOpenRef(refKey)}
                    className="min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--accent-fg)] font-tajawal inline-flex items-center gap-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>{refKey}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="rounded-xl bg-[var(--surface-2)] border border-[var(--border)] p-2.5 text-[11px] text-[var(--text-muted)] font-tajawal">
              <span className="font-bold text-[var(--text)]">
                {isAr ? `المصدر: ${ev.source.title}` : `Source: ${ev.source.title}`}
              </span>
              <span>
                {isAr
                  ? ` — ${ev.source.author} (${ev.source.license})`
                  : ` — ${ev.source.author} (${ev.source.license})`}
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
