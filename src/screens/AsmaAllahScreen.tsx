import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Heart,
  Bookmark,
  X,
  Sparkles,
  History,
  Info,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASMA_ALLAH_AL_HUSNA, DivineName, getDivineNameById } from '../data/asmaAllahAlHusna';
import {
  getDivineNameDetail,
  searchDivineNamesEnhanced,
} from '../data/asmaAllahDetails';
import { useAsmaStorage, useLibraryReadingPrefs } from '../lib/libraryStorage';
import { BookReaderHeader } from '../components/reading/BookReaderHeader';
import { BookChapterNav } from '../components/reading/BookChapterNav';
import { QuranEvidenceCard, HadithEvidenceCard } from '../components/reading/EvidenceCallout';

export const AsmaAllahScreen: React.FC = () => {
  const { lang, isRTL, registerScreenBackHandler } = useApp();
  const isAr = lang === 'ar';

  const {
    favorites,
    bookmarks,
    lastReadId,
    isFavorite,
    isBookmarked,
    toggleFavorite,
    toggleBookmark,
    markLastRead,
  } = useAsmaStorage();

  const {
    fontSize,
    minFontSize,
    maxFontSize,
    lineHeight,
    updateFontSize,
    toggleLineHeight,
  } = useLibraryReadingPrefs();

  const [selectedNameId, setSelectedNameId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites' | 'bookmarks'>('all');

  useEffect(() => {
    if (selectedNameId !== null) {
      registerScreenBackHandler(() => {
        setSelectedNameId(null);
        return true;
      });
    } else {
      registerScreenBackHandler(null);
    }
    return () => registerScreenBackHandler(null);
  }, [selectedNameId, registerScreenBackHandler]);

  const filteredNames = useMemo(() => {
    let base = searchDivineNamesEnhanced(searchQuery);
    if (filterMode === 'favorites') {
      base = base.filter((n) => favorites.includes(n.id));
    } else if (filterMode === 'bookmarks') {
      base = base.filter((n) => bookmarks.includes(n.id));
    }
    return base;
  }, [searchQuery, filterMode, favorites, bookmarks]);

  const selectedName: DivineName | undefined = useMemo(() => {
    if (selectedNameId === null) return undefined;
    return getDivineNameById(selectedNameId);
  }, [selectedNameId]);

  const lastReadName = useMemo(() => {
    if (!lastReadId) return undefined;
    return getDivineNameById(lastReadId);
  }, [lastReadId]);

  const handleOpenName = (id: number) => {
    markLastRead(id);
    setSelectedNameId(id);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (selectedName) {
    const detail = getDivineNameDetail(selectedName);
    const currentIndex = ASMA_ALLAH_AL_HUSNA.findIndex((n) => n.id === selectedName.id);
    const prevItem = currentIndex > 0 ? ASMA_ALLAH_AL_HUSNA[currentIndex - 1] : undefined;
    const nextItem =
      currentIndex >= 0 && currentIndex < ASMA_ALLAH_AL_HUSNA.length - 1
        ? ASMA_ALLAH_AL_HUSNA[currentIndex + 1]
        : undefined;

    const lineClass = lineHeight === 'relaxed' ? 'leading-loose' : 'leading-relaxed';

    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 pb-20 max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedNameId(null)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs sm:text-sm font-bold text-[var(--text)] hover:border-[var(--primary)] flex items-center gap-1.5 cursor-pointer font-tajawal"
          >
            {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            <span>{isAr ? 'العودة إلى قائمة الأسماء الحسنى' : 'Back to all 99 Names'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleFavorite(selectedName.id)}
            aria-pressed={isFavorite(selectedName.id)}
            aria-label={isAr ? 'إضافة إلى المفضلة' : 'Toggle favorite'}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center gap-1.5 text-xs font-bold font-tajawal cursor-pointer transition-colors ${
              isFavorite(selectedName.id)
                ? 'bg-[var(--accent-soft)] border-[var(--primary)] text-[var(--accent-soft-text)]'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite(selectedName.id) ? 'fill-current' : ''}`} />
            <span>{isAr ? 'مفضلة' : 'Favorite'}</span>
          </button>
        </div>

        <BookReaderHeader
          title={`${selectedName.nameAr} · ${selectedName.nameEn}`}
          subtitle={
            isAr
              ? `الاسم ${selectedName.id} من 99 · ${selectedName.transliteration}`
              : `Name ${selectedName.id} of 99 · ${selectedName.transliteration}`
          }
          progressCurrent={selectedName.id}
          progressTotal={ASMA_ALLAH_AL_HUSNA.length}
          fontSize={fontSize}
          minFontSize={minFontSize}
          maxFontSize={maxFontSize}
          onChangeFontSize={updateFontSize}
          lineHeight={lineHeight}
          onToggleLineHeight={toggleLineHeight}
          isBookmarked={isBookmarked(selectedName.id)}
          onToggleBookmark={() => toggleBookmark(selectedName.id)}
          isAr={isAr}
        />

        {/* Hero Calligraphy Card */}
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center space-y-3">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="inline-flex items-center justify-center rounded-full px-3 py-0.5 text-xs font-bold bg-[var(--asma-num-bg)] text-[var(--asma-num-fg)] font-tajawal tabular-nums">
              {isAr ? `الاسم رقم ${selectedName.id}` : `Name #${selectedName.id}`}
            </span>
            {selectedName.quranReference && (
              <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap bg-[var(--asma-ref-bg)] text-[var(--asma-ref)] font-tajawal tabular-nums">
                {selectedName.quranReference}
              </span>
            )}
          </div>
          <h2 className="font-amiri text-4xl sm:text-5xl font-bold text-[var(--asma-name)] py-1">
            {selectedName.nameAr}
          </h2>
          <p className="text-sm font-medium text-[var(--text-faint)] font-tajawal">
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="inline-block">
              {selectedName.transliteration}
            </span>
            {selectedName.meaningEn ? ` · ${selectedName.meaningEn}` : ''}
          </p>
        </div>

        {/* Honest Verification Banner if not deeply enriched */}
        {!detail.isVerifiedDetail && (
          <div className="rounded-2xl border border-[var(--primary)] bg-[var(--accent-soft)] p-4 flex items-start gap-2.5">
            <Info className="w-5 h-5 text-[var(--accent-soft-text)] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm font-bold text-[var(--accent-soft-text)] font-tajawal leading-relaxed">
              {isAr
                ? 'الشرح التفصيلي والأدلة الموسّعة لهذا الاسم قيد المراجعة والتوثيق العلمي؛ يُعرض أدناه المعنى الميسّر والموضع القرآني المرجعي.'
                : 'Expanded commentary and additional references for this Name are awaiting scholarly verification; its core meaning and Quranic reference are shown below.'}
            </p>
          </div>
        )}

        {/* Simple & Detailed Meaning */}
        <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-extrabold text-[var(--asma-ref)] font-tajawal">
              {isAr ? 'المعنى الميسّر' : 'Core Meaning'}
            </h3>
            <p
              style={{ fontSize: `${fontSize}px` }}
              className={`font-tajawal font-bold text-[var(--asma-meaning)] ${lineClass}`}
            >
              {isAr ? detail.meaningSimpleAr : detail.meaningSimpleEn || detail.meaningSimpleAr}
            </p>
          </div>

          {detail.explanationAr !== detail.meaningSimpleAr && (
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1.5">
              <h3 className="text-sm font-extrabold text-[var(--asma-ref)] font-tajawal">
                {isAr ? 'بيان المعنى' : 'Explanation'}
              </h3>
              <p
                style={{ fontSize: `${fontSize}px` }}
                className={`font-tajawal text-[var(--asma-meaning)] ${lineClass}`}
              >
                {isAr ? detail.explanationAr : detail.explanationEn || detail.explanationAr}
              </p>
            </div>
          )}
        </article>

        {/* Quranic & Hadith Evidence */}
        {(detail.quranRefs.length > 0 || (detail.hadithEvidence && detail.hadithEvidence.length > 0)) && (
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--asma-name)] font-tajawal">
              {isAr ? 'الأدلة من القرآن والسنة' : 'Quran & Sunnah Evidence'}
            </h3>
            <div className="space-y-3">
              {detail.quranRefs.map((ref, idx) => (
                <QuranEvidenceCard
                  key={`${ref.verseKey}-${idx}`}
                  verseKey={ref.verseKey}
                  note={isAr ? ref.noteAr : ref.noteEn || ref.noteAr}
                  isAr={isAr}
                />
              ))}
              {detail.hadithEvidence?.map((h, idx) => (
                <HadithEvidenceCard
                  key={idx}
                  textAr={h.textAr}
                  sourceAr={h.sourceAr}
                  textEn={h.textEn}
                  sourceEn={h.sourceEn}
                  isAr={isAr}
                />
              ))}
            </div>
          </section>
        )}

        {/* Worship & Practical Lessons */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="space-y-2">
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--asma-ref)] font-tajawal">
              {isAr ? 'التعبّد لله بهذا الاسم' : 'Living by This Name'}
            </h3>
            <ul className="space-y-2 list-disc list-inside text-[var(--asma-meaning)] font-tajawal">
              {detail.worshipAr.map((point, idx) => (
                <li
                  key={idx}
                  style={{ fontSize: `${Math.max(15, fontSize - 1)}px` }}
                  className={lineClass}
                >
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--asma-ref)] font-tajawal">
              {isAr ? 'دروس وتأملات عملية' : 'Practical Reflections'}
            </h3>
            <ul className="space-y-2 list-disc list-inside text-[var(--asma-meaning)] font-tajawal">
              {detail.lessonsAr.map((lesson, idx) => (
                <li
                  key={idx}
                  style={{ fontSize: `${Math.max(15, fontSize - 1)}px` }}
                  className={lineClass}
                >
                  {lesson}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <BookChapterNav
          hasPrev={Boolean(prevItem)}
          hasNext={Boolean(nextItem)}
          prevLabel={prevItem ? prevItem.nameAr : undefined}
          nextLabel={nextItem ? nextItem.nameAr : undefined}
          onPrev={() => prevItem && handleOpenName(prevItem.id)}
          onNext={() => nextItem && handleOpenName(nextItem.id)}
          isAr={isAr}
          isRTL={isRTL}
        />
      </div>
    );
  }

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-5 pb-20 max-w-4xl mx-auto">
      {/* Intro Header */}
      <header className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-black text-[var(--asma-name)] font-tajawal">
              {isAr ? 'أسماء الله الحسنى' : 'The 99 Names of Allah'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--asma-meaning)] font-tajawal mt-1 leading-relaxed">
              {isAr
                ? 'من أحصاها وعرف معانيها وعبد الله بمقتضاها رزقه الله الإيمان والطمأنينة.'
                : 'Study the Beautiful Names of Allah, reflect on their meanings, and connect them to daily worship.'}
            </p>
          </div>
          <span className="inline-flex items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold tabular-nums bg-[var(--asma-num-bg)] text-[var(--asma-num-fg)] font-tajawal shrink-0">
            {ASMA_ALLAH_AL_HUSNA.length}
          </span>
        </div>

        {lastReadName && (
          <button
            type="button"
            onClick={() => handleOpenName(lastReadName.id)}
            className="w-full min-h-[52px] p-3.5 rounded-xl border border-[var(--primary)] bg-[var(--accent-soft)] flex items-center justify-between gap-3 text-start cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <History className="w-4 h-4 text-[var(--accent-soft-text)] shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-[var(--asma-name)] font-tajawal truncate">
                {isAr
                  ? `متابعة القراءة: ${lastReadName.nameAr} (${lastReadName.id})`
                  : `Continue: ${lastReadName.nameEn} (#${lastReadName.id})`}
              </span>
            </div>
            <span className="text-xs font-bold text-[var(--accent-soft-text)] font-tajawal shrink-0">
              {isAr ? 'فتح' : 'Open'}
            </span>
          </button>
        )}
      </header>

      {/* Search & Filter Bar */}
      <section className="space-y-3">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAr ? 'ابحث باسم الله أو معناه (مثال: الرحمن، الرزق)...' : 'Search by Name or meaning...'
            }
            className="w-full min-h-[46px] ps-10 pe-10 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-xs sm:text-sm text-[var(--asma-name)] placeholder:text-[var(--text-faint)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal"
          />
          <Search className="w-4 h-4 text-[var(--text-faint)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={isAr ? 'مسح البحث' : 'Clear search'}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] absolute end-2 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            aria-pressed={filterMode === 'all'}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold font-tajawal cursor-pointer transition-colors ${
              filterMode === 'all'
                ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--primary)]'
            }`}
          >
            {isAr ? `الكل (${ASMA_ALLAH_AL_HUSNA.length})` : `All (${ASMA_ALLAH_AL_HUSNA.length})`}
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('favorites')}
            aria-pressed={filterMode === 'favorites'}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold font-tajawal flex items-center gap-1.5 cursor-pointer transition-colors ${
              filterMode === 'favorites'
                ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--primary)]'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>{isAr ? `المفضلة (${favorites.length})` : `Favorites (${favorites.length})`}</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('bookmarks')}
            aria-pressed={filterMode === 'bookmarks'}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold font-tajawal flex items-center gap-1.5 cursor-pointer transition-colors ${
              filterMode === 'bookmarks'
                ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]'
                : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--primary)]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isAr ? `المحفوظة (${bookmarks.length})` : `Bookmarks (${bookmarks.length})`}</span>
          </button>
        </div>
      </section>

      {/* Grid of Names */}
      {filteredNames.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-2">
          <Sparkles className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
          <p className="text-sm font-bold text-[var(--asma-name)] font-tajawal">
            {isAr ? 'لا توجد نتائج مطابقة للبحث' : 'No matching Names found'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredNames.map((item) => {
            const fav = isFavorite(item.id);
            const saved = isBookmarked(item.id);
            const isLastRead = lastReadId === item.id;
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenName(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenName(item.id);
                  }
                }}
                className={`rounded-2xl border p-4 text-start transition-all cursor-pointer flex flex-col gap-3 ${
                  isLastRead
                    ? 'border-[var(--primary)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)]'
                }`}
              >
                {/* Card Header Row: [Order Badge] [Quran Ref Pill] ... [Bookmark] [Heart] */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span className="w-8 h-8 rounded-full bg-[var(--asma-num-bg)] text-[var(--asma-num-fg)] flex items-center justify-center text-xs font-bold tabular-nums font-tajawal shrink-0">
                      {item.id}
                    </span>
                    {item.quranReference && (
                      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap bg-[var(--asma-ref-bg)] text-[var(--asma-ref)] font-tajawal tabular-nums">
                        {item.quranReference}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBookmark(item.id);
                      }}
                      aria-label={isAr ? 'حفظ علامة' : 'Bookmark'}
                      aria-pressed={saved}
                      className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer border ${
                        saved
                          ? 'text-[var(--primary)] bg-[var(--accent-soft)] border-[var(--primary)]'
                          : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--surface-2)]'
                      }`}
                    >
                      <Bookmark className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(item.id);
                      }}
                      aria-label={isAr ? 'تفضيل' : 'Favorite'}
                      aria-pressed={fav}
                      className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer border ${
                        fav
                          ? 'text-[var(--primary)] bg-[var(--accent-soft)] border-[var(--primary)]'
                          : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--surface-2)]'
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${fav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Calligraphic Divine Name + Transliteration */}
                <div className="space-y-1">
                  <h3 className="font-amiri text-2xl min-[340px]:text-3xl font-bold text-[var(--asma-name)] leading-snug text-start">
                    {item.nameAr}
                  </h3>
                  <p className="text-xs text-[var(--text-faint)] font-tajawal text-start">
                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }} className="inline-block">
                      {item.transliteration}
                    </span>
                    {item.nameEn ? ` · ${item.nameEn}` : ''}
                  </p>
                </div>

                {/* Divider + Clean Meaning */}
                <div className="border-t border-[var(--border)] pt-2.5 mt-auto">
                  <p className="text-[15px] leading-7 text-[var(--asma-meaning)] font-tajawal text-start">
                    {isAr ? item.meaningAr : item.meaningEn}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
