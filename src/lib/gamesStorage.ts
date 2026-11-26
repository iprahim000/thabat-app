import {
  GameId,
  GameLevel,
  LevelInfo,
  AchievementId,
  AchievementBadge,
  GamesUserState,
  GameActivityResult,
} from '../types/games';

export const GAMES_STORAGE_KEY = 'thabat_games_gamification_v1';

export const GAME_LEVELS: LevelInfo[] = [
  {
    level: 1,
    titleAr: 'مبتدئ',
    titleEn: 'Beginner',
    minXp: 0,
    maxXp: 99,
    icon: 'Seedling',
  },
  {
    level: 2,
    titleAr: 'مستكشف المعرفة',
    titleEn: 'Knowledge Explorer',
    minXp: 100,
    maxXp: 299,
    icon: 'Compass',
  },
  {
    level: 3,
    titleAr: 'طالب علم',
    titleEn: 'Student of Knowledge',
    minXp: 300,
    maxXp: 699,
    icon: 'BookOpen',
  },
  {
    level: 4,
    titleAr: 'متميز',
    titleEn: 'Distinguished',
    minXp: 700,
    maxXp: 1299,
    icon: 'Medal',
  },
  {
    level: 5,
    titleAr: 'متقن',
    titleEn: 'Advanced Learner',
    minXp: 1300,
    maxXp: 2500,
    icon: 'Crown',
  },
];

export const INITIAL_ACHIEVEMENTS: Omit<AchievementBadge, 'unlocked' | 'progress' | 'unlockedAt'>[] = [
  {
    id: 'first_game',
    titleAr: 'البداية',
    titleEn: 'The Beginning',
    descriptionAr: 'إكمال أول لعبة تعليمية إيمانية في ثبات.',
    descriptionEn: 'Complete your first educational game in Thabat.',
    icon: 'Sparkles',
    target: 1,
  },
  {
    id: 'knowledge_lover',
    titleAr: 'محب المعرفة',
    titleEn: 'Knowledge Lover',
    descriptionAr: 'الإجابة بشكل صحيح على 50 سؤالاً إيمانياً.',
    descriptionEn: 'Answer 50 faith questions correctly.',
    icon: 'BookMarked',
    target: 50,
  },
  {
    id: 'persistent_challenger',
    titleAr: 'المثابر',
    titleEn: 'The Persistent',
    descriptionAr: 'إكمال 7 تحديات يومية متفرقة أو متتالية.',
    descriptionEn: 'Complete 7 daily challenges.',
    icon: 'CalendarCheck',
    target: 7,
  },
  {
    id: 'master_achiever',
    titleAr: 'المتفوق',
    titleEn: 'Master Achiever',
    descriptionAr: 'تحقيق درجة كاملة (100%) في 10 ألعاب تعليمية.',
    descriptionEn: 'Achieve a 100% perfect score in 10 games.',
    icon: 'Trophy',
    target: 10,
  },
];

export function calculateLevelFromXp(xp: number): GameLevel {
  if (xp >= 1300) return 5;
  if (xp >= 700) return 4;
  if (xp >= 300) return 3;
  if (xp >= 100) return 2;
  return 1;
}

export function getLevelInfo(level: GameLevel): LevelInfo {
  return GAME_LEVELS.find((l) => l.level === level) || GAME_LEVELS[0];
}

export function getLevelProgress(xp: number): {
  currentLevel: LevelInfo;
  nextLevel: LevelInfo | null;
  xpInLevel: number;
  xpRequiredForNext: number;
  percent: number;
} {
  const currentLevelNum = calculateLevelFromXp(xp);
  const currentLevel = getLevelInfo(currentLevelNum);
  const nextLevel = currentLevelNum < 5 ? getLevelInfo((currentLevelNum + 1) as GameLevel) : null;

  if (!nextLevel) {
    return {
      currentLevel,
      nextLevel: null,
      xpInLevel: xp - currentLevel.minXp,
      xpRequiredForNext: 0,
      percent: 100,
    };
  }

  const span = nextLevel.minXp - currentLevel.minXp;
  const currentProgress = Math.max(0, xp - currentLevel.minXp);
  const percent = Math.min(100, Math.round((currentProgress / span) * 100));

  return {
    currentLevel,
    nextLevel,
    xpInLevel: currentProgress,
    xpRequiredForNext: nextLevel.minXp - xp,
    percent,
  };
}

export function getInitialGamesState(): GamesUserState {
  return {
    totalXp: 0,
    currentLevel: 1,
    gamesCompleted: 0,
    totalCorrectAnswers: 0,
    totalIncorrectAnswers: 0,
    dailyChallengesCompleted: 0,
    perfectGamesCount: 0,
    dailyChallengeCompletedDates: [],
    unlockedAchievements: [],
    recentActivity: [],
  };
}

export function loadGamesUserState(): GamesUserState {
  if (typeof window === 'undefined') return getInitialGamesState();
  try {
    const raw = localStorage.getItem(GAMES_STORAGE_KEY);
    if (!raw) return getInitialGamesState();
    const parsed = JSON.parse(raw);
    return {
      totalXp: typeof parsed.totalXp === 'number' ? parsed.totalXp : 0,
      currentLevel: calculateLevelFromXp(parsed.totalXp || 0),
      gamesCompleted: typeof parsed.gamesCompleted === 'number' ? parsed.gamesCompleted : 0,
      totalCorrectAnswers: typeof parsed.totalCorrectAnswers === 'number' ? parsed.totalCorrectAnswers : 0,
      totalIncorrectAnswers: typeof parsed.totalIncorrectAnswers === 'number' ? parsed.totalIncorrectAnswers : 0,
      dailyChallengesCompleted: typeof parsed.dailyChallengesCompleted === 'number' ? parsed.dailyChallengesCompleted : 0,
      perfectGamesCount: typeof parsed.perfectGamesCount === 'number' ? parsed.perfectGamesCount : 0,
      dailyChallengeCompletedDates: Array.isArray(parsed.dailyChallengeCompletedDates)
        ? parsed.dailyChallengeCompletedDates
        : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      recentActivity: Array.isArray(parsed.recentActivity)
        ? parsed.recentActivity.slice(0, 20)
        : [],
    };
  } catch {
    return getInitialGamesState();
  }
}

export function saveGamesUserState(state: GamesUserState): void {
  if (typeof window === 'undefined') return;
  try {
    state.currentLevel = calculateLevelFromXp(state.totalXp);
    localStorage.setItem(GAMES_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent('thabat_games_state_changed', { detail: state }));
  } catch {
    // Ignore storage errors
  }
}

export function getAchievementsWithStatus(state: GamesUserState): AchievementBadge[] {
  return INITIAL_ACHIEVEMENTS.map((ach) => {
    let progress = 0;
    if (ach.id === 'first_game') {
      progress = state.gamesCompleted;
    } else if (ach.id === 'knowledge_lover') {
      progress = state.totalCorrectAnswers;
    } else if (ach.id === 'persistent_challenger') {
      progress = state.dailyChallengesCompleted;
    } else if (ach.id === 'master_achiever') {
      progress = state.perfectGamesCount;
    }

    const unlocked = state.unlockedAchievements.includes(ach.id) || progress >= ach.target;

    return {
      ...ach,
      progress: Math.min(progress, ach.target),
      unlocked,
    };
  });
}

export function getTodayDateKey(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isDailyChallengeCompletedToday(state: GamesUserState): boolean {
  const todayKey = getTodayDateKey();
  return state.dailyChallengeCompletedDates.includes(todayKey);
}

/**
 * Record a game session result with fair XP calculation and anti-exploit rules.
 * Rewards:
 * - Correct answer: +10 XP
 * - Game completed: +20 XP
 * - Daily Challenge completed: +30 XP
 * - Streak bonus (5 consecutive correct): +15 XP
 */
export function recordGameSession(params: {
  gameId: GameId;
  gameNameAr: string;
  gameNameEn: string;
  correctCount: number;
  incorrectCount: number;
  totalQuestions: number;
  hadFiveStreak: boolean;
  isDailyChallenge?: boolean;
}): {
  state: GamesUserState;
  xpEarned: number;
  newLevelReached: LevelInfo | null;
  newAchievementsUnlocked: AchievementBadge[];
} {
  const prev = loadGamesUserState();
  const oldLevel = prev.currentLevel;

  const todayKey = getTodayDateKey();
  const isDaily = Boolean(params.isDailyChallenge);
  const alreadyCompletedDailyToday = isDaily && prev.dailyChallengeCompletedDates.includes(todayKey);

  // XP calculation
  let earned = 0;

  // 1. Correct answers: +10 XP each
  earned += params.correctCount * 10;

  // 2. Game completion bonus: +20 XP (if at least 1 question attempted)
  if (params.correctCount + params.incorrectCount >= params.totalQuestions) {
    earned += 20;
  }

  // 3. Five consecutive correct answers streak bonus: +15 XP
  if (params.hadFiveStreak) {
    earned += 15;
  }

  // 4. Daily challenge completion bonus: +30 XP (only awarded once per calendar day)
  if (isDaily && !alreadyCompletedDailyToday) {
    earned += 30;
  }

  // Anti-exploit protection: if user replays the daily challenge repeatedly on the same day,
  // do not duplicate the daily completion reward.
  if (isDaily && alreadyCompletedDailyToday) {
    // If replayed after already completing today, award 0 extra XP to prevent infinite XP farming.
    earned = 0;
  }

  const newTotalXp = prev.totalXp + earned;
  const newLevelNum = calculateLevelFromXp(newTotalXp);
  const newLevelReached = newLevelNum > oldLevel ? getLevelInfo(newLevelNum) : null;

  const isPerfect = params.totalQuestions > 0 && params.correctCount === params.totalQuestions;

  const nextDailyDates = [...prev.dailyChallengeCompletedDates];
  if (isDaily && !nextDailyDates.includes(todayKey)) {
    nextDailyDates.push(todayKey);
  }

  const nextActivity: GameActivityResult = {
    id: `${params.gameId}_${Date.now()}`,
    gameId: params.gameId,
    gameNameAr: params.gameNameAr,
    gameNameEn: params.gameNameEn,
    score: params.correctCount,
    total: params.totalQuestions,
    xpEarned: earned,
    date: new Date().toISOString(),
  };

  const updatedState: GamesUserState = {
    totalXp: newTotalXp,
    currentLevel: newLevelNum,
    gamesCompleted: prev.gamesCompleted + 1,
    totalCorrectAnswers: prev.totalCorrectAnswers + params.correctCount,
    totalIncorrectAnswers: prev.totalIncorrectAnswers + params.incorrectCount,
    dailyChallengesCompleted:
      isDaily && !alreadyCompletedDailyToday
        ? prev.dailyChallengesCompleted + 1
        : prev.dailyChallengesCompleted,
    perfectGamesCount: isPerfect ? prev.perfectGamesCount + 1 : prev.perfectGamesCount,
    dailyChallengeCompletedDates: nextDailyDates,
    unlockedAchievements: [...prev.unlockedAchievements],
    recentActivity: [nextActivity, ...prev.recentActivity].slice(0, 20),
  };

  // Check achievements
  const allAchievements = getAchievementsWithStatus(updatedState);
  const newAchievementsUnlocked: AchievementBadge[] = [];

  allAchievements.forEach((ach) => {
    if (ach.unlocked && !prev.unlockedAchievements.includes(ach.id)) {
      updatedState.unlockedAchievements.push(ach.id);
      newAchievementsUnlocked.push(ach);
    }
  });

  saveGamesUserState(updatedState);

  return {
    state: updatedState,
    xpEarned: earned,
    newLevelReached,
    newAchievementsUnlocked,
  };
}
