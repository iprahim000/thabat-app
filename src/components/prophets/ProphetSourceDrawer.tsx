import React, { useState, useEffect } from 'react';
import { BookOpen, ChevronDown, ChevronUp, ScrollText } from 'lucide-react';
import { SURAHS_META } from '../../data/quranMeta';
import { getBundledVerseDisplayText, getExactPageForVerseKey } from '../../lib/prophetsIndex';
import type { ProphetHadithRef, ProphetQuranRef } from '../../data/prophets/stories';

interface ProphetSourceDrawerProps {
  pageId: string;
  quranRefs: ProphetQuranRef[];
  hadithRefs?: ProphetHadithRef[];
  onOpenPageInMushaf: (page: number) => void;
}

interface ResolvedRefVerse {
  key: string;
  page: number;
  surahNameAr: string;
  ayahNumber: number;
  noteAr?: string;
  text: string;
}

export const ProphetSourceDrawer: React.FC<ProphetSourceDrawerProps> = ({
  pageId,
  quranRefs,
  hadithRefs,
  onOpenPageInMushaf,
}) => {
  const [quranOpen, setQuranOpen] = useState(false);
  const [hadithOpen, setHadithOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resolvedVerses, setResolvedVerses] = useState<ResolvedRefVerse[]>([]);

  // Reset drawers when page changes so reading stays distraction-free
  useEffect(() => {
    setQuranOpen(false);
    setHadithOpen(false);
    setResolvedVerses([]);
    setLoading(false);
  }, [pageId]);

  const handleToggleQuran = async () => {
    const next = !quranOpen;
    setQuranOpen(next);
    if (!next || resolvedVerses.length > 0 || quranRefs.length === 0) return;

    setLoading(true);
    try {
      const items = await Promise.all(
        quranRefs.map(async (ref) => {
          const [sStr, aStr] = ref.key.split(':');
          const surahNumber = parseInt(sStr, 10);
          const ayahNumber = parseInt(aStr, 10);
          const page = await getExactPageForVerseKey(ref.key);
          const meta = SURAHS_META[surahNumber - 1];
          const text = await getBundledVerseDisplayText(page, ref.key);
          return {
            key: ref.key,
            page,
            surahNameAr: meta?.nameAr || `سورة ${surahNumber}`,
            ayahNumber,
            noteAr: ref.noteAr,
            text,
          };
        })
      );
      setResolvedVerses(items);
    } finally {
      setLoading(false);
    }
  };

  if (quranRefs.length === 0 && (!hadithRefs || hadithRefs.length === 0)) {
    return null;
  }

  return (
    <div dir="rtl" lang="ar" className="pt-3 border-t border-[var(--border)] space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {quranRefs.length > 0 && (
          <button
            type="button"
            onClick={handleToggleQuran}
            aria-expanded={quranOpen}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--primary)] font-tajawal inline-flex items-center gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>المصدر من القرآن الكريم</span>
            <span className="tabular-nums text-[var(--text-muted)] font-medium">
              ({quranRefs.length})
            </span>
            {quranOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
          </button>
        )}

        {hadithRefs && hadithRefs.length > 0 && (
          <button
            type="button"
            onClick={() => setHadithOpen((prev) => !prev)}
            aria-expanded={hadithOpen}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text)] font-tajawal inline-flex items-center gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <ScrollText className="w-4 h-4 shrink-0 text-[var(--accent-fg)]" />
            <span>من السنة النبوية الصحيحة</span>
            <span className="tabular-nums text-[var(--text-muted)] font-medium">
              ({hadithRefs.length})
            </span>
            {hadithOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
          </button>
        )}
      </div>

      {/* Collapsible Quran References Panel */}
      {quranOpen && (
        <div className="rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] p-3.5 sm:p-4 space-y-3">
          {loading ? (
            <div className="space-y-2">
              <div className="h-12 rounded-xl bg-[var(--surface)] animate-pulse" />
              <div className="h-12 rounded-xl bg-[var(--surface)] animate-pulse" />
            </div>
          ) : (
            resolvedVerses.map((item) => (
              <div
                key={item.key}
                className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-tajawal">
                  <div className="flex flex-wrap items-center gap-1.5 font-bold text-[var(--primary)]">
                    <span>{item.surahNameAr}</span>
                    <span aria-hidden="true" className="opacity-50">·</span>
                    <span className="tabular-nums">الآية {item.ayahNumber}</span>
                    {item.noteAr && (
                      <>
                        <span aria-hidden="true" className="opacity-50">·</span>
                        <span className="font-medium text-[var(--text-muted)]">
                          {item.noteAr}
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenPageInMushaf(item.page)}
                    className="min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--accent-soft)] hover:opacity-90 text-[var(--accent-soft-text)] text-xs font-bold font-tajawal inline-flex items-center gap-1.5 transition-opacity cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>افتح في المصحف</span>
                  </button>
                </div>

                {item.text && (
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-quran text-base sm:text-lg leading-[2] text-[var(--text)] text-right select-text"
                  >
                    {item.text}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Collapsible Authentic Hadith Panel */}
      {hadithOpen && hadithRefs && hadithRefs.length > 0 && (
        <div className="rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] p-3.5 sm:p-4 space-y-2.5">
          {hadithRefs.map((h, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-3 space-y-1 text-right"
            >
              <p className="text-xs font-bold text-[var(--primary)] font-tajawal">
                {h.collectionAr}
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--text)] font-tajawal">
                {h.topicAr}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
