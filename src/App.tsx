import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { SplashScreen } from './components/SplashScreen';
import { TopBar } from './components/TopBar';
import { BottomTabBar } from './components/BottomTabBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TodayScreen } from './screens/TodayScreen';
import { DhikrScreen } from './screens/DhikrScreen';
import { QuranScreen } from './screens/QuranScreen';
import { ThabatiScreen } from './screens/ThabatiScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { OfflineIndicator } from './components/OfflineIndicator';

// Code-split non-critical screens with automatic retry for resilient dynamic importing
function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  retries = 5,
  interval = 500
): React.LazyExoticComponent<T> {
  return lazy(() => {
    let attempt = 0;
    const execute = (): Promise<{ default: T }> => {
      return factory().catch((error) => {
        attempt++;
        if (attempt <= retries) {
          return new Promise((resolve) => setTimeout(resolve, interval * Math.min(attempt, 3))).then(execute);
        }
        throw error;
      });
    };
    return execute();
  });
}

const ProgressScreen = lazyWithRetry(() => import('./screens/ProgressScreen').then((m) => ({ default: m.ProgressScreen || (m as any).default })));
const ChallengesScreen = lazyWithRetry(() => import('./screens/ChallengesScreen').then((m) => ({ default: m.ChallengesScreen || (m as any).default })));
const GuideScreen = lazyWithRetry(() => import('./screens/GuideScreen').then((m) => ({ default: m.GuideScreen || (m as any).default })));
const HadithScreen = lazyWithRetry(() => import('./screens/HadithScreen').then((m) => ({ default: m.HadithScreen || (m as any).default })));
const HadithQudsiScreen = lazyWithRetry(() => import('./screens/HadithQudsiScreen').then((m) => ({ default: m.HadithQudsiScreen || (m as any).default })));
const GamesScreen = lazyWithRetry(() => import('./screens/GamesScreen').then((m) => ({ default: m.GamesScreen || (m as any).default })));
const ProphetsScreen = lazyWithRetry(() => import('./screens/ProphetsScreen').then((m) => ({ default: m.ProphetsScreen || (m as any).default })));
const SeerahScreen = lazyWithRetry(() => import('./screens/SeerahScreen').then((m) => ({ default: m.SeerahScreen || (m as any).default })));
const IslamicLibraryScreen = lazyWithRetry(() => import('./screens/IslamicLibraryScreen').then((m) => ({ default: m.IslamicLibraryScreen || (m as any).default })));
const AsmaAllahScreen = lazyWithRetry(() => import('./screens/AsmaAllahScreen').then((m) => ({ default: m.AsmaAllahScreen || (m as any).default })));
const PropheticSeerahScreen = lazyWithRetry(() => import('./screens/PropheticSeerahScreen').then((m) => ({ default: m.PropheticSeerahScreen || (m as any).default })));
const FiqhEncyclopediaScreen = lazyWithRetry(() => import('./screens/FiqhEncyclopediaScreen').then((m) => ({ default: m.FiqhEncyclopediaScreen || (m as any).default })));
const TadabburJournalScreen = lazyWithRetry(() => import('./screens/TadabburJournalScreen').then((m) => ({ default: m.TadabburJournalScreen || (m as any).default })));
const MyAccountScreen = lazyWithRetry(() => import('./screens/MyAccountScreen').then((m) => ({ default: m.MyAccountScreen || (m as any).default })));

export const MIN_SPLASH_VISIBILITY_MS = 1500;
export const FONT_TIMEOUT_MS = 600;
export const SPLASH_EXIT_TRANSITION_MS = 300;

export interface SplashInitOptions {
  minDurationMs?: number;
  fontTimeoutMs?: number;
  exitTransitionMs?: number;
  fontReadyPromise?: Promise<void>;
  lang?: 'ar' | 'en';
}

export function useSplashInitialization(options: SplashInitOptions = {}) {
  const optionsRef = useRef<SplashInitOptions>(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [isExitingSplash, setIsExitingSplash] = useState<boolean>(false);
  const [initError, setInitError] = useState<string | null>(null);

  // Guard against concurrent initialization invocations (e.g. rapid retry button clicks)
  const isInitializingRef = useRef<boolean>(false);
  const isMountedRef = useRef<boolean>(true);
  const startupTimestampRef = useRef<number>(Date.now());
  const minDurationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fontTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitTransitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearAllTimers = useCallback(() => {
    if (minDurationTimerRef.current) {
      clearTimeout(minDurationTimerRef.current);
      minDurationTimerRef.current = null;
    }
    if (fontTimeoutRef.current) {
      clearTimeout(fontTimeoutRef.current);
      fontTimeoutRef.current = null;
    }
    if (exitTransitionTimerRef.current) {
      clearTimeout(exitTransitionTimerRef.current);
      exitTransitionTimerRef.current = null;
    }
  }, []);

  const performInitialization = useCallback(async () => {
    // If an initialization attempt is already in progress, ignore concurrent calls
    if (isInitializingRef.current) {
      return;
    }
    isInitializingRef.current = true;
    clearAllTimers();

    const currentOpts = optionsRef.current;
    const minDurationMs = currentOpts.minDurationMs ?? MIN_SPLASH_VISIBILITY_MS;
    const fontTimeoutMs = currentOpts.fontTimeoutMs ?? FONT_TIMEOUT_MS;
    const exitTransitionMs = currentOpts.exitTransitionMs ?? SPLASH_EXIT_TRANSITION_MS;
    const fontReadyPromise = currentOpts.fontReadyPromise;
    const lang = currentOpts.lang ?? 'ar';

    try {
      if (isMountedRef.current) {
        setInitError(null);
      }

      // 1. Calculate remaining minimum visibility duration from cold app startup (1500ms)
      const elapsed = Date.now() - startupTimestampRef.current;
      const remainingMinDuration = Math.max(0, minDurationMs - elapsed);

      const minTimerPromise = new Promise<void>((resolve) => {
        if (remainingMinDuration <= 0) {
          resolve();
        } else {
          minDurationTimerRef.current = setTimeout(resolve, remainingMinDuration);
        }
      });

      // 2. Perform font readiness check with 600ms timeout race guard
      const fontCheckPromise = (async () => {
        if (fontReadyPromise) {
          await fontReadyPromise;
          return;
        }
        if (typeof document !== 'undefined' && 'fonts' in document) {
          // Wait for ready state or maximum 600ms timeout to prevent any freeze
          await Promise.race([
            (document as any).fonts.ready,
            new Promise<void>((resolve) => {
              fontTimeoutRef.current = setTimeout(resolve, fontTimeoutMs);
            }),
          ]);
        } else {
          await new Promise<void>((resolve) => {
            fontTimeoutRef.current = setTimeout(resolve, 350);
          });
        }
      })();

      // 3. Hide splash ONLY after both minimum duration and font readiness succeed
      await Promise.all([minTimerPromise, fontCheckPromise]);

      if (!isMountedRef.current) return;

      // 4. Start graceful fade-out transition (300ms)
      setIsExitingSplash(true);
      exitTransitionTimerRef.current = setTimeout(() => {
        if (isMountedRef.current) {
          setIsInitializing(false);
        }
      }, exitTransitionMs);
    } catch (e) {
      if (!isMountedRef.current) return;
      setInitError(
        lang === 'ar'
          ? 'تعذر إكمال التهيئة، يرجى إعادة المحاولة'
          : 'Initialization encountered an issue. Please retry.'
      );
    } finally {
      // Release lock so the user can retry if an error occurred
      isInitializingRef.current = false;
    }
  }, [clearAllTimers]);

  useEffect(() => {
    isMountedRef.current = true;
    performInitialization();
    return () => {
      isMountedRef.current = false;
      clearAllTimers();
    };
  }, [performInitialization, clearAllTimers]);

  return {
    isInitializing,
    isExitingSplash,
    initError,
    performInitialization,
    clearAllTimers,
  };
}

export const MainLayout: React.FC = () => {
  const { currentScreen, quranFocusMode, setQuranFocusMode, theme, lang, navigateTo, goBack, canGoBack } = useApp();

  const {
    isInitializing,
    isExitingSplash,
    initError,
    performInitialization,
  } = useSplashInitialization({ lang });

  // Handle URL deep link queries (e.g. from PWA shortcuts / shared links)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab === 'quran') navigateTo('quran');
      else if (tab === 'hadith') navigateTo('hadith');
      else if (tab === 'hadith-qudsi') navigateTo('hadith-qudsi');
      else if (tab === 'dhikr') navigateTo('dhikr');
      else if (tab === 'progress') navigateTo('progress');
      else if (tab === 'challenges') navigateTo('challenges');
      else if (tab === 'guide') navigateTo('guide');
      else if (tab === 'assistant') navigateTo('thabati');
      else if (tab === 'today') navigateTo('today');
      else if (tab === 'library') navigateTo('library');
      else if (tab === 'asma-allah') navigateTo('asma-allah');
      else if (tab === 'prophetic-seerah') navigateTo('prophetic-seerah');
      else if (tab === 'fiqh') navigateTo('fiqh');
      else if (tab === 'tadabbur') navigateTo('tadabbur');
    }
  }, [navigateTo]);

  // Handle Android native hardware/gesture back button
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let removeListener: (() => void) | null = null;
    CapApp.addListener('backButton', () => {
      // While Quran is in reading mode, Back first reveals the tools (A3.iii)
      if (currentScreen === 'quran' && quranFocusMode) {
        setQuranFocusMode(false);
        return;
      }
      if (canGoBack) {
        goBack();
      } else {
        CapApp.exitApp();
      }
    }).then((handle) => {
      removeListener = () => handle.remove();
    }).catch(() => {});

    return () => {
      removeListener?.();
    };
  }, [canGoBack, goBack, currentScreen, quranFocusMode, setQuranFocusMode]);


  const ScreenSkeleton = () => (
    <div className="p-8 text-center text-[var(--text-muted)] font-tajawal animate-pulse space-y-3">
      <div className="w-12 h-12 rounded-2xl bg-[var(--surface-2)] mx-auto" />
      <div className="h-4 w-32 bg-[var(--surface-2)] rounded-full mx-auto" />
    </div>
  );

  const renderScreen = () => {
    switch (currentScreen) {
      case 'thabati':
        return <ThabatiScreen />;
      case 'today':
        return <TodayScreen />;
      case 'progress':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل شاشة التقدم">
            <Suspense fallback={<ScreenSkeleton />}>
              <ProgressScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'challenges':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل شاشة التحديات">
            <Suspense fallback={<ScreenSkeleton />}>
              <ChallengesScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'guide':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل شاشة الدليل">
            <Suspense fallback={<ScreenSkeleton />}>
              <GuideScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'quran':
        return <QuranScreen />;
      case 'hadith':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل شاشة الأحاديث النبوية">
            <Suspense fallback={<ScreenSkeleton />}>
              <HadithScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'hadith-qudsi':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل شاشة الأحاديث القدسية">
            <Suspense fallback={<ScreenSkeleton />}>
              <HadithQudsiScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'games':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل شاشة الأسئلة والتحديات">
            <Suspense fallback={<ScreenSkeleton />}>
              <GamesScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'prophets':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل شاشة قصص الأنبياء">
            <Suspense fallback={<ScreenSkeleton />}>
              <ProphetsScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'seerah':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل شاشة السيرة النبوية">
            <Suspense fallback={<ScreenSkeleton />}>
              <SeerahScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'library':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل المكتبة الإسلامية">
            <Suspense fallback={<ScreenSkeleton />}>
              <IslamicLibraryScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'asma-allah':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل شاشة أسماء الله الحسنى">
            <Suspense fallback={<ScreenSkeleton />}>
              <AsmaAllahScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'prophetic-seerah':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل كتاب السيرة النبوية">
            <Suspense fallback={<ScreenSkeleton />}>
              <PropheticSeerahScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'fiqh':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل موسوعة الفقه الميسّر">
            <Suspense fallback={<ScreenSkeleton />}>
              <FiqhEncyclopediaScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'tadabbur':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل دفتر التدبّر">
            <Suspense fallback={<ScreenSkeleton />}>
              <TadabburJournalScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'dhikr':
        return <DhikrScreen />;
      case 'account':
        return (
          <ErrorBoundary fallbackTitle="تعذر تحميل شاشة الإعدادات">
            <Suspense fallback={<ScreenSkeleton />}>
              <MyAccountScreen />
            </Suspense>
          </ErrorBoundary>
        );
      case 'onboarding':
        return <OnboardingScreen />;
      default:
        return <ThabatiScreen />;
    }
  };

  const isQuranReading = currentScreen === 'quran';

  return (
    <div className={`min-h-screen flex flex-col min-w-0 w-full overflow-x-clip transition-colors duration-200 ${
      isQuranReading
        ? 'bg-[var(--quran-chrome-bg)] text-[var(--text)]'
        : 'bg-[var(--bg)] text-[var(--text)]'
    }`}>
      {/* 
        Phase C: Genuine App Splash Screen
        Displayed only during app startup initialization, transitions smoothly out
      */}
      {isInitializing && (
        <SplashScreen
          error={initError}
          onRetry={performInitialization}
          lang={lang}
          isExiting={isExitingSplash}
        />
      )}
      
      {/* 
        Top Bar with BACK BUTTON AT THE TOP LEFT CORNER OF EVERY PAGE
        Ensures users can easily return to the previous screen from anywhere in the app
      */}
      <TopBar />

      {/* Non-blocking Offline Status Pill directly under Top Bar */}
      <OfflineIndicator />

      {/* Main Content Area */}
      <main className={`flex-1 w-full max-w-full overflow-x-clip min-w-0 mx-auto ${
        isQuranReading
          ? `max-w-none px-0 pt-0 ${quranFocusMode ? 'pb-2' : 'pb-28'}`
          : 'max-w-4xl px-4 pt-6 pb-28 sm:pb-24'
      }`}>
        <div key={currentScreen} className="animate-screen-fade">
          {renderScreen()}
        </div>
      </main>

      {/* Persistent Bottom Tab Bar Navigation */}
      <BottomTabBar />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <ThemeProvider>
        <MainLayout />
      </ThemeProvider>
    </AppProvider>
  );
}
