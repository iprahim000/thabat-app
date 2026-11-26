import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  Language,
  ThemeMode,
  ScreenId,
  UserProfile,
  DailyTask,
  Challenge,
  StreakData,
  DhikrItem,
  SavedVerse,
  DailyActivity,
  DhikrDailyHistory,
  DhikrCustomTargets,
} from '../types';
import {
  INITIAL_TASKS,
  INITIAL_CHALLENGES,
  DHIKR_ITEMS,
  TRANSLATIONS,
} from '../data/initialData';
import { getJuzEndPage, isJuzFullyVisited } from '../data/quranMeta';
import {
  loadAndValidateTasks,
  loadAndValidateActivityHistory,
  loadAndValidateSavedVerses,
  loadAndValidateProfile,
  loadAndValidateActiveDhikr,
} from '../lib/storageValidation';
import { queueOfflineAction } from '../lib/offlineDatabase';
import {
  DEFAULT_THEME,
  applyThemeToDocument,
  migrateStoredProfileThemeIfNeeded,
} from '../lib/themeRegistry';

interface AppContextType {
  // Navigation & History Stack
  currentScreen: ScreenId;
  screenHistory: ScreenId[];
  navigateTo: (screen: ScreenId) => void;
  goBack: () => void;
  canGoBack: boolean;
  registerScreenBackHandler: (handler: (() => boolean) | null) => void;

  // Selected details
  selectedChallengeId: string | null;
  openChallengeDetail: (id: string) => void;

  // Profile & Settings
  profile: UserProfile;
  updateProfile: (updated: Partial<UserProfile>) => void;
  logout: () => void;
  login: (email: string, name?: string) => void;
  lang: Language;
  locale: Language;
  setLang: (lang: Language) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  t: (key: keyof typeof TRANSLATIONS.en) => string;
  isRTL: boolean;

  // Tasks & Habits
  tasks: DailyTask[];
  toggleTask: (id: string) => void;
  incrementTaskCount: (id: string, step?: number) => void;
  addNewTask: (task: Omit<DailyTask, 'id' | 'completed'>) => void;
  updateTask: (id: string, updated: Partial<DailyTask>) => void;
  deleteTask: (id: string) => void;

  // Quran Focus Mode (Full Screen without distraction)
  quranFocusMode: boolean;
  setQuranFocusMode: (focus: boolean | ((prev: boolean) => boolean)) => void;
  toggleQuranFocusMode: () => void;

  // Quran Reading & Khatmah
  readPages: number[];
  completedJuz: number[];
  khatmahCount: number;
  recordPageRead: (page: number) => void;
  finishQuranKhatmah: () => void;

  // In-app Notifications & Reminders
  notificationToast: { message: string; type?: 'info' | 'success'; id: number } | null;
  showNotification: (message: string, type?: 'info' | 'success', options?: { inAppOnly?: boolean }) => void;
  dismissNotification: () => void;

  // Challenges
  challenges: Challenge[];
  toggleChallengeDay: (challengeId: string, dayNumber: number) => void;
  completeNextChallengeDay: (challengeId: string) => void;
  startChallenge: (challengeId: string) => void;

  // Streaks & Stats
  streaks: StreakData;
  completedTasksCount: number;
  activityHistory: DailyActivity[];

  // Dhikr
  activeDhikr: DhikrItem;
  dhikrCount: number;
  dhikrDailyHistory: DhikrDailyHistory;
  dhikrCustomTargets: DhikrCustomTargets;
  getDhikrTodayTotal: (dhikrId: string) => number;
  getDhikrTarget: (dhikrId: string) => number;
  setDhikrTarget: (dhikrId: string, target: number) => void;
  incrementDhikr: () => void;
  resetDhikr: () => void;
  selectDhikr: (dhikr: DhikrItem) => void;

  // Saved Verses (Bookmarks) & Notes
  savedVerses: SavedVerse[];
  isVerseSaved: (verseKey: string) => boolean;
  toggleSaveVerse: (verse: Omit<SavedVerse, 'savedAt'>) => void;
  removeSavedVerse: (verseKey: string) => void;
  updateSavedVerseNote: (verseKey: string, note: string) => void;

  // Verse Details & Explain Simply Navigation
  selectedVerseForDetail: string | null;
  openVerseDetail: (verseKey: string) => void;
  selectedVerseForExplain: string | null;
  openExplainSimply: (verseKey?: string) => void;

  // Reset
  resetAllData: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

const STORAGE_KEY_PROFILE = 'istiqama_profile_v1';
const STORAGE_KEY_TASKS = 'istiqama_tasks_v1';
const STORAGE_KEY_TASKS_DATE = 'istiqama_tasks_date_v1';
const STORAGE_KEY_CHALLENGES = 'istiqama_challenges_v1';
const STORAGE_KEY_STREAKS = 'istiqama_streaks_v1';
const STORAGE_KEY_DHIKR_COUNT = 'istiqama_dhikr_count_v1';
const STORAGE_KEY_ACTIVE_DHIKR = 'istiqama_active_dhikr_v1';
const STORAGE_KEY_ACTIVITY_HISTORY = 'istiqama_activity_history_v1';
const STORAGE_KEY_READ_PAGES = 'thabat_quran_read_pages_v1';
const STORAGE_KEY_COMPLETED_JUZ = 'thabat_quran_completed_juz_v1';
const STORAGE_KEY_QURAN_PROGRESS = 'thabat_quran_reading_progress_v1';
const STORAGE_KEY_LAST_QURAN_PAGE = 'thabat_last_quran_page';
const STORAGE_KEY_QURAN_BOOKMARK = 'thabat_quran_bookmark';
const STORAGE_KEY_DHIKR_DAILY_HISTORY = 'thabat_dhikr_daily_history_v1';
const STORAGE_KEY_DHIKR_CUSTOM_TARGETS = 'thabat_dhikr_custom_targets_v1';
const STORAGE_KEY_UNLOCKED_ACHIEVEMENTS = 'thabat_unlocked_achievements_v1';
const STORAGE_KEY_DHIKR_MIGRATION_FLAG = 'thabat_dhikr_migrated_v1';

const isValidCustomTarget = (val: unknown): val is number =>
  typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= 100000;

const getInitialLastQuranPage = (): number | null => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_LAST_QURAN_PAGE);
    if (saved !== null && typeof saved === 'string' && saved.trim() !== '') {
      const num = Number(saved);
      if (Number.isInteger(num) && num >= 1 && num <= 604) {
        return num;
      }
    }
  } catch {
    // ignore
  }
  return null;
};

const getLocalDateKey = (d: Date = new Date()) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const resetDailyTasksForDate = (currentTasks: DailyTask[]): DailyTask[] => {
  return currentTasks.map((t) => ({
    ...t,
    completed: false,
    ...(t.targetCount !== undefined ? { currentCount: 0 } : {}),
  }));
};

export const calculateStreaksFromHistory = (
  history: DailyActivity[],
  referenceDate: Date = new Date()
): StreakData => {
  // Deduplicate and filter active days: completedTasks >= 1
  const activeDatesSet = new Set<string>();
  for (const item of history) {
    if (item && item.completedTasks >= 1 && typeof item.date === 'string') {
      activeDatesSet.add(item.date);
    }
  }

  const totalActiveDays = activeDatesSet.size;

  if (totalActiveDays === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      totalActiveDays: 0,
      lastActiveDate: '',
    };
  }

  // Sorted list of unique active dates ascending
  const sortedDates = Array.from(activeDatesSet).sort();
  const lastActiveDate = sortedDates[sortedDates.length - 1];

  // 1. Calculate currentStreak: consecutive active calendar days ending today or yesterday (pending today)
  const today = getLocalDateKey(referenceDate);
  const yesterdayDate = new Date(referenceDate);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateKey(yesterdayDate);

  let currentStreak = 0;

  if (activeDatesSet.has(today)) {
    // Streak includes today: count backwards from today
    const checkDate = new Date(referenceDate);
    while (true) {
      const dateKey = getLocalDateKey(checkDate);
      if (activeDatesSet.has(dateKey)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
  } else if (activeDatesSet.has(yesterday)) {
    // User was active yesterday but hasn't completed today's tasks yet:
    // The streak is still alive and pending today's activity!
    const checkDate = new Date(yesterdayDate);
    while (true) {
      const dateKey = getLocalDateKey(checkDate);
      if (activeDatesSet.has(dateKey)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
  } else {
    // Last activity was before yesterday: streak is broken
    currentStreak = 0;
  }

  // 2. Calculate bestStreak: longest sequence of consecutive calendar days in sorted active dates
  let bestStreak = 0;
  let currentRun = 0;
  let prevDateMs: number | null = null;
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  for (const dateStr of sortedDates) {
    const parts = dateStr.split('-').map((v) => parseInt(v, 10));
    if (parts.length !== 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
      continue;
    }
    // Use local Date midnight
    const curDateMs = new Date(parts[0], parts[1] - 1, parts[2]).getTime();

    if (prevDateMs === null) {
      currentRun = 1;
    } else {
      const diffDays = Math.round((curDateMs - prevDateMs) / ONE_DAY_MS);
      if (diffDays === 1) {
        currentRun++;
      } else {
        currentRun = 1;
      }
    }

    if (currentRun > bestStreak) {
      bestStreak = currentRun;
    }
    prevDateMs = curDateMs;
  }

  return {
    currentStreak,
    bestStreak,
    totalActiveDays,
    lastActiveDate,
  };
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Navigation stack
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('thabati');
  const [screenHistory, setScreenHistory] = useState<ScreenId[]>([]);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string | null>(null);
  const screenBackHandlerRef = useRef<(() => boolean) | null>(null);

  const registerScreenBackHandler = useCallback((handler: (() => boolean) | null) => {
    screenBackHandlerRef.current = handler;
  }, []);

  // Selected verse for details and explain simply
  const [selectedVerseForDetail, setSelectedVerseForDetail] = useState<string | null>(null);
  const [selectedVerseForExplain, setSelectedVerseForExplain] = useState<string | null>(null);


  // Saved Verses state
  const [savedVerses, setSavedVerses] = useState<SavedVerse[]>(() => {
    return loadAndValidateSavedVerses(localStorage.getItem('thabat_saved_verses_v1'));
  });

  // Focus Mode for Quran Screen (auto-hides TopBar and BottomTabBar)
  const [quranFocusMode, setQuranFocusMode] = useState<boolean>(false);
  const toggleQuranFocusMode = useCallback(() => {
    setQuranFocusMode((prev) => !prev);
  }, []);

  const defaultProfile: UserProfile = {
    name: '',
    email: '',
    selectedGoal: 'salah',
    language: 'ar',
    theme: DEFAULT_THEME,
    notificationsEnabled: true,
    joinedDate: new Date().toISOString().split('T')[0],
  };

  // Profile
  const [profile, setProfile] = useState<UserProfile>(() => {
    migrateStoredProfileThemeIfNeeded(STORAGE_KEY_PROFILE);
    const saved = localStorage.getItem(STORAGE_KEY_PROFILE);
    return loadAndValidateProfile(saved, defaultProfile);
  });

  // Tasks
  const [tasks, setTasks] = useState<DailyTask[]>(() => {
    const today = getLocalDateKey();
    const storedDate = localStorage.getItem(STORAGE_KEY_TASKS_DATE);

    const saved = localStorage.getItem(STORAGE_KEY_TASKS);
    const currentTasks = loadAndValidateTasks(saved);

    // Check if new local calendar day
    if (!storedDate) {
      // First time initialization: record today's date
      localStorage.setItem(STORAGE_KEY_TASKS_DATE, today);
      return currentTasks;
    }

    if (storedDate !== today) {
      // A new day has started: reset task completion and counts
      const resetTasks = resetDailyTasksForDate(currentTasks);

      localStorage.setItem(STORAGE_KEY_TASKS_DATE, today);
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(resetTasks));
      return resetTasks;
    }

    return currentTasks;
  });

  // Synchronize daily tasks on returning to foreground if local date has changed
  useEffect(() => {
    const handleDateSync = () => {
      const today = getLocalDateKey();
      const storedDate = localStorage.getItem(STORAGE_KEY_TASKS_DATE);
      if (storedDate && storedDate !== today) {
        setTasks((prevTasks) => {
          const resetTasks = resetDailyTasksForDate(prevTasks);
          try {
            localStorage.setItem(STORAGE_KEY_TASKS_DATE, today);
            localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(resetTasks));
          } catch {}
          return resetTasks;
        });
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleDateSync);
      document.addEventListener('visibilitychange', handleDateSync);
      return () => {
        window.removeEventListener('focus', handleDateSync);
        document.removeEventListener('visibilitychange', handleDateSync);
      };
    }
  }, []);

  // Challenges
  const [challenges, setChallenges] = useState<Challenge[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_CHALLENGES);
    if (saved) {
      try {
        const parsed: Challenge[] = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((c) => {
            const initial = INITIAL_CHALLENGES.find((i) => i.id === c.id);
            const isStarted = Boolean(c.startedAt);
            return {
              ...(initial || c),
              ...c,
              startedAt: c.startedAt || null,
              completedDays: isStarted && Array.isArray(c.completedDays)
                ? Array.from(new Set(c.completedDays)).sort((a, b) => a - b)
                : [],
            };
          });
        }
      } catch (e) {
        // ignore
      }
    }
    return INITIAL_CHALLENGES;
  });

  // Dedicated Quran Reading & Khatmah Progress
  const [quranProgress, setQuranProgress] = useState<{
    visitedPages: number[];
    completedJuz: number[];
    khatmahCount: number;
  }>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_QURAN_PROGRESS);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          visitedPages: Array.isArray(parsed.visitedPages) ? parsed.visitedPages : [],
          completedJuz: Array.isArray(parsed.completedJuz) ? parsed.completedJuz : [],
          khatmahCount:
            typeof parsed.khatmahCount === 'number' &&
            Number.isInteger(parsed.khatmahCount) &&
            parsed.khatmahCount >= 0
              ? parsed.khatmahCount
              : 0,
        };
      }
      const legacyPages = localStorage.getItem(STORAGE_KEY_READ_PAGES);
      const legacyJuz = localStorage.getItem(STORAGE_KEY_COMPLETED_JUZ);
      return {
        visitedPages: legacyPages ? JSON.parse(legacyPages) : [],
        completedJuz: legacyJuz ? JSON.parse(legacyJuz) : [],
        khatmahCount: 0,
      };
    } catch {
      return { visitedPages: [], completedJuz: [], khatmahCount: 0 };
    }
  });

  const readPages = quranProgress.visitedPages;
  const completedJuz = quranProgress.completedJuz;
  const khatmahCount = quranProgress.khatmahCount;

  // Race-safe synchronous guards for Juz completion and page coverage
  const completedJuzRef = useRef<Set<number>>(new Set(quranProgress.completedJuz));
  const visitedPagesRef = useRef<Set<number>>(new Set(quranProgress.visitedPages));
  const khatmahCountRef = useRef<number>(quranProgress.khatmahCount);
  const lastConfirmedPageRef = useRef<number | null>(getInitialLastQuranPage());
  const isInitialPageLoadRef = useRef<boolean>(true);

  useEffect(() => {
    completedJuzRef.current = new Set(quranProgress.completedJuz);
    visitedPagesRef.current = new Set(quranProgress.visitedPages);
    khatmahCountRef.current = quranProgress.khatmahCount;
  }, [quranProgress]);

  // Persist Dedicated Quran Reading Progress
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_QURAN_PROGRESS, JSON.stringify(quranProgress));
      localStorage.setItem(STORAGE_KEY_READ_PAGES, JSON.stringify(quranProgress.visitedPages));
      localStorage.setItem(STORAGE_KEY_COMPLETED_JUZ, JSON.stringify(quranProgress.completedJuz));
    } catch {
      // ignore
    }
  }, [quranProgress]);

  // In-app Notifications & Toast
  const [notificationToast, setNotificationToast] = useState<{
    message: string;
    type?: 'info' | 'success';
    id: number;
  } | null>(null);

  // Dhikr Daily History (Record<date, Record<dhikrId, count>>)
  const [dhikrDailyHistory, setDhikrDailyHistory] = useState<DhikrDailyHistory>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DHIKR_DAILY_HISTORY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {}
    return {};
  });

  // Custom Dhikr Targets (Record<dhikrId, number>)
  const [dhikrCustomTargets, setDhikrCustomTargets] = useState<DhikrCustomTargets>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DHIKR_CUSTOM_TARGETS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {}
    return {};
  });

  // Unlocked Achievements (Array of achievement IDs)
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_UNLOCKED_ACHIEVEMENTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {}
    return [];
  });

  const unlockedAchievementsRef = useRef<Set<string>>(new Set(unlockedAchievements));
  const dailyHistoryRef = useRef<DhikrDailyHistory>(dhikrDailyHistory);
  const customTargetsRef = useRef<DhikrCustomTargets>(dhikrCustomTargets);

  useEffect(() => {
    unlockedAchievementsRef.current = new Set(unlockedAchievements);
  }, [unlockedAchievements]);

  useEffect(() => {
    dailyHistoryRef.current = dhikrDailyHistory;
  }, [dhikrDailyHistory]);

  useEffect(() => {
    customTargetsRef.current = dhikrCustomTargets;
  }, [dhikrCustomTargets]);

  // One-time legacy migration check
  useEffect(() => {
    try {
      const isMigrated = localStorage.getItem(STORAGE_KEY_DHIKR_MIGRATION_FLAG) === 'true';
      if (!isMigrated) {
        // Migration preserves legacy keys unchanged, and does NOT backfill unverified historical totals.
        localStorage.setItem(STORAGE_KEY_DHIKR_MIGRATION_FLAG, 'true');
      }
    } catch {
      // ignore
    }
  }, []);

  // Persist Dhikr & Achievements
  useEffect(() => {
    try {
      if (Object.keys(dhikrDailyHistory).length > 0) {
        localStorage.setItem(STORAGE_KEY_DHIKR_DAILY_HISTORY, JSON.stringify(dhikrDailyHistory));
      } else {
        localStorage.removeItem(STORAGE_KEY_DHIKR_DAILY_HISTORY);
      }
    } catch {}
  }, [dhikrDailyHistory]);

  useEffect(() => {
    try {
      if (Object.keys(dhikrCustomTargets).length > 0) {
        localStorage.setItem(STORAGE_KEY_DHIKR_CUSTOM_TARGETS, JSON.stringify(dhikrCustomTargets));
      } else {
        localStorage.removeItem(STORAGE_KEY_DHIKR_CUSTOM_TARGETS);
      }
    } catch {}
  }, [dhikrCustomTargets]);

  useEffect(() => {
    try {
      if (unlockedAchievements.length > 0) {
        localStorage.setItem(STORAGE_KEY_UNLOCKED_ACHIEVEMENTS, JSON.stringify(unlockedAchievements));
      } else {
        localStorage.removeItem(STORAGE_KEY_UNLOCKED_ACHIEVEMENTS);
      }
    } catch {}
  }, [unlockedAchievements]);

  // Dhikr
  const [activeDhikr, setActiveDhikr] = useState<DhikrItem>(() => {
    return loadAndValidateActiveDhikr(localStorage.getItem(STORAGE_KEY_ACTIVE_DHIKR));
  });

  const activeDhikrRef = useRef<DhikrItem>(activeDhikr);
  useEffect(() => {
    activeDhikrRef.current = activeDhikr;
  }, [activeDhikr]);

  const [dhikrCount, setDhikrCount] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_DHIKR_COUNT);
    return saved ? parseInt(saved, 10) || 0 : 0;
  });

  // Daily Activity History (Persistent real activity)
  const [activityHistory, setActivityHistory] = useState<DailyActivity[]>(() => {
    return loadAndValidateActivityHistory(localStorage.getItem(STORAGE_KEY_ACTIVITY_HISTORY));
  });

  // Streaks - Derived from activityHistory as single source of truth
  const [streaks, setStreaks] = useState<StreakData>(() => {
    // If activity history exists in storage, calculate directly from it
    const validatedHistory = loadAndValidateActivityHistory(
      localStorage.getItem(STORAGE_KEY_ACTIVITY_HISTORY)
    );
    if (validatedHistory.length > 0) {
      return calculateStreaksFromHistory(validatedHistory);
    }

    // Fallback: check saved streak storage or safe default zeros
    const saved = localStorage.getItem(STORAGE_KEY_STREAKS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          typeof parsed === 'object' &&
          typeof parsed.currentStreak === 'number' &&
          typeof parsed.bestStreak === 'number'
        ) {
          return {
            currentStreak: Math.max(0, parsed.currentStreak),
            bestStreak: Math.max(0, parsed.bestStreak),
            totalActiveDays: typeof parsed.totalActiveDays === 'number' ? Math.max(0, parsed.totalActiveDays) : 0,
            lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : '',
          };
        }
      } catch (e) {
        // ignore
      }
    }
    return {
      currentStreak: 0,
      bestStreak: 0,
      totalActiveDays: 0,
      lastActiveDate: '',
    };
  });

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
    } catch (e) {
      console.warn(`[Storage] Failed to persist ${STORAGE_KEY_PROFILE}:`, e instanceof Error ? e.message : 'Unknown storage error');
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
    } catch (e) {
      console.warn(`[Storage] Failed to persist ${STORAGE_KEY_TASKS}:`, e instanceof Error ? e.message : 'Unknown storage error');
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CHALLENGES, JSON.stringify(challenges));
    } catch (e) {
      console.warn(`[Storage] Failed to persist ${STORAGE_KEY_CHALLENGES}:`, e instanceof Error ? e.message : 'Unknown storage error');
    }
  }, [challenges]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STREAKS, JSON.stringify(streaks));
    } catch (e) {
      console.warn(`[Storage] Failed to persist ${STORAGE_KEY_STREAKS}:`, e instanceof Error ? e.message : 'Unknown storage error');
    }
  }, [streaks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DHIKR_COUNT, dhikrCount.toString());
    } catch (e) {
      console.warn(`[Storage] Failed to persist ${STORAGE_KEY_DHIKR_COUNT}:`, e instanceof Error ? e.message : 'Unknown storage error');
    }
  }, [dhikrCount]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVE_DHIKR, JSON.stringify(activeDhikr));
    } catch (e) {
      console.warn(`[Storage] Failed to persist ${STORAGE_KEY_ACTIVE_DHIKR}:`, e instanceof Error ? e.message : 'Unknown storage error');
    }
  }, [activeDhikr]);

  useEffect(() => {
    try {
      localStorage.setItem('thabat_saved_verses_v1', JSON.stringify(savedVerses));
    } catch (e) {
      // ignore
    }
  }, [savedVerses]);

  // Persist Activity History
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_ACTIVITY_HISTORY,
        JSON.stringify(activityHistory)
      );
    } catch (e) {
      // ignore
    }
  }, [activityHistory]);

  // Record today's activity whenever tasks change
  useEffect(() => {
    const today = getLocalDateKey();
    const completedTasks = tasks.filter((task) => task.completed).length;
    const totalTasks = tasks.length;
    const active = completedTasks > 0;

    setActivityHistory((prev) => {
      const existing = prev.find((item) => item.date === today);

      if (
        existing &&
        existing.completedTasks === completedTasks &&
        existing.totalTasks === totalTasks &&
        existing.active === active
      ) {
        return prev;
      }

      const entry: DailyActivity = {
        date: today,
        completedTasks,
        totalTasks,
        active,
      };

      const filtered = prev.filter((item) => item.date !== today);
      const updated = [...filtered, entry].sort((a, b) => a.date.localeCompare(b.date));

      // Keep only most recent 90 days
      return updated.slice(-90);
    });
  }, [tasks]);

  // Recalculate streaks whenever activityHistory changes
  useEffect(() => {
    const calculated = calculateStreaksFromHistory(activityHistory);
    setStreaks((prev) => {
      if (
        prev.currentStreak === calculated.currentStreak &&
        prev.bestStreak === calculated.bestStreak &&
        prev.totalActiveDays === calculated.totalActiveDays &&
        prev.lastActiveDate === calculated.lastActiveDate
      ) {
        return prev;
      }
      return calculated;
    });
  }, [activityHistory]);
  useEffect(() => {
    const root = document.documentElement;
    applyThemeToDocument(profile.theme);
    root.setAttribute('dir', profile.language === 'ar' ? 'rtl' : 'ltr');
    root.setAttribute('lang', profile.language);
  }, [profile.theme, profile.language]);

  // Navigation handlers
  const navigateTo = useCallback((screen: ScreenId | string) => {
    const targetScreen: ScreenId = (screen === 'assistant' ? 'thabati' : screen) as ScreenId;
    setQuranFocusMode(false);
    setCurrentScreen((curr) => {
      if (targetScreen === curr) return curr;
      setScreenHistory((prev) => [...prev, curr]);
      return targetScreen;
    });
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const goBack = useCallback(() => {
    if (screenBackHandlerRef.current && screenBackHandlerRef.current()) {
      return;
    }
    setQuranFocusMode(false);
    setScreenHistory((prev) => {
      if (prev.length > 0) {
        let prevScreen = prev[prev.length - 1];
        if ((prevScreen as string) === 'assistant') prevScreen = 'thabati';
        setCurrentScreen(prevScreen);
        return prev.slice(0, prev.length - 1);
      } else {
        setCurrentScreen('thabati');
        return prev;
      }
    });
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openChallengeDetail = useCallback((id: string) => {
    setSelectedChallengeId(id);
    navigateTo('challenge-detail');
  }, [navigateTo]);

  // Saved Verses Handlers
  const isVerseSaved = useCallback(
    (verseKey: string) => {
      return savedVerses.some((v) => v.verseKey === verseKey);
    },
    [savedVerses]
  );

  const toggleSaveVerse = useCallback((verse: Omit<SavedVerse, 'savedAt'>) => {
    setSavedVerses((prev) => {
      const exists = prev.some((v) => v.verseKey === verse.verseKey);
      if (exists) {
        return prev.filter((v) => v.verseKey !== verse.verseKey);
      } else {
        return [{ ...verse, savedAt: new Date().toISOString() }, ...prev];
      }
    });
  }, []);

  const removeSavedVerse = useCallback((verseKey: string) => {
    setSavedVerses((prev) => prev.filter((v) => v.verseKey !== verseKey));
  }, []);

  const updateSavedVerseNote = useCallback((verseKey: string, note: string) => {
    setSavedVerses((prev) =>
      prev.map((v) => (v.verseKey === verseKey ? { ...v, note: note.trim() } : v))
    );
  }, []);

  const openVerseDetail = useCallback(
    (verseKey: string) => {
      setSelectedVerseForDetail(verseKey);
      navigateTo('verse-detail');
    },
    [navigateTo]
  );

  const openExplainSimply = useCallback(
    (verseKey?: string) => {
      if (verseKey) {
        setSelectedVerseForExplain(verseKey);
      }
      navigateTo('explain-simply');
    },
    [navigateTo]
  );


  // Profile updates
  const updateProfile = useCallback((updated: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...updated }));
  }, []);

  const logout = useCallback(() => {
    setProfile((prev) => ({
      ...prev,
      name: 'زائر',
      email: '',
    }));
  }, []);

  const login = useCallback((email?: string, name?: string) => {
    setProfile((prev) => ({
      ...prev,
      name: name || '',
      email: '',
    }));
  }, []);

  const setLang = useCallback((newLang: Language) => {
    updateProfile({ language: newLang });
  }, [updateProfile]);

  const setTheme = useCallback((newTheme: ThemeMode) => {
    updateProfile({ theme: newTheme });
  }, [updateProfile]);

  const lang = profile.language;
  const isRTL = lang === 'ar';
  const t = useCallback(
    (key: keyof typeof TRANSLATIONS.en): string => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      return dict[key] || TRANSLATIONS.en[key] || String(key);
    },
    [lang]
  );

  // Tasks actions
  const toggleTask = useCallback((id: string) => {
    queueOfflineAction('habit_toggle', { id, timestamp: Date.now() }).catch(() => {});
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const nextCompleted = !t.completed;
          return {
            ...t,
            completed: nextCompleted,
            currentCount: t.targetCount ? (nextCompleted ? t.targetCount : 0) : undefined,
          };
        }
        return t;
      })
    );
  }, []);

  const incrementTaskCount = useCallback((id: string, step: number = 1) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === id && t.targetCount) {
          const newCount = Math.min((t.currentCount || 0) + step, t.targetCount);
          return {
            ...t,
            currentCount: newCount,
            completed: newCount >= t.targetCount,
          };
        }
        return t;
      })
    );
  }, []);

  const addNewTask = useCallback((newTask: Omit<DailyTask, 'id' | 'completed'>) => {
    const created: DailyTask = {
      ...newTask,
      id: `task-${Date.now()}`,
      completed: false,
    };
    setTasks((prev) => [created, ...prev]);
  }, []);

  const updateTask = useCallback((id: string, updated: Partial<DailyTask>) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updated } : t))
    );
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Challenges actions
  const toggleChallengeDay = useCallback((challengeId: string, dayNumber: number) => {
    const today = getLocalDateKey();
    setChallenges((prev) =>
      prev.map((c) => {
        if (c.id === challengeId) {
          if (dayNumber < 1 || dayNumber > c.daysTotal) return c;
          const exists = c.completedDays.includes(dayNumber);
          const newDays = exists
            ? c.completedDays.filter((d) => d !== dayNumber)
            : Array.from(new Set([...c.completedDays, dayNumber])).sort((a, b) => a - b);
          return {
            ...c,
            startedAt: c.startedAt || today,
            completedDays: newDays,
          };
        }
        return c;
      })
    );
  }, []);

  const completeNextChallengeDay = useCallback((challengeId: string) => {
    const today = getLocalDateKey();
    setChallenges((prev) =>
      prev.map((c) => {
        if (c.id === challengeId) {
          let nextDay: number | null = null;
          for (let d = 1; d <= c.daysTotal; d++) {
            if (!c.completedDays.includes(d)) {
              nextDay = d;
              break;
            }
          }
          if (nextDay === null) return c;
          const updatedDays = Array.from(new Set([...c.completedDays, nextDay])).sort((a, b) => a - b);
          return {
            ...c,
            startedAt: c.startedAt || today,
            completedDays: updatedDays,
          };
        }
        return c;
      })
    );
  }, []);

  const startChallenge = useCallback((challengeId: string) => {
    const today = getLocalDateKey();
    setChallenges((prev) =>
      prev.map((c) => {
        if (c.id === challengeId) {
          return {
            ...c,
            startedAt: c.startedAt || today,
            // Starting the challenge MUST NOT automatically complete Day 1!
          };
        }
        return c;
      })
    );
  }, []);

  // In-app Notifications & Reminders
  const dismissNotification = useCallback(() => {
    setNotificationToast(null);
  }, []);

  const showNotification = useCallback(
    (message: string, type: 'info' | 'success' = 'info', options?: { inAppOnly?: boolean }) => {
      const id = Date.now();
      setNotificationToast({ message, type, id });

      if (
        !options?.inAppOnly &&
        profile.notificationsEnabled &&
        typeof window !== 'undefined' &&
        typeof Notification !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification('ثبات | Thabat', {
            body: message,
            icon: '/favicon.ico',
          });
        } catch {
          // ignore
        }
      }

      setTimeout(() => {
        setNotificationToast((current) => (current?.id === id ? null : current));
      }, 4000);
    },
    [profile.notificationsEnabled]
  );

  // Quran Reading & Khatmah Progress
  const completeJuz = useCallback(
    (juzNumber: number) => {
      if (juzNumber < 1 || juzNumber > 30) return;

      // 1. Race-safe guard: prevent duplicate completion
      if (completedJuzRef.current.has(juzNumber)) {
        return;
      }

      // 2. Validate full page coverage for this Juz:
      // Every page between startPage and getJuzEndPage(juzNumber) must have been visited
      if (!isJuzFullyVisited(juzNumber, visitedPagesRef.current)) {
        return;
      }

      // Mark synchronously completed
      completedJuzRef.current.add(juzNumber);

      // 3. Atomically update Khatmah count if completing Juz 30
      const currentCount = khatmahCountRef.current || quranProgress.khatmahCount || 0;
      const nextKhatmahCount = juzNumber === 30 ? currentCount + 1 : currentCount;

      if (juzNumber === 30) {
        khatmahCountRef.current = nextKhatmahCount;
        const khatmahKey = `quran_khatmah_cycle_${nextKhatmahCount}`;
        if (!unlockedAchievementsRef.current.has(khatmahKey)) {
          unlockedAchievementsRef.current.add(khatmahKey);
          setUnlockedAchievements((prev) => {
            const next = Array.from(new Set([...prev, khatmahKey]));
            try {
              localStorage.setItem(STORAGE_KEY_UNLOCKED_ACHIEVEMENTS, JSON.stringify(next));
            } catch {}
            return next;
          });
        }
      }

      // Persist completed Juz without falsely marking missing pages as visited
      setQuranProgress((prev) => {
        if (prev.completedJuz.includes(juzNumber) && prev.khatmahCount === nextKhatmahCount) return prev;
        const nextCompletedJuz = prev.completedJuz.includes(juzNumber)
          ? prev.completedJuz
          : [...prev.completedJuz, juzNumber].sort((a, b) => a - b);
        return {
          ...prev,
          completedJuz: nextCompletedJuz,
          khatmahCount: nextKhatmahCount,
        };
      });

      // 4. Credit exactly one uncompleted day in ONE matching Quran challenge that has ALREADY been started
      setChallenges((prevChallenges) => {
        let updatedOne = false;
        return prevChallenges.map((c) => {
          if (!updatedOne && (c.category === 'quran' || c.id === 'quran-30-days') && c.startedAt) {
            let nextDay: number | null = null;
            for (let d = 1; d <= c.daysTotal; d++) {
              if (!c.completedDays.includes(d)) {
                nextDay = d;
                break;
              }
            }
            if (nextDay !== null) {
              updatedOne = true;
              const updatedDays = Array.from(new Set([...c.completedDays, nextDay])).sort((a, b) => a - b);
              return {
                ...c,
                completedDays: updatedDays,
              };
            }
          }
          return c;
        });
      });

      // 5. Positive feedback notification (strictly in-app)
      const name = profile.name?.trim();
      const msg =
        juzNumber === 30
          ? lang === 'ar'
            ? name
              ? `مبارك يا ${name}! 🌿 أتممت ختمة القرآن الكريم كاملة، بارك الله فيك ونفعك به.`
              : 'مبارك 🌿 أتممت ختمة القرآن الكريم كاملة، بارك الله فيك ونفعك به.'
            : name
            ? `Congratulations ${name}! 🌿 You have completed the entire Quran Khatmah.`
            : 'Congratulations! 🌿 You have completed the entire Quran Khatmah.'
          : lang === 'ar'
          ? name
            ? `ما شاء الله يا ${name} 🌿 أكملت الجزء ${juzNumber} اليوم، بارك الله فيك.`
            : `ما شاء الله 🌿 أكملت الجزء ${juzNumber} اليوم، بارك الله فيك.`
          : name
          ? `Masha'Allah ${name} 🌿 You completed Juz ${juzNumber} today, may Allah bless you.`
          : `Masha'Allah 🌿 You completed Juz ${juzNumber} today, may Allah bless you.`;
      showNotification(msg, 'success', { inAppOnly: true });
    },
    [lang, profile.name, quranProgress.khatmahCount, showNotification]
  );

  const recordPageRead = useCallback(
    (page: number) => {
      if (!Number.isInteger(page) || page < 1 || page > 604) return;

      const prevPage = lastConfirmedPageRef.current;
      const isInitial = isInitialPageLoadRef.current;
      isInitialPageLoadRef.current = false;
      lastConfirmedPageRef.current = page;

      try {
        localStorage.setItem(STORAGE_KEY_LAST_QURAN_PAGE, page.toString());
      } catch {
        // ignore
      }

      // Safe intentional transition into the next Khatmah cycle:
      // When a previous Khatmah has been completed (Juz 30 finished), and the user
      // intentionally begins reading from page 1 for the new cycle:
      if (completedJuzRef.current.has(30) && page === 1) {
        // If this is merely startup restoration on page 1, do not reset completedJuz
        if (isInitial && prevPage === 1) {
          visitedPagesRef.current.add(1);
          return;
        }

        completedJuzRef.current.clear();
        visitedPagesRef.current.clear();
        visitedPagesRef.current.add(1);

        setQuranProgress((prev) => ({
          visitedPages: [1],
          completedJuz: [],
          khatmahCount: prev.khatmahCount,
        }));
        return;
      }

      visitedPagesRef.current.add(page);
      setQuranProgress((prev) => {
        if (prev.visitedPages.includes(page)) return prev;
        return {
          ...prev,
          visitedPages: [...prev.visitedPages, page],
        };
      });

      // Handle initialization and page restoration: opening or restoring a page on startup does not falsely complete a Juz
      if (isInitial || prevPage === null) {
        return;
      }

      // Genuine sequential forward transition: must be exactly prevPage + 1
      if (page !== prevPage + 1) {
        return;
      }

      // Check genuine sequential boundary crossings for Juz 1–29
      for (let juzNum = 1; juzNum <= 29; juzNum++) {
        if (completedJuzRef.current.has(juzNum)) continue;

        const endP = getJuzEndPage(juzNum);
        if (prevPage === endP && page === endP + 1) {
          if (isJuzFullyVisited(juzNum, visitedPagesRef.current)) {
            completeJuz(juzNum);
          }
        }
      }
    },
    [completeJuz]
  );

  const finishQuranKhatmah = useCallback(() => {
    // 1. Juz 30 must not already be completed
    if (completedJuzRef.current.has(30)) {
      return;
    }

    // 2. The last confirmed Quran page must be 604
    if (lastConfirmedPageRef.current !== 604) {
      return;
    }

    // 3. Every page in Juz 30, from page 582 through page 604, must exist in the recorded visited-page set
    if (!isJuzFullyVisited(30, visitedPagesRef.current)) {
      const msg =
        lang === 'ar'
          ? 'لم يتم تسجيل قراءة جميع صفحات الجزء الثلاثين بعد.'
          : 'Some pages in Juz 30 have not yet been recorded.';
      showNotification(msg, 'info', { inAppOnly: true });
      return;
    }

    // 4. Complete Juz 30 through the same internal completion mechanism
    completeJuz(30);
  }, [lang, showNotification, completeJuz]);

  // Streak Milestone Achievements Evaluation
  const getStreakRunStartDate = useCallback((lastActiveDateStr: string, streakLen: number): string => {
    const [y, m, d] = lastActiveDateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d, 12, 0, 0);
    date.setDate(date.getDate() - (streakLen - 1));
    return getLocalDateKey(date);
  }, []);

  useEffect(() => {
    if (streaks.currentStreak < 3 || !streaks.lastActiveDate) return;

    const streakMilestones = [3, 7, 14, 30];
    const name = profile.name?.trim();

    for (const m of streakMilestones) {
      if (streaks.currentStreak >= m) {
        const runStart = getStreakRunStartDate(streaks.lastActiveDate, streaks.currentStreak);
        const streakKey = `streak_${m}_run_${runStart}`;

        if (!unlockedAchievementsRef.current.has(streakKey)) {
          unlockedAchievementsRef.current.add(streakKey);
          setUnlockedAchievements((prev) => {
            const next = Array.from(new Set([...prev, streakKey]));
            try {
              localStorage.setItem(STORAGE_KEY_UNLOCKED_ACHIEVEMENTS, JSON.stringify(next));
            } catch {}
            return next;
          });

          let msg = '';
          if (lang === 'ar') {
            msg = name
              ? `ما شاء الله يا ${name}! 🌿 حققت إنجاز ${m} أيام متتالية من الثبات، استمر في طاعتك.`
              : `ما شاء الله! 🌿 حققت إنجاز ${m} أيام متتالية من الثبات، استمر في طاعتك.`;
          } else {
            msg = name
              ? `Masha'Allah ${name}! 🌿 You reached a ${m}-day streak milestone, keep going!`
              : `Masha'Allah! 🌿 You reached a ${m}-day streak milestone, keep going!`;
          }

          showNotification(msg, 'success', { inAppOnly: true });
        }
      }
    }
  }, [streaks.currentStreak, streaks.lastActiveDate, getStreakRunStartDate, lang, profile.name, showNotification]);

  // Dhikr Custom Target Getters & Setters
  const getDhikrTarget = useCallback(
    (dhikrId: string): number => {
      const custom = customTargetsRef.current[dhikrId];
      if (isValidCustomTarget(custom)) {
        return custom;
      }
      const item = DHIKR_ITEMS.find((d) => d.id === dhikrId);
      return item ? item.target : 33;
    },
    []
  );

  const setDhikrTarget = useCallback((dhikrId: string, target: number) => {
    if (!isValidCustomTarget(target)) return;
    customTargetsRef.current = { ...customTargetsRef.current, [dhikrId]: target };
    setDhikrCustomTargets((prev) => {
      const updated = { ...prev, [dhikrId]: target };
      try {
        localStorage.setItem(STORAGE_KEY_DHIKR_CUSTOM_TARGETS, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  const getDhikrTodayTotal = useCallback(
    (dhikrId: string): number => {
      const today = getLocalDateKey();
      return dhikrDailyHistory[today]?.[dhikrId] || 0;
    },
    [dhikrDailyHistory]
  );

  // Dhikr Counter & Increment
  const incrementDhikr = useCallback(() => {
    setDhikrCount((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem(STORAGE_KEY_DHIKR_COUNT, next.toString());
      } catch {}
      return next;
    });

    const today = getLocalDateKey();
    const currentActive = activeDhikrRef.current || activeDhikr;
    const activeId = currentActive.id;
    const currentTodayRecord = dailyHistoryRef.current[today] || {};
    const prevTodayCount = currentTodayRecord[activeId] || 0;
    const nextTodayCount = prevTodayCount + 1;

    const nextTodayRecord = { ...currentTodayRecord, [activeId]: nextTodayCount };
    const nextHistory = { ...dailyHistoryRef.current, [today]: nextTodayRecord };
    dailyHistoryRef.current = nextHistory;
    setDhikrDailyHistory(nextHistory);

    try {
      localStorage.setItem(STORAGE_KEY_DHIKR_DAILY_HISTORY, JSON.stringify(nextHistory));
    } catch {}

    // Achievement evaluation: only when crossing boundary on active increment
    const effectiveTarget = getDhikrTarget(activeId);
    const achievementKey = `dhikr_target_${today}_${activeId}`;

    if (
      !unlockedAchievementsRef.current.has(achievementKey) &&
      prevTodayCount < effectiveTarget &&
      nextTodayCount >= effectiveTarget
    ) {
      unlockedAchievementsRef.current.add(achievementKey);
      setUnlockedAchievements((prev) => {
        const next = Array.from(new Set([...prev, achievementKey]));
        try {
          localStorage.setItem(STORAGE_KEY_UNLOCKED_ACHIEVEMENTS, JSON.stringify(next));
        } catch {}
        return next;
      });

      const name = profile.name?.trim();
      const dhikrName = lang === 'ar' ? currentActive.textAr : currentActive.textEn;
      let msg = '';
      if (lang === 'ar') {
        msg = name
          ? `ما شاء الله يا ${name}! 🌿 أتممت ورد "${dhikrName}" اليوم بنجاح.`
          : `ما شاء الله تبارك الله! 🌿 أتممت ورد "${dhikrName}" اليوم بنجاح.`;
      } else {
        msg = name
          ? `Masha'Allah ${name}! 🌿 You completed your goal for "${dhikrName}" today.`
          : `Masha'Allah! 🌿 You completed your daily goal for "${dhikrName}".`;
      }
      showNotification(msg, 'success', { inAppOnly: true });
    }

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(20);
      } catch {}
    }
  }, [activeDhikr, getDhikrTarget, lang, profile.name, showNotification]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOfflineAudio = (e: Event) => {
      const customEvent = e as CustomEvent<{ messageAr: string; messageEn: string }>;
      const msg = lang === 'ar' ? customEvent.detail?.messageAr : customEvent.detail?.messageEn;
      if (msg) showNotification(msg, 'info', { inAppOnly: true });
    };
    window.addEventListener('thabat_offline_audio_notice', handleOfflineAudio);
    return () => window.removeEventListener('thabat_offline_audio_notice', handleOfflineAudio);
  }, [lang, showNotification]);

  const resetDhikr = useCallback(() => {
    setDhikrCount(0);
    try {
      localStorage.setItem(STORAGE_KEY_DHIKR_COUNT, '0');
    } catch {}
  }, []);

  const selectDhikr = useCallback((item: DhikrItem) => {
    setActiveDhikr(item);
    setDhikrCount(0);
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVE_DHIKR, JSON.stringify(item));
      localStorage.setItem(STORAGE_KEY_DHIKR_COUNT, '0');
    } catch {}
  }, []);

  const resetAllData = useCallback(() => {
    setTasks(INITIAL_TASKS);
    setChallenges(INITIAL_CHALLENGES);
    setDhikrCount(0);
    setActiveDhikr(DHIKR_ITEMS[0]);
    setSavedVerses([]);
    completedJuzRef.current.clear();
    visitedPagesRef.current.clear();
    lastConfirmedPageRef.current = null;
    isInitialPageLoadRef.current = true;
    khatmahCountRef.current = 0;
    setQuranProgress({ visitedPages: [], completedJuz: [], khatmahCount: 0 });
    setDhikrDailyHistory({});
    setDhikrCustomTargets({});
    dailyHistoryRef.current = {};
    customTargetsRef.current = {};
    setUnlockedAchievements([]);
    unlockedAchievementsRef.current.clear();

    try {
      localStorage.removeItem('thabat_saved_verses_v1');
      localStorage.removeItem(STORAGE_KEY_READ_PAGES);
      localStorage.removeItem(STORAGE_KEY_COMPLETED_JUZ);
      localStorage.removeItem(STORAGE_KEY_QURAN_PROGRESS);
      localStorage.removeItem(STORAGE_KEY_CHALLENGES);
      localStorage.removeItem(STORAGE_KEY_LAST_QURAN_PAGE);
      localStorage.removeItem(STORAGE_KEY_QURAN_BOOKMARK);
      localStorage.removeItem('thabat_quran_bookmarks_v1');
      localStorage.removeItem('thabat_quran_last_read_at_v1');
      localStorage.removeItem('thabat_last_backup_v1');
      localStorage.removeItem('thabat_restore_undo_v1');
      localStorage.removeItem(STORAGE_KEY_DHIKR_COUNT);
      localStorage.removeItem(STORAGE_KEY_ACTIVE_DHIKR);
      localStorage.removeItem(STORAGE_KEY_DHIKR_DAILY_HISTORY);
      localStorage.removeItem(STORAGE_KEY_DHIKR_CUSTOM_TARGETS);
      localStorage.removeItem(STORAGE_KEY_UNLOCKED_ACHIEVEMENTS);
      localStorage.removeItem(STORAGE_KEY_DHIKR_MIGRATION_FLAG);
      localStorage.removeItem('thabat_hadith_qudsi_favorites_v1');
      localStorage.removeItem('thabat_hadith_qudsi_bookmarks_v1');
      localStorage.removeItem('thabat_hadith_qudsi_last_read_v1');
      localStorage.removeItem('thabat_hadith_qudsi_font_size_v1');
      localStorage.removeItem('thabat_library_font_size_v1');
      localStorage.removeItem('thabat_library_line_height_v1');
      localStorage.removeItem('thabat_asma_favorites_v1');
      localStorage.removeItem('thabat_asma_bookmarks_v1');
      localStorage.removeItem('thabat_asma_last_read_v1');
      localStorage.removeItem('thabat_seerah_bookmarks_v1');
      localStorage.removeItem('thabat_seerah_completed_v1');
      localStorage.removeItem('thabat_seerah_last_chapter_v1');
      localStorage.removeItem('thabat_fiqh_bookmarks_v1');
      localStorage.removeItem('thabat_fiqh_completed_v1');
      localStorage.removeItem('thabat_fiqh_last_topic_v1');
      localStorage.removeItem('thabat_tadabbur_entries_v1');
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        const ev = typeof Event !== 'undefined' ? new Event('thabat_data_reset') : ({ type: 'thabat_data_reset' } as any);
        window.dispatchEvent(ev as any);
      }
    } catch (e) {
      // ignore
    }
    setActivityHistory([]);
    setStreaks({
      currentStreak: 0,
      bestStreak: 0,
      totalActiveDays: 0,
      lastActiveDate: '',
    });
    try {
      localStorage.removeItem(STORAGE_KEY_STREAKS);
      localStorage.removeItem(STORAGE_KEY_ACTIVITY_HISTORY);
      localStorage.setItem(STORAGE_KEY_TASKS_DATE, getLocalDateKey());
    } catch (e) {
      // ignore
    }
  }, []);

  const completedTasksCount = tasks.filter((t) => t.completed).length;

  return (
    <AppContext.Provider
      value={{
        currentScreen,
        screenHistory,
        navigateTo,
        goBack,
        canGoBack: screenHistory.length > 0,
        registerScreenBackHandler,
        selectedChallengeId,
        openChallengeDetail,
        profile,
        updateProfile,
        logout,
        login,
        lang,
        locale: lang,
        setLang,
        theme: profile.theme,
        setTheme,
        t,
        isRTL,
        tasks,
        toggleTask,
        incrementTaskCount,
        addNewTask,
        updateTask,
        deleteTask,
        quranFocusMode,
        setQuranFocusMode,
        toggleQuranFocusMode,
        readPages,
        completedJuz,
        khatmahCount,
        recordPageRead,
        finishQuranKhatmah,
        notificationToast,
        showNotification,
        dismissNotification,
        challenges,
        toggleChallengeDay,
        completeNextChallengeDay,
        startChallenge,
        streaks,
        completedTasksCount,
        activityHistory,
        activeDhikr,
        dhikrCount,
        dhikrDailyHistory,
        dhikrCustomTargets,
        getDhikrTodayTotal,
        getDhikrTarget,
        setDhikrTarget,
        incrementDhikr,
        resetDhikr,
        selectDhikr,
        savedVerses,
        isVerseSaved,
        toggleSaveVerse,
        removeSavedVerse,
        updateSavedVerseNote,
        selectedVerseForDetail,
        openVerseDetail,
        selectedVerseForExplain,
        openExplainSimply,
        resetAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
