import { DailyTask, DailyActivity, SavedVerse, UserProfile, DhikrItem } from '../types';
import { INITIAL_TASKS, DHIKR_ITEMS, GOALS } from '../data/initialData';
import { migrateAndResolveTheme } from './themeRegistry';

const VALID_CATEGORIES: Set<DailyTask['category']> = new Set([
  'salah',
  'quran',
  'dhikr',
  'charity',
  'habit',
  'knowledge',
]);

export { VALID_THEMES } from './themeRegistry';

const VALID_LANGUAGES = new Set(['ar', 'en']);
// Permitted themes: 'gold' | 'emerald' | 'dark' | 'warm-cream'

/**
 * Safely backs up corrupted or unparseable raw localStorage data
 * so that user data is never destroyed silently.
 */
export function backupCorruptStorage(key: string, rawValue: string): void {
  try {
    if (typeof localStorage === 'undefined' || !rawValue || rawValue.trim() === '') return;
    const backupKey = `thabat_corrupt_backup_${key}`;
    // Only write backup if not already present, to preserve original corrupted data
    if (!localStorage.getItem(backupKey)) {
      localStorage.setItem(backupKey, rawValue);
    }
  } catch {
    // Fail silently in environments where localStorage is restricted
  }
}

/**
 * Validates a single DailyTask record. Returns the sanitized task or null if unrecoverable.
 */
export function validateTask(item: unknown): DailyTask | null {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    return null;
  }

  const obj = item as Record<string, unknown>;

  // id must be a non-empty string
  if (typeof obj.id !== 'string' || obj.id.trim() === '') {
    return null;
  }

  // title or titleAr must exist
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  const titleAr = typeof obj.titleAr === 'string' ? obj.titleAr.trim() : '';
  if (!title && !titleAr) {
    return null;
  }

  const category = (
    typeof obj.category === 'string' && VALID_CATEGORIES.has(obj.category as DailyTask['category'])
      ? obj.category
      : 'habit'
  ) as DailyTask['category'];

  const completed = Boolean(obj.completed);

  const task: DailyTask = {
    id: obj.id.trim(),
    title: title || titleAr,
    titleAr: titleAr || title,
    category,
    completed,
  };

  if (typeof obj.targetCount === 'number' && Number.isInteger(obj.targetCount) && obj.targetCount > 0) {
    task.targetCount = obj.targetCount;
  }

  if (typeof obj.currentCount === 'number' && Number.isFinite(obj.currentCount) && obj.currentCount >= 0) {
    task.currentCount = Math.floor(obj.currentCount);
  } else if (task.targetCount !== undefined) {
    task.currentCount = completed ? task.targetCount : 0;
  }

  if (typeof obj.unit === 'string') task.unit = obj.unit;
  if (typeof obj.unitAr === 'string') task.unitAr = obj.unitAr;
  if (typeof obj.isCustom === 'boolean') task.isCustom = obj.isCustom;

  return task;
}

/**
 * Loads, parses, and validates tasks from raw localStorage string.
 * Preserves all valid records, discards invalid elements, and falls back to INITIAL_TASKS if completely unrecoverable.
 */
export function loadAndValidateTasks(raw: string | null): DailyTask[] {
  if (raw === null || raw === undefined || raw.trim() === '') {
    return INITIAL_TASKS;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    backupCorruptStorage('tasks', raw);
    return INITIAL_TASKS;
  }

  if (!Array.isArray(parsed)) {
    backupCorruptStorage('tasks', raw);
    return INITIAL_TASKS;
  }

  const validTasks: DailyTask[] = [];
  let hadInvalid = false;

  for (const item of parsed) {
    const valid = validateTask(item);
    if (valid) {
      validTasks.push(valid);
    } else {
      hadInvalid = true;
    }
  }

  if (hadInvalid) {
    backupCorruptStorage('tasks', raw);
  }

  return validTasks.length > 0 ? validTasks : INITIAL_TASKS;
}

/**
 * Validates a single DailyActivity record. Returns sanitized record or null.
 */
export function validateActivity(item: unknown): DailyActivity | null {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    return null;
  }

  const obj = item as Record<string, unknown>;

  // date must match YYYY-MM-DD
  if (typeof obj.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(obj.date)) {
    return null;
  }

  const completedTasks =
    typeof obj.completedTasks === 'number' && Number.isFinite(obj.completedTasks) && obj.completedTasks >= 0
      ? Math.floor(obj.completedTasks)
      : 0;

  const totalTasks =
    typeof obj.totalTasks === 'number' && Number.isFinite(obj.totalTasks) && obj.totalTasks >= 0
      ? Math.floor(obj.totalTasks)
      : completedTasks;

  const active = typeof obj.active === 'boolean' ? obj.active : completedTasks > 0;

  return {
    date: obj.date,
    completedTasks,
    totalTasks,
    active,
  };
}

/**
 * Loads, parses, and validates activity history from raw localStorage string.
 */
export function loadAndValidateActivityHistory(raw: string | null): DailyActivity[] {
  if (raw === null || raw === undefined || raw.trim() === '') {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    backupCorruptStorage('activity_history', raw);
    return [];
  }

  if (!Array.isArray(parsed)) {
    backupCorruptStorage('activity_history', raw);
    return [];
  }

  const dateMap = new Map<string, DailyActivity>();
  let hadInvalid = false;

  for (const item of parsed) {
    const valid = validateActivity(item);
    if (valid) {
      // Deduplicate: if duplicate date, prefer the record with higher completedTasks
      const existing = dateMap.get(valid.date);
      if (!existing || valid.completedTasks > existing.completedTasks) {
        dateMap.set(valid.date, valid);
      }
    } else {
      hadInvalid = true;
    }
  }

  if (hadInvalid) {
    backupCorruptStorage('activity_history', raw);
  }

  return Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Validates a single SavedVerse record.
 */
export function validateSavedVerse(item: unknown): SavedVerse | null {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    return null;
  }

  const obj = item as Record<string, unknown>;

  if (typeof obj.verseKey !== 'string' || !/^\d+:\d+$/.test(obj.verseKey)) {
    return null;
  }

  const surahNumber =
    typeof obj.surahNumber === 'number' && obj.surahNumber >= 1 && obj.surahNumber <= 114
      ? obj.surahNumber
      : parseInt(obj.verseKey.split(':')[0], 10);

  const ayahNumber =
    typeof obj.ayahNumber === 'number' && obj.ayahNumber >= 1
      ? obj.ayahNumber
      : parseInt(obj.verseKey.split(':')[1], 10);

  const textArabic = typeof obj.textArabic === 'string' ? obj.textArabic : '';
  const surahNameAr = typeof obj.surahNameAr === 'string' ? obj.surahNameAr : '';
  const surahNameEn = typeof obj.surahNameEn === 'string' ? obj.surahNameEn : '';
  const savedAt = typeof obj.savedAt === 'string' ? obj.savedAt : new Date().toISOString();
  const note = typeof obj.note === 'string' ? obj.note : undefined;

  return {
    verseKey: obj.verseKey,
    surahNumber,
    ayahNumber,
    textArabic,
    surahNameAr,
    surahNameEn,
    savedAt,
    ...(note !== undefined ? { note } : {}),
  };
}

/**
 * Loads and validates saved verses.
 */
export function loadAndValidateSavedVerses(raw: string | null): SavedVerse[] {
  if (raw === null || raw === undefined || raw.trim() === '') {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    backupCorruptStorage('saved_verses', raw);
    return [];
  }

  if (!Array.isArray(parsed)) {
    backupCorruptStorage('saved_verses', raw);
    return [];
  }

  const list: SavedVerse[] = [];
  let hadInvalid = false;

  for (const item of parsed) {
    const valid = validateSavedVerse(item);
    if (valid) {
      list.push(valid);
    } else {
      hadInvalid = true;
    }
  }

  if (hadInvalid) {
    backupCorruptStorage('saved_verses', raw);
  }

  return list;
}

/**
 * Loads, parses, and normalizes user profile fields.
 * Never resets valid user name, language, or theme when other fields are missing or malformed.
 */
export function loadAndValidateProfile(raw: string | null, defaultProfile: UserProfile): UserProfile {
  if (raw === null || raw === undefined || raw.trim() === '') {
    return { ...defaultProfile };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    backupCorruptStorage('profile', raw);
    return { ...defaultProfile };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    backupCorruptStorage('profile', raw);
    return { ...defaultProfile };
  }

  const obj = parsed as Record<string, unknown>;

  // Clean and preserve name
  let name = defaultProfile.name;
  if (typeof obj.name === 'string') {
    const trimmed = obj.name.trim();
    if (trimmed === 'عبد الله (Servant of Allah)' || trimmed === 'عبدالله (Servant of Allah)') {
      name = '';
    } else {
      name = trimmed;
    }
  }

  const email = typeof obj.email === 'string' ? obj.email.trim() : '';

  // Language: must be 'ar' or 'en'
  const language =
    typeof obj.language === 'string' && VALID_LANGUAGES.has(obj.language)
      ? (obj.language as UserProfile['language'])
      : defaultProfile.language;

  // Theme: resolve valid themes or migrate legacy ('light' -> 'dark')
  const theme = migrateAndResolveTheme(obj.theme, defaultProfile.theme).theme;

  // Goal
  const validGoalIds = new Set(GOALS.map((g) => g.id));
  const selectedGoal =
    typeof obj.selectedGoal === 'string' && validGoalIds.has(obj.selectedGoal)
      ? obj.selectedGoal
      : defaultProfile.selectedGoal;

  // Notifications
  const notificationsEnabled =
    typeof obj.notificationsEnabled === 'boolean'
      ? obj.notificationsEnabled
      : defaultProfile.notificationsEnabled;

  // Joined Date
  const joinedDate =
    typeof obj.joinedDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(obj.joinedDate)
      ? obj.joinedDate
      : defaultProfile.joinedDate;

  return {
    name,
    email,
    selectedGoal,
    language,
    theme,
    notificationsEnabled,
    joinedDate,
  };
}

/**
 * Validates active dhikr item, falling back to DHIKR_ITEMS[0] safely.
 */
export function loadAndValidateActiveDhikr(raw: string | null): DhikrItem {
  if (raw === null || raw === undefined || raw.trim() === '') {
    return DHIKR_ITEMS[0];
  }

  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      if (typeof obj.id === 'string' && obj.id.trim() !== '') {
        const found = DHIKR_ITEMS.find((d) => d.id === obj.id);
        if (found) return found;
        if (typeof obj.textAr === 'string' && typeof obj.textEn === 'string') {
          return {
            id: obj.id,
            textAr: obj.textAr,
            textEn: obj.textEn,
            transliteration: typeof obj.transliteration === 'string' ? obj.transliteration : '',
            meaning: typeof obj.meaning === 'string' ? obj.meaning : (typeof obj.translation === 'string' ? obj.translation : ''),
            target: typeof obj.target === 'number' && obj.target > 0 ? obj.target : 33,
            rewardAr: typeof obj.rewardAr === 'string' ? obj.rewardAr : '',
            rewardEn: typeof obj.rewardEn === 'string' ? obj.rewardEn : (typeof obj.reward === 'string' ? obj.reward : ''),
            category: typeof obj.category === 'string' ? (obj.category as DhikrItem['category']) : undefined,
          };
        }
      }
    }
  } catch {
    backupCorruptStorage('active_dhikr', raw);
  }

  return DHIKR_ITEMS[0];
}
