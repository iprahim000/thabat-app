import React, { useEffect, useState } from 'react';
import { BookOpen, BookMarked, ExternalLink } from 'lucide-react';
import { getExactPageForVerseKey, getBundledVerseDisplayText } from '../../lib/prophetsIndex';
import { SURAHS_META } from '../../data/quranMeta';
import { useApp } from '../../context/AppContext';

interface QuranEvidenceCardProps {
  verseKey: string;
  note?: string;
  isAr: boolean;
}

export const QuranEvidenceCard: React.FC<QuranEvidenceCardProps> = ({ verseKey, note, isAr }) => {
  const { navigateTo } = useApp();
  const [verseText, setVerseText] = useState<string>('');
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  const [surahStr, ayahStr] = verseKey.split(':');
  const surahNum = parseInt(surahStr, 10) || 1;
  const ayahNum = parseInt(ayahStr, 10) || 1;
  const surahMeta = SURAHS_META[surahNum - 1];

  useEffect(() => {
    let active = true;
    setLoading(true);
    getExactPageForVerseKey(verseKey)
      .then(async (resolvedPage) => {
        if (!active) return;
        setPageNumber(resolvedPage);
        const text = await getBundledVerseDisplayText(resolvedPage, verseKey);
        if (active) {
          setVerseText(text);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [verseKey]);

  const handleOpenInMushaf = () => {
    try {
      localStorage.setItem('thabat_last_quran_page', String(pageNumber));
      window.dispatchEvent(new CustomEvent('thabat_navigate_page', { detail: pageNumber }));
    } catch {}
    navigateTo('quran');
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 sm:p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--primary)] font-tajawal">
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>
            {surahMeta
              ? isAr
                ? `سورة ${surahMeta.nameAr} · الآية ${ayahNum}`
                : `Surah ${surahMeta.nameEn} · Ayah ${ayahNum}`
              : verseKey}
          </span>
        </div>

        <button
          type="button"
          onClick={handleOpenInMushaf}
          className="min-h-[36px] px-2.5 py-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-bold text-[var(--primary)] hover:border-[var(--border-strong)] flex items-center gap-1 cursor-pointer transition-colors font-tajawal whitespace-nowrap"
        >
          <span>{isAr ? 'افتح في المصحف' : 'Open in Mushaf'}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-[var(--text-muted)] font-tajawal">
          {isAr ? 'جارٍ جلب النص القرآني من المصحف المحلي...' : 'Loading bundled verse text...'}
        </p>
      ) : verseText ? (
        <p
          dir="rtl"
          className="font-amiri text-base sm:text-lg leading-loose text-[var(--text)]"
        >
          ﴿{verseText}﴾
        </p>
      ) : null}

      {note && (
        <p className="text-xs text-[var(--text-muted)] font-tajawal leading-relaxed">
          {note}
        </p>
      )}
    </div>
  );
};

interface HadithEvidenceCardProps {
  textAr: string;
  sourceAr: string;
  textEn?: string;
  sourceEn?: string;
  isAr: boolean;
}

export const HadithEvidenceCard: React.FC<HadithEvidenceCardProps> = ({
  textAr,
  sourceAr,
  textEn,
  sourceEn,
  isAr,
}) => {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 sm:p-4 space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--primary)] font-tajawal">
        <BookMarked className="w-4 h-4 shrink-0" />
        <span>{isAr ? sourceAr : sourceEn || sourceAr}</span>
      </div>
      <p className="text-sm sm:text-base font-tajawal leading-relaxed text-[var(--text)]">
        {isAr ? textAr : textEn || textAr}
      </p>
    </div>
  );
};
