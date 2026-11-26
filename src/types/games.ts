export type GameId =
  | 'knowledge-quiz'
  | 'quran-verse'
  | 'hadith-complete'
  | 'true-false'
  | 'arrange-events'
  | 'word-search'
  | 'who-is-prophet'
  | 'daily-challenge';

export type GameLevel = 1 | 2 | 3 | 4 | 5;

export interface LevelInfo {
  level: GameLevel;
  titleAr: string;
  titleEn: string;
  minXp: number;
  maxXp: number; // For level 5 this can be Infinity or a top threshold
  icon: string;
}

export type AchievementId =
  | 'first_game'
  | 'knowledge_lover'
  | 'persistent_challenger'
  | 'master_achiever';

export interface AchievementBadge {
  id: AchievementId;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: string;
  progress: number;
  target: number;
}

export interface GameActivityResult {
  id: string;
  gameId: GameId;
  gameNameAr: string;
  gameNameEn: string;
  score: number;
  total: number;
  xpEarned: number;
  date: string;
}

export interface GamesUserState {
  totalXp: number;
  currentLevel: GameLevel;
  gamesCompleted: number;
  totalCorrectAnswers: number;
  totalIncorrectAnswers: number;
  dailyChallengesCompleted: number;
  perfectGamesCount: number;
  dailyChallengeCompletedDates: string[]; // YYYY-MM-DD
  unlockedAchievements: AchievementId[];
  recentActivity: GameActivityResult[];
}

// 1. Multiple Choice Knowledge Question
export interface KnowledgeQuestion {
  id: string;
  category: 'beliefs' | 'worship' | 'prophets' | 'history' | 'quran' | 'hadith' | 'manners';
  questionAr: string;
  questionEn: string;
  optionsAr: [string, string, string, string];
  optionsEn: [string, string, string, string];
  correctIndex: number;
  explanationAr: string;
  explanationEn: string;
  referenceAr: string;
  referenceEn: string;
}

// 2. Quran Verse Completion Question
export interface QuranVerseQuestion {
  id: string;
  surahNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  ayahNumber: number;
  verseWithBlankAr: string; // e.g. "قُلْ هُوَ اللَّهُ [...]"
  verseWithBlankEn: string;
  correctWordAr: string;
  optionsAr: [string, string, string, string];
  completeVerseAr: string; // Full authentic verse text with diacritics
  completeVerseEn: string;
  explanationAr: string;
  explanationEn: string;
}

// 3. Hadith Completion Question
export interface HadithCompleteQuestion {
  id: string;
  hadithId?: string; // Reference to HADITHS_DATABASE if applicable
  bookNameAr: string;
  bookNameEn: string;
  narratorAr: string;
  narratorEn: string;
  hadithWithBlankAr: string; // e.g. "إنما الأعمال [...]"
  hadithWithBlankEn: string;
  correctWordAr: string;
  optionsAr: [string, string, string, string];
  completeHadithAr: string;
  completeHadithEn: string;
  gradeAr: string;
  gradeEn: string;
  sourceReferenceAr: string;
  explanationAr: string;
  explanationEn: string;
}

// 4. True or False Question
export interface TrueFalseQuestion {
  id: string;
  statementAr: string;
  statementEn: string;
  isTrue: boolean;
  explanationAr: string;
  explanationEn: string;
  referenceAr: string;
  referenceEn: string;
}

// 5. Arrange Events Question Set
export interface HistoricalEventItem {
  id: string;
  titleAr: string;
  titleEn: string;
  yearHOrContextAr: string; // e.g. "السنة 2 هـ"
  yearHOrContextEn: string;
  order: number; // 1, 2, 3, 4
}

export interface ArrangeEventsSet {
  id: string;
  topicAr: string;
  topicEn: string;
  descriptionAr: string;
  descriptionEn: string;
  events: HistoricalEventItem[];
  explanationAr: string;
  explanationEn: string;
}

// 6. Word Search Puzzle
export interface WordSearchPuzzle {
  id: string;
  themeAr: string;
  themeEn: string;
  gridSize: number; // e.g. 6 (6x6)
  grid: string[][]; // 2D array of Arabic letters
  words: {
    word: string;
    descriptionAr: string;
    descriptionEn: string;
    coordinates: [number, number][]; // [row, col] list
  }[];
}

// 7. Who Is the Prophet Question
export interface WhoIsProphetQuestion {
  id: string;
  prophetNameAr: string;
  prophetNameEn: string;
  optionsAr: [string, string, string, string];
  cluesAr: [string, string, string]; // Progressive clues 1, 2, 3
  cluesEn: [string, string, string];
  explanationAr: string;
  explanationEn: string;
  referenceAr: string;
  referenceEn: string;
}

// 8. Daily Challenge Item
export interface DailyChallengeItem {
  id: string;
  type: 'quran' | 'hadith' | 'knowledge' | 'sirah' | 'manners';
  typeLabelAr: string;
  typeLabelEn: string;
  questionAr: string;
  questionEn: string;
  optionsAr: [string, string, string, string];
  optionsEn: [string, string, string, string];
  correctIndex: number;
  explanationAr: string;
  explanationEn: string;
  referenceAr: string;
}
