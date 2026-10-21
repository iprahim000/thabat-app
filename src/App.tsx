import React, { useState, useEffect, useCallback, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { AppProvider, useApp } from './context/AppContext';
import { SplashScreen } from './components/SplashScreen';
import { TopBar } from './components/TopBar';
import { BottomTabBar } from './components/BottomTabBar';
import { TodayScreen } from './screens/TodayScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { ChallengesScreen } from './screens/ChallengesScreen';
import { DhikrScreen } from './screens/DhikrScreen';
import { QuranScreen } from './screens/QuranScreen';
import { MyAccountScreen } from './screens/MyAccountScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { AssistantScreen } from './screens/AssistantScreen';
import { ThabatiScreen } from './screens/ThabatiScreen';
import { OfflineIndicator } from './components/OfflineIndicator';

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
  const { currentScreen, quranFocusMode, theme, lang, navigateTo, goBack, canGoBack } = useApp();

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
      else if (tab === 'dhikr') navigateTo('dhikr');
      else if (tab === 'progress') navigateTo('progress');
      else if (tab === 'challenges') navigateTo('challenges');
      else if (tab === 'assistant') navigateTo('assistant');
      else if (tab === 'today') navigateTo('today');
    }
  }, [navigateTo]);

  // Handle Android native hardware/gesture back button
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let removeListener: (() => void) | null = null;
    CapApp.addListener('backButton', () => {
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
  }, [canGoBack, goBack]);


  const renderScreen = () => {
    switch (currentScreen) {
      case 'thabati':
        return <ThabatiScreen />;
      case 'today':
        return <TodayScreen />;
      case 'progress':
        return <ProgressScreen />;
      case 'challenges':
        return <ChallengesScreen />;
      case 'assistant':
        return <AssistantScreen />;
      case 'quran':
        return <QuranScreen />;
      case 'dhikr':
        return <DhikrScreen />;
      case 'account':
        return <MyAccountScreen />;
      case 'onboarding':
        return <OnboardingScreen />;
      default:
        return <ThabatiScreen />;
    }
  };

  const isQuranReading = currentScreen === 'quran';
  const isAssistant = currentScreen === 'assistant';

  return (
    <div className={`min-h-screen flex flex-col min-w-0 w-full overflow-x-clip transition-colors ${
      isQuranReading
        ? 'bg-[#F7F4EB] text-stone-900'
        : theme === 'dark'
        ? 'bg-[#0B1325] text-[#F1F5F9]'
        : 'bg-[#FAF6EE] text-[#152A23]'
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

      {/* Main Content Area */}
      <main className={`flex-1 w-full max-w-full overflow-x-clip min-w-0 mx-auto ${
        isQuranReading
          ? `max-w-none px-0 pt-0 ${quranFocusMode ? 'pb-2' : 'pb-28'}`
          : isAssistant
          ? 'w-full max-w-full px-0 pt-0 pb-0 flex flex-col h-[calc(100dvh-var(--app-header-h))] min-h-0 overflow-hidden'
          : 'max-w-4xl px-4 pt-6 pb-28 sm:pb-24'
      }`}>
        <div key={currentScreen} className={`animate-screen-fade ${isAssistant ? 'flex flex-col flex-1 h-full min-h-0 w-full' : ''}`}>
          {renderScreen()}
        </div>
      </main>

      {/* Persistent Bottom Tab Bar Navigation */}
      <BottomTabBar />

      {/* Ambient Offline Status Indicator */}
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
