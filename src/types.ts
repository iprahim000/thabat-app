export type Language = 'ar' | 'en';
export type ThemeMode = 'dark' | 'light' | 'emerald';

export type ScreenId =
  | 'thabati'
  | 'today'
  | 'progress'
  | 'challenges'
  | 'quran'
  | 'dhikr'
  | 'assistant'
  | 'account'
  | 'onboarding'
  | 'challenge-detail'
  | 'search'
  | 'saved-verses'
  | 'explain-simply'
  | 'verse-detail';

export interface SavedVerse {
  verseKey: string; // e.g. "2:255"
  surahNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  ayahNumber: number;
  textArabic: string;
  savedAt: string;
  note?: string; // personal reflection note
}

export interface AskVerseTarget {
  verseKey: string;
  surahNumber: number;
  ayahNumber: number;
  surahNameAr: string;
  surahNameEn?: string;
  textArabic: string;
}

export interface Goal {
  id: string;
  icon: string;
  labelKey: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  color: string;
}

export interface DailyTask {
  id: string;
  title: string;
  titleAr: string;
  category: 'salah' | 'quran' | 'dhikr' | 'charity' | 'habit' | 'knowledge';
  completed: boolean;
  targetCount?: number;
  currentCount?: number;
  unit?: string;
  unitAr?: string;
  isCustom?: boolean;
}

export interface DailyActivity {
  date: string;
  completedTasks: number;
  totalTasks: number;
  active: boolean;
}

export interface Challenge {
  id: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  category: string;
  daysTotal: number;
  completedDays: number[];
  color: string;
  iconName: string;
  startedAt?: string | null;
}

export interface UserProfile {
  name: string;
  email: string;
  selectedGoal: string;
  language: Language;
  theme: ThemeMode;
  notificationsEnabled: boolean;
  joinedDate: string;
}

export interface StreakData {
  currentStreak: number;
  bestStreak: number;
  totalActiveDays: number;
  lastActiveDate: string;
}

export interface DhikrItem {
  id: string;
  textAr: string;
  textEn: string;
  transliteration: string;
  meaning: string;
  target: number;
  rewardAr: string;
  rewardEn: string;
  category?: 'morning' | 'evening' | 'post_prayer' | 'sleep' | 'tasbeeh' | 'general';
  categoryAr?: string;
  categoryEn?: string;
}

export type DhikrDailyHistory = Record<string, Record<string, number>>;
export type DhikrCustomTargets = Record<string, number>;

export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerTimeItem {
  id: PrayerName;
  nameAr: string;
  nameEn: string;
  time: Date;
  timeString: string;
  isNext: boolean;
  isCurrent: boolean;
  reminderEnabled: boolean;
}

export interface PrayerSettings {
  cityName: string;
  cityNameAr: string;
  latitude: number;
  longitude: number;
  calculationMethod: string;
  reminders: {
    fajr: boolean;
    dhuhr: boolean;
    asr: boolean;
    maghrib: boolean;
    isha: boolean;
    morningDhikr: boolean;
    eveningDhikr: boolean;
    sleepDhikr: boolean;
    duha?: boolean;
    kahfFriday?: boolean;
    fastingMondayThursday?: boolean;
    witrNight?: boolean;
  };
}

export type GroupKhatmahJuzStatus = 'available' | 'reserved' | 'completed';

export interface GroupKhatmahJuz {
  juzNumber: number;
  status: GroupKhatmahJuzStatus;
  reservedBy: string;
  updatedAt: number;
  note?: string;
}

export interface GroupKhatmah {
  id: string;
  title: string;
  targetDate?: string;
  createdAt: number;
  updatedAt: number;
  parts: GroupKhatmahJuz[];
}
