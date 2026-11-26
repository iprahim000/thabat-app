import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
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
  Loader2,
  Bookmark,
  BookmarkCheck,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  SURAHS_META,
  JUZ_META,
  SurahMeta,
  JuzMeta,
  getPageForSurahAyah,
  getSurahForPage,
  getJuzForPage,
} from '../data/quranMeta';
import { ModalShell } from './ui/ModalShell';
import {
  searchQuran,
  getVerseTextOnDemand,
  QuranSearchResultItem,
  normalizeQuranSearchText,
} from '../lib/quranSearch';
import {
  getBookmarks,
  removeBookmark,
  saveBookmarks,
  QuranBookmark,
} from '../lib/bookmarks';
import { toArabicNumeral } from '../lib/quranApi';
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

const PAGE_SIZE = 30;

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
  const [activeTab, setActiveTab] = useState<'surahs' | 'juz' | 'bookmarks'>('surahs');
  const [searchFilterTab, setSearchFilterTab] = useState<'all' | 'surahs' | 'verses'>('all');
  
  // Search state
  const [verseResults, setVerseResults] = useState<QuranSearchResultItem[]>([]);
  const [totalVerseResults, setTotalVerseResults] = useState<number>(0);
  const [isSearchingVerses, setIsSearchingVerses] = useState<boolean>(false);
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const [loadedVerseTexts, setLoadedVerseTexts] = useState<Record<string, string>>({});
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Bookmarks state & 5s undo
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);
  const [undoDeleted, setUndoDeleted] = useState<{
    bookmark: QuranBookmark;
    index: number;
    expiresAt: number;
  } | null>(null);
  const [undoSecondsLeft, setUndoSecondsLeft] = useState<number>(0);
  const undoTimerRef = useRef<NodeJS.Timeout | null>(null);
  const undoCountdownRef = useRef<NodeJS.Timeout | null>(null);

  // Sync bookmarks from storage
  const reloadBookmarks = useCallback(() => {
    setBookmarks(getBookmarks());
  }, []);

  useEffect(() => {
    if (isOpen) {
      reloadBookmarks();
    }
  }, [isOpen, reloadBookmarks]);

  useEffect(() => {
    const handleChanged = () => reloadBookmarks();
    window.addEventListener('thabat_bookmarks_changed', handleChanged);
    return () => window.removeEventListener('thabat_bookmarks_changed', handleChanged);
  }, [reloadBookmarks]);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSearchFilterTab('all');
      setVerseResults([]);
      setTotalVerseResults(0);
      setVisibleLimit(PAGE_SIZE);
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
    const normalizedArabicQuery = normalizeQuranSearchText(trimmedQuery);

    return SURAHS_META.filter((surah) => {
      const normalizedSurahAr = normalizeQuranSearchText(surah.nameAr);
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

  // Offline Full-Text Quran Verse Search
  useEffect(() => {
    if (!isQueryActive || trimmedQuery.length < 2) {
      setVerseResults([]);
      setTotalVerseResults(0);
      setIsSearchingVerses(false);
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setIsSearchingVerses(true);

    debounceTimerRef.current = setTimeout(async () => {
      try {
        const { items, total } = await searchQuran(trimmedQuery, { limit: 120 });
        setVerseResults(items);
        setTotalVerseResults(total);
        setVisibleLimit(PAGE_SIZE);
      } catch (err) {
        console.warn('Offline verse search error:', err);
      } finally {
        setIsSearchingVerses(false);
      }
    }, 220);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [trimmedQuery, isQueryActive]);

  // On-demand verse text loader for currently displayed results
  useEffect(() => {
    if (verseResults.length === 0) return;
    const visible = verseResults.slice(0, visibleLimit);
    let isCancelled = false;

    visible.forEach((item) => {
      if (!loadedVerseTexts[item.verseKey]) {
        getVerseTextOnDemand(item.page, item.verseKey).then((txt) => {
          if (!isCancelled && txt) {
            setLoadedVerseTexts((prev) => ({ ...prev, [item.verseKey]: txt }));
          }
        }).catch(() => {});
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [verseResults, visibleLimit, loadedVerseTexts]);

  if (!isOpen) return null;

  // Handle clicking on an Ayah result
  const handleAyahClick = (item: QuranSearchResultItem) => {
    triggerSelectionHaptic();
    const targetPage = item.page || getPageForSurahAyah(item.surahNumber, item.ayahNumber);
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

  // Handle deleting bookmark with 5s undo
  const handleDeleteBookmark = (b: QuranBookmark, index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    triggerSelectionHaptic();

    // If there's already an undo pending, finalize it now
    if (undoDeleted) {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      if (undoCountdownRef.current) clearInterval(undoCountdownRef.current);
      removeBookmark(undoDeleted.bookmark.page);
    }

    // Optimistically remove from local state
    const nextList = bookmarks.filter((item) => item.page !== b.page);
    setBookmarks(nextList);

    const expiresAt = Date.now() + 5000;
    setUndoDeleted({ bookmark: b, index, expiresAt });
    setUndoSecondsLeft(5);

    // Countdown interval
    undoCountdownRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setUndoSecondsLeft(remaining);
      if (remaining <= 0 && undoCountdownRef.current) {
        clearInterval(undoCountdownRef.current);
      }
    }, 500);

    // Commit deletion after 5 seconds
    undoTimerRef.current = setTimeout(() => {
      removeBookmark(b.page);
      setUndoDeleted(null);
      if (undoCountdownRef.current) clearInterval(undoCountdownRef.current);
    }, 5000);
  };

  const handleUndoDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerSelectionHaptic();
    if (!undoDeleted) return;

    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    if (undoCountdownRef.current) clearInterval(undoCountdownRef.current);

    // Restore bookmark back into bookmarks list
    const current = getBookmarks();
    const restored = [...current.filter((item) => item.page !== undoDeleted.bookmark.page)];
    restored.splice(Math.min(undoDeleted.index, restored.length), 0, undoDeleted.bookmark);
    saveBookmarks(restored);
    setBookmarks(restored);
    setUndoDeleted(null);
  };

  // Highlight matching keywords inside verse snippet
  const renderHighlightedSnippet = (text: string) => {
    if (!trimmedQuery || !text) return text;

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
          <mark className="bg-[var(--accent-soft)] text-[var(--accent-soft-text)] font-bold px-1 rounded-xs">{match}</mark>
          {after}
        </span>
      );
    }

    // Try Arabic normalized match
    const normText = normalizeQuranSearchText(text);
    const normQ = normalizeQuranSearchText(trimmedQuery);
    const aIdx = normText.indexOf(normQ);
    if (aIdx !== -1) {
      const before = text.slice(0, aIdx);
      const match = text.slice(aIdx, aIdx + trimmedQuery.length);
      const after = text.slice(aIdx + trimmedQuery.length);
      return (
        <span>
          {before}
          <mark className="bg-[var(--accent-soft)] text-[var(--accent-soft-text)] font-bold px-1 rounded-xs">{match}</mark>
          {after}
        </span>
      );
    }

    return text;
  };

  const visibleVerses = verseResults.slice(0, visibleLimit);

  const headerContent = (
    <div className="space-y-2.5">
      {/* Search Input Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute start-3 top-3 pointer-events-none" />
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
          className="w-full ps-9 pe-9 py-2 text-sm rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--focus-ring)]"
        />
        {isQueryActive && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute end-3 top-2.5 p-0.5 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer min-h-[32px] min-w-[32px] flex items-center justify-center"
            title={isArabic ? 'مسح البحث' : 'Clear search'}
            aria-label={isArabic ? 'مسح البحث' : 'Clear search'}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* If NOT searching: Tabs for Surahs vs Juz vs Bookmarks */}
      {!isQueryActive ? (
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('surahs')}
            className={`min-h-[44px] py-1.5 px-2 rounded-xl font-bold text-xs transition-colors cursor-pointer text-center ${
              activeTab === 'surahs'
                ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                : 'bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--surface-soft)]'
            }`}
          >
            {isArabic ? 'السور (114)' : 'Surahs (114)'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('juz')}
            className={`min-h-[44px] py-1.5 px-2 rounded-xl font-bold text-xs transition-colors cursor-pointer text-center ${
              activeTab === 'juz'
                ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                : 'bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--surface-soft)]'
            }`}
          >
            {isArabic ? 'الأجزاء (30)' : 'Juz (30)'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bookmarks')}
            className={`min-h-[44px] py-1.5 px-2 rounded-xl font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 text-center ${
              activeTab === 'bookmarks'
                ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                : 'bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--surface-soft)]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 shrink-0" />
            <span>{isArabic ? 'العلامات' : 'Bookmarks'}</span>
            {bookmarks.length > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                activeTab === 'bookmarks'
                  ? 'bg-[var(--hero-pill-bg)] text-[var(--on-primary)]'
                  : 'bg-[var(--badge-bg)] text-[var(--badge-text)]'
              }`}>
                {bookmarks.length}
              </span>
            )}
          </button>
        </div>
      ) : (
        /* If searching: Results filter tabs (All / Surahs / Verses) */
        <div className="flex items-center gap-1.5 text-xs overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setSearchFilterTab('all')}
            className={`min-h-[44px] px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
              searchFilterTab === 'all'
                ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                : 'bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--surface-soft)]'
            }`}
          >
            {isArabic ? 'الكل' : 'All'} ({matchingSurahs.length + (totalVerseResults || verseResults.length)})
          </button>
          <button
            type="button"
            onClick={() => setSearchFilterTab('surahs')}
            className={`min-h-[44px] px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
              searchFilterTab === 'surahs'
                ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                : 'bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--surface-soft)]'
            }`}
          >
            {isArabic ? 'السور' : 'Surahs'} ({matchingSurahs.length})
          </button>
          <button
            type="button"
            onClick={() => setSearchFilterTab('verses')}
            className={`min-h-[44px] px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1 ${
              searchFilterTab === 'verses'
                ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                : 'bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--surface-soft)]'
            }`}
          >
            <span>{isArabic ? 'الآيات المطابقة' : 'Matching Verses'} ({totalVerseResults || verseResults.length})</span>
            {isSearchingVerses && <Loader2 className="w-3 h-3 animate-spin" />}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      variant="sheet"
      maxWidthClass="max-w-xl"
      dir={isArabic ? 'rtl' : 'ltr'}
      title={
        <span className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[var(--accent-fg)] shrink-0" />
          <span className="font-amiri font-bold text-lg sm:text-xl text-[var(--text)]">
            {isArabic ? 'فهرس المصحف الشريف' : 'Noble Quran Index & Search'}
          </span>
        </span>
      }
      headerContent={headerContent}
      bodyClassName="p-3 space-y-3 bg-[var(--surface)]"
    >
      {/* Direct Page Jump Card (When numeric input 1-604) */}
      {directPageJump !== null && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => handlePageJump(directPageJump)}
          onKeyDown={(e) => { if (e.key === 'Enter') handlePageJump(directPageJump); }}
          className="p-3.5 rounded-2xl bg-[var(--accent-soft)] border-2 border-[var(--border-strong)] flex items-center justify-between cursor-pointer shadow-md hover:scale-[1.01] transition-transform select-none min-h-[44px]"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] flex items-center justify-center font-bold text-base shadow-sm">
              {directPageJump}
            </div>
            <div>
              <h4 className="font-bold text-sm text-[var(--text)] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[var(--accent-fg)]" />
                <span>
                  {isArabic
                    ? `الانتقال المباشر إلى صفحة ${toArabicNumeral(directPageJump)}`
                    : `Direct Jump to Page ${directPageJump}`}
                </span>
              </h4>
              <p className="text-xs text-[var(--text-muted)]">
                {isArabic
                  ? 'اضغط هنا للفتح المباشر لصفحة المصحف'
                  : 'Click here to open this page in the reader'}
              </p>
            </div>
          </div>
          <div className="text-xs font-bold text-[var(--accent-fg)] flex items-center gap-1">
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
                <div className="flex items-center justify-between pb-1 border-b border-[var(--border-subtle)]">
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--accent-fg)]">
                    {isArabic ? 'السور' : 'Surahs'} ({matchingSurahs.length})
                  </span>
                </div>

                <div className="space-y-1.5">
                  {matchingSurahs.map((surah) => {
                    const isCurrent = currentSurah?.number === surah.number;
                    return (
                      <div
                        key={surah.number}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleSurahClick(surah)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleSurahClick(surah); }}
                        className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer min-h-[44px] ${
                          isCurrent
                            ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] shadow-xs'
                            : 'bg-[var(--surface-2)] border-[var(--border-subtle)] hover:bg-[var(--surface-soft)] hover:border-[var(--border)]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-lg bg-[var(--icon-tile-bg)] border border-[var(--border-subtle)] flex items-center justify-center font-mono font-bold text-xs text-[var(--icon-fg)]">
                            {surah.number}
                          </span>
                          <div>
                            <h4 className="font-amiri font-bold text-base text-[var(--text)] flex items-center gap-1.5 flex-wrap">
                              <span>{isArabic ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}</span>
                              <span className="font-sans text-xs text-[var(--text-muted)] font-semibold">
                                ({isArabic ? surah.nameEn : surah.nameAr})
                              </span>
                            </h4>
                            <span className="text-xs text-[var(--text-muted)]">
                              {surah.meaningEn ? `"${surah.meaningEn}" • ` : ''}
                              {isArabic ? surah.typeAr : surah.typeEn} • {surah.versesCount}{' '}
                              {isArabic ? 'آية' : 'Ayahs'}
                            </span>
                          </div>
                        </div>

                        <div className="text-end">
                          <span className="px-2.5 py-1 rounded-lg bg-[var(--badge-bg)] border border-[var(--badge-border)] font-mono font-bold text-xs text-[var(--badge-text)]">
                            {isArabic ? `ص ${surah.startPage}` : `Page ${surah.startPage}`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Scope 2: Matching Verses Section (Pure Offline) */}
          {(searchFilterTab === 'all' || searchFilterTab === 'verses') && (
            <div className="space-y-2">
              <div className="flex items-center justify-between pb-1 border-b border-[var(--border-subtle)]">
                <span className="font-bold text-xs uppercase tracking-wider text-[var(--accent-fg)] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>
                    {isArabic ? 'الآيات المطابقة' : 'Matching Verses'} ({totalVerseResults || verseResults.length})
                  </span>
                </span>
                {isSearchingVerses && (
                  <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin text-[var(--accent-fg)]" />
                    <span>{isArabic ? 'جارٍ البحث دون إنترنت...' : 'Searching offline...'}</span>
                  </span>
                )}
              </div>

              {verseResults.length > 0 ? (
                <div className="space-y-2">
                  {visibleVerses.map((verse) => {
                    const targetPage = verse.page || getPageForSurahAyah(verse.surahNumber, verse.ayahNumber);
                    const displayText = loadedVerseTexts[verse.verseKey] || verse.text;

                    return (
                      <div
                        key={verse.verseKey}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleAyahClick(verse)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleAyahClick(verse); }}
                        className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-soft)] transition-all cursor-pointer shadow-xs space-y-2 select-none min-h-[44px]"
                      >
                        {/* Verse Header Badge */}
                        <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                          <div className="flex items-center gap-2">
                            <span className="font-bold font-mono px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                              {verse.verseKey}
                            </span>
                            <span className="font-bold text-[var(--text)]">
                              {isArabic ? `سورة ${verse.surahNameAr}` : `Surah ${verse.surahNameEn}`}
                            </span>
                            <span>•</span>
                            <span>{isArabic ? `آية ${verse.ayahNumber}` : `Ayah ${verse.ayahNumber}`}</span>
                          </div>

                          <span className="px-2 py-0.5 rounded-md bg-[var(--badge-bg)] border border-[var(--badge-border)] font-mono font-bold text-[var(--badge-text)]">
                            {isArabic ? `ص ${targetPage}` : `Page ${targetPage}`}
                          </span>
                        </div>

                        {/* Verse Arabic Text Snippet with Search Term Highlighted */}
                        <div
                          dir="rtl"
                          className="font-amiri text-lg text-right text-[var(--text)] leading-relaxed"
                        >
                          {displayText ? (
                            renderHighlightedSnippet(displayText)
                          ) : (
                            <span className="text-[var(--text-muted)] text-sm italic font-sans flex items-center gap-1.5">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-fg)]" />
                              <span>{isArabic ? 'تحميل نص الآية...' : 'Loading text...'}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Load More Button (Pagination) */}
                  {visibleLimit < verseResults.length && (
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                      className="w-full py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-soft)] text-[var(--text)] text-xs font-bold transition-colors cursor-pointer min-h-[44px] flex items-center justify-center gap-1.5"
                    >
                      <span>
                        {isArabic
                          ? `عرض المزيد (+${Math.min(PAGE_SIZE, verseResults.length - visibleLimit)})`
                          : `Show more (+${Math.min(PAGE_SIZE, verseResults.length - visibleLimit)})`}
                      </span>
                    </button>
                  )}
                </div>
              ) : !isSearchingVerses && matchingSurahs.length === 0 && directPageJump === null ? (
                <div className="py-8 text-center text-[var(--text-muted)] text-xs space-y-1">
                  <p className="font-bold text-sm text-[var(--text)]">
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
        /* DEFAULT BROWSING MODE (No active query: Surahs, Juz, or Bookmarks) */
        activeTab === 'surahs' ? (
          <div className="space-y-1.5">
            {SURAHS_META.map((surah) => {
              const isCurrent = currentSurah?.number === surah.number;
              return (
                <div
                  key={surah.number}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSurahClick(surah)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSurahClick(surah); }}
                  className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer min-h-[44px] ${
                    isCurrent
                      ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] shadow-xs'
                      : 'bg-[var(--surface-2)] border-[var(--border-subtle)] hover:bg-[var(--surface-soft)] hover:border-[var(--border)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-[var(--icon-tile-bg)] border border-[var(--border-subtle)] flex items-center justify-center font-mono font-bold text-xs text-[var(--icon-fg)]">
                      {surah.number}
                    </span>
                    <div>
                      <h4 className="font-amiri font-bold text-base text-[var(--text)] flex items-center gap-1.5 flex-wrap">
                        <span>{isArabic ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}</span>
                        <span className="font-sans text-xs text-[var(--text-muted)] font-semibold">
                          ({isArabic ? surah.nameEn : surah.nameAr})
                        </span>
                      </h4>
                      <span className="text-xs text-[var(--text-muted)]">
                        {surah.meaningEn ? `"${surah.meaningEn}" • ` : ''}
                        {isArabic ? surah.typeAr : surah.typeEn} • {surah.versesCount}{' '}
                        {isArabic ? 'آية' : 'Ayahs'}
                      </span>
                    </div>
                  </div>

                  <div className="text-end">
                    <span className="px-2.5 py-1 rounded-lg bg-[var(--badge-bg)] border border-[var(--badge-border)] font-mono font-bold text-xs text-[var(--badge-text)]">
                      {isArabic ? `ص ${surah.startPage}` : `Page ${surah.startPage}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : activeTab === 'juz' ? (
          <div className="space-y-1.5">
            {JUZ_META.map((juz) => {
              const isCurrent = currentJuz?.number === juz.number;
              const isDone = completedJuz.includes(juz.number);
              return (
                <div
                  key={juz.number}
                  role="button"
                  tabIndex={0}
                  onClick={() => handlePageJump(juz.startPage)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handlePageJump(juz.startPage); }}
                  className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer min-h-[44px] ${
                    isCurrent
                      ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] shadow-xs'
                      : 'bg-[var(--surface-2)] border-[var(--border-subtle)] hover:bg-[var(--surface-soft)] hover:border-[var(--border)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-[var(--icon-tile-bg)] border border-[var(--border-subtle)] flex items-center justify-center font-mono font-bold text-xs text-[var(--icon-fg)]">
                      {juz.number}
                    </span>
                    <div className="flex items-center gap-2">
                      <h4 className="font-amiri font-bold text-base text-[var(--text)]">
                        {isArabic ? juz.nameAr : juz.nameEn}
                      </h4>
                      {isDone && (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--success-soft)] text-[var(--success-soft-text)]">
                          <Check className="w-3 h-3 stroke-[3]" />
                          <span>{isArabic ? 'مكتمل' : 'Done'}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-end">
                    <span className="px-2.5 py-1 rounded-lg bg-[var(--badge-bg)] border border-[var(--badge-border)] font-mono font-bold text-xs text-[var(--badge-text)]">
                      {isArabic ? `ص ${juz.startPage}` : `Page ${juz.startPage}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Bookmarks (العلامات) Tab */
          <div className="space-y-3">
            {/* Undo Banner if an item was deleted */}
            {undoDeleted && (
              <div className="p-3 rounded-xl bg-[var(--warning-soft)] border border-[var(--border-strong)] text-[var(--text)] flex items-center justify-between gap-2 animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="text-xs font-medium flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[var(--warning)] shrink-0" />
                  <span>
                    {isArabic
                      ? `تم حذف العلامة (صفحة ${undoDeleted.bookmark.page}) • تراجع خلال ${undoSecondsLeft}ث`
                      : `Bookmark deleted (Page ${undoDeleted.bookmark.page}) • Undo in ${undoSecondsLeft}s`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="min-h-[44px] px-3 py-1 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>{isArabic ? 'تراجع' : 'Undo'}</span>
                </button>
              </div>
            )}

            {bookmarks.length > 0 ? (
              <div className="space-y-2">
                {bookmarks.map((b, index) => {
                  const surah = getSurahForPage(b.page);
                  const juz = getJuzForPage(b.page);
                  const dateStr = b.createdAt
                    ? new Date(b.createdAt).toLocaleDateString(isArabic ? 'ar-SA' : 'en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : '';

                  return (
                    <div
                      key={`${b.page}-${b.createdAt}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => handlePageJump(b.page)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handlePageJump(b.page); }}
                      className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-soft)] transition-all cursor-pointer shadow-xs flex items-center justify-between gap-3 min-h-[44px]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center font-bold text-sm shrink-0">
                          <BookmarkCheck className="w-5 h-5 fill-current" />
                        </div>
                        <div>
                          <h4 className="font-amiri font-bold text-base text-[var(--text)] flex items-center gap-2">
                            <span>{isArabic ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}</span>
                            <span className="font-sans text-xs px-2 py-0.5 rounded-md bg-[var(--badge-bg)] border border-[var(--badge-border)] text-[var(--badge-text)] font-bold">
                              {isArabic ? `ص ${b.page}` : `Page ${b.page}`}
                            </span>
                          </h4>
                          <div className="text-xs text-[var(--text-muted)] flex items-center gap-2 pt-0.5">
                            <span>{isArabic ? `الجزء ${juz.number}` : `Juz ${juz.number}`}</span>
                            {dateStr && (
                              <>
                                <span>•</span>
                                <span>{dateStr}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Delete bookmark button */}
                        <button
                          type="button"
                          onClick={(e) => handleDeleteBookmark(b, index, e)}
                          title={isArabic ? 'حذف العلامة' : 'Delete bookmark'}
                          aria-label={isArabic ? 'حذف العلامة' : 'Delete bookmark'}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 px-4 text-center space-y-3 bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl max-w-sm mx-auto">
                <div className="w-12 h-12 rounded-full bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center mx-auto">
                  <Bookmark className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="font-amiri font-bold text-base text-[var(--text)]">
                    {isArabic ? 'لا توجد علامات مرجعية محفوظة' : 'No Bookmarks Saved Yet'}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] font-tajawal leading-relaxed">
                    {isArabic
                      ? 'اضغط على أيقونة العلامة (🔖) في شريط المصحف لحفظ أي صفحة والرجوع إليها مباشرة في أي وقت.'
                      : 'Tap the bookmark icon in the Quran toolbar to save any page for quick reference.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )
      )}
    </ModalShell>
  );
};
