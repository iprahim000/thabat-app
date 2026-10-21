import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  BookOpen,
  Search,
  X,
  FileText,
  Check,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  ArrowRight,
  Layers,
  Loader2,
} from 'lucide-react';
import {
  SURAHS_META,
  JUZ_META,
  SurahMeta,
  JuzMeta,
  getPageForSurahAyah,
} from '../data/quranMeta';
import {
  searchQuranVerses,
  QuranSearchResultItem,
  normalizeArabicSearchText,
  toArabicNumeral,
} from '../lib/quranApi';
import {
  CURATED_ENGLISH_THEMATIC_VERSES,
  CuratedEnglishVerse,
} from '../data/offlineEnglishQuran';
import { triggerSelectionHaptic } from '../lib/haptics';

export interface QuranIndexModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage: number;
  currentSurah?: SurahMeta;
  currentJuz?: JuzMeta;
  completedJuz?: number[];
  onSelectPage: (page: number, targetVerseKey?: string) => void;
  lang?: 'ar' | 'en';
}

export const QuranIndexModal: React.FC<QuranIndexModalProps> = ({
  isOpen,
  onClose,
  currentPage,
  currentSurah,
  currentJuz,
  completedJuz = [],
  onSelectPage,
  lang = 'ar',
}) => {
  const isArabic = lang === 'ar';
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'surahs' | 'juz'>('surahs');
  const [searchFilterTab, setSearchFilterTab] = useState<'all' | 'surahs' | 'verses'>('all');
  const [verseResults, setVerseResults] = useState<QuranSearchResultItem[]>([]);
  const [isSearchingVerses, setIsSearchingVerses] = useState<boolean>(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Reset state when opened
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSearchFilterTab('all');
      setVerseResults([]);
    }
  }, [isOpen]);

  // Clean and parse search query
  const trimmedQuery = searchQuery.trim();
  const isQueryActive = trimmedQuery.length > 0;

  // Direct Page Number evaluation (1-604)
  const parsedPage = parseInt(trimmedQuery, 10);
  const directPageJump =
    !isNaN(parsedPage) && parsedPage >= 1 && parsedPage <= 604 ? parsedPage : null;

  // Real-time local Surahs filtering
  const matchingSurahs = useMemo(() => {
    if (!isQueryActive) return SURAHS_META;
    const lower = trimmedQuery.toLowerCase();
    const normalizedArabicQuery = normalizeArabicSearchText(trimmedQuery);

    return SURAHS_META.filter((surah) => {
      const normalizedSurahAr = normalizeArabicSearchText(surah.nameAr);
      const matchesAr =
        normalizedSurahAr.includes(normalizedArabicQuery) ||
        surah.nameAr.includes(trimmedQuery);
      const matchesEn = surah.nameEn.toLowerCase().includes(lower);
      const matchesMeaning = surah.meaningEn.toLowerCase().includes(lower);
      const matchesNumber = String(surah.number) === lower;
      const matchesStartPage = String(surah.startPage) === lower;
      return matchesAr || matchesEn || matchesMeaning || matchesNumber || matchesStartPage;
    });
  }, [isQueryActive, trimmedQuery]);

  // Real-time local Curated Verses match
  const localMatchingVerses = useMemo(() => {
    if (!isQueryActive) return [];
    const lower = trimmedQuery.toLowerCase();
    const normalizedArabicQuery = normalizeArabicSearchText(trimmedQuery);

    const matches: QuranSearchResultItem[] = [];
    CURATED_ENGLISH_THEMATIC_VERSES.forEach((v) => {
      const normalizedArabic = normalizeArabicSearchText(v.textArabic);
      const matchesAr =
        normalizedArabic.includes(normalizedArabicQuery) ||
        v.textArabic.includes(trimmedQuery);
      const matchesEn = v.textEnglish.toLowerCase().includes(lower);
      const matchesKeywords = v.keywords.some((k) => k.includes(lower) || lower.includes(k));

      if (matchesAr || matchesEn || matchesKeywords) {
        matches.push({
          verseKey: v.verseKey,
          verseId: v.surahNumber * 1000 + v.ayahNumber,
          textArabic: v.textArabic,
          textEnglish: v.textEnglish,
          surahNumber: v.surahNumber,
          ayahNumber: v.ayahNumber,
          surahNameAr: v.surahNameAr,
          surahNameEn: v.surahNameEn,
          pageNumber: v.pageNumber,
        });
      }
    });

    return matches;
  }, [isQueryActive, trimmedQuery]);

  // Debounced Full-Text Verse Search
  useEffect(() => {
    if (!isQueryActive || trimmedQuery.length < 2) {
      setVerseResults([]);
      setIsSearchingVerses(false);
      return;
    }

    // Set local immediate matches right away
    if (localMatchingVerses.length > 0) {
      setVerseResults(localMatchingVerses);
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setIsSearchingVerses(true);

    debounceTimerRef.current = setTimeout(async () => {
      try {
        const { results } = await searchQuranVerses(trimmedQuery, 1, 25);
        if (results && results.length > 0) {
          // Merge unique verses by verseKey
          const existingKeys = new Set(localMatchingVerses.map((m) => m.verseKey));
          const combined = [...localMatchingVerses];
          results.forEach((r) => {
            if (!existingKeys.has(r.verseKey)) {
              existingKeys.add(r.verseKey);
              combined.push(r);
            }
          });
          setVerseResults(combined);
        } else if (localMatchingVerses.length > 0) {
          setVerseResults(localMatchingVerses);
        }
      } catch (err) {
        console.warn('Verse search query error:', err);
      } finally {
        setIsSearchingVerses(false);
      }
    }, 280);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [trimmedQuery, isQueryActive, localMatchingVerses]);

  if (!isOpen) return null;

  // Handle clicking on an Ayah result
  const handleAyahClick = (item: QuranSearchResultItem) => {
    triggerSelectionHaptic();
    const targetPage = item.pageNumber || getPageForSurahAyah(item.surahNumber, item.ayahNumber);
    onSelectPage(targetPage, item.verseKey);
    onClose();
  };

  // Handle clicking on a Surah result
  const handleSurahClick = (surah: SurahMeta) => {
    triggerSelectionHaptic();
    onSelectPage(surah.startPage);
    onClose();
  };

  // Handle direct page jump
  const handlePageJump = (page: number) => {
    triggerSelectionHaptic();
    onSelectPage(page);
    onClose();
  };

  // Highlight matching keywords inside verse snippet
  const renderHighlightedSnippet = (text: string, highlightedHtml?: string) => {
    if (highlightedHtml) {
      const sanitized = highlightedHtml
        .replace(/<em class="find">/g, '<mark class="bg-[#d4af37]/40 text-stone-900 font-bold px-1 rounded-sm">')
        .replace(/<em>/g, '<mark class="bg-[#d4af37]/40 text-stone-900 font-bold px-1 rounded-sm">')
        .replace(/<\/em>/g, '</mark>');
      return <span dangerouslySetInnerHTML={{ __html: sanitized }} />;
    }

    if (!trimmedQuery) return text;

    const lowerText = text.toLowerCase();
    const lowerQuery = trimmedQuery.toLowerCase();
    const idx = lowerText.indexOf(lowerQuery);
    if (idx !== -1) {
      const before = text.slice(0, idx);
      const match = text.slice(idx, idx + trimmedQuery.length);
      const after = text.slice(idx + trimmedQuery.length);
      return (
        <span>
          {before}
          <mark className="bg-[#d4af37]/40 text-stone-900 font-bold px-1 rounded-sm">{match}</mark>
          {after}
        </span>
      );
    }

    // Try Arabic normalized match
    const normText = normalizeArabicSearchText(text);
    const normQ = normalizeArabicSearchText(trimmedQuery);
    const aIdx = normText.indexOf(normQ);
    if (aIdx !== -1) {
      const before = text.slice(0, aIdx);
      const match = text.slice(aIdx, aIdx + trimmedQuery.length);
      const after = text.slice(aIdx + trimmedQuery.length);
      return (
        <span>
          {before}
          <mark className="bg-[#d4af37]/40 text-stone-900 font-bold px-1 rounded-sm">{match}</mark>
          {after}
        </span>
      );
    }

    return text;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-[#FFFDF5] dark:bg-[#0c231d] w-full max-w-xl max-h-[85vh] rounded-3xl border-2 border-[#c5a059] shadow-2xl flex flex-col overflow-hidden text-stone-900 dark:text-stone-100 transition-colors"
        onClick={(e) => e.stopPropagation()}
        dir={isArabic ? 'rtl' : 'ltr'}
      >
        {/* Modal Header */}
        <div className="p-4 bg-[#FAF4E2] dark:bg-[#091a15] border-b border-[#c5a059]/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#845b16] dark:text-[#d4af37]" />
            <h3 className="font-amiri font-bold text-xl text-stone-950 dark:text-stone-100">
              {isArabic ? 'فهرس المصحف الشريف' : 'Noble Quran Index & Search'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-black/10 dark:hover:bg-white/10 text-stone-600 dark:text-stone-300 transition-colors cursor-pointer"
            title={isArabic ? 'إغلاق' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input Bar */}
        <div className="p-3 bg-[#F4ECD6] dark:bg-[#0a201a] border-b border-[#c5a059]/30 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute start-3 top-3 pointer-events-none" />
            <input
              type="text"
              placeholder={
                isArabic
                  ? 'ابحث باسم السورة، رقم الصفحة، أو نص الآية...'
                  : 'Search by Surah name, page number, or verse text...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
              className="w-full ps-9 pe-9 py-2 text-sm rounded-xl bg-white dark:bg-[#14352b] border border-[#c5a059]/50 text-stone-900 dark:text-stone-100 placeholder:text-stone-500 focus:outline-hidden focus:ring-2 focus:ring-[#b8860b]"
            />
            {isQueryActive && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute end-3 top-2.5 p-0.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
                title={isArabic ? 'مسح البحث' : 'Clear search'}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* If NOT searching: Tabs for Surahs vs Juz */}
          {!isQueryActive ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('surahs')}
                className={`py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                  activeTab === 'surahs'
                    ? 'bg-[#b8860b] text-white shadow-xs'
                    : 'bg-[#EBDCB6] dark:bg-[#14352b] text-stone-800 dark:text-stone-200'
                }`}
              >
                {isArabic ? 'فهرس السور (114)' : 'Surahs Index (114)'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('juz')}
                className={`py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                  activeTab === 'juz'
                    ? 'bg-[#b8860b] text-white shadow-xs'
                    : 'bg-[#EBDCB6] dark:bg-[#14352b] text-stone-800 dark:text-stone-200'
                }`}
              >
                {isArabic ? 'فهرس الأجزاء (30)' : 'Juz Index (30)'}
              </button>
            </div>
          ) : (
            /* If searching: Results filter tabs (All / Surahs / Verses) */
            <div className="flex items-center gap-1.5 text-xs overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSearchFilterTab('all')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  searchFilterTab === 'all'
                    ? 'bg-[#b8860b] text-white shadow-xs'
                    : 'bg-[#EBDCB6] dark:bg-[#14352b] text-stone-800 dark:text-stone-200'
                }`}
              >
                {isArabic ? 'الكل' : 'All'} ({matchingSurahs.length + verseResults.length})
              </button>
              <button
                type="button"
                onClick={() => setSearchFilterTab('surahs')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  searchFilterTab === 'surahs'
                    ? 'bg-[#b8860b] text-white shadow-xs'
                    : 'bg-[#EBDCB6] dark:bg-[#14352b] text-stone-800 dark:text-stone-200'
                }`}
              >
                {isArabic ? 'السور' : 'Surahs'} ({matchingSurahs.length})
              </button>
              <button
                type="button"
                onClick={() => setSearchFilterTab('verses')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                  searchFilterTab === 'verses'
                    ? 'bg-[#b8860b] text-white shadow-xs'
                    : 'bg-[#EBDCB6] dark:bg-[#14352b] text-stone-800 dark:text-stone-200'
                }`}
              >
                <span>{isArabic ? 'الآيات المطابقة' : 'Matching Verses'} ({verseResults.length})</span>
                {isSearchingVerses && <Loader2 className="w-3 h-3 animate-spin" />}
              </button>
            </div>
          )}
        </div>

        {/* Modal Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin bg-[#FFFDF5] dark:bg-[#0c231d]">
          
          {/* Direct Page Jump Card (When numeric input 1-604) */}
          {directPageJump !== null && (
            <div
              onClick={() => handlePageJump(directPageJump)}
              className="p-3.5 rounded-2xl bg-gradient-to-r from-[#d4af37]/20 via-[#d4af37]/30 to-[#d4af37]/20 border-2 border-[#d4af37] flex items-center justify-between cursor-pointer shadow-md hover:scale-[1.01] transition-transform select-none"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#d4af37] text-stone-950 flex items-center justify-center font-bold text-base shadow-sm">
                  {directPageJump}
                </div>
                <div>
                  <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#845b16] dark:text-[#d4af37]" />
                    <span>
                      {isArabic
                        ? `الانتقال المباشر إلى صفحة ${toArabicNumeral(directPageJump)}`
                        : `Direct Jump to Page ${directPageJump}`}
                    </span>
                  </h4>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    {isArabic
                      ? 'اضغط هنا للفتح المباشر لصفحة المصحف'
                      : 'Click here to open this page in the reader'}
                  </p>
                </div>
              </div>
              <div className="text-xs font-bold text-[#845b16] dark:text-[#d4af37] flex items-center gap-1">
                <span>{isArabic ? 'فتح' : 'Open'}</span>
                {isArabic ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </div>
            </div>
          )}

          {/* ACTIVE QUERY RESULTS MODE */}
          {isQueryActive ? (
            <div className="space-y-4">
              
              {/* Scope 1: Matching Surahs Section */}
              {(searchFilterTab === 'all' || searchFilterTab === 'surahs') &&
                matchingSurahs.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between pb-1 border-b border-[#c5a059]/20">
                      <span className="font-bold text-xs uppercase tracking-wider text-[#845b16] dark:text-[#d4af37]">
                        {isArabic ? 'السور' : 'Surahs'} ({matchingSurahs.length})
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {matchingSurahs.map((surah) => {
                        const isCurrent = currentSurah?.number === surah.number;
                        return (
                          <div
                            key={surah.number}
                            onClick={() => handleSurahClick(surah)}
                            className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                              isCurrent
                                ? 'bg-[#F3E7C4] dark:bg-[#184639] border-[#c5a059] shadow-xs'
                                : 'bg-white dark:bg-[#14352b] border-[#c5a059]/20 hover:bg-[#FAF4E2] dark:hover:bg-[#1a4437] hover:border-[#c5a059]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-8 h-8 rounded-lg bg-[#EBDCB6] dark:bg-[#0f2922] flex items-center justify-center font-mono font-bold text-xs text-[#845b16] dark:text-[#d4af37]">
                                {surah.number}
                              </span>
                              <div>
                                <h4 className="font-amiri font-bold text-base text-stone-950 dark:text-stone-100 flex items-center gap-1.5 flex-wrap">
                                  <span>{isArabic ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}</span>
                                  <span className="font-sans text-xs text-stone-600 dark:text-stone-400 font-semibold">
                                    ({isArabic ? surah.nameEn : surah.nameAr})
                                  </span>
                                </h4>
                                <span className="text-xs text-stone-600 dark:text-stone-400">
                                  {surah.meaningEn ? `"${surah.meaningEn}" • ` : ''}
                                  {isArabic ? surah.typeAr : surah.typeEn} • {surah.versesCount}{' '}
                                  {isArabic ? 'آية' : 'Ayahs'}
                                </span>
                              </div>
                            </div>

                            <div className="text-end">
                              <span className="px-2.5 py-1 rounded-lg bg-[#F0E8D2] dark:bg-[#0f2922] font-mono font-bold text-xs text-stone-900 dark:text-[#d4af37]">
                                {isArabic ? `ص ${surah.startPage}` : `Page ${surah.startPage}`}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* Scope 2: Matching Verses (الآيات المطابقة) Section */}
              {(searchFilterTab === 'all' || searchFilterTab === 'verses') && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between pb-1 border-b border-[#c5a059]/20">
                    <span className="font-bold text-xs uppercase tracking-wider text-[#845b16] dark:text-[#d4af37] flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{isArabic ? 'الآيات المطابقة' : 'Matching Verses'} ({verseResults.length})</span>
                    </span>
                    {isSearchingVerses && (
                      <span className="text-[11px] text-stone-500 flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin text-[#d4af37]" />
                        <span>{isArabic ? 'جارٍ البحث...' : 'Searching...'}</span>
                      </span>
                    )}
                  </div>

                  {verseResults.length > 0 ? (
                    <div className="space-y-2">
                      {verseResults.map((verse) => {
                        const targetPage =
                          verse.pageNumber ||
                          getPageForSurahAyah(verse.surahNumber, verse.ayahNumber);

                        return (
                          <div
                            key={verse.verseKey}
                            onClick={() => handleAyahClick(verse)}
                            className="p-3.5 rounded-xl border border-[#c5a059]/30 bg-white dark:bg-[#14352b] hover:border-[#d4af37] hover:bg-[#FAF4E2] dark:hover:bg-[#1a4437] transition-all cursor-pointer shadow-xs space-y-2 select-none"
                          >
                            {/* Verse Header Badge */}
                            <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-300">
                              <div className="flex items-center gap-2">
                                <span className="font-bold font-mono px-2 py-0.5 rounded-md bg-[#d4af37]/20 text-[#845b16] dark:text-[#d4af37]">
                                  {verse.verseKey}
                                </span>
                                <span className="font-bold text-stone-900 dark:text-stone-100">
                                  {isArabic ? `سورة ${verse.surahNameAr}` : `Surah ${verse.surahNameEn}`}
                                </span>
                                <span>•</span>
                                <span>{isArabic ? `آية ${verse.ayahNumber}` : `Ayah ${verse.ayahNumber}`}</span>
                              </div>

                              <span className="px-2 py-0.5 rounded-md bg-[#F0E8D2] dark:bg-[#0f2922] font-mono font-bold text-stone-900 dark:text-[#d4af37]">
                                {isArabic ? `ص ${targetPage}` : `Page ${targetPage}`}
                              </span>
                            </div>

                            {/* Verse Arabic Text Snippet with Search Term Highlighted */}
                            <div
                              dir="rtl"
                              className="font-amiri text-lg text-right text-stone-950 dark:text-stone-100 leading-relaxed"
                            >
                              {renderHighlightedSnippet(verse.textArabic, verse.textHighlighted)}
                            </div>

                            {/* Verse English Translation (if available) */}
                            {verse.textEnglish && (
                              <div
                                dir="ltr"
                                className="text-xs text-left text-stone-600 dark:text-stone-300 italic pt-1 border-t border-stone-200 dark:border-stone-800"
                              >
                                {renderHighlightedSnippet(verse.textEnglish)}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : !isSearchingVerses && matchingSurahs.length === 0 && directPageJump === null ? (
                    <div className="py-8 text-center text-stone-500 text-xs space-y-1">
                      <p className="font-bold text-sm">
                        {isArabic ? 'لم يتم العثور على نتائج' : 'No matching results found'}
                      </p>
                      <p>
                        {isArabic
                          ? 'جرب البحث بكلمة أخرى أو برقم الصفحة (1-604)'
                          : 'Try another keyword, Surah name, or page number (1-604)'}
                      </p>
                    </div>
                  ) : null}
                </div>
              )}

            </div>
          ) : (
            /* DEFAULT BROWSING MODE (No active query: Surahs or Juz) */
            activeTab === 'surahs' ? (
              <div className="space-y-1.5">
                {SURAHS_META.map((surah) => {
                  const isCurrent = currentSurah?.number === surah.number;
                  return (
                    <div
                      key={surah.number}
                      onClick={() => handleSurahClick(surah)}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                        isCurrent
                          ? 'bg-[#F3E7C4] dark:bg-[#184639] border-[#c5a059] shadow-xs'
                          : 'bg-white dark:bg-[#14352b] border-[#c5a059]/20 hover:bg-[#FAF4E2] dark:hover:bg-[#1a4437] hover:border-[#c5a059]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-[#EBDCB6] dark:bg-[#0f2922] flex items-center justify-center font-mono font-bold text-xs text-[#845b16] dark:text-[#d4af37]">
                          {surah.number}
                        </span>
                        <div>
                          <h4 className="font-amiri font-bold text-base text-stone-950 dark:text-stone-100 flex items-center gap-1.5 flex-wrap">
                            <span>{isArabic ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}</span>
                            <span className="font-sans text-xs text-stone-600 dark:text-stone-400 font-semibold">
                              ({isArabic ? surah.nameEn : surah.nameAr})
                            </span>
                          </h4>
                          <span className="text-xs text-stone-600 dark:text-stone-400">
                            {surah.meaningEn ? `"${surah.meaningEn}" • ` : ''}
                            {isArabic ? surah.typeAr : surah.typeEn} • {surah.versesCount}{' '}
                            {isArabic ? 'آية' : 'Ayahs'}
                          </span>
                        </div>
                      </div>

                      <div className="text-end">
                        <span className="px-2.5 py-1 rounded-lg bg-[#F0E8D2] dark:bg-[#0f2922] font-mono font-bold text-xs text-stone-900 dark:text-[#d4af37]">
                          {isArabic ? `ص ${surah.startPage}` : `Page ${surah.startPage}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-1.5">
                {JUZ_META.map((juz) => {
                  const isCurrent = currentJuz?.number === juz.number;
                  const isDone = completedJuz.includes(juz.number);
                  return (
                    <div
                      key={juz.number}
                      onClick={() => handlePageJump(juz.startPage)}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                        isCurrent
                          ? 'bg-[#F3E7C4] dark:bg-[#184639] border-[#c5a059] shadow-xs'
                          : 'bg-white dark:bg-[#14352b] border-[#c5a059]/20 hover:bg-[#FAF4E2] dark:hover:bg-[#1a4437] hover:border-[#c5a059]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-[#EBDCB6] dark:bg-[#0f2922] flex items-center justify-center font-mono font-bold text-xs text-[#845b16] dark:text-[#d4af37]">
                          {juz.number}
                        </span>
                        <div className="flex items-center gap-2">
                          <h4 className="font-amiri font-bold text-base text-stone-950 dark:text-stone-100">
                            {isArabic ? juz.nameAr : juz.nameEn}
                          </h4>
                          {isDone && (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                              <Check className="w-3 h-3 text-emerald-700 dark:text-emerald-400 stroke-[3]" />
                              <span>{isArabic ? 'مكتمل' : 'Done'}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-end">
                        <span className="px-2.5 py-1 rounded-lg bg-[#F0E8D2] dark:bg-[#0f2922] font-mono font-bold text-xs text-stone-900 dark:text-[#d4af37]">
                          {isArabic ? `ص ${juz.startPage}` : `Page ${juz.startPage}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}

        </div>

      </div>
    </div>
  );
};
