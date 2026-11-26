import React, { useState, useEffect } from 'react';
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getBundledVerseDisplayText, type ProphetVerseRef } from '../../lib/prophetsIndex';
import { getTafsirForVerse, type TafsirContent } from '../../lib/offlineStore';

interface ProphetVerseCardProps {
  verse: ProphetVerseRef & { surahNumber: number; ayahNumber: number };
  surahNameAr: string;
  surahNameEn: string;
  onOpenInMushaf: (page: number) => void;
}

export const ProphetVerseCard: React.FC<ProphetVerseCardProps> = ({
  verse,
  surahNameAr,
  surahNameEn,
  onOpenInMushaf,
}) => {
  const { lang, t } = useApp();
  const isAr = lang === 'ar';

  const [verseText, setVerseText] = useState<string>('');
  const [textLoaded, setTextLoaded] = useState<boolean>(false);

  const [tafsirOpen, setTafsirOpen] = useState<boolean>(false);
  const [tafsirLoading, setTafsirLoading] = useState<boolean>(false);
  const [tafsirData, setTafsirData] = useState<TafsirContent | null>(null);
  const [tafsirError, setTafsirError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    getBundledVerseDisplayText(verse.page, verse.key)
      .then((txt) => {
        if (active) {
          setVerseText(txt);
          setTextLoaded(true);
        }
      })
      .catch(() => {
        if (active) setTextLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [verse.page, verse.key]);

  const handleToggleTafsir = async () => {
    const nextOpen = !tafsirOpen;
    setTafsirOpen(nextOpen);

    if (nextOpen && !tafsirData && !tafsirLoading) {
      setTafsirLoading(true);
      setTafsirError(false);
      try {
        const res = await getTafsirForVerse(verse.key, 16);
        if (res.ok && res.data) {
          setTafsirData(res.data);
        } else {
          setTafsirError(true);
        }
      } catch {
        setTafsirError(true);
      } finally {
        setTafsirLoading(false);
      }
    }
  };

  const hasGroupedRange =
    tafsirData &&
    typeof tafsirData.groupFrom === 'number' &&
    typeof tafsirData.groupTo === 'number' &&
    tafsirData.groupTo > tafsirData.groupFrom;

  return (
    <article className="bg-[var(--surface)] rounded-2xl p-4 sm:p-5 border border-[var(--border)] space-y-3 min-w-0">
      {/* Meta row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-tajawal">
        <span className="px-2.5 py-1 rounded-lg bg-[var(--surface-muted)] text-[var(--primary)] font-bold">
          {isAr
            ? `${surahNameAr} • الآية ${verse.ayahNumber}`
            : `${surahNameEn} • Ayah ${verse.ayahNumber}`}
        </span>
        <span className="px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-soft-text)] font-medium">
          {isAr ? `صفحة ${verse.page}` : `Page ${verse.page}`}
        </span>
      </div>

      {/* Exact Quranic verse text (from bundled page file, clean without end-marker artifact) */}
      {textLoaded ? (
        <p
          dir="rtl"
          lang="ar"
          className="font-quran text-lg sm:text-xl leading-[2.1] text-[var(--text)] text-right break-words select-text"
        >
          {verseText}
        </p>
      ) : (
        <div className="h-10 rounded-xl bg-[var(--surface-muted)] animate-pulse" />
      )}

      {/* Action Buttons (>=44px tap targets) */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onOpenInMushaf(verse.page)}
          aria-label={`${t('openInMushaf')} - ${verse.key}`}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold font-tajawal inline-flex items-center gap-1.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>{t('openInMushaf')}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleTafsir}
          aria-expanded={tafsirOpen}
          aria-label={`${t('tafsirAlMuyassar')} - ${verse.key}`}
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)] text-[var(--text)] text-xs font-bold font-tajawal inline-flex items-center gap-1.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <span>{t('tafsirAlMuyassar')}</span>
          {tafsirOpen ? (
            <ChevronUp className="w-4 h-4 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 shrink-0" />
          )}
        </button>
      </div>

      {/* Expandable Inline Tafsir Al-Muyassar Panel */}
      {tafsirOpen && (
        <div className="rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] p-3.5 space-y-2 text-start">
          {tafsirLoading ? (
            <div className="h-12 rounded-lg bg-[var(--surface)] animate-pulse" />
          ) : tafsirError || !tafsirData ? (
            <p className="text-xs text-[var(--text-muted)] font-tajawal">
              {isAr
                ? 'تعذر تحميل التفسير الميسر لهذه الآية.'
                : 'Unable to load Tafsir Al-Muyassar for this verse.'}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[var(--primary)] font-tajawal">
                <span>{tafsirData.source}</span>
                {hasGroupedRange && (
                  <span className="px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                    {isAr
                      ? `تفسير الآيات ${tafsirData.groupFrom}–${tafsirData.groupTo}`
                      : `Verses ${tafsirData.groupFrom}–${tafsirData.groupTo}`}
                  </span>
                )}
              </div>
              <p
                dir="rtl"
                lang="ar"
                className="text-xs sm:text-sm leading-relaxed text-[var(--text)] font-tajawal text-right"
              >
                {tafsirData.text}
              </p>
            </>
          )}
        </div>
      )}
    </article>
  );
};
