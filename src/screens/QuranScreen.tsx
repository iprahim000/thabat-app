import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Bookmark,
  BookOpen,
  Search,
  X,
  Check,
  BookmarkCheck,
  MoveHorizontal,
  Palette,
  HelpCircle,
  Image as ImageIcon,
  Volume2,
  VolumeX,
  ChevronRight,
  ChevronLeft,
  Languages,
  MoreHorizontal,
  Download,
  WifiOff,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Copy,
  Gauge,
  EyeOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  SURAHS_META,
  JUZ_META,
  getSurahForPage,
  getSurahForRenderedPage,
  getJuzForPage,
  getHizbNumberForPage,
} from '../data/quranMeta';
import {
  fetchTajweedPage,
  prefetchAdjacentPages,
  QuranVerse,
  getCachedPageVerses,
  getMushafImageUrl,
  getWorkingMirrorIndex,
  setWorkingMirrorIndex,
  getMushafImageMirrorsCount,
  MUSHAF_IMAGE_MIRRORS,
  toArabicNumeral,
  formatQuranVerseHtml,
} from '../lib/quranApi';
import { getMushafImageOffline } from '../lib/offlineDatabase';
import { QuranStudyPanel, StudyTab } from '../components/QuranStudyPanel';
import { EnglishQuranReader } from '../components/EnglishQuranReader';
import { ModalShell } from '../components/ui/ModalShell';
import {
  STORAGE_KEY_IMMERSIVE,
  STORAGE_KEY_IMMERSIVE_HINT,
  STORAGE_KEY_FLIP_MODE,
  STORAGE_KEY_FLIP_BENCH,
  FlipModeSetting,
  EffectiveFlipMode,
  resolveFlipMode,
} from '../lib/quranPerformance';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { getBookmarks, toggleBookmarkForPage, QuranBookmark } from '../lib/bookmarks';
import { ENABLE_SCANNED_IMAGE_MODE } from '../config';

const QuranIndexModal = React.lazy(() => import('../components/QuranIndexModal').then((m) => ({ default: m.QuranIndexModal })));
const QuranPerformanceModal = React.lazy(() => import('../components/QuranPerformanceModal').then((m) => ({ default: m.QuranPerformanceModal })));

const STORAGE_KEY_LAST_PAGE = 'thabat_last_quran_page';
const STORAGE_KEY_BOOKMARK = 'thabat_quran_bookmark';
const STORAGE_KEY_LAST_READ_AT = 'thabat_quran_last_read_at_v1';
const STORAGE_KEY_VIEW_MODE = 'thabat_quran_view_mode'; // 'text' | 'image' | 'english'
const STORAGE_KEY_FONT_SIZE = 'thabat_quran_font_size'; // 1 | 2 | 3 | 4
const STORAGE_KEY_PAGE_SOUND = 'thabat_quran_page_sound'; // 'true' | 'false'

// Subtle paper turn sound via Web Audio API (lightweight, zero external assets, quiet & natural)
let sharedAudioCtx: AudioContext | null = null;
let lastSoundPlayTime = 0;

function playPaperTurnSound() {
  try {
    const nowMs = Date.now();
    if (nowMs - lastSoundPlayTime < 200) return;
    lastSoundPlayTime = nowMs;

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioContextClass();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }

    const ctx = sharedAudioCtx;
    const duration = 0.22; // ~220ms very soft paper friction
    const sampleRate = ctx.sampleRate;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    // Textured paper friction noise
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.96 * b0 + white * 0.04;
      b1 = 0.94 * b1 + white * 0.06;
      data[i] = (b0 + b1) * 2.5;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    // Bandpass filter to mimic natural paper frequency
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const now = ctx.currentTime;
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(1300, now + duration);
    filter.Q.setValueAtTime(1.6, now);

    // Soft volume gain envelope
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.025); // very quiet, gentle rustle
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration);
  } catch {
    // Fail silently without errors
  }
}

/**
 * Authentic shaded ivory paper back surface for 3D turning sheet (Text Mushaf)
 */
const MushafPaperBack: React.FC = () => (
  <div className="w-full h-full min-h-[580px] sm:min-h-[780px] mushaf-paper-surface rounded-2xl sm:rounded-3xl border-2 sm:border-3 border-[#C9A86A] shadow-inner p-4 sm:p-6 flex flex-col justify-between relative overflow-hidden select-none">
    {/* Spine crease shadow (anchored at spine edge after rotateY 180deg) */}
    <div
      className="absolute inset-y-0 left-0 w-24 pointer-events-none"
      style={{
        background: 'linear-gradient(to right, rgba(18, 63, 53, 0.16), rgba(216, 189, 123, 0.06), transparent)',
      }}
    />
    <div className="relative w-full h-full rounded-xl border border-[#c5a059]/40 bg-[#FAF4E2]/50 shadow-inner flex flex-col items-center justify-center p-6">
      <div className="text-center space-y-2 opacity-40">
        <span className="text-[#B8860B] text-2xl">❖</span>
      </div>
    </div>
  </div>
);

/**
 * Authentic shaded ivory paper back surface for scanned image mode
 */
const MushafImagePaperBack: React.FC = () => (
  <div className="w-full h-full min-h-[520px] max-h-[96vh] mushaf-paper-surface shadow-md p-4 flex items-center justify-center relative overflow-hidden select-none">
    <div
      className="absolute inset-y-0 left-0 w-24 pointer-events-none"
      style={{
        background: 'linear-gradient(to right, rgba(18, 63, 53, 0.16), rgba(216, 189, 123, 0.06), transparent)',
      }}
    />
    <div className="text-center opacity-30">
      <span className="text-[#B8860B] text-3xl">❖</span>
    </div>
  </div>
);

export const QuranScreen: React.FC = () => {
  const {
    lang,
    locale,
    isRTL,
    t,
    theme,
    navigateTo,
    quranFocusMode,
    setQuranFocusMode,
    toggleQuranFocusMode,
    recordPageRead,
    finishQuranKhatmah,
    completedJuz,
  } = useApp();

  // Cached blob URLs for offline scanned images
  const [offlineImageUrls, setOfflineImageUrls] = useState<Map<number, string>>(new Map());

  // Page state (1 to 604)
  const [currentPage, setCurrentPage] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_LAST_PAGE);
    const num = saved ? parseInt(saved, 10) : 1;
    return num >= 1 && num <= 604 ? num : 1;
  });

  // Query offline image blob when page changes
  useEffect(() => {
    let isCancelled = false;
    getMushafImageOffline(currentPage).then((blob) => {
      if (!isCancelled && blob) {
        const objectUrl = URL.createObjectURL(blob);
        setOfflineImageUrls((prev) => new Map(prev).set(currentPage, objectUrl));
      }
    }).catch(() => {});
    return () => {
      isCancelled = true;
    };
  }, [currentPage]);

  // Bookmarks state (multiple bookmarks with legacy sync)
  const [bookmarksList, setBookmarksList] = useState<QuranBookmark[]>(() => getBookmarks());
  const [bookmarkedPage, setBookmarkedPage] = useState<number | null>(() => {
    const list = getBookmarks();
    if (list.length > 0) return list[0].page;
    const saved = localStorage.getItem(STORAGE_KEY_BOOKMARK);
    if (!saved) return null;
    const num = parseInt(saved, 10);
    return Number.isInteger(num) && num >= 1 && num <= 604 ? num : null;
  });

  // Locale-Based Default View Check:
  // IF locale === 'ar' (Arabic): MUST default to Arabic/Tajweed Uthmani View ('arabic')
  // IF locale === 'en' (English): MUST default to English Translation View ('english')
  const currentLocale = locale || lang;
  const defaultView: 'english' | 'arabic' = currentLocale === 'en' ? 'english' : 'arabic';

  // Active view: 'arabic' | 'english' | 'image' (with 'text' as alias for 'arabic')
  // Strictly evaluates defaultView so Arabic never defaults to English
  const [activeView, setActiveView] = useState<'arabic' | 'text' | 'image' | 'english'>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_VIEW_MODE);
    if (saved === 'image' && ENABLE_SCANNED_IMAGE_MODE) return 'image';
    return defaultView;
  });

  // Aliases for viewMode to guarantee complete backward & forward compatibility
  const viewMode = activeView;
  const setViewMode = setActiveView;

  // On mount and when locale/language changes, strictly enforce defaultView
  const prevLocaleRef = useRef<string>(currentLocale);
  useEffect(() => {
    const evalLocale = locale || lang;
    const defaultView = evalLocale === 'en' ? 'english' : 'arabic';
    if (prevLocaleRef.current !== evalLocale) {
      prevLocaleRef.current = evalLocale;
      setActiveView(defaultView);
    }
  }, [locale, lang]);

  // Font Size Level: 1 = normal, 2 = large (default), 3 = x-large, 4 = huge
  const [fontSizeLevel, setFontSizeLevel] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_FONT_SIZE);
    return saved ? parseInt(saved, 10) : 2;
  });

  // Ayah Selection & Study Panel state (Only shown when an Ayah is selected)
  const [selectedVerseKey, setSelectedVerseKey] = useState<string | null>(null);
  const [showStudyPanel, setShowStudyPanel] = useState<boolean>(false);
  const [activeStudyTab, setActiveStudyTab] = useState<StudyTab>('meanings');

  // UI modal states
  const [showMoreMenu, setShowMoreMenu] = useState<boolean>(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const [showIndexModal, setShowIndexModal] = useState<boolean>(false);
  const [showTajweedModal, setShowTajweedModal] = useState<boolean>(false);
  const [indexTab, setIndexTab] = useState<'surahs' | 'juz'>('surahs');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [jumpPageInput, setJumpPageInput] = useState<string>('');

  // Close "More" menu on Escape or outside click
  useEffect(() => {
    if (!showMoreMenu) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowMoreMenu(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMoreMenu]);

  // Verified Text Verses State
  const [pageVerses, setPageVerses] = useState<QuranVerse[]>(() => {
    return getCachedPageVerses(currentPage) || [];
  });
  const [isTextLoading, setIsTextLoading] = useState<boolean>(() => {
    return !getCachedPageVerses(currentPage);
  });
  const [textError, setTextError] = useState<boolean>(false);
  const [technicalError, setTechnicalError] = useState<{
    urlAttempted: string;
    httpStatusOrMessage: string;
    origin: string;
    sourcesTried: string[];
    pageNumber: number;
    timestamp: string;
  } | null>(null);
  const [showTechDetails, setShowTechDetails] = useState<boolean>(false);
  const [copiedTechDetails, setCopiedTechDetails] = useState<boolean>(false);

  // Scanned Image State
  const [imageError, setImageError] = useState<boolean>(false);
  const [imageMirrorIndex, setImageMirrorIndex] = useState<number>(() => getWorkingMirrorIndex());
  const [isImageLoading, setIsImageLoading] = useState<boolean>(true);

  // Swipe Gesture Animation & Drag State
  const [dragOffset, setDragOffset] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const gestureDirectionRef = useRef<'undetermined' | 'horizontal' | 'vertical'>('undetermined');
  const hasMovedRef = useRef<boolean>(false);
  const preventAyahClickUntilRef = useRef<number>(0);
  const ayahTouchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const pageContainerRef = useRef<HTMLDivElement | null>(null);

  // Immersive Reading Mode Settings (Part A)
  const [immersiveSetting, setImmersiveSetting] = useState<'on' | 'off'>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_IMMERSIVE);
    return saved === 'off' ? 'off' : 'on';
  });
  const [showImmersiveHint, setShowImmersiveHint] = useState<boolean>(false);
  const [handleFaded, setHandleFaded] = useState<boolean>(false);
  const autoHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPageInputFocusedRef = useRef<boolean>(false);
  const hasAutoEnteredImmersiveRef = useRef<boolean>(false);

  // Animation Mode Settings (Part B)
  const [flipModeSetting, setFlipModeSetting] = useState<FlipModeSetting>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_FLIP_MODE);
    return (saved as FlipModeSetting) || 'auto';
  });
  const effectiveFlipMode = resolveFlipMode(flipModeSetting);
  const [showPerfModal, setShowPerfModal] = useState<boolean>(false);

  // Page Turn Animation & Sound State
  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_PAGE_SOUND);
    return saved !== 'false'; // Enabled by default
  });
  const [turnAnimation, setTurnAnimation] = useState<{
    direction: 'next' | 'prev';
    stage: 'exit' | 'enter';
  } | null>(null);
  const [turnState, setTurnState] = useState<{
    direction: 'next' | 'prev';
    targetPage: number;
    targetVerses: QuranVerse[];
    mode?: EffectiveFlipMode;
  } | null>(null);
  const isTurningRef = useRef<boolean>(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clean up animation timers on unmount to prevent stale state updates
  useEffect(() => {
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      if (enterTimerRef.current) clearTimeout(enterTimerRef.current);
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
      if (autoHideTimerRef.current) clearTimeout(autoHideTimerRef.current);
      isTurningRef.current = false;
    };
  }, []);

  // Auto-entry into immersive reading mode after first page render (A1)
  useEffect(() => {
    if (hasAutoEnteredImmersiveRef.current) return;
    if (immersiveSetting === 'on' && !isTextLoading) {
      hasAutoEnteredImmersiveRef.current = true;
      setQuranFocusMode(true);
    }
  }, [immersiveSetting, isTextLoading, setQuranFocusMode]);

  // One-time hint when reading mode is entered for the first time (A7)
  useEffect(() => {
    if (quranFocusMode) {
      const hintShown = localStorage.getItem(STORAGE_KEY_IMMERSIVE_HINT);
      if (!hintShown) {
        localStorage.setItem(STORAGE_KEY_IMMERSIVE_HINT, 'true');
        setShowImmersiveHint(true);
        const timer = setTimeout(() => {
          setShowImmersiveHint(false);
        }, 4000);
        return () => clearTimeout(timer);
      }
    }
  }, [quranFocusMode]);

  // Handle fading 2s after entering reading mode (A3.i)
  useEffect(() => {
    if (quranFocusMode) {
      setHandleFaded(false);
      const timer = setTimeout(() => {
        setHandleFaded(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [quranFocusMode]);

  // Android hardware Back button listener for reading mode (A3.iii)
  useEffect(() => {
    if (!quranFocusMode) return;

    let removeCapListener: (() => void) | null = null;
    if (typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform()) {
      CapApp.addListener('backButton', () => {
        const anyModalOpen =
          showIndexModal ||
          showTajweedModal ||
          showStudyPanel ||
          showPerfModal;
        if (!anyModalOpen) {
          setQuranFocusMode(false);
        }
      }).then((handle) => {
        removeCapListener = () => handle.remove();
      }).catch(() => {});
    }

    return () => {
      if (removeCapListener) removeCapListener();
    };
  }, [quranFocusMode, showIndexModal, showTajweedModal, showStudyPanel, showPerfModal, setQuranFocusMode]);

  // Reset auto-hide timer whenever user interacts with tools (A4)
  const resetAutoHideTimer = useCallback(() => {
    if (autoHideTimerRef.current) {
      clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
    const isImmersiveOn = localStorage.getItem(STORAGE_KEY_IMMERSIVE) !== 'off';
    if (!isImmersiveOn || quranFocusMode) return;

    const isAnyModalOpen =
      showIndexModal ||
      showTajweedModal ||
      showStudyPanel ||
      showPerfModal;

    if (isAnyModalOpen || showMoreMenu || isPageInputFocusedRef.current) {
      return;
    }

    autoHideTimerRef.current = setTimeout(() => {
      if (showMoreMenu || isPageInputFocusedRef.current) return;
      setQuranFocusMode(true);
    }, 8000);
  }, [quranFocusMode, showIndexModal, showTajweedModal, showStudyPanel, showPerfModal, showMoreMenu, setQuranFocusMode]);

  useEffect(() => {
    if (!quranFocusMode) {
      resetAutoHideTimer();
    } else if (autoHideTimerRef.current) {
      clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  }, [quranFocusMode, resetAutoHideTimer]);

  // Idle precomputation of adjacent page HTML markup (B3)
  useEffect(() => {
    if (viewMode !== 'text' && viewMode !== 'arabic') return;
    const scheduleIdle =
      typeof window !== 'undefined' && 'requestIdleCallback' in window
        ? (window as unknown as { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback
        : (cb: () => void) => setTimeout(cb, 120);

    const handle = scheduleIdle(() => {
      const nextP = currentPage < 604 ? currentPage + 1 : null;
      const prevP = currentPage > 1 ? currentPage - 1 : null;
      [nextP, prevP].forEach((p) => {
        if (!p) return;
        const cached = getCachedPageVerses(p);
        if (cached && cached.length > 0) {
          cached.forEach((v) => formatQuranVerseHtml(v.text_uthmani_tajweed));
        } else {
          fetchTajweedPage(p)
            .then((verses) => {
              verses.forEach((v) => formatQuranVerseHtml(v.text_uthmani_tajweed));
            })
            .catch(() => {});
        }
      });
    });

    return () => {
      if (typeof window !== 'undefined' && 'cancelIdleCallback' in window && typeof handle === 'number') {
        (window as unknown as { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(handle);
      }
    };
  }, [currentPage, viewMode]);

  const toggleSound = () => {
    setIsSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY_PAGE_SOUND, next ? 'true' : 'false');
      if (next) {
        playPaperTurnSound();
      }
      return next;
    });
  };

  // Immersive Reading Mode: showUI defaults to true, false hides top header, tools bar, and bottom bar
  const showUI = !quranFocusMode;
  const toggleUI = () => {
    toggleQuranFocusMode();
    resetAutoHideTimer();
  };
  // Current active Surah for this page:
  // Derived strictly from getSurahForPage when text fails or is loading,
  // ensuring that an error never retains a stale Surah name from a previously loaded page.
  const currentSurah = React.useMemo(() => {
    if (textError) {
      return getSurahForPage(currentPage);
    }
    if (pageVerses.length > 0 && !isTextLoading) {
      return getSurahForRenderedPage(currentPage, pageVerses);
    }
    const cached = getCachedPageVerses(currentPage);
    if (cached && cached.length > 0) {
      return getSurahForRenderedPage(currentPage, cached);
    }
    return getSurahForPage(currentPage);
  }, [currentPage, pageVerses, isTextLoading, textError]);
  const currentJuz = getJuzForPage(currentPage);
  const currentHizb = getHizbNumberForPage(currentPage);
  const isBookmarked = bookmarksList.some((b) => b.page === currentPage) || bookmarkedPage === currentPage;

  // Selected verse object
  const selectedVerse = pageVerses.find((v) => v.verse_key === selectedVerseKey) || null;

  // Persist settings
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_LAST_PAGE, currentPage.toString());
    localStorage.setItem(STORAGE_KEY_LAST_READ_AT, new Date().toISOString());
    recordPageRead(currentPage);
  }, [currentPage, recordPageRead]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_VIEW_MODE, viewMode);
  }, [viewMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_FONT_SIZE, fontSizeLevel.toString());
  }, [fontSizeLevel]);



  // Fetch verified verses whenever page changes
  useEffect(() => {
    let active = true;
    const cached = getCachedPageVerses(currentPage);
    if (!cached || cached.length === 0) {
      setIsTextLoading(true);
      setPageVerses([]); // reset so stale verses from old page are never retained
    } else {
      setPageVerses(cached);
    }
    setTextError(false);

    fetchTajweedPage(currentPage)
      .then((verses) => {
        if (active) {
          setPageVerses(verses);
          setIsTextLoading(false);
          setTextError(false);

          if (selectedVerseKey) {
            const exists = verses.some((v) => v.verse_key === selectedVerseKey);
            if (!exists) {
              setSelectedVerseKey(null);
              setShowStudyPanel(false);
            }
          }
        }
      })
      .catch((err) => {
        console.error('Error loading verified verses:', err);
        if (active) {
          setTextError(true);
          setIsTextLoading(false);
          setPageVerses([]); // clear on error
          const rawBase = import.meta.env?.BASE_URL || '/';
          const baseUrl = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
          setTechnicalError({
            urlAttempted: `${baseUrl}offline/quran/pages/${currentPage}.json`,
            httpStatusOrMessage: err instanceof Error ? err.message : String(err),
            origin: typeof window !== 'undefined' ? window.location.origin : 'app://localhost',
            sourcesTried: [
              'bundled (/offline/quran/pages)',
              'cache (IndexedDB/CacheStorage)',
              'network (api.quran.com)',
            ],
            pageNumber: currentPage,
            timestamp: new Date().toISOString(),
          });
        }
      });

    // Pre-fetch adjacent pages in the background
    prefetchAdjacentPages(currentPage);

    return () => {
      active = false;
    };
  }, [currentPage]);

  // Ensure horizontal scroll is strictly 0 on screen mount
  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ left: 0, top: 0, behavior: 'instant' as ScrollBehavior });
      if (document.scrollingElement) {
        document.scrollingElement.scrollLeft = 0;
      }
    }
    if (pageContainerRef.current) {
      pageContainerRef.current.scrollLeft = 0;
    }
  }, []);

  // Navigation handlers
  const goToPage = useCallback((page: number, targetVerseKey?: string) => {
    if (page >= 1 && page <= 604) {
      const cached = getCachedPageVerses(page);
      if (cached && cached.length > 0) {
        setPageVerses(cached);
        setIsTextLoading(false);
      } else {
        setIsTextLoading(true);
      }
      setCurrentPage(page);
      setImageError(false);
      setImageMirrorIndex(getWorkingMirrorIndex());
      setIsImageLoading(true);
      setShowIndexModal(false);
      setDragOffset(0);
      if (targetVerseKey) {
        setSelectedVerseKey(targetVerseKey);
        setShowStudyPanel(true);
      } else {
        setSelectedVerseKey(null);
        setShowStudyPanel(false);
      }
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        window.scrollTo({ left: 0, top: 0, behavior: 'instant' as ScrollBehavior });
        if (document.scrollingElement) {
          document.scrollingElement.scrollLeft = 0;
        }
      }
      if (pageContainerRef.current) {
        pageContainerRef.current.scrollLeft = 0;
      }
    }
  }, []);

  // Synchronize bookmark state and external page navigation
  useEffect(() => {
    const handleBookmarkSync = () => {
      const list = getBookmarks();
      setBookmarksList(list);
      const saved = localStorage.getItem(STORAGE_KEY_BOOKMARK);
      if (!saved) {
        setBookmarkedPage(list[0]?.page ?? null);
        return;
      }
      const num = parseInt(saved, 10);
      setBookmarkedPage(Number.isInteger(num) && num >= 1 && num <= 604 ? num : (list[0]?.page ?? null));
    };

    const handleNavigatePage = (e: Event) => {
      const custom = e as CustomEvent<number>;
      if (typeof custom?.detail === 'number' && custom.detail >= 1 && custom.detail <= 604) {
        goToPage(custom.detail);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleBookmarkSync);
      window.addEventListener('thabat_data_reset', handleBookmarkSync);
      window.addEventListener('thabat_bookmarks_changed', handleBookmarkSync);
      window.addEventListener('thabat_navigate_page', handleNavigatePage);
      return () => {
        window.removeEventListener('storage', handleBookmarkSync);
        window.removeEventListener('thabat_data_reset', handleBookmarkSync);
        window.removeEventListener('thabat_bookmarks_changed', handleBookmarkSync);
        window.removeEventListener('thabat_navigate_page', handleNavigatePage);
      };
    }
  }, [goToPage]);

  // Trigger page turn with subtle animation & soft paper sound
  const triggerTurn = useCallback(
    async (direction: 'next' | 'prev', targetPage: number, targetVerseKey?: string) => {
      if (targetPage < 1 || targetPage > 604 || targetPage === currentPage) return;
      if (isTurningRef.current) return;
      isTurningRef.current = true;

      // Play soft paper turn sound only on confirmed page turn
      if (isSoundEnabled) {
        playPaperTurnSound();
      }

      // Automatically hide revealed tools on page turn when immersive mode is active (A4)
      if (immersiveSetting !== 'off' && !quranFocusMode) {
        setQuranFocusMode(true);
      }

      // Check prefers-reduced-motion
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const activeMode = resolveFlipMode(flipModeSetting, { prefersReducedMotion });

      if (prefersReducedMotion || activeMode === 'none') {
        goToPage(targetPage, targetVerseKey);
        setTimeout(() => {
          isTurningRef.current = false;
        }, 50);
        return;
      }

      // Retrieve verified target verses or preload image before starting physical turn
      let targetVerses: QuranVerse[] = [];
      if (viewMode === 'text' || viewMode === 'arabic' || viewMode === 'english') {
        const cached = getCachedPageVerses(targetPage);
        if (cached && cached.length > 0) {
          targetVerses = cached;
        } else {
          try {
            targetVerses = await fetchTajweedPage(targetPage);
          } catch {
            // Graceful fallback: commit page without animation if network fails
            goToPage(targetPage, targetVerseKey);
            isTurningRef.current = false;
            return;
          }
        }
      } else {
        // Scanned image mode: ensure target image is preloaded before starting 3D flip animation
        // so that neither the underlying nor the turning sheet shows an empty or blank placeholder
        const imgUrl = getMushafImageUrl(targetPage, true, 0);
        await new Promise<void>((resolve) => {
          const testImg = new Image();
          let resolved = false;
          const done = () => {
            if (!resolved) {
              resolved = true;
              resolve();
            }
          };
          testImg.onload = done;
          testImg.onerror = done;
          testImg.src = imgUrl;
          if (testImg.complete) {
            done();
          } else {
            // Maximum wait of 400ms so slow network never hangs the reader
            setTimeout(done, 400);
          }
        });
      }

      // Initialize Two-Layer Page Flip state
      setTurnState({
        direction,
        targetPage,
        targetVerses,
        mode: activeMode,
      });
      setTurnAnimation({ direction, stage: 'exit' });
      setDragOffset(0);

      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      if (enterTimerRef.current) clearTimeout(enterTimerRef.current);
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current);

      // Wait two requestAnimationFrames so target page is painted BEFORE animation runs (B2)
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve();
          });
        });
      });

      const isSimple = activeMode === 'simple';
      const durationMs = isSimple ? 180 : 260;

      exitTimerRef.current = setTimeout(() => {
        setTurnAnimation({ direction, stage: 'enter' });
      }, isSimple ? 90 : 130);
      enterTimerRef.current = setTimeout(() => {
        setTurnAnimation(null);
      }, isSimple ? 90 : 130);

      // Commit physical flip (260ms for 3D flip, 180ms for simple slide)
      flipTimerRef.current = setTimeout(() => {
        goToPage(targetPage, targetVerseKey);
        setTurnState(null);
        isTurningRef.current = false;
      }, durationMs);
    },
    [currentPage, isSoundEnabled, viewMode, goToPage, immersiveSetting, quranFocusMode, setQuranFocusMode, flipModeSetting]
  );

  const nextPage = useCallback(() => {
    if (currentPage < 604) {
      triggerTurn('next', currentPage + 1);
    } else if (currentPage === 604) {
      finishQuranKhatmah();
    }
  }, [currentPage, triggerTurn, finishQuranKhatmah]);

  const prevPage = useCallback(() => {
    if (currentPage > 1) {
      triggerTurn('prev', currentPage - 1);
    }
  }, [currentPage, triggerTurn]);

  const jumpToPage = useCallback(
    (page: number) => {
      if (page >= 1 && page <= 604 && page !== currentPage) {
        const direction = page > currentPage ? 'next' : 'prev';
        triggerTurn(direction, page);
      } else if (page === currentPage) {
        setShowIndexModal(false);
      }
    },
    [currentPage, triggerTurn]
  );

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        nextPage();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        prevPage();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextPage, prevPage]);

  // Cancel any ayah opening while the window is scrolling
  useEffect(() => {
    const handleScroll = () => {
      hasMovedRef.current = true;
      preventAyahClickUntilRef.current = Date.now() + 600;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Handle Ayah Selection (Only on genuine tap, not while scrolling)
  const handleSelectAyah = (verse: QuranVerse) => {
    if (
      hasMovedRef.current ||
      isDragging ||
      Date.now() < preventAyahClickUntilRef.current
    ) {
      return;
    }
    setSelectedVerseKey(verse.verse_key);
    setShowStudyPanel(true);
  };

  const onAyahPointerDown = useCallback((clientX: number, clientY: number) => {
    ayahTouchStartRef.current = { x: clientX, y: clientY, time: Date.now() };
  }, []);

  const onAyahPointerUp = useCallback((clientX: number, clientY: number) => {
    if (ayahTouchStartRef.current) {
      const dx = Math.abs(clientX - ayahTouchStartRef.current.x);
      const dy = Math.abs(clientY - ayahTouchStartRef.current.y);
      if (dx > 12 || dy > 12) {
        hasMovedRef.current = true;
        preventAyahClickUntilRef.current = Date.now() + 600;
      }
    }
    ayahTouchStartRef.current = null;
  }, []);

  const isAllowedToClickAyah = useCallback(() => {
    if (
      hasMovedRef.current ||
      isDragging ||
      Date.now() < preventAyahClickUntilRef.current
    ) {
      return false;
    }
    return true;
  }, [isDragging]);

  // Scroll to selected ayah if navigating directly
  useEffect(() => {
    if (selectedVerseKey && !isTextLoading) {
      const el = document.getElementById(`ayah-${selectedVerseKey}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [selectedVerseKey, isTextLoading]);

  // SWIPE GESTURES & RESOLVER (A5):
  // Single place, with refs, no React state updates during touchmove.
  // Horizontal swipe (|dx| >= 35px and |dx| > 1.3 * |dy|) turns the page in RTL.
  // Tap (< 10px and < 300ms) on a verse opens study panel; on empty margin toggles tools.
  const dragStartTimeRef = useRef<number>(0);
  const dragTargetRef = useRef<EventTarget | null>(null);

  const handlePointerDown = (clientX: number, clientY: number, target?: EventTarget | null) => {
    dragStartXRef.current = clientX;
    dragStartYRef.current = clientY;
    dragStartTimeRef.current = performance.now();
    dragTargetRef.current = target || null;
    gestureDirectionRef.current = 'undetermined';
    hasMovedRef.current = false;
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    if (dragStartXRef.current === null || dragStartYRef.current === null) return;
    const diffX = clientX - dragStartXRef.current;
    const diffY = clientY - dragStartYRef.current;
    const absX = Math.abs(diffX);
    const absY = Math.abs(diffY);

    if (absX >= 10 || absY >= 10) {
      hasMovedRef.current = true;
      preventAyahClickUntilRef.current = Date.now() + 600;
    }

    // Dead zone / threshold check:
    // Do not decide the gesture from the first few pixels (< 12px)
    if (gestureDirectionRef.current === 'undetermined') {
      if (absX < 12 && absY < 12) {
        return; // Still in dead zone, wait
      }

      // Determine and LOCK gesture direction
      if (absX >= 12 && absX > absY * 1.35) {
        gestureDirectionRef.current = 'horizontal';
      } else {
        gestureDirectionRef.current = 'vertical';
        hasMovedRef.current = true;
        preventAyahClickUntilRef.current = Date.now() + 600;
        return;
      }
    }
  };

  const handlePointerEnd = (clientX: number, clientY: number) => {
    if (dragStartXRef.current === null || dragStartYRef.current === null) {
      setIsDragging(false);
      setDragOffset(0);
      return;
    }

    const startX = dragStartXRef.current;
    const startY = dragStartYRef.current;
    const startTime = dragStartTimeRef.current;
    const target = dragTargetRef.current;
    const duration = performance.now() - startTime;

    const diffX = clientX - startX;
    const diffY = clientY - startY;
    const absX = Math.abs(diffX);
    const absY = Math.abs(diffY);
    const lockedDirection = gestureDirectionRef.current;
    const hadMoved = hasMovedRef.current;

    // Reset gesture tracking refs
    dragStartXRef.current = null;
    dragStartYRef.current = null;
    gestureDirectionRef.current = 'undetermined';
    setIsDragging(false);
    setDragOffset(0);

    // Keep hadMoved true for a brief window so any trailing onClick from release is ignored
    setTimeout(() => {
      hasMovedRef.current = false;
    }, 250);

    // Case 1: Downward swipe starting inside top 64px of screen when scrolled to top (A3.ii)
    const isScrollAtTop = (document.scrollingElement?.scrollTop || window.scrollY || 0) <= 4;
    if (quranFocusMode && startY <= 64 && isScrollAtTop && diffY >= 30 && diffY > 1.3 * absX) {
      setQuranFocusMode(false);
      resetAutoHideTimer();
      return;
    }

    // Case 2: Confirmed Horizontal gesture -> Trigger page flip (diffX > 35 is next in RTL)
    if (lockedDirection === 'horizontal' || (absX >= 35 && absX > absY * 1.3)) {
      preventAyahClickUntilRef.current = Date.now() + 600;
      if (diffX > 35 && absX > absY * 1.3) {
        nextPage();
      } else if (diffX < -35 && absX > absY * 1.3) {
        prevPage();
      }
      return;
    }

    // Case 3: Vertical gesture -> Normal scrolling. NEVER trigger page flip!
    if (lockedDirection === 'vertical' || absY > 12) {
      return;
    }

    // Case 4: Pure Tap detection: only if pointer did not move (< 10px, < 300ms) (A3.iv, A5)
    if (!hadMoved && absX < 10 && absY < 10 && duration < 300) {
      const targetEl = target as HTMLElement | null;
      const isVerseTarget = !!targetEl?.closest?.('.quran-ayah-marker, [data-verse-key]');
      if (!isVerseTarget) {
        // Tapping empty margin or center toggles showUI
        toggleUI();
      }
    }
  };

  const onTouchStart = (e: React.TouchEvent) => {
    handlePointerDown(e.touches[0].clientX, e.touches[0].clientY, e.target);
  };
  const onTouchMove = (e: React.TouchEvent) => {
    handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (e.changedTouches.length > 0) {
      handlePointerEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    } else {
      setIsDragging(false);
      setDragOffset(0);
      dragStartXRef.current = null;
      dragStartYRef.current = null;
      gestureDirectionRef.current = 'undetermined';
    }
  };

  const onMouseDown = (e: React.MouseEvent) => {
    handlePointerDown(e.clientX, e.clientY, e.target);
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (dragStartXRef.current !== null) {
      handlePointerMove(e.clientX, e.clientY);
    }
  };
  const onMouseUp = (e: React.MouseEvent) => {
    if (dragStartXRef.current !== null) {
      handlePointerEnd(e.clientX, e.clientY);
    }
  };
  const onMouseLeave = () => {
    if (dragStartXRef.current !== null) {
      setIsDragging(false);
      setDragOffset(0);
      dragStartXRef.current = null;
      dragStartYRef.current = null;
      gestureDirectionRef.current = 'undetermined';
    }
  };

  // Bookmark toggle
  const toggleBookmark = () => {
    const res = toggleBookmarkForPage(currentPage);
    setBookmarksList(res.bookmarks);
    setBookmarkedPage(res.isBookmarked ? currentPage : (res.bookmarks[0]?.page ?? null));
  };

  // Font size classes mapping for printed Mushaf line rhythm
  const getFontSizeClass = () => {
    switch (fontSizeLevel) {
      case 1:
        return 'text-[21px] sm:text-[24px] leading-[2.4] sm:leading-[2.6]';
      case 3:
        return 'text-[29px] sm:text-[34px] leading-[2.7] sm:leading-[3.0]';
      case 4:
        return 'text-[33px] sm:text-[39px] leading-[2.8] sm:leading-[3.2]';
      case 2:
      default:
        return 'text-[25px] sm:text-[29px] leading-[2.6] sm:leading-[2.8]';
    }
  };

  // Helper classes and styles for subtle physical page turning
  const getTurnAnimationClass = () => {
    if (!turnAnimation) return '';
    if (turnAnimation.stage === 'exit') {
      return turnAnimation.direction === 'next'
        ? 'animate-quran-exit-next'
        : 'animate-quran-exit-prev';
    }
    if (turnAnimation.stage === 'enter') {
      return turnAnimation.direction === 'next'
        ? 'animate-quran-enter-next'
        : 'animate-quran-enter-prev';
    }
    return '';
  };

  const getContainerStyle = (isTextMode?: boolean) => {
    const baseStyle: React.CSSProperties = {
      touchAction: 'pan-y',
    };

    if (turnAnimation) {
      // CSS keyframe handles transform and paper drop-shadow during page turn
    } else if (isDragging && dragOffset !== 0) {
      baseStyle.transform = `translateX(${dragOffset}px) perspective(1400px) rotateY(${dragOffset * -0.04}deg)`;
      baseStyle.transition = 'none';
    } else {
      baseStyle.transform = 'none';
      baseStyle.transition = 'transform 200ms ease-out';
    }

    if (isTextMode) {
      baseStyle.boxShadow =
        '0 10px 30px -6px rgba(184, 134, 11, 0.18), 0 0 0 1px rgba(132, 91, 22, 0.2)';
    }

    return baseStyle;
  };

  // Filtered surahs for index modal
  const filteredSurahs = SURAHS_META.filter(
    (s) =>
      s.nameAr.includes(searchQuery) ||
      s.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.meaningEn && s.meaningEn.toLowerCase().includes(searchQuery.toLowerCase())) ||
      String(s.number).includes(searchQuery) ||
      String(s.startPage).includes(searchQuery)
  );

  // Render single Mushaf scanned image page
  const renderSingleImagePage = (pageNumber: number, isInteractive: boolean) => {
    const isCur = pageNumber === currentPage;
    return (
      <div
        ref={isInteractive ? pageContainerRef : undefined}
        onTouchStart={isInteractive ? onTouchStart : undefined}
        onTouchMove={isInteractive ? onTouchMove : undefined}
        onTouchEnd={isInteractive ? onTouchEnd : undefined}
        onMouseDown={isInteractive ? onMouseDown : undefined}
        onMouseMove={isInteractive ? onMouseMove : undefined}
        onMouseUp={isInteractive ? onMouseUp : undefined}
        onMouseLeave={isInteractive ? onMouseLeave : undefined}
        className={`w-full mx-auto flex flex-col items-center justify-center p-0 select-none ${
          isInteractive ? `cursor-grab active:cursor-grabbing ${getTurnAnimationClass()}` : ''
        }`}
        style={isInteractive ? getContainerStyle(false) : { backgroundColor: '#FAF6ED' }}
      >
        {/* Loading Spinner & Themed Skeleton */}
        {isCur && isImageLoading && !imageError && (
          <div className="w-full max-w-lg mx-auto py-12 px-4 flex flex-col items-center justify-center space-y-4">
            <div className="w-full h-[460px] sm:h-[600px] rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] animate-pulse flex flex-col items-center justify-center p-6 space-y-4 shadow-inner">
              <div className="w-12 h-12 rounded-full border-3 border-[var(--accent-fg)] border-t-transparent animate-spin" />
              <p className="font-amiri font-bold text-lg text-[var(--text)]">
                {lang === 'ar' ? 'جاري تحميل صفحة المصحف...' : 'Loading Mushaf page...'}
              </p>
              <p className="text-xs text-[var(--text-muted)] font-mono">
                {lang === 'ar' ? `صفحة ${toArabicNumeral(pageNumber)} من ٦٠٤` : `Page ${pageNumber} of 604`}
              </p>
            </div>
          </div>
        )}

        {/* Error Fallback: Internet check & High Contrast Theme Tokens */}
        {isCur && imageError && (
          <div className="py-10 text-center space-y-4 max-w-md mx-auto px-5 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-md my-8">
            {typeof navigator !== 'undefined' && !navigator.onLine ? (
              <>
                <div className="w-12 h-12 rounded-full bg-[var(--warning-soft)] text-[var(--warning)] flex items-center justify-center mx-auto">
                  <WifiOff className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-amiri font-bold text-lg text-[var(--text)]">
                    {lang === 'ar' ? 'هذه الميزة تحتاج إنترنت' : 'This feature requires internet'}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] font-tajawal leading-relaxed">
                    {lang === 'ar'
                      ? 'وضع المصحف المصور يتطلب اتصالاً بالإنترنت لتنزيل صور الصفحات. يمكنك تصفح المصحف المدمج بدون إنترنت.'
                      : 'Scanned image mode requires an internet connection. You can read the digital Quran completely offline.'}
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setViewMode('text')}
                    className="min-h-[44px] px-4 py-2 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold rounded-xl shadow-xs cursor-pointer active:scale-95 transition-all"
                  >
                    {lang === 'ar' ? 'التبديل إلى المصحف الرقمي (يعمل دون إنترنت) 🔤' : 'Switch to Digital Quran (Works Offline) 🔤'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-full bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center mx-auto">
                  <ImageIcon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-amiri font-bold text-lg text-[var(--text)]">
                    {lang === 'ar' ? 'تعذر تحميل صورة الصفحة' : 'Unable to load page image'}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] font-tajawal leading-relaxed">
                    {lang === 'ar'
                      ? 'تعذر جلب صورة المصحف بعد تجربة خوادم الصور المعتمدة.'
                      : 'Failed to retrieve the Mushaf page image after trying verified mirror servers.'}
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 flex-wrap pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setImageMirrorIndex(0);
                      setIsImageLoading(true);
                      setImageError(false);
                    }}
                    className="min-h-[44px] px-4 py-2 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('text')}
                    className="min-h-[44px] px-4 py-2 bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] border border-[var(--border)] text-[var(--text)] text-xs font-bold rounded-xl shadow-xs cursor-pointer transition-colors"
                  >
                    {lang === 'ar' ? 'التبديل إلى المصحف الرقمي 🔤' : 'Switch to Digital Quran 🔤'}
                  </button>
                </div>

                {technicalError && (
                  <div className="pt-2 text-start text-xs border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => setShowTechDetails((prev) => !prev)}
                      className="w-full flex items-center justify-between py-2 text-[var(--accent-fg)] font-bold text-xs cursor-pointer"
                    >
                      <span>{lang === 'ar' ? 'تفاصيل تقنية' : 'Technical Details'}</span>
                      {showTechDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                    {showTechDetails && (
                      <div className="mt-2 p-3 rounded-xl bg-[var(--surface-2)] text-[var(--text)] space-y-2 font-mono text-[11px] leading-relaxed break-all">
                        <div>
                          <span className="font-bold text-[var(--text-muted)] block font-sans">
                            {lang === 'ar' ? 'الرابط المطلوب:' : 'Attempted URL:'}
                          </span>
                          <span>{technicalError.urlAttempted}</span>
                        </div>
                        <div>
                          <span className="font-bold text-[var(--text-muted)] block font-sans">
                            {lang === 'ar' ? 'المصادر المفحوصة:' : 'Mirrors Tried:'}
                          </span>
                          <span className="font-sans text-[11px]">{technicalError.sourcesTried.join(' ➔ ')}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Scanned Mushaf Image */}
        {(!isCur || !imageError) && (
          <div className="w-full flex items-center justify-center p-0 m-0">
            <img
              key={`img-${pageNumber}-${isCur ? imageMirrorIndex : 0}`}
              src={
                offlineImageUrls.get(pageNumber) ||
                (pageNumber === currentPage
                  ? getMushafImageUrl(currentPage, true, imageMirrorIndex)
                  : getMushafImageUrl(pageNumber, true, 0))
              }
              alt={`المصحف الشريف - صفحة ${pageNumber}`}
              onLoad={() => {
                if (isCur) {
                  setWorkingMirrorIndex(imageMirrorIndex);
                  setIsImageLoading(false);
                  setImageError(false);
                }
              }}
              onError={() => {
                if (isCur) {
                  const totalMirrors = getMushafImageMirrorsCount();
                  if (imageMirrorIndex + 1 < totalMirrors) {
                    setImageMirrorIndex((prev) => prev + 1);
                  } else {
                    setImageError(true);
                    setIsImageLoading(false);
                    setTechnicalError({
                      urlAttempted: getMushafImageUrl(currentPage, true, imageMirrorIndex),
                      httpStatusOrMessage: 'All public Mushaf image mirrors failed',
                      origin: typeof window !== 'undefined' ? window.location.origin : 'app://localhost',
                      sourcesTried: MUSHAF_IMAGE_MIRRORS.map((m, idx) => `Mirror ${idx}: ${m(currentPage)}`),
                      pageNumber: currentPage,
                      timestamp: new Date().toISOString(),
                    });
                  }
                }
              }}
              draggable={false}
              className={`w-full h-auto max-h-[96vh] object-contain block mx-auto select-none shadow-md ${
                isCur && isImageLoading ? 'opacity-0' : 'opacity-100'
              }`}
              style={{
                backgroundColor: '#FAF6ED',
                filter: 'contrast(1.15) brightness(0.99) saturate(1.1)',
                imageRendering: 'crisp-edges',
              }}
            />
          </div>
        )}

        {/* Scanned Mushaf Bottom Page Controls */}
        {isInteractive && showUI && (
          <div className="w-full max-w-xs mx-auto mt-2 bg-[var(--toolbar-bg)] border border-[var(--toolbar-border)] rounded-2xl px-3 py-1.5 flex items-center justify-between text-[var(--text)] shadow-xs select-none">
            <button
              type="button"
              disabled={pageNumber <= 1}
              onClick={prevPage}
              className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] text-[var(--text)] disabled:opacity-30 disabled:pointer-events-none text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs"
              title="الصفحة السابقة"
              aria-label="الصفحة السابقة"
            >
              <ChevronRight className="w-3.5 h-3.5 text-[var(--accent-fg)]" />
              <span>السابقة</span>
            </button>

            <span className="font-amiri font-bold text-base text-[var(--text)]">
              صفحة {toArabicNumeral(pageNumber)} من ٦٠٤
            </span>

            <button
              type="button"
              disabled={pageNumber >= 604 && completedJuz.includes(30)}
              onClick={nextPage}
              className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] text-[var(--text)] disabled:opacity-30 disabled:pointer-events-none text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs"
              title={pageNumber >= 604 ? (lang === 'ar' ? 'إتمام الختمة' : 'Complete Khatmah') : (lang === 'ar' ? 'الصفحة التالية' : 'Next Page')}
              aria-label={pageNumber >= 604 ? (lang === 'ar' ? 'إتمام الختمة' : 'Complete Khatmah') : (lang === 'ar' ? 'الصفحة التالية' : 'Next Page')}
            >
              <span>{pageNumber >= 604 ? (lang === 'ar' ? 'إتمام الختمة' : 'Finish') : (lang === 'ar' ? 'التالية' : 'Next')}</span>
              <ChevronLeft className="w-3.5 h-3.5 text-[var(--accent-fg)]" />
            </button>
          </div>
        )}
      </div>
    );
  };

  // Render single Mushaf text page content
  const renderSingleTextPage = (
    pageNumber: number,
    verses: QuranVerse[],
    isInteractive: boolean
  ) => {
    const surah =
      verses.length > 0
        ? getSurahForRenderedPage(pageNumber, verses)
        : getSurahForPage(pageNumber);
    const juz = getJuzForPage(pageNumber);
    const hizb = getHizbNumberForPage(pageNumber);
    const isBm = bookmarkedPage === pageNumber;
    const isCur = pageNumber === currentPage;

    return (
      <div
        ref={isInteractive ? pageContainerRef : undefined}
        onTouchStart={isInteractive ? onTouchStart : undefined}
        onTouchMove={isInteractive ? onTouchMove : undefined}
        onTouchEnd={isInteractive ? onTouchEnd : undefined}
        onMouseDown={isInteractive ? onMouseDown : undefined}
        onMouseMove={isInteractive ? onMouseMove : undefined}
        onMouseUp={isInteractive ? onMouseUp : undefined}
        onMouseLeave={isInteractive ? onMouseLeave : undefined}
        className={`relative w-full overflow-hidden shadow-xl rounded-2xl sm:rounded-3xl border-2 sm:border-3 border-[#C9A86A] mushaf-paper-surface ${
          isInteractive ? `cursor-grab active:cursor-grabbing ${getTurnAnimationClass()}` : ''
        }`}
        style={isInteractive ? getContainerStyle(true) : { backgroundColor: '#FAF6ED' }}
      >
        {/* Bookmarked Corner Ribbon */}
        {isBm && (
          <div
            className="absolute top-0 end-4 sm:end-8 z-20 w-7 sm:w-9 h-10 sm:h-12 bg-gradient-to-b from-[#b8860b] to-[#c5a059] shadow-md flex items-end justify-center pb-1 pointer-events-none"
            style={{
              clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)',
            }}
            title="العلامة المحفوظة"
          >
            <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
          </div>
        )}

        {/* Traditional Top Mushaf Header Band */}
        <div className={`bg-[#F4ECD6] border-b-2 border-[#c5a059]/60 px-3 sm:px-6 ${quranFocusMode ? 'py-1 text-xs' : 'py-2'} flex items-center justify-between text-stone-900 w-full select-none font-tajawal`}>
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#845b16]">
            <span className="text-[#b8860b]">❖</span>
            <span>{juz.nameAr}</span>
          </div>

          <div className="px-3 sm:px-6 py-0.5 rounded-xs bg-[#FAF5E8] border border-[#C5A059]/60 shadow-xs flex items-center gap-1.5">
            <span className="text-[10px] sm:text-xs text-[#845b16]">❖</span>
            <h2 className="font-amiri font-bold text-base sm:text-xl text-stone-950 m-0 leading-normal py-0.5">
              سُورَةُ {surah.nameAr}
            </h2>
            <span className="text-[10px] sm:text-xs text-[#845b16]">❖</span>
          </div>

          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#845b16]">
            <span>الحِزْبُ {toArabicNumeral(hizb)}</span>
            <span className="text-[#b8860b]">•</span>
            <span>{surah.typeAr}</span>
          </div>
        </div>

        {/* MUSHAF PAGE BODY */}
        <div className={`${quranFocusMode ? 'p-1.5 sm:p-3 min-h-[520px]' : 'p-3 sm:p-5 min-h-[580px] sm:min-h-[780px]'} mushaf-paper-surface flex flex-col justify-between`}>
          <div className={`relative w-full h-full ${quranFocusMode ? 'p-1.5 sm:p-3' : 'p-3 sm:p-6'} rounded-xl border border-[#c5a059]/50 bg-[#FFFDF5]/90 shadow-inner flex-1 flex flex-col justify-center`}>
            <div className="absolute top-1.5 start-1.5 text-[#b8860b] text-sm pointer-events-none select-none">❖</div>
            <div className="absolute top-1.5 end-1.5 text-[#b8860b] text-sm pointer-events-none select-none">❖</div>
            <div className="absolute bottom-1.5 start-1.5 text-[#b8860b] text-sm pointer-events-none select-none">❖</div>
            <div className="absolute bottom-1.5 end-1.5 text-[#b8860b] text-sm pointer-events-none select-none">❖</div>

            {/* Loading State */}
            {isCur && isTextLoading && (
              <div className="py-24 text-center space-y-3">
                <div className="w-10 h-10 rounded-full border-3 border-[#c5a059] border-t-transparent animate-spin mx-auto" />
                <p className="font-amiri font-bold text-lg text-stone-800">
                  جاري تحميل آيات المصحف الشريف...
                </p>
                <p className="text-xs text-stone-600 font-mono">صفحة {pageNumber} من 604</p>
              </div>
            )}

            {/* Error State */}
            {isCur && textError && !isTextLoading && (
              <div className="py-12 px-4 text-center space-y-4 max-w-md mx-auto">
                <div className="w-12 h-12 rounded-full bg-amber-100 text-[#845b16] flex items-center justify-center mx-auto">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-amiri font-bold text-lg text-stone-900">
                    {typeof navigator !== 'undefined' && !navigator.onLine
                      ? (lang === 'ar' ? 'تعذر قراءة الصفحة من ملفات التطبيق' : 'Unable to read page from app files')
                      : (lang === 'ar' ? 'تعذر تحميل النص الرقمي حالياً' : 'Unable to load digital Quran text right now')}
                  </h3>
                  <p className="text-xs text-stone-600">
                    {lang === 'ar'
                      ? `سورة ${getSurahForPage(pageNumber).nameAr} • صفحة ${pageNumber}`
                      : `Surah ${getSurahForPage(pageNumber).nameEn} • Page ${pageNumber}`}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setIsTextLoading(true);
                      setTextError(false);
                      fetchTajweedPage(pageNumber)
                        .then((loaded) => {
                          setPageVerses(loaded);
                          setIsTextLoading(false);
                        })
                        .catch((err) => {
                          setTextError(true);
                          setIsTextLoading(false);
                          setPageVerses([]);
                          const rawBase = import.meta.env?.BASE_URL || '/';
                          const baseUrl = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
                          setTechnicalError({
                            urlAttempted: `${baseUrl}offline/quran/pages/${pageNumber}.json`,
                            httpStatusOrMessage: err instanceof Error ? err.message : String(err),
                            origin: typeof window !== 'undefined' ? window.location.origin : 'app://localhost',
                            sourcesTried: [
                              'bundled (/offline/quran/pages)',
                              'cache (IndexedDB/CacheStorage)',
                              'network (api.quran.com)',
                            ],
                            pageNumber,
                            timestamp: new Date().toISOString(),
                          });
                        });
                    }}
                    className="min-h-[44px] px-4 py-2 bg-[#123F35] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 hover:bg-[#1a5548] transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('image')}
                    className="min-h-[44px] px-4 py-2 bg-[#b8860b] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer hover:bg-[#c5a059] transition-colors"
                  >
                    {lang === 'ar' ? 'عرض المصحف المصور 📖' : 'View Image Mushaf 📖'}
                  </button>
                </div>

                {/* Collapsible Technical Details (B3) */}
                {technicalError && (
                  <div className="pt-2 text-start text-xs border-t border-[#c5a059]/30">
                    <button
                      type="button"
                      onClick={() => setShowTechDetails((prev) => !prev)}
                      className="w-full flex items-center justify-between py-2 text-[#845b16] hover:text-[#5c3e0c] font-bold text-xs cursor-pointer"
                    >
                      <span>{lang === 'ar' ? 'تفاصيل تقنية' : 'Technical Details'}</span>
                      {showTechDetails ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {showTechDetails && (
                      <div className="mt-2 p-3 rounded-xl bg-black/5 text-stone-800 space-y-2 font-mono text-[11px] leading-relaxed break-all">
                        <div>
                          <span className="font-bold text-stone-600 block font-sans">
                            {lang === 'ar' ? 'الرابط المطلوب:' : 'Attempted URL:'}
                          </span>
                          <span>{technicalError.urlAttempted}</span>
                        </div>
                        <div>
                          <span className="font-bold text-stone-600 block font-sans">
                            {lang === 'ar' ? 'رمز الخطأ / الرسالة:' : 'Error / Message:'}
                          </span>
                          <span className="text-red-700 font-bold">{technicalError.httpStatusOrMessage}</span>
                        </div>
                        <div>
                          <span className="font-bold text-stone-600 block font-sans">
                            {lang === 'ar' ? 'النطاق الأصلي:' : 'Origin:'}
                          </span>
                          <span>{technicalError.origin}</span>
                        </div>
                        <div>
                          <span className="font-bold text-stone-600 block font-sans">
                            {lang === 'ar' ? 'المصادر المفحوصة:' : 'Sources Tried:'}
                          </span>
                          <span className="font-sans text-[11px]">{technicalError.sourcesTried.join(' ➔ ')}</span>
                        </div>
                        <div className="pt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                                navigator.clipboard.writeText(JSON.stringify(technicalError, null, 2));
                                setCopiedTechDetails(true);
                                setTimeout(() => setCopiedTechDetails(false), 2000);
                              }
                            }}
                            className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#123F35] text-white text-xs font-sans font-bold flex items-center gap-1.5 hover:bg-[#1a5548] cursor-pointer"
                          >
                            {copiedTechDetails ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-300" />
                                <span>{lang === 'ar' ? 'تم النسخ' : 'Copied'}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'نسخ التفاصيل' : 'Copy'}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Flowing Pure Verses */}
            {verses.length > 0 && (!isCur || (!isTextLoading && !textError)) && (
              <div className="w-full">
                <MemoizedMushafVerses
                  verses={verses}
                  pageNumber={pageNumber}
                  fontSizeClass={getFontSizeClass()}
                  selectedVerseKey={isInteractive ? selectedVerseKey : null}
                  onSelectVerse={isInteractive ? handleSelectAyah : () => {}}
                  onAyahPointerDown={isInteractive ? onAyahPointerDown : () => {}}
                  onAyahPointerUp={isInteractive ? onAyahPointerUp : () => {}}
                  isAllowedToClickAyah={isInteractive ? isAllowedToClickAyah : () => false}
                  lang={lang}
                />
              </div>
            )}
          </div>
        </div>

        {/* Bottom Footer with Centered Page Number */}
        <div className="bg-[#F4ECD6] border-t-2 border-[#c5a059]/60 px-4 py-2 flex items-center justify-between text-stone-900 w-full select-none font-tajawal">
          <div className="text-xs font-bold text-[#845b16] hidden xs:block">
            <span>مصحف المدينة المجوّد</span>
          </div>

          <div className="flex items-center justify-center gap-1.5 sm:gap-2 py-0.5 mx-auto">
            <button
              type="button"
              disabled={!isInteractive || pageNumber <= 1}
              onClick={isInteractive ? prevPage : undefined}
              className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-[#EBDCB6] hover:bg-[#e0cf9f] text-stone-800 disabled:opacity-30 disabled:pointer-events-none text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs"
              title="الصفحة السابقة"
              aria-label="الصفحة السابقة"
            >
              <ChevronRight className="w-3.5 h-3.5 text-[#845b16]" />
              <span className="hidden sm:inline">السابقة</span>
            </button>

            <span className="px-4 sm:px-5 py-0.5 rounded-full bg-[#EBDCB6] border border-[#b8860b]/40 font-amiri font-bold text-base sm:text-lg text-stone-950 shadow-inner tracking-wider">
              {toArabicNumeral(pageNumber)}
            </span>

            <button
              type="button"
              disabled={!isInteractive || (pageNumber >= 604 && completedJuz.includes(30))}
              onClick={isInteractive ? nextPage : undefined}
              className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-[#EBDCB6] hover:bg-[#e0cf9f] text-stone-800 disabled:opacity-30 disabled:pointer-events-none text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs"
              title={pageNumber >= 604 ? (lang === 'ar' ? 'إتمام الختمة' : 'Complete Khatmah') : (lang === 'ar' ? 'الصفحة التالية' : 'Next Page')}
              aria-label={pageNumber >= 604 ? (lang === 'ar' ? 'إتمام الختمة' : 'Complete Khatmah') : (lang === 'ar' ? 'الصفحة التالية' : 'Next Page')}
            >
              <span className="hidden sm:inline">
                {pageNumber >= 604 ? (lang === 'ar' ? 'إتمام الختمة' : 'Finish') : (lang === 'ar' ? 'التالية' : 'Next')}
              </span>
              <ChevronLeft className="w-3.5 h-3.5 text-[#845b16]" />
            </button>
          </div>

          <div className="text-[11px] font-mono text-stone-600 hidden xs:block">
            <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>{pageNumber} / 604</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`relative select-none bg-[var(--quran-chrome-bg)] text-[var(--text)] transition-colors w-full max-w-full overflow-x-clip min-w-0 px-0 ${
        quranFocusMode
          ? 'min-h-[100dvh] pb-0 pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]'
          : 'min-h-screen pb-14'
      }`}
    >
      {/* Top Center Handle for Reading Mode (floating absolute above page without taking vertical space) */}
      {quranFocusMode && !showUI && (
        <div className="absolute top-1 left-1/2 -translate-x-1/2 z-40 flex items-center justify-center pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              setQuranFocusMode(false);
              resetAutoHideTimer();
            }}
            className={`min-h-[44px] min-w-[56px] flex items-center justify-center cursor-pointer transition-opacity duration-700 focus:outline-hidden focus:ring-2 focus:ring-[var(--focus-ring)] ${
              handleFaded ? 'opacity-25 hover:opacity-100 focus:opacity-100 active:opacity-100' : 'opacity-60'
            }`}
            aria-label={t('showTools')}
            title={t('showTools')}
          >
            <span className="w-14 h-7 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] flex items-center justify-center shadow-md">
              <ChevronDown className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      {/* One-time Immersive Hint Pill (A7) */}
      {showImmersiveHint && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-14 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-4 py-2 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-xs font-tajawal text-center shadow-md pointer-events-none transition-opacity duration-300 animate-in fade-in"
          dir={isRTL ? 'rtl' : 'ltr'}
        >
          {t('readingModeHint')}
        </div>
      )}

      {/* 
        ========================================================================
        CALM FLOATING CONTROLS TOOLBAR
        - Minimal, unobtrusive, peaceful
        ========================================================================
      */}
      <div className={`w-full max-w-full mx-auto px-0 sm:px-2 py-0 ${quranFocusMode ? 'relative' : ''}`}>
        
        <div
          className={`w-full max-w-full transition-all duration-300 ${
            quranFocusMode
              ? showUI
                ? 'absolute top-0 inset-x-0 z-30 px-2 pt-2 opacity-100 translate-y-0 pointer-events-auto'
                : 'hidden opacity-0 -translate-y-4 pointer-events-none h-0 max-h-0 overflow-hidden mb-0'
              : showUI
                ? 'sticky z-30 mb-2 opacity-100 translate-y-0 pointer-events-auto'
                : 'hidden opacity-0 -translate-y-4 pointer-events-none h-0 max-h-0 overflow-hidden mb-0'
          }`}
          style={{
            top: quranFocusMode ? 'env(safe-area-inset-top, 0px)' : 'var(--app-header-h, 4rem)',
          }}
          aria-hidden={!showUI}
          inert={!showUI ? true : undefined}
          onMouseMove={resetAutoHideTimer}
          onTouchStart={resetAutoHideTimer}
          onClick={resetAutoHideTimer}
          onKeyDown={resetAutoHideTimer}
        >
          {/* Outer Toolbar Row: Solid theme surface overlaying the page without pushing content down */}
          <div
            ref={moreMenuRef}
            className="w-full max-w-full flex items-center justify-between gap-1 sm:gap-1.5 bg-[var(--toolbar-bg)] border border-[var(--toolbar-border)] rounded-2xl p-1 sm:p-1.5 shadow-md text-[var(--text)] relative"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            {/* 1. Page Jumper Input with Stacked Label */}
            <div className="flex flex-col items-center justify-center gap-0.5 shrink-0 px-0.5 py-0.5">
              <div className="flex items-center gap-0.5">
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="604"
                  placeholder={String(currentPage)}
                  value={jumpPageInput}
                  onChange={(e) => setJumpPageInput(e.target.value)}
                  onFocus={() => {
                    isPageInputFocusedRef.current = true;
                    if (autoHideTimerRef.current) clearTimeout(autoHideTimerRef.current);
                  }}
                  onBlur={() => {
                    isPageInputFocusedRef.current = false;
                    resetAutoHideTimer();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && jumpPageInput) {
                      const p = parseInt(jumpPageInput, 10);
                      if (p >= 1 && p <= 604) jumpToPage(p);
                      setJumpPageInput('');
                    }
                  }}
                  className="w-11 sm:w-13 min-h-[44px] px-1 py-1 text-center text-xs font-mono font-bold rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] focus:outline-hidden focus:ring-1 focus:ring-[var(--focus-ring)]"
                  title={lang === 'ar' ? 'رقم الصفحة + Enter' : 'Page number + Enter'}
                  aria-label={t('quranPageLabel')}
                />
                <span className="text-[10px] font-medium text-[var(--text-muted)] hidden md:inline">/ 604</span>
              </div>
              <span className="text-[10px] min-[380px]:text-[11px] leading-tight font-medium text-center whitespace-nowrap text-[var(--text-muted)]">
                {t('quranPageLabel')}
              </span>
            </div>

            {/* 2. Index (الفهرس) Button with Stacked Label */}
            <button
              type="button"
              onClick={() => setShowIndexModal(true)}
              className="flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[48px] px-1.5 py-1 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] text-[var(--text)] transition-colors cursor-pointer shrink-0"
              title={t('quranIndexLabel')}
              aria-label={t('quranIndexLabel')}
            >
              <BookOpen className="w-4 h-4 text-[var(--accent-fg)] shrink-0" />
              <span className="text-[10px] min-[380px]:text-[11px] leading-tight font-medium text-center whitespace-nowrap text-[var(--text-muted)]">
                {t('quranIndexLabel')}
              </span>
            </button>

            {/* 3. Bookmark Toggle Button with Stacked Label */}
            <button
              type="button"
              onClick={toggleBookmark}
              aria-pressed={isBookmarked}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[48px] px-1.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                isBookmarked
                  ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                  : 'bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] text-[var(--text)]'
              }`}
              title={isBookmarked ? (lang === 'ar' ? 'العلامة محفوظة' : 'Bookmarked') : t('quranBookmarkLabel')}
              aria-label={t('quranBookmarkLabel')}
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 fill-current shrink-0" />
              ) : (
                <Bookmark className="w-4 h-4 text-[var(--accent-fg)] shrink-0" />
              )}
              <span className={`text-[10px] min-[380px]:text-[11px] leading-tight font-medium text-center whitespace-nowrap ${
                isBookmarked ? 'text-[var(--on-primary)]' : 'text-[var(--text-muted)]'
              }`}>
                {t('quranBookmarkLabel')}
              </span>
            </button>

            {/* 4. View Mode: Tajweed Text Mode */}
            <button
              type="button"
              onClick={() => setViewMode('arabic')}
              aria-pressed={viewMode === 'text' || viewMode === 'arabic'}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[48px] px-1.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                viewMode === 'text' || viewMode === 'arabic'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                  : 'bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--surface-soft)]'
              }`}
              title={t('quranTajweedLabel')}
              aria-label={t('quranTajweedLabel')}
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span className={`text-[10px] min-[380px]:text-[11px] leading-tight font-medium text-center whitespace-nowrap ${
                viewMode === 'text' || viewMode === 'arabic' ? 'text-[var(--on-primary)]' : 'text-[var(--text-muted)]'
              }`}>
                {t('quranTajweedLabel')}
              </span>
            </button>

            {/* 5. View Mode: Scanned Mushaf Image Mode */}
            {ENABLE_SCANNED_IMAGE_MODE && (
              <button
                type="button"
                onClick={() => setViewMode('image')}
                aria-pressed={viewMode === 'image'}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[48px] px-1.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  viewMode === 'image'
                    ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                    : 'bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--surface-soft)]'
                }`}
                title={t('quranImageLabel')}
                aria-label={t('quranImageLabel')}
              >
                <ImageIcon className="w-4 h-4 shrink-0" />
                <span className={`text-[10px] min-[380px]:text-[11px] leading-tight font-medium text-center whitespace-nowrap ${
                  viewMode === 'image' ? 'text-[var(--on-primary)]' : 'text-[var(--text-muted)]'
                }`}>
                  {t('quranImageLabel')}
                </span>
              </button>
            )}

            {/* 6. More (المزيد) Menu Button */}
            <button
              type="button"
              onClick={() => setShowMoreMenu((prev) => !prev)}
              aria-expanded={showMoreMenu}
              aria-haspopup="true"
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[48px] px-1.5 py-1 rounded-xl transition-all cursor-pointer shrink-0 ${
                showMoreMenu
                  ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                  : 'bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] text-[var(--text)]'
              }`}
              title={t('quranMoreLabel')}
              aria-label={t('quranMoreLabel')}
            >
              <MoreHorizontal className={`w-4 h-4 shrink-0 ${showMoreMenu ? 'text-[var(--on-primary)]' : 'text-[var(--accent-fg)]'}`} />
              <span className={`text-[10px] min-[380px]:text-[11px] leading-tight font-medium text-center whitespace-nowrap ${
                showMoreMenu ? 'text-[var(--on-primary)]' : 'text-[var(--text-muted)]'
              }`}>
                {t('quranMoreLabel')}
              </span>
            </button>

            {/* More Menu Dropdown Popover */}
            {showMoreMenu && (
              <div
                className="absolute top-full mt-2 end-0 z-40 w-72 max-w-[calc(100vw-1.5rem)] bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-3 shadow-md space-y-3 font-tajawal text-[var(--text)] animate-in fade-in slide-in-from-top-1 duration-150"
                role="menu"
                aria-label={t('quranMoreLabel')}
              >
                {/* Reading Views Section */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider px-1">
                    {lang === 'ar' ? 'طريقة القراءة' : 'Reading Mode'}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('arabic');
                        setShowMoreMenu(false);
                      }}
                      className={`min-h-[44px] px-2 py-1.5 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                        viewMode === 'text' || viewMode === 'arabic'
                          ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                          : 'bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] text-[var(--text)]'
                      }`}
                      aria-label={t('quranTajweedLabel')}
                    >
                      <Palette className="w-3.5 h-3.5" />
                      <span className="text-[10px]">{t('quranTajweedLabel')}</span>
                    </button>

                    {ENABLE_SCANNED_IMAGE_MODE && (
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode('image');
                          setShowMoreMenu(false);
                        }}
                        className={`min-h-[44px] px-2 py-1.5 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                          viewMode === 'image'
                            ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                            : 'bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] text-[var(--text)]'
                        }`}
                        aria-label={t('quranImageLabel')}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span className="text-[10px]">{t('quranImageLabel')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setViewMode('english');
                        setShowMoreMenu(false);
                      }}
                      className={`min-h-[44px] px-2 py-1.5 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                        viewMode === 'english'
                          ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                          : 'bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] text-[var(--text)]'
                      }`}
                      aria-label={t('quranTranslationLabel')}
                    >
                      <Languages className="w-3.5 h-3.5" />
                      <span className="text-[10px]">{t('quranTranslationLabel')}</span>
                    </button>
                  </div>
                </div>

                {/* Font Size Adjusters (In Text / Arabic Mode) */}
                {(viewMode === 'text' || viewMode === 'arabic') && (
                  <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        {t('quranFontSizeLabel')}
                      </span>
                      <div className="flex items-center bg-[var(--surface-2)] rounded-xl p-0.5 border border-[var(--border)]">
                        <button
                          type="button"
                          disabled={fontSizeLevel <= 1}
                          onClick={() => setFontSizeLevel((prev) => Math.max(1, prev - 1))}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-xs font-bold text-[var(--text)] disabled:opacity-30 hover:bg-[var(--surface-soft)] rounded-lg cursor-pointer"
                          title={lang === 'ar' ? 'تصغير الخط' : 'Decrease Font Size'}
                          aria-label={lang === 'ar' ? 'تصغير الخط' : 'Decrease Font Size'}
                        >
                          A-
                        </button>
                        <span className="text-[11px] font-mono px-2 font-bold text-[var(--accent-fg)]">
                          {fontSizeLevel}
                        </span>
                        <button
                          type="button"
                          disabled={fontSizeLevel >= 4}
                          onClick={() => setFontSizeLevel((prev) => Math.min(4, prev + 1))}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center text-xs font-bold text-[var(--text)] disabled:opacity-30 hover:bg-[var(--surface-soft)] rounded-lg cursor-pointer"
                          title={lang === 'ar' ? 'تكبير الخط' : 'Increase Font Size'}
                          aria-label={lang === 'ar' ? 'تكبير الخط' : 'Increase Font Size'}
                        >
                          A+
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Sound Effect Toggle */}
                <div className="pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={toggleSound}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] flex items-center justify-between text-xs font-bold transition-colors cursor-pointer"
                    aria-label={t('quranSoundLabel')}
                  >
                    <div className="flex items-center gap-2 text-[var(--text)]">
                      {isSoundEnabled ? (
                        <Volume2 className="w-4 h-4 text-[var(--accent-fg)]" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-[var(--text-muted)]" />
                      )}
                      <span>{t('quranSoundLabel')}</span>
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {isSoundEnabled
                        ? (lang === 'ar' ? 'مفعل' : 'On')
                        : (lang === 'ar' ? 'مكتوم' : 'Muted')}
                    </span>
                  </button>
                </div>

                {/* Tajweed Help Guide */}
                <div className="pt-1 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTajweedModal(true);
                      setShowMoreMenu(false);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] flex items-center gap-2 text-xs font-bold text-[var(--text)] transition-colors cursor-pointer"
                    aria-label={t('quranHelpLabel')}
                  >
                    <HelpCircle className="w-4 h-4 text-[var(--accent-fg)]" />
                    <span>{t('quranHelpLabel')}</span>
                  </button>
                </div>

                {/* Auto Reading Mode Toggle (A6) */}
                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-[var(--text)]">
                    {t('autoReadingMode')}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={immersiveSetting === 'on'}
                    onClick={() => {
                      const next = immersiveSetting === 'on' ? 'off' : 'on';
                      setImmersiveSetting(next);
                      localStorage.setItem(STORAGE_KEY_IMMERSIVE, next);
                    }}
                    className={`min-h-[44px] min-w-[52px] px-2.5 py-1 rounded-xl text-xs font-bold flex items-center justify-center transition-colors cursor-pointer ${
                      immersiveSetting === 'on'
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                        : 'bg-[var(--surface-2)] text-[var(--text-muted)]'
                    }`}
                    aria-label={t('autoReadingMode')}
                  >
                    {immersiveSetting === 'on'
                      ? (lang === 'ar' ? 'مفعل' : 'On')
                      : (lang === 'ar' ? 'معطل' : 'Off')}
                  </button>
                </div>

                {/* Hide Tools Now Button (A6) */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setQuranFocusMode(true);
                      setShowMoreMenu(false);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] flex items-center gap-2 text-xs font-bold text-[var(--text)] transition-colors cursor-pointer"
                    aria-label={t('hideToolsNow')}
                  >
                    <EyeOff className="w-4 h-4 text-[var(--accent-fg)]" />
                    <span>{t('hideToolsNow')}</span>
                  </button>
                </div>

                {/* Page-Turn Animation Mode (B4) */}
                <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                  <div className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider px-1">
                    {t('pageTurnAnimation')}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(['auto', 'full', 'simple', 'none'] as FlipModeSetting[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setFlipModeSetting(mode);
                          localStorage.setItem(STORAGE_KEY_FLIP_MODE, mode);
                        }}
                        className={`min-h-[44px] py-1 px-1 rounded-xl text-[11px] font-bold flex items-center justify-center transition-colors cursor-pointer ${
                          flipModeSetting === mode
                            ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                            : 'bg-[var(--surface-2)] text-[var(--text-muted)] hover:bg-[var(--surface-soft)]'
                        }`}
                        aria-pressed={flipModeSetting === mode}
                        aria-label={
                          mode === 'auto'
                            ? t('animAuto')
                            : mode === 'full'
                            ? t('animFull')
                            : mode === 'simple'
                            ? t('animSimple')
                            : t('animNone')
                        }
                      >
                        {mode === 'auto'
                          ? t('animAuto')
                          : mode === 'full'
                          ? t('animFull')
                          : mode === 'simple'
                          ? t('animSimple')
                          : t('animNone')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Performance Test (C1) */}
                <div className="pt-1 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPerfModal(true);
                      setShowMoreMenu(false);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] flex items-center gap-2 text-xs font-bold text-[var(--text)] transition-colors cursor-pointer"
                    aria-label={t('performanceTest')}
                  >
                    <Gauge className="w-4 h-4 text-[var(--accent-fg)]" />
                    <span>{t('performanceTest')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 
          ========================================================================
          MAIN READING AREA:
          - If Scanned Mushaf mode: TRUE FULL-SCREEN edge-to-edge!
          - If Text mode: Large dominant Mushaf with optional narrow side panel on desktop
          ========================================================================
        */}
        {viewMode === 'english' ? (
          /* ===================================================================
             1. AUTHENTIC ENGLISH QURAN READER (Dual-Text Stacked Verse Cards)
             =================================================================== */
          <EnglishQuranReader
            currentPage={currentPage}
            onPageChange={(p) => goToPage(p)}
            bookmarkedPage={bookmarkedPage}
            onToggleBookmark={toggleBookmark}
            recordPageRead={recordPageRead}
          />
        ) : viewMode === 'image' ? (
          /* ===================================================================
             1. FULL-SCREEN SCANNED MUSHAF (المصحف المصور بملء الشاشة)
             =================================================================== */
          turnState ? (
            <div className="w-full max-w-4xl mx-auto quran-flip-stage overflow-hidden">
              {/* Underlying Base Page (Stationary) */}
              <div className="quran-page-underlying">
                {renderSingleImagePage(
                  turnState.direction === 'next' ? turnState.targetPage : currentPage,
                  false
                )}
                {/* Static gradient overlay div animating opacity only */}
                <div
                  className={`absolute inset-0 pointer-events-none bg-stone-900/35 z-10 ${
                    turnState.direction === 'next' ? 'animate-quran-reveal' : 'animate-quran-cover'
                  }`}
                  aria-hidden="true"
                />
              </div>

              {/* Turning Sheet (3D Rotates around RTL spine or Slide+Fade) */}
              <div
                className={`quran-turning-sheet is-animating ${
                  turnState.mode === 'simple'
                    ? turnState.direction === 'next'
                      ? 'animate-quran-simple-next'
                      : 'animate-quran-simple-prev'
                    : turnState.direction === 'next'
                    ? 'animate-quran-flip-forward'
                    : 'animate-quran-flip-backward'
                }`}
              >
                <div className="quran-sheet-front">
                  {renderSingleImagePage(
                    turnState.direction === 'next' ? currentPage : turnState.targetPage,
                    false
                  )}
                </div>
                {turnState.mode !== 'simple' && (
                  <div className="quran-sheet-back">
                    <MushafImagePaperBack />
                  </div>
                )}
              </div>
            </div>
          ) : (
            renderSingleImagePage(currentPage, true)
          )
        ) : (
          /* ===================================================================
             2. TEXT TAJWEED MUSHAF (Large & Dominant) + CALM STUDY PANEL
             =================================================================== */
          <div className="w-full max-w-7xl mx-auto flex flex-col lg:flex-row gap-4 items-start justify-center">
            
            {/* The Mushaf Page (Takes 70-72% on desktop when panel is open, 100% when closed) */}
            <div
              className={`transition-all duration-300 w-full ${
                showStudyPanel && selectedVerse ? 'lg:w-[70%] xl:w-[72%]' : 'max-w-4xl mx-auto'
              }`}
            >
              {turnState ? (
                <div className="w-full quran-flip-stage overflow-hidden">
                  {/* Underlying Base Page (Stationary) */}
                  <div className="quran-page-underlying">
                    {renderSingleTextPage(
                      turnState.direction === 'next' ? turnState.targetPage : currentPage,
                      turnState.direction === 'next' ? turnState.targetVerses : pageVerses,
                      false
                    )}
                    {/* Static gradient overlay div animating opacity only */}
                    <div
                      className={`absolute inset-0 pointer-events-none bg-stone-900/35 z-10 ${
                        turnState.direction === 'next' ? 'animate-quran-reveal' : 'animate-quran-cover'
                      }`}
                      aria-hidden="true"
                    />
                  </div>

                  {/* Turning Sheet (3D Rotates around RTL spine or Slide+Fade) */}
                  <div
                    className={`quran-turning-sheet is-animating ${
                      turnState.mode === 'simple'
                        ? turnState.direction === 'next'
                          ? 'animate-quran-simple-next'
                          : 'animate-quran-simple-prev'
                        : turnState.direction === 'next'
                        ? 'animate-quran-flip-forward'
                        : 'animate-quran-flip-backward'
                    }`}
                  >
                    <div className="quran-sheet-front">
                      {renderSingleTextPage(
                        turnState.direction === 'next' ? currentPage : turnState.targetPage,
                        turnState.direction === 'next' ? pageVerses : turnState.targetVerses,
                        false
                      )}
                    </div>
                    {turnState.mode !== 'simple' && (
                      <div className="quran-sheet-back">
                        <MushafPaperBack />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                renderSingleTextPage(currentPage, pageVerses, true)
              )}
            </div>

            {/* 
              DESKTOP/TABLET SIDE STUDY PANEL:
              - Appears ONLY when an Ayah is selected
              - Narrow, calm, simple (28-30% width)
            */}
            {showStudyPanel && selectedVerse && (
              <div className="hidden lg:block w-full lg:w-[30%] xl:w-[28%] sticky top-20 transition-all">
                <QuranStudyPanel
                  verse={selectedVerse}
                  versesOnPage={pageVerses}
                  activeTab={activeStudyTab}
                  onTabChange={setActiveStudyTab}
                  onSelectVerse={handleSelectAyah}
                  onClose={() => {
                    setShowStudyPanel(false);
                    setSelectedVerseKey(null);
                  }}
                  isMobileModal={false}
                />
              </div>
            )}

          </div>
        )}

        {/* Dedicated Reserved Strip for Page Counter in Reading Mode (never overlaps Quran text) */}
        {quranFocusMode ? (
          <div className="w-full h-6 flex items-center justify-center py-1 mt-1 text-center select-none" aria-hidden="true">
            <span className="text-[11px] font-mono px-3 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border-subtle)] text-[var(--text-muted)] shadow-2xs">
              {currentPage} / 604
            </span>
          </div>
        ) : (
          /* Swipe Hint & Ayah Tap Hint */
          <div className="flex items-center justify-center gap-2 pt-2 text-[var(--text-muted)] text-xs font-tajawal text-center">
            <MoveHorizontal className="w-4 h-4 text-[var(--accent-fg)]" />
            <span>اسحب من اليسار لليمين (→) للتالي • انقر على أي آية لعرض معناها وتفسيرها</span>
          </div>
        )}
      </div>

      {/* 
        ========================================================================
        MOBILE BOTTOM SHEET (Appears only when user taps an Ayah)
        ========================================================================
      */}
      {showStudyPanel && selectedVerse && (
        <ModalShell
          open={showStudyPanel && !!selectedVerse}
          onClose={() => {
            setShowStudyPanel(false);
            setSelectedVerseKey(null);
          }}
          variant="sheet"
          maxWidthClass="max-w-lg"
          hideHeader={true}
          bodyClassName="p-0"
        >
          <QuranStudyPanel
            verse={selectedVerse}
            versesOnPage={pageVerses}
            activeTab={activeStudyTab}
            onTabChange={setActiveStudyTab}
            onSelectVerse={handleSelectAyah}
            onClose={() => {
              setShowStudyPanel(false);
              setSelectedVerseKey(null);
            }}
            isMobileModal={true}
          />
        </ModalShell>
      )}

      {/* 
        ========================================================================
        MODAL: TAJWEED RULES COLOR GUIDE
        ========================================================================
      */}
      {showTajweedModal && (
        <ModalShell
          open={showTajweedModal}
          onClose={() => setShowTajweedModal(false)}
          variant="center"
          maxWidthClass="max-w-lg"
          dir="rtl"
          title={
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-[var(--accent-fg)]" />
              <span className="font-amiri font-bold text-xl text-[var(--text)]">
                دليل اصطلاحات ألوان المصحف المجوّد
              </span>
            </div>
          }
          bodyClassName="p-4 space-y-3 text-sm font-tajawal bg-[var(--surface)]"
          footer={
            <button
              type="button"
              onClick={() => setShowTajweedModal(false)}
              className="w-full py-2.5 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold rounded-xl text-xs cursor-pointer shadow-xs"
            >
              فهمت الأحكام، العودة للقراءة
            </button>
          }
        >
          <div className="p-3 rounded-2xl bg-red-50/80 border border-red-200 flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs mt-0.5">
              مد
            </span>
            <div>
              <h4 className="font-bold text-red-900 text-base">درجات اللون الأحمر: المدود</h4>
              <ul className="text-xs text-red-800 space-y-1 mt-1 leading-relaxed">
                <li>• <strong>الأحمر القاني:</strong> المد اللازم (٦ حركات) مثل: (الضَّالِّينَ).</li>
                <li>• <strong>الأحمر الصريح:</strong> المد الواجب المتصل والمنفصل (٤ أو ٥ حركات).</li>
                <li>• <strong>البرتقالي المحمر:</strong> المد العارض للسكون والمد الجائز.</li>
                <li>• <strong>الكموني / الفاتح:</strong> المد الطبيعي (حركتان).</li>
              </ul>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs mt-0.5">
              غن
            </span>
            <div>
              <h4 className="font-bold text-emerald-900 text-base">درجات اللون الأخضر: الغنة والإخفاء</h4>
              <ul className="text-xs text-emerald-800 space-y-1 mt-1 leading-relaxed">
                <li>• <strong>الأخضر الزمردي:</strong> النون والميم المشددتان.</li>
                <li>• <strong>الأخضر المتوسط:</strong> الإخفاء الحقيقي والإخفاء الشفوي.</li>
                <li>• <strong>الأخضر التركوازي:</strong> الإدغام بغنة في حروف (ينمو).</li>
              </ul>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-blue-50/80 border border-blue-200 flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs mt-0.5">
              قل
            </span>
            <div>
              <h4 className="font-bold text-blue-900 text-base">اللون الأزرق: القلقلة والتفخيم</h4>
              <p className="text-xs text-blue-800 leading-relaxed mt-1">
                حروف القلقلة (ق، ط، ب، ج، د) مجموعة في (قُطْبُ جَدّ) عند السكون أو الوقف.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-purple-50/80 border border-purple-200 flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs mt-0.5">
              قلب
            </span>
            <div>
              <h4 className="font-bold text-purple-900 text-base">اللون البنفسجي: الإقلاب</h4>
              <p className="text-xs text-purple-800 leading-relaxed mt-1">
                قلب النون الساكنة أو التنوين ميماً مخفاة بغنة عند ملاقاة الباء.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-stone-100 border border-stone-300 flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-stone-400 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs mt-0.5">
              صل
            </span>
            <div>
              <h4 className="font-bold text-stone-900 text-base">اللون الرمادي: ما لا يُلفظ</h4>
              <p className="text-xs text-stone-700 leading-relaxed mt-1">
                همزة الوصل الساقطة وصلاً، اللام الشمسية المدغمة، والحروف المدغمة كلياً.
              </p>
            </div>
          </div>
        </ModalShell>
      )}

      {/* 
        ========================================================================
        MODAL: QURAN INDEX & COMPREHENSIVE SEARCH (فهرس المصحف والبحث بالآية والسورة والصفحة)
        ========================================================================
      */}
      <React.Suspense fallback={null}>
        {showIndexModal && (
          <QuranIndexModal
            isOpen={showIndexModal}
            onClose={() => setShowIndexModal(false)}
            currentPage={currentPage}
            currentSurah={currentSurah}
            currentJuz={currentJuz}
            completedJuz={completedJuz}
            onSelectPage={(targetPage, targetVerseKey) => {
              goToPage(targetPage, targetVerseKey);
            }}
            lang={lang}
          />
        )}
      </React.Suspense>

      {/* 
        ========================================================================
        MODAL: QURAN FLIP PERFORMANCE BENCHMARK (اختبار أداء تقليب الصفحات)
        ========================================================================
      */}
      <React.Suspense fallback={null}>
        {showPerfModal && (
          <QuranPerformanceModal
            open={showPerfModal}
            onClose={() => setShowPerfModal(false)}
            currentPage={currentPage}
            onFlipPage={(targetPage, dir) => triggerTurn(dir, targetPage)}
            onRestorePage={(p) => goToPage(p)}
            effectiveMode={effectiveFlipMode}
            modeSetting={flipModeSetting}
          />
        )}
      </React.Suspense>

    </div>
  );
};

/**
 * Subtle corner ornamental motif for traditional Mushaf Surah cartouche
 */
const CartoucheCornerOrnament: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    className={`w-2.5 h-2.5 text-[#B8860B]/70 pointer-events-none select-none ${className}`}
    viewBox="0 0 10 10"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path d="M1 9V3C1 1.89543 1.89543 1 3 1H9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="3" cy="3" r="1" fill="currentColor" />
  </svg>
);

/**
 * Render verses flow with authentic Surah Header cartouches and Basmalah banners
 */
function renderPageVerses(
  verses: QuranVerse[],
  pageNumber: number,
  fontSizeClass: string,
  selectedVerseKey: string | null,
  onSelectVerse: (verse: QuranVerse) => void,
  onAyahPointerDown: (clientX: number, clientY: number) => void,
  onAyahPointerUp: (clientX: number, clientY: number) => void,
  isAllowedToClickAyah: () => boolean,
  lang: string = 'ar'
) {
  const elements: React.ReactNode[] = [];
  let currentGroup: QuranVerse[] = [];
  let currentSurahNum: number | null = null;

  verses.forEach((verse, idx) => {
    const [sNumStr, aNumStr] = verse.verse_key.split(':');
    const sNum = parseInt(sNumStr, 10);
    const aNum = parseInt(aNumStr, 10);

    if (aNum === 1 || (currentSurahNum !== null && sNum !== currentSurahNum)) {
      if (currentGroup.length > 0) {
        elements.push(
          <div
            key={`group-${currentSurahNum}-${idx}`}
            className={`font-quran text-stone-950 mushaf-text-flow ${fontSizeClass} select-text mb-4`}
            dir="rtl"
          >
            {renderVersesInline(
              currentGroup,
              selectedVerseKey,
              onSelectVerse,
              onAyahPointerDown,
              onAyahPointerUp,
              isAllowedToClickAyah
            )}
          </div>
        );
        currentGroup = [];
      }

      const surahMeta = SURAHS_META.find((s) => s.number === sNum);
      if (surahMeta) {
        const isAr = lang === 'ar';
        const classificationText = isAr ? surahMeta.typeAr : surahMeta.typeEn;
        const verseCountText = isAr
          ? `آيَاتُهَا ${toArabicNumeral(surahMeta.versesCount)}`
          : `${surahMeta.versesCount} ${surahMeta.versesCount === 1 ? 'Ayah' : 'Ayahs'}`;

        elements.push(
          <div key={`header-${sNum}`} className="my-3 sm:my-5">
            {/* Restrained rectangular ornamental frame with double gold borders and warm ivory fill */}
            <div className="relative my-3 sm:my-4 mushaf-cartouche-frame p-[3px] select-none">
              <div className="relative py-2 sm:py-2.5 px-3 sm:px-6 mushaf-cartouche-inner text-center overflow-hidden">
                {/* Four subtle corner details */}
                <CartoucheCornerOrnament className="absolute top-0.5 right-0.5" />
                <CartoucheCornerOrnament className="absolute top-0.5 left-0.5 -scale-x-100" />
                <CartoucheCornerOrnament className="absolute bottom-0.5 right-0.5 -scale-y-100" />
                <CartoucheCornerOrnament className="absolute bottom-0.5 left-0.5 -scale-100" />

                {/* Cartouche Header Content */}
                <div
                  className="relative z-10 flex items-center justify-between gap-2 sm:gap-4 font-tajawal"
                  dir="rtl"
                >
                  {/* Surah Classification (Right / Start in RTL) */}
                  <div className="flex-1 text-right flex items-center justify-start gap-1 sm:gap-1.5 text-xs sm:text-sm font-medium text-[#7A5B1E] min-w-0">
                    <span className="text-[#C5A059] text-[10px] sm:text-xs">❖</span>
                    <span className="truncate">{classificationText}</span>
                  </div>

                  {/* Prominent Centered Surah Title */}
                  <div className="flex-shrink-0 text-center px-1 sm:px-3">
                    <h3 className="font-amiri font-bold text-xl sm:text-2xl md:text-3xl text-stone-950 m-0 leading-normal py-1 tracking-normal">
                      سُورَةُ {surahMeta.nameAr}
                    </h3>
                    {!isAr && (
                      <p className="text-[11px] sm:text-xs font-tajawal font-medium text-[#7A5B1E] -mt-1 tracking-wide">
                        Surah {surahMeta.nameEn}
                      </p>
                    )}
                  </div>

                  {/* Verse Count (Left / End in RTL) */}
                  <div className="flex-1 text-left flex items-center justify-end gap-1 sm:gap-1.5 text-xs sm:text-sm font-medium text-[#7A5B1E] min-w-0">
                    <span className="truncate">{verseCountText}</span>
                    <span className="text-[#C5A059] text-[10px] sm:text-xs">❖</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Noble Basmalah Banner with centered calligraphic presentation and vertical spacing */}
            {sNum !== 9 && sNum !== 1 && (
              <div className="my-4 sm:my-6 md:my-7 text-center select-none" dir="rtl">
                <div className="inline-flex items-center justify-center gap-2 sm:gap-4 max-w-full">
                  {/* Symmetrical right ornament */}
                  <div
                    className="hidden xs:flex items-center gap-1 text-[#C5A059]/70 select-none pointer-events-none"
                    aria-hidden="true"
                  >
                    <div className="w-5 sm:w-10 h-px bg-gradient-to-r from-transparent to-[#C5A059]/70" />
                    <span className="text-[10px] sm:text-xs">⁘</span>
                  </div>

                  {/* Sacred Basmalah Text */}
                  <p className="font-quran text-xl sm:text-2xl md:text-3xl text-stone-950 font-bold tracking-normal leading-loose py-1 px-2 m-0">
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                  </p>

                  {/* Symmetrical left ornament */}
                  <div
                    className="hidden xs:flex items-center gap-1 text-[#C5A059]/70 select-none pointer-events-none"
                    aria-hidden="true"
                  >
                    <span className="text-[10px] sm:text-xs">⁘</span>
                    <div className="w-5 sm:w-10 h-px bg-gradient-to-l from-transparent to-[#C5A059]/70" />
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      }
      currentSurahNum = sNum;
    }

    currentGroup.push(verse);
  });

  if (currentGroup.length > 0) {
    elements.push(
      <div
        key={`group-final`}
        className={`font-quran text-stone-950 mushaf-text-flow ${fontSizeClass} select-text`}
        dir="rtl"
      >
        {renderVersesInline(
          currentGroup,
          selectedVerseKey,
          onSelectVerse,
          onAyahPointerDown,
          onAyahPointerUp,
          isAllowedToClickAyah
        )}
      </div>
    );
  }

  return elements;
}

/**
 * Render verses inline continuously as a real printed Mushaf line flow
 * with authentic Madinah Rosettes containing the Arabic verse numbers.
 * Supports Ayah clicking and subtle highlight.
 */
function renderVersesInline(
  verses: QuranVerse[],
  selectedVerseKey: string | null,
  onSelectVerse: (verse: QuranVerse) => void,
  onAyahPointerDown: (clientX: number, clientY: number) => void,
  onAyahPointerUp: (clientX: number, clientY: number) => void,
  isAllowedToClickAyah: () => boolean
) {
  return verses.map((verse) => {
    const isSelected = selectedVerseKey === verse.verse_key;

    return (
      <span
        key={verse.id || verse.verse_key}
        id={`ayah-${verse.verse_key}`}
        onPointerDown={(e) => {
          onAyahPointerDown(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          onAyahPointerUp(e.clientX, e.clientY);
        }}
        onPointerCancel={() => {
          onAyahPointerUp(-9999, -9999);
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (!isAllowedToClickAyah()) {
            return;
          }
          onSelectVerse(verse);
        }}
        className={`inline cursor-pointer transition-colors duration-150 rounded-xs px-0.5 ${
          isSelected
            ? 'bg-amber-200/60 ring-1 ring-[#b8860b]/60'
            : 'hover:bg-amber-100/30'
        }`}
        dangerouslySetInnerHTML={{
          __html: formatQuranVerseHtml(verse.text_uthmani_tajweed) + ' ',
        }}
      />
    );
  });
}

/**
 * Memoized verses component so toolbar updates or timer ticks do not re-render
 * or re-diff the 600+ verse tokens on the page (B3).
 */
interface MemoizedMushafVersesProps {
  verses: QuranVerse[];
  pageNumber: number;
  fontSizeClass: string;
  selectedVerseKey: string | null;
  onSelectVerse: (verse: QuranVerse) => void;
  onAyahPointerDown: (clientX: number, clientY: number) => void;
  onAyahPointerUp: (clientX: number, clientY: number) => void;
  isAllowedToClickAyah: () => boolean;
  lang?: string;
}

const MemoizedMushafVerses = React.memo<MemoizedMushafVersesProps>(
  function MemoizedMushafVerses({
    verses,
    pageNumber,
    fontSizeClass,
    selectedVerseKey,
    onSelectVerse,
    onAyahPointerDown,
    onAyahPointerUp,
    isAllowedToClickAyah,
    lang = 'ar',
  }) {
    return (
      <>
        {renderPageVerses(
          verses,
          pageNumber,
          fontSizeClass,
          selectedVerseKey,
          onSelectVerse,
          onAyahPointerDown,
          onAyahPointerUp,
          isAllowedToClickAyah,
          lang
        )}
      </>
    );
  }
);
