import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  X,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Share2,
  Sparkles,
  ArrowUpDown,
  Filter,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import {
  SURAHS_META,
  JUZ_META,
  HIZB_META,
  SurahMeta,
  getSurahForRenderedPage,
  getSurahForPage,
  getJuzForPage,
  getHizbNumberForPage,
  getSurahsSortedAlphabetically,
} from '../data/quranMeta';
import {
  QuranVerse,
  fetchTajweedPage,
  getCachedPageVerses,
  fetchPageTranslations,
  cleanTranslationText,
  formatQuranVerseHtml,
  toArabicNumeral,
} from '../lib/quranApi';
import {
  OFFLINE_TRANSLATIONS_EN,
  searchThematicVersesEn,
  CuratedEnglishVerse,
} from '../data/offlineEnglishQuran';
import { verseAudio, AudioPlaybackState } from '../lib/verseAudioService';
import { ENABLE_VERSE_AUDIO } from '../config';
import { EnglishVerseActionModal, EnglishVerseActionTarget } from './EnglishVerseActionModal';
import type { VerseShareData } from './VerseShareModal';
const VerseShareModal = React.lazy(() => import('./VerseShareModal').then(m => ({ default: m.VerseShareModal })));
import { QuranStudyPanel, StudyTab } from './QuranStudyPanel';
import { ModalShell } from './ui/ModalShell';
import { triggerSuccessHaptic, triggerSelectionHaptic } from '../lib/haptics';

interface EnglishQuranReaderProps {
  currentPage: number;
  onPageChange: (newPage: number) => void;
  bookmarkedPage: number | null;
  onToggleBookmark: () => void;
  recordPageRead?: (page: number) => void;
}

export const EnglishQuranReader: React.FC<EnglishQuranReaderProps> = ({
  currentPage,
  onPageChange,
  bookmarkedPage,
  onToggleBookmark,
  recordPageRead,
}) => {
  // Page verses state
  const [verses, setVerses] = useState<QuranVerse[]>(() => {
    return getCachedPageVerses(currentPage) || [];
  });
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState<boolean>(!getCachedPageVerses(currentPage));

  // Modals & Drawers
  const [showIndexModal, setShowIndexModal] = useState<boolean>(false);
  const [indexSortBy, setIndexSortBy] = useState<'chronological' | 'alphabetical'>('chronological');
  const [indexTab, setIndexTab] = useState<'surahs' | 'juz' | 'hizb'>('surahs');
  const [indexSearchQuery, setIndexSearchQuery] = useState<string>('');

  // Search feature across Quran
  const [showSearchModal, setShowSearchModal] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchResults, setSearchResults] = useState<CuratedEnglishVerse[]>([]);

  // Verse Action Modal
  const [actionVerse, setActionVerse] = useState<EnglishVerseActionTarget | null>(null);

  // Verse Share Modal
  const [shareData, setShareData] = useState<VerseShareData | null>(null);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);

  // Tafsir Study Panel modal
  const [tafsirVerse, setTafsirVerse] = useState<QuranVerse | null>(null);
  const [showTafsirModal, setShowTafsirModal] = useState<boolean>(false);

  // Audio Playback
  const [audioState, setAudioState] = useState<AudioPlaybackState>({
    isPlaying: false,
    verseKey: null,
    currentTime: 0,
    duration: 0,
    reciterId: 'alafasy',
    isLoading: false,
  });

  // Track highlighted verse from search jump
  const [highlightedVerseKey, setHighlightedVerseKey] = useState<string | null>(null);

  // Font Size Level: 1 = Compact, 2 = Standard, 3 = Large, 4 = Extra Large
  const [fontSizeLevel, setFontSizeLevel] = useState<number>(() => {
    const saved = localStorage.getItem('thabat_english_quran_font_size');
    return saved ? Math.min(4, Math.max(1, parseInt(saved, 10))) : 2;
  });

  const handleFontSizeChange = (delta: number) => {
    setFontSizeLevel((prev) => {
      const next = Math.max(1, Math.min(4, prev + delta));
      localStorage.setItem('thabat_english_quran_font_size', next.toString());
      triggerSelectionHaptic();
      return next;
    });
  };

  // Touch Swipe Gesture Tracking for Mobile Navigation
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    // Minimum swipe threshold of 50px, ensuring horizontal intent dominates vertical scroll
    if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
      if (deltaX < 0 && currentPage < 604) {
        // Swiped Left -> Advance to Next Page
        onPageChange(currentPage + 1);
        triggerSelectionHaptic();
      } else if (deltaX > 0 && currentPage > 1) {
        // Swiped Right -> Return to Previous Page
        onPageChange(currentPage - 1);
        triggerSelectionHaptic();
      }
    }
  };

  // Subscribe to audio player changes
  useEffect(() => {
    const unsub = verseAudio.subscribe((state) => {
      setAudioState(state);
    });
    return () => unsub();
  }, []);

  // Fetch Page Verses and Page Translations
  useEffect(() => {
    let active = true;
    const cached = getCachedPageVerses(currentPage);
    if (cached && cached.length > 0) {
      setVerses(cached);
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }

    const loadPage = async () => {
      try {
        const vList = await fetchTajweedPage(currentPage);
        if (!active) return;
        setVerses(vList);
        setIsLoading(false);

        // Fetch translations for this page in background or load from cache
        const cachedTrans = localStorage.getItem(`thabat_trans_en_p_${currentPage}`);
        if (cachedTrans) {
          try {
            setTranslations((prev) => ({ ...prev, ...JSON.parse(cachedTrans) }));
          } catch {}
        }

        const transData = await fetchPageTranslations(currentPage, 20);
        if (active && transData && Object.keys(transData).length > 0) {
          setTranslations((prev) => {
            const merged = { ...prev, ...transData };
            try {
              localStorage.setItem(`thabat_trans_en_p_${currentPage}`, JSON.stringify(merged));
            } catch {}
            return merged;
          });
        }
      } catch (err) {
        console.error('Failed to load page in English reader:', err);
        if (active) setIsLoading(false);
      }
    };

    loadPage();
    if (recordPageRead) {
      recordPageRead(currentPage);
    }

    return () => {
      active = false;
    };
  }, [currentPage, recordPageRead]);

  // Active Surah & Juz Meta
  const currentSurah = useMemo(() => {
    return verses.length > 0
      ? getSurahForRenderedPage(currentPage, verses)
      : getSurahForPage(currentPage);
  }, [currentPage, verses]);

  const currentJuz = useMemo(() => getJuzForPage(currentPage), [currentPage]);
  const currentHizb = useMemo(() => getHizbNumberForPage(currentPage), [currentPage]);

  // Clean English translation helper for a verse
  const getVerseEnglishText = (verseKey: string): string => {
    if (translations[verseKey]) {
      return cleanTranslationText(translations[verseKey]);
    }
    if (OFFLINE_TRANSLATIONS_EN[verseKey]) {
      return OFFLINE_TRANSLATIONS_EN[verseKey];
    }
    return 'Loading English translation...';
  };

  // Strip HTML tags for clean copy
  const getCleanArabicText = (rawHtml: string): string => {
    return rawHtml
      .replace(/<tajweed[^>]*>(.*?)<\/tajweed>/gi, '$1')
      .replace(/<span[^>]*>(.*?)<\/span>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&')
      .trim();
  };

  // Surah list for Index modal
  const sortedSurahs = useMemo(() => {
    const list = indexSortBy === 'alphabetical' ? getSurahsSortedAlphabetically() : SURAHS_META;
    if (!indexSearchQuery.trim()) return list;
    const q = indexSearchQuery.trim().toLowerCase();
    return list.filter(
      (s) =>
        s.nameEn.toLowerCase().includes(q) ||
        s.meaningEn.toLowerCase().includes(q) ||
        s.nameAr.includes(indexSearchQuery.trim()) ||
        String(s.number).includes(q) ||
        String(s.startPage).includes(q)
    );
  }, [indexSortBy, indexSearchQuery]);

  // Search Quran handler
  const handlePerformSearch = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    // Instant curated thematic match
    const thematicMatches = searchThematicVersesEn(query);
    setSearchResults(thematicMatches);
    setIsSearching(false);
  };

  const handleSelectSearchResult = (result: CuratedEnglishVerse) => {
    setShowSearchModal(false);
    onPageChange(result.pageNumber);
    setHighlightedVerseKey(result.verseKey);
    setTimeout(() => {
      const el = document.getElementById(`verse-card-${result.verseKey}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 400);
  };

  // Open Verse Action Modal
  const handleVerseClick = (verse: QuranVerse) => {
    triggerSelectionHaptic();
    const [sNumStr, aNumStr] = verse.verse_key.split(':');
    const sNum = parseInt(sNumStr, 10);
    const aNum = parseInt(aNumStr, 10);
    const surahMeta = SURAHS_META.find((s) => s.number === sNum) || currentSurah;

    setActionVerse({
      verseKey: verse.verse_key,
      textArabic: getCleanArabicText(verse.text_uthmani_tajweed),
      textEnglish: getVerseEnglishText(verse.verse_key),
      surahNumber: sNum,
      ayahNumber: aNum,
      surahNameEn: surahMeta.nameEn,
      surahNameAr: surahMeta.nameAr,
      surahMeaningEn: surahMeta.meaningEn,
      pageNumber: currentPage,
    });
  };

  // Open Verse Share Modal
  const handleOpenShare = (verse: QuranVerse) => {
    const [sNumStr, aNumStr] = verse.verse_key.split(':');
    const sNum = parseInt(sNumStr, 10);
    const aNum = parseInt(aNumStr, 10);
    const surahMeta = SURAHS_META.find((s) => s.number === sNum) || currentSurah;

    setShareData({
      textAr: getCleanArabicText(verse.text_uthmani_tajweed),
      textEn: getVerseEnglishText(verse.verse_key),
      referenceAr: `سورة ${surahMeta.nameAr} - آية ${toArabicNumeral(aNum)}`,
      referenceEn: `Surah ${surahMeta.nameEn} • Verse ${aNum}`,
    });
    setShowShareModal(true);
  };

  // Group verses by Surah on current page
  const verseGroups = useMemo(() => {
    const groups: { surahMeta: SurahMeta; verses: QuranVerse[] }[] = [];
    verses.forEach((verse) => {
      const sNum = parseInt(verse.verse_key.split(':')[0], 10);
      const meta = SURAHS_META.find((s) => s.number === sNum) || currentSurah;
      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.surahMeta.number === sNum) {
        lastGroup.verses.push(verse);
      } else {
        groups.push({ surahMeta: meta, verses: [verse] });
      }
    });
    return groups;
  }, [verses, currentSurah]);

  const arabicSizeClass =
    fontSizeLevel === 1
      ? 'text-xl sm:text-2xl leading-[2.1]'
      : fontSizeLevel === 2
      ? 'text-2xl sm:text-[26px] leading-[2.3]'
      : fontSizeLevel === 3
      ? 'text-[26px] sm:text-3xl leading-[2.4]'
      : 'text-3xl sm:text-4xl leading-[2.5]';

  const englishSizeClass =
    fontSizeLevel === 1
      ? 'text-sm sm:text-base leading-relaxed'
      : fontSizeLevel === 2
      ? 'text-base sm:text-[17px] leading-relaxed'
      : fontSizeLevel === 3
      ? 'text-lg sm:text-xl leading-relaxed'
      : 'text-xl sm:text-2xl leading-relaxed';

  return (
    <div
      className="w-full max-w-4xl mx-auto space-y-4 touch-pan-y"
      dir="ltr"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 
        ========================================================================
        TOP TOOLBAR & QUICK NAVIGATION (LTR English Oriented)
        ========================================================================
      */}
      <div className="bg-[var(--toolbar-bg)] border border-[var(--toolbar-border)] rounded-2xl p-3 sm:p-4 shadow-md flex flex-wrap items-center justify-between gap-2.5">
        
        {/* Left: Index & Search Triggers */}
        <div className="flex items-center gap-2">
          {/* Index Trigger */}
          <button
            type="button"
            onClick={() => setShowIndexModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] border border-[var(--border)] text-[var(--text)] font-medium text-xs transition-colors cursor-pointer"
            title="Browse Surahs & Chapters"
          >
            <BookOpen className="w-4 h-4 text-[var(--accent-fg)]" />
            <span className="font-semibold">Surah Index</span>
          </button>

          {/* Search Trigger */}
          <button
            type="button"
            onClick={() => setShowSearchModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] border border-[var(--border)] text-[var(--text)] font-medium text-xs transition-colors cursor-pointer"
            title="Search Quran by English keywords"
          >
            <Search className="w-4 h-4 text-[var(--accent-fg)]" />
            <span className="hidden xs:inline text-[var(--text-muted)]">Search keywords...</span>
          </button>
        </div>

        {/* Center: Current Location Breadcrumb */}
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2 py-1 rounded-lg bg-[var(--badge-bg)] text-[var(--badge-text)] font-bold border border-[var(--badge-border)] font-mono">
            {currentJuz.nameEn}
          </span>
          <span className="text-[var(--text-muted)]">•</span>
          <span className="text-[var(--text-muted)] font-medium">Hizb {currentHizb}</span>
          <span className="text-[var(--text-muted)]">•</span>
          <span className="text-[var(--accent-fg)] font-semibold font-mono">Page {currentPage} of 604</span>
        </div>

        {/* Right: Font Size, Page Navigation & Bookmark */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Smart Font Size Adjuster (+ / -) */}
          <div
            className="flex items-center bg-[var(--surface-2)] rounded-xl p-0.5 sm:p-1 border border-[var(--border)] text-xs select-none"
            title="Adjust Quran Text Size"
          >
            <button
              type="button"
              disabled={fontSizeLevel <= 1}
              onClick={() => handleFontSizeChange(-1)}
              className="px-2 py-0.5 font-bold text-[var(--text)] disabled:opacity-30 hover:bg-[var(--surface-soft)] rounded-lg cursor-pointer"
              title="Decrease Font Size"
            >
              A-
            </button>
            <span className="text-[11px] font-mono px-1 font-bold text-[var(--accent-fg)]">
              {fontSizeLevel === 1 ? 'S' : fontSizeLevel === 2 ? 'M' : fontSizeLevel === 3 ? 'L' : 'XL'}
            </span>
            <button
              type="button"
              disabled={fontSizeLevel >= 4}
              onClick={() => handleFontSizeChange(1)}
              className="px-2 py-0.5 font-bold text-[var(--text)] disabled:opacity-30 hover:bg-[var(--surface-soft)] rounded-lg cursor-pointer"
              title="Increase Font Size"
            >
              A+
            </button>
          </div>

          {/* Prev Page */}
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="p-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] border border-[var(--border)] text-[var(--text)] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4 text-[var(--accent-fg)]" />
          </button>

          {/* Next Page */}
          <button
            type="button"
            disabled={currentPage >= 604}
            onClick={() => onPageChange(currentPage + 1)}
            className="p-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] border border-[var(--border)] text-[var(--text)] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4 text-[var(--accent-fg)]" />
          </button>

          {/* Bookmark Button */}
          <button
            type="button"
            onClick={onToggleBookmark}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              bookmarkedPage === currentPage
                ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--border-strong)]'
                : 'bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] text-[var(--text)] border-[var(--border)]'
            }`}
            title={bookmarkedPage === currentPage ? 'Bookmarked' : 'Bookmark Page'}
          >
            {bookmarkedPage === currentPage ? (
              <BookmarkCheck className="w-4 h-4" />
            ) : (
              <Bookmark className="w-4 h-4 text-[var(--accent-fg)]" />
            )}
          </button>
        </div>

      </div>

      {/* 
        ========================================================================
        ACTIVE RECITER PLAYBACK BAR (when playing audio)
        ========================================================================
      */}
      {ENABLE_VERSE_AUDIO && audioState.isPlaying && audioState.verseKey && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-3 px-4 flex items-center justify-between shadow-md animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[var(--icon-tile-bg)] border border-[var(--border)] flex items-center justify-center text-[var(--icon-fg)] animate-pulse">
              <Volume2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--text)]">
                Playing Verse <span className="font-mono text-[var(--accent-fg)]">{audioState.verseKey}</span>
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Mishary Rashid Alafasy • Verified Audio Recitation</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => verseAudio.stop()}
            className="px-3 py-1.5 rounded-xl bg-[var(--danger-soft)] border border-[var(--border)] text-[var(--danger-soft-text)] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <VolumeX className="w-3.5 h-3.5" />
            <span>Stop</span>
          </button>
        </div>
      )}

      {/* 
        ========================================================================
        MAIN READING CONTENT: BILINGUAL SURAH HEADERS & DUAL-TEXT VERSE BLOCKS
        ========================================================================
      */}
      {isLoading ? (
        <div className="py-24 text-center space-y-3 bg-[var(--surface)] rounded-3xl border border-[var(--border)] shadow-md">
          <div className="w-10 h-10 rounded-full border-3 border-[var(--accent-fg)] border-t-transparent animate-spin mx-auto" />
          <p className="font-bold text-base text-[var(--text)]">Loading verified Quran verses...</p>
          <p className="text-xs text-[var(--accent-fg)] font-mono">Page {currentPage} of 604</p>
        </div>
      ) : (
        <div className="space-y-6">
          {verseGroups.map((group, gIdx) => {
            const isFirstAyahOnPage = group.verses[0]?.verse_key.endsWith(':1');
            const showSurahHeader = isFirstAyahOnPage || gIdx > 0 || group.verses.some((v) => v.verse_key.endsWith(':1'));

            return (
              <div key={`group-${group.surahMeta.number}-${gIdx}`} className="space-y-4">
                
                {/* 
                  ========================================================================
                  BILINGUAL SURAH HEADER CARD (Theme Hero Tokens)
                  ========================================================================
                */}
                {showSurahHeader && (
                  <div
                    className="relative overflow-hidden rounded-3xl border-2 border-[var(--hero-border)] p-6 text-center shadow-md space-y-3"
                    style={{ background: 'var(--hero-bg)', color: 'var(--on-hero)' }}
                  >
                    {/* Subtle ornamental corner patterns */}
                    <div className="absolute top-2 left-2 opacity-40 text-sm pointer-events-none select-none">❖</div>
                    <div className="absolute top-2 right-2 opacity-40 text-sm pointer-events-none select-none">❖</div>
                    <div className="absolute bottom-2 left-2 opacity-40 text-sm pointer-events-none select-none">❖</div>
                    <div className="absolute bottom-2 right-2 opacity-40 text-sm pointer-events-none select-none">❖</div>

                    {/* Surah Number & Revelation Badge */}
                    <div
                      className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--hero-pill-bg)',
                        borderColor: 'var(--hero-pill-border)',
                        color: 'var(--hero-pill-text)',
                      }}
                    >
                      <span>Surah {group.surahMeta.number}</span>
                      <span>•</span>
                      <span>{group.surahMeta.typeEn}</span>
                      <span>•</span>
                      <span>{group.surahMeta.versesCount} Verses</span>
                    </div>

                    {/* Prominent Bilingual Title */}
                    <div className="space-y-1">
                      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: 'var(--on-hero)' }}>
                        Surah {group.surahMeta.nameEn}
                      </h2>
                      <p className="text-sm font-semibold tracking-wide" style={{ color: 'var(--on-hero-muted)' }}>
                        "{group.surahMeta.meaningEn}"
                      </p>
                      <h3 className="font-amiri text-2xl pt-1" dir="rtl" style={{ color: 'var(--on-hero)' }}>
                        سُورَةُ {group.surahMeta.nameAr}
                      </h3>
                    </div>

                    {/* Noble Bismillah Calligraphy (Omitted only for Surah At-Tawbah 9) */}
                    {group.surahMeta.number !== 9 && (
                      <div className="pt-2 border-t max-w-md mx-auto" style={{ borderColor: 'var(--hero-pill-border)' }}>
                        <p className="font-amiri text-2xl sm:text-3xl leading-relaxed select-none" dir="rtl" style={{ color: 'var(--on-hero)' }}>
                          بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                        </p>
                        <p className="text-xs italic pt-1" style={{ color: 'var(--on-hero-muted)' }}>
                          In the name of Allah, the Entirely Merciful, the Especially Merciful
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* 
                  ========================================================================
                  DUAL-TEXT VERSE BLOCKS (Stacked Cards: Top Arabic, Bottom English)
                  ========================================================================
                */}
                <div className="space-y-3">
                  {group.verses.map((verse) => {
                    const isPlayingThis = audioState.isPlaying && audioState.verseKey === verse.verse_key;
                    const isHighlighted = highlightedVerseKey === verse.verse_key;
                    const englishText = getVerseEnglishText(verse.verse_key);

                    return (
                      <div
                        key={verse.id || verse.verse_key}
                        id={`verse-card-${verse.verse_key}`}
                        onClick={() => handleVerseClick(verse)}
                        className={`group relative rounded-2xl p-4 sm:p-5 transition-all duration-200 cursor-pointer shadow-sm select-text ${
                          isHighlighted
                            ? 'bg-[var(--accent-soft)] border-2 border-[var(--border-strong)] ring-2 ring-[var(--focus-ring)]'
                            : isPlayingThis
                            ? 'bg-[var(--surface-2)] border-2 border-[var(--border-strong)]'
                            : 'bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {/* Top Bar inside Card: Verse Number Badge & Quick Action Triggers */}
                        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)] mb-3 select-none">
                          <div className="flex items-center gap-2">
                            {/* Verse Number Badge */}
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[var(--badge-bg)] border border-[var(--badge-border)] text-[var(--badge-text)] font-mono text-xs font-bold">
                              {verse.verse_key}
                            </span>
                            <span className="text-[11px] text-[var(--text-muted)] font-medium hidden xs:inline">
                              {group.surahMeta.nameEn}
                            </span>
                          </div>

                          {/* Quick Icon Actions */}
                          <div
                            className="flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {/* Play/Pause Audio Button */}
                            {ENABLE_VERSE_AUDIO && (
                              <button
                                type="button"
                                onClick={() => {
                                  triggerSelectionHaptic();
                                  verseAudio.toggleVerse(verse.verse_key);
                                }}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  isPlayingThis
                                    ? 'bg-[var(--primary)] text-[var(--on-primary)] font-bold'
                                    : 'text-[var(--text-muted)] hover:text-[var(--accent-fg)] hover:bg-[var(--surface-soft)]'
                                }`}
                                title={isPlayingThis ? 'Pause Recitation' : 'Listen Recitation'}
                              >
                                {isPlayingThis ? (
                                  <VolumeX className="w-4 h-4" />
                                ) : (
                                  <Volume2 className="w-4 h-4" />
                                )}
                              </button>
                            )}

                            {/* Share Card Trigger */}
                            <button
                              type="button"
                              onClick={() => handleOpenShare(verse)}
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-fg)] hover:bg-[var(--surface-soft)] transition-colors cursor-pointer"
                              title="Share Verse Card"
                            >
                              <Share2 className="w-4 h-4" />
                            </button>

                            {/* Tafsir Trigger */}
                            <button
                              type="button"
                              onClick={() => {
                                setTafsirVerse(verse);
                                setShowTafsirModal(true);
                              }}
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-fg)] hover:bg-[var(--surface-soft)] transition-colors cursor-pointer"
                              title="Tafsir & Explanation"
                            >
                              <BookOpen className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* 
                          TOP SECTION: Arabic Uthmani text rendered right-aligned
                        */}
                        <div
                          dir="rtl"
                          className={`text-right font-amiri font-bold text-[var(--text)] tracking-normal mb-3 ${arabicSizeClass}`}
                          dangerouslySetInnerHTML={{
                            __html: formatQuranVerseHtml(verse.text_uthmani_tajweed),
                          }}
                        />

                        {/* 
                          BOTTOM SECTION: English translation text rendered left-aligned
                        */}
                        <div
                          dir="ltr"
                          className={`text-left font-sans text-[var(--text-muted)] pt-1 ${englishSizeClass}`}
                        >
                          {englishText}
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* 
        ========================================================================
        BOTTOM PAGE CONTROLS (Fixed / Sticky Pagination Bar)
        ========================================================================
      */}
      <div className="sticky bottom-3 z-30 bg-[var(--toolbar-bg)] border border-[var(--toolbar-border)] rounded-2xl p-3 sm:p-4 shadow-md flex items-center justify-between text-[var(--text)]">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => {
            if (currentPage > 1) {
              onPageChange(currentPage - 1);
              triggerSelectionHaptic();
            }
          }}
          className="flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] active:scale-95 border border-[var(--border)] text-xs sm:text-sm font-bold text-[var(--text)] disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer shadow-xs select-none"
          title="Go to previous page"
        >
          <ChevronLeft className="w-4 h-4 text-[var(--accent-fg)]" />
          <span>&lt; Previous Page</span>
        </button>

        <div className="text-center px-2 select-none">
          <p className="font-mono font-bold text-sm sm:text-base text-[var(--accent-fg)]">
            Page {currentPage} of 604
          </p>
          <p className="text-[11px] sm:text-xs text-[var(--text-muted)] font-medium">
            Surah {currentSurah.nameEn}
          </p>
        </div>

        <button
          type="button"
          disabled={currentPage >= 604}
          onClick={() => {
            if (currentPage < 604) {
              onPageChange(currentPage + 1);
              triggerSelectionHaptic();
            }
          }}
          className="flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] active:scale-95 border border-[var(--border)] text-xs sm:text-sm font-bold text-[var(--text)] disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer shadow-xs select-none"
          title="Go to next page"
        >
          <span>Next Page &gt;</span>
          <ChevronRight className="w-4 h-4 text-[var(--accent-fg)]" />
        </button>
      </div>

      {/* 
        ========================================================================
        MODAL: SURAH & JUZ INDEX (English Transliterated + Arabic Names)
        ========================================================================
      */}
      {/* Index Modal */}
      <ModalShell
        open={showIndexModal}
        onClose={() => setShowIndexModal(false)}
        variant="sheet"
        maxWidthClass="max-w-xl"
        dir="ltr"
        title={
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[var(--accent-fg)]" />
            <span className="font-bold text-lg text-[var(--text)]">Quran Index & Navigation</span>
          </div>
        }
        bodyClassName="p-0 bg-[var(--surface)] text-[var(--text)]"
      >

            {/* Filter Tabs & Search */}
            <div className="p-3 bg-[var(--surface-2)] border-b border-[var(--border)] space-y-2.5">
              {/* Search input */}
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by Surah name, page number, or verse text..."
                  value={indexSearchQuery}
                  onChange={(e) => setIndexSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--focus-ring)]"
                />
              </div>

              {/* Tabs: Surahs, Juz, Hizb */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setIndexTab('surahs')}
                  className={`py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                    indexTab === 'surahs'
                      ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-sm'
                      : 'bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-soft)]'
                  }`}
                >
                  Surahs (114)
                </button>
                <button
                  type="button"
                  onClick={() => setIndexTab('juz')}
                  className={`py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                    indexTab === 'juz'
                      ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-sm'
                      : 'bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-soft)]'
                  }`}
                >
                  Juz (30)
                </button>
                <button
                  type="button"
                  onClick={() => setIndexTab('hizb')}
                  className={`py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                    indexTab === 'hizb'
                      ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-sm'
                      : 'bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-soft)]'
                  }`}
                >
                  Hizb (60)
                </button>
              </div>

              {/* Sort toggle for Surahs (Chronological vs Alphabetical) */}
              {indexTab === 'surahs' && (
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-1">
                  <span>Sort chapters:</span>
                  <div className="inline-flex rounded-lg bg-[var(--surface)] p-0.5 border border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => setIndexSortBy('chronological')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        indexSortBy === 'chronological'
                          ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      1 to 114
                    </button>
                    <button
                      type="button"
                      onClick={() => setIndexSortBy('alphabetical')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        indexSortBy === 'alphabetical'
                          ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      A to Z
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* List Body */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5 scrollbar-thin">
              {indexTab === 'surahs' &&
                sortedSurahs.map((surah) => {
                  const isCurrent = currentSurah.number === surah.number;
                  return (
                    <div
                      key={surah.number}
                      onClick={() => {
                        onPageChange(surah.startPage);
                        setShowIndexModal(false);
                      }}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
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
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-bold text-sm text-[var(--text)]">
                              Surah {surah.nameEn}
                            </h4>
                            <span className="font-amiri text-sm text-[var(--accent-fg)]">
                              ({surah.nameAr})
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-muted)]">
                            "{surah.meaningEn}" • {surah.typeEn} • {surah.versesCount} Verses
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="px-2.5 py-1 rounded-lg bg-[var(--badge-bg)] font-mono font-bold text-xs text-[var(--badge-text)] border border-[var(--badge-border)]">
                          p. {surah.startPage}
                        </span>
                      </div>
                    </div>
                  );
                })}

              {indexTab === 'juz' &&
                JUZ_META.map((juz) => {
                  const isCurrent = currentJuz.number === juz.number;
                  return (
                    <div
                      key={juz.number}
                      onClick={() => {
                        onPageChange(juz.startPage);
                        setShowIndexModal(false);
                      }}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                        isCurrent
                          ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] shadow-xs'
                          : 'bg-[var(--surface-2)] border-[var(--border-subtle)] hover:bg-[var(--surface-soft)] hover:border-[var(--border)]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-[var(--icon-tile-bg)] border border-[var(--border-subtle)] flex items-center justify-center font-mono font-bold text-xs text-[var(--icon-fg)]">
                          {juz.number}
                        </span>
                        <div>
                          <h4 className="font-bold text-sm text-[var(--text)]">{juz.nameEn}</h4>
                          <span className="font-amiri text-xs text-[var(--accent-fg)]">{juz.nameAr}</span>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-lg bg-[var(--badge-bg)] font-mono font-bold text-xs text-[var(--badge-text)] border border-[var(--badge-border)]">
                        Page {juz.startPage}
                      </span>
                    </div>
                  );
                })}

              {indexTab === 'hizb' &&
                HIZB_META.map((hizb) => {
                  const isCurrent = currentHizb === hizb.number;
                  return (
                    <div
                      key={hizb.number}
                      onClick={() => {
                        onPageChange(hizb.startPage);
                        setShowIndexModal(false);
                      }}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                        isCurrent
                          ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] shadow-xs'
                          : 'bg-[var(--surface-2)] border-[var(--border-subtle)] hover:bg-[var(--surface-soft)] hover:border-[var(--border)]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-[var(--icon-tile-bg)] border border-[var(--border-subtle)] flex items-center justify-center font-mono font-bold text-xs text-[var(--icon-fg)]">
                          {hizb.number}
                        </span>
                        <div>
                          <h4 className="font-bold text-sm text-[var(--text)]">{hizb.nameEn}</h4>
                          <span className="font-amiri text-xs text-[var(--accent-fg)]">{hizb.nameAr}</span>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-lg bg-[var(--badge-bg)] font-mono font-bold text-xs text-[var(--badge-text)] border border-[var(--badge-border)]">
                        Page {hizb.startPage}
                      </span>
                    </div>
                  );
                })}
            </div>
      </ModalShell>

      {/* 
        ========================================================================
        MODAL: ENGLISH KEYWORDS SEARCH BAR (Instant Keyword Filter & Highlight)
        ========================================================================
      */}
      {/* Search Modal */}
      <ModalShell
        open={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        variant="sheet"
        maxWidthClass="max-w-xl"
        dir="ltr"
        title={
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-[var(--accent-fg)]" />
            <span className="font-bold text-lg text-[var(--text)]">English Quran Keyword Search</span>
          </div>
        }
        bodyClassName="p-0 bg-[var(--surface)] text-[var(--text)]"
      >

            {/* Search Input & Quick Keyword Chips */}
            <div className="p-4 bg-[var(--surface-2)] border-b border-[var(--border)] space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Type topic: e.g. patience, mercy, paradise, prayer..."
                  value={searchQuery}
                  onChange={(e) => handlePerformSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--focus-ring)]"
                />
              </div>

              {/* Popular quick topic suggestion chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[var(--text-muted)] font-medium">Quick Topics:</span>
                {['patience', 'mercy', 'paradise', 'forgiveness', 'prayer', 'charity', 'heart', 'parents'].map(
                  (topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => handlePerformSearch(topic)}
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        searchQuery.toLowerCase() === topic
                          ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--border-strong)]'
                          : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:border-[var(--border)]'
                      }`}
                    >
                      {topic}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Results List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
              {isSearching ? (
                <div className="py-12 text-center text-[var(--text-muted)]">Searching verses...</div>
              ) : searchResults.length > 0 ? (
                searchResults.map((res) => (
                  <div
                    key={res.verseKey}
                    onClick={() => handleSelectSearchResult(res)}
                    className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-soft)] transition-all cursor-pointer space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[var(--badge-bg)] border border-[var(--badge-border)] text-[var(--badge-text)] font-mono font-bold">
                          {res.verseKey}
                        </span>
                        <span className="font-semibold text-[var(--text)]">
                          Surah {res.surahNameEn} ({res.surahNameAr})
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)] font-mono">Page {res.pageNumber}</span>
                    </div>

                    <p className="font-amiri text-lg text-right text-[var(--text)]" dir="rtl">
                      {res.textArabic}
                    </p>

                    <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                      {res.textEnglish}
                    </p>
                  </div>
                ))
              ) : searchQuery ? (
                <div className="py-16 text-center text-[var(--text-muted)] space-y-2">
                  <p>No direct matches found for "{searchQuery}".</p>
                  <p className="text-xs opacity-80">Try keywords like patience, mercy, prayer, or paradise.</p>
                </div>
              ) : (
                <div className="py-16 text-center text-[var(--text-muted)] space-y-2">
                  <p className="font-semibold text-[var(--text)]">Type any English concept or keyword</p>
                  <p className="text-xs opacity-80">Instant offline search connects you directly with matching verses.</p>
                </div>
              )}
            </div>
      </ModalShell>

      {/* 
        ========================================================================
        INTERACTIVE VERSE ACTION MODAL (Copy, Share, Bookmark, Audio, Tafsir)
        ========================================================================
      */}
      <EnglishVerseActionModal
        isOpen={Boolean(actionVerse)}
        onClose={() => setActionVerse(null)}
        verse={actionVerse}
        isBookmarked={bookmarkedPage === currentPage}
        onToggleBookmark={onToggleBookmark}
        onOpenShareModal={() => {
          if (actionVerse) {
            setShareData({
              textAr: actionVerse.textArabic,
              textEn: actionVerse.textEnglish,
              referenceAr: `سورة ${actionVerse.surahNameAr} - ${actionVerse.verseKey}`,
              referenceEn: `Surah ${actionVerse.surahNameEn} • ${actionVerse.verseKey}`,
            });
            setShowShareModal(true);
          }
        }}
        onOpenTafsir={() => {
          if (actionVerse) {
            const matched = verses.find((v) => v.verse_key === actionVerse.verseKey);
            if (matched) {
              setTafsirVerse(matched);
              setShowTafsirModal(true);
            }
          }
        }}
        isPlayingAudio={Boolean(actionVerse && audioState.isPlaying && audioState.verseKey === actionVerse.verseKey)}
        onToggleAudio={() => {
          if (actionVerse) {
            verseAudio.toggleVerse(actionVerse.verseKey);
          }
        }}
      />

      {/* 
        ========================================================================
        VERSE SHARE CARD MODAL (Canvas card export, styled copy, themes)
        ========================================================================
      */}
      {shareData && (
        <React.Suspense fallback={null}>
          <VerseShareModal
            isOpen={showShareModal}
            onClose={() => {
              setShowShareModal(false);
              setShareData(null);
            }}
            verse={shareData}
            lang="en"
          />
        </React.Suspense>
      )}

      {/* 
        ========================================================================
        TAFSIR STUDY MODAL (Ibn Kathir, Al-Muyassar, Al-Sa'di)
        ========================================================================
      */}
      {/* Tafsir Study Modal */}
      <ModalShell
        open={Boolean(showTafsirModal && tafsirVerse)}
        onClose={() => setShowTafsirModal(false)}
        variant="sheet"
        maxWidthClass="max-w-xl"
        dir="rtl"
        title="Tafsir & Verse Explanation"
        bodyClassName="p-4"
      >
        {tafsirVerse && (
          <QuranStudyPanel
            verse={tafsirVerse}
            versesOnPage={verses}
            activeTab="meanings"
            onTabChange={() => {}}
            onSelectVerse={(v) => setTafsirVerse(v)}
            onClose={() => setShowTafsirModal(false)}
            isMobileModal={false}
          />
        )}
      </ModalShell>

    </div>
  );
};
