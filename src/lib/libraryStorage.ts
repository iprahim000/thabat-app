import { useState, useEffect, useCallback } from 'react';
import type { LibraryLineHeight, TadabburEntry } from '../types';
import { normalizeQuranSearchText } from './quranSearch';

export const STORAGE_KEY_LIBRARY_FONT_SIZE = 'thabat_library_font_size_v1';
export const STORAGE_KEY_LIBRARY_LINE_HEIGHT = 'thabat_library_line_height_v1';

export const STORAGE_KEY_ASMA_FAVORITES = 'thabat_asma_favorites_v1';
export const STORAGE_KEY_ASMA_BOOKMARKS = 'thabat_asma_bookmarks_v1';
export const STORAGE_KEY_ASMA_LAST_READ = 'thabat_asma_last_read_v1';

export const STORAGE_KEY_SEERAH_BOOKMARKS = 'thabat_seerah_bookmarks_v1';
export const STORAGE_KEY_SEERAH_COMPLETED = 'thabat_seerah_completed_v1';
export const STORAGE_KEY_SEERAH_LAST_CHAPTER = 'thabat_seerah_last_chapter_v1';

export const STORAGE_KEY_FIQH_BOOKMARKS = 'thabat_fiqh_bookmarks_v1';
export const STORAGE_KEY_FIQH_COMPLETED = 'thabat_fiqh_completed_v1';
export const STORAGE_KEY_FIQH_LAST_TOPIC = 'thabat_fiqh_last_topic_v1';

export const STORAGE_KEY_TADABBUR_ENTRIES = 'thabat_tadabbur_entries_v1';

export const LIBRARY_MIN_FONT_SIZE = 16;
export const LIBRARY_MAX_FONT_SIZE = 28;
export const LIBRARY_DEFAULT_FONT_SIZE = 19;

const SYNC_EVENT = 'thabat_library_storage_updated';

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore storage quota failures
  }
}

function safeReadNumberArray(key: string): number[] {
  const parsed = safeReadJson<unknown>(key, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((n): n is number => typeof n === 'number' && Number.isInteger(n));
}

function safeReadStringArray(key: string): string[] {
  const parsed = safeReadJson<unknown>(key, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0);
}

export function clampLibraryFontSize(size: number): number {
  if (!Number.isFinite(size)) return LIBRARY_DEFAULT_FONT_SIZE;
  return Math.max(LIBRARY_MIN_FONT_SIZE, Math.min(LIBRARY_MAX_FONT_SIZE, Math.round(size)));
}

export function loadLibraryFontSize(): number {
  if (typeof window === 'undefined' || !window.localStorage) return LIBRARY_DEFAULT_FONT_SIZE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LIBRARY_FONT_SIZE);
    if (!raw) return LIBRARY_DEFAULT_FONT_SIZE;
    return clampLibraryFontSize(Number(raw));
  } catch {
    return LIBRARY_DEFAULT_FONT_SIZE;
  }
}

export function saveLibraryFontSize(size: number): number {
  const clamped = clampLibraryFontSize(size);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorage.setItem(STORAGE_KEY_LIBRARY_FONT_SIZE, String(clamped));
      window.dispatchEvent(new Event(SYNC_EVENT));
    } catch {}
  }
  return clamped;
}

export function loadLibraryLineHeight(): LibraryLineHeight {
  if (typeof window === 'undefined' || !window.localStorage) return 'relaxed';
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LIBRARY_LINE_HEIGHT);
    return raw === 'comfortable' ? 'comfortable' : 'relaxed';
  } catch {
    return 'relaxed';
  }
}

export function saveLibraryLineHeight(mode: LibraryLineHeight): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorage.setItem(STORAGE_KEY_LIBRARY_LINE_HEIGHT, mode);
      window.dispatchEvent(new Event(SYNC_EVENT));
    } catch {}
  }
}

export function useLibraryReadingPrefs() {
  const [fontSize, setFontSize] = useState<number>(() => loadLibraryFontSize());
  const [lineHeight, setLineHeight] = useState<LibraryLineHeight>(() => loadLibraryLineHeight());

  useEffect(() => {
    const sync = () => {
      setFontSize(loadLibraryFontSize());
      setLineHeight(loadLibraryLineHeight());
    };
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('thabat_data_reset', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('thabat_data_reset', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const updateFontSize = useCallback((nextSize: number) => {
    const saved = saveLibraryFontSize(nextSize);
    setFontSize(saved);
  }, []);

  const toggleLineHeight = useCallback(() => {
    setLineHeight((prev) => {
      const next: LibraryLineHeight = prev === 'relaxed' ? 'comfortable' : 'relaxed';
      saveLibraryLineHeight(next);
      return next;
    });
  }, []);

  return {
    fontSize,
    minFontSize: LIBRARY_MIN_FONT_SIZE,
    maxFontSize: LIBRARY_MAX_FONT_SIZE,
    lineHeight,
    updateFontSize,
    toggleLineHeight,
  };
}

// =============================================================================
// 1. Names of Allah (أسماء الله الحسنى) Storage Hook
// =============================================================================
export function useAsmaStorage() {
  const [favorites, setFavorites] = useState<number[]>(() => safeReadNumberArray(STORAGE_KEY_ASMA_FAVORITES));
  const [bookmarks, setBookmarks] = useState<number[]>(() => safeReadNumberArray(STORAGE_KEY_ASMA_BOOKMARKS));
  const [lastReadId, setLastReadId] = useState<number | null>(() => {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = localStorage.getItem(STORAGE_KEY_ASMA_LAST_READ);
    const num = raw ? Number(raw) : NaN;
    return Number.isInteger(num) && num >= 1 && num <= 99 ? num : null;
  });

  useEffect(() => {
    const sync = () => {
      setFavorites(safeReadNumberArray(STORAGE_KEY_ASMA_FAVORITES));
      setBookmarks(safeReadNumberArray(STORAGE_KEY_ASMA_BOOKMARKS));
      const raw = localStorage.getItem(STORAGE_KEY_ASMA_LAST_READ);
      const num = raw ? Number(raw) : NaN;
      setLastReadId(Number.isInteger(num) && num >= 1 && num <= 99 ? num : null);
    };
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('thabat_data_reset', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('thabat_data_reset', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggleFavorite = useCallback((id: number) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev];
      safeWriteJson(STORAGE_KEY_ASMA_FAVORITES, next);
      return next;
    });
  }, []);

  const toggleBookmark = useCallback((id: number) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev];
      safeWriteJson(STORAGE_KEY_ASMA_BOOKMARKS, next);
      return next;
    });
  }, []);

  const markLastRead = useCallback((id: number) => {
    if (!Number.isInteger(id) || id < 1 || id > 99) return;
    setLastReadId(id);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY_ASMA_LAST_READ, String(id));
        window.dispatchEvent(new Event(SYNC_EVENT));
      } catch {}
    }
  }, []);

  return {
    favorites,
    bookmarks,
    lastReadId,
    isFavorite: (id: number) => favorites.includes(id),
    isBookmarked: (id: number) => bookmarks.includes(id),
    toggleFavorite,
    toggleBookmark,
    markLastRead,
  };
}

// =============================================================================
// 2. Prophetic Biography Book (السيرة النبوية) Storage Hook
// =============================================================================
export function useSeerahStorage() {
  const [bookmarks, setBookmarks] = useState<string[]>(() => safeReadStringArray(STORAGE_KEY_SEERAH_BOOKMARKS));
  const [completedChapters, setCompletedChapters] = useState<string[]>(() =>
    safeReadStringArray(STORAGE_KEY_SEERAH_COMPLETED)
  );
  const [lastChapterId, setLastChapterId] = useState<string | null>(() => {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return localStorage.getItem(STORAGE_KEY_SEERAH_LAST_CHAPTER);
  });

  useEffect(() => {
    const sync = () => {
      setBookmarks(safeReadStringArray(STORAGE_KEY_SEERAH_BOOKMARKS));
      setCompletedChapters(safeReadStringArray(STORAGE_KEY_SEERAH_COMPLETED));
      setLastChapterId(localStorage.getItem(STORAGE_KEY_SEERAH_LAST_CHAPTER));
    };
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('thabat_data_reset', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('thabat_data_reset', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggleBookmark = useCallback((chapterId: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [chapterId, ...prev];
      safeWriteJson(STORAGE_KEY_SEERAH_BOOKMARKS, next);
      return next;
    });
  }, []);

  const toggleCompleted = useCallback((chapterId: string) => {
    setCompletedChapters((prev) => {
      const next = prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId];
      safeWriteJson(STORAGE_KEY_SEERAH_COMPLETED, next);
      return next;
    });
  }, []);

  const markLastChapter = useCallback((chapterId: string) => {
    setLastChapterId(chapterId);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY_SEERAH_LAST_CHAPTER, chapterId);
        window.dispatchEvent(new Event(SYNC_EVENT));
      } catch {}
    }
  }, []);

  return {
    bookmarks,
    completedChapters,
    lastChapterId,
    isBookmarked: (id: string) => bookmarks.includes(id),
    isCompleted: (id: string) => completedChapters.includes(id),
    toggleBookmark,
    toggleCompleted,
    markLastChapter,
  };
}

// =============================================================================
// 3. Simplified Fiqh Encyclopedia (موسوعة الفقه الميسر) Storage Hook
// =============================================================================
export function useFiqhStorage() {
  const [bookmarks, setBookmarks] = useState<string[]>(() => safeReadStringArray(STORAGE_KEY_FIQH_BOOKMARKS));
  const [completedTopics, setCompletedTopics] = useState<string[]>(() =>
    safeReadStringArray(STORAGE_KEY_FIQH_COMPLETED)
  );
  const [lastTopicId, setLastTopicId] = useState<string | null>(() => {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return localStorage.getItem(STORAGE_KEY_FIQH_LAST_TOPIC);
  });

  useEffect(() => {
    const sync = () => {
      setBookmarks(safeReadStringArray(STORAGE_KEY_FIQH_BOOKMARKS));
      setCompletedTopics(safeReadStringArray(STORAGE_KEY_FIQH_COMPLETED));
      setLastTopicId(localStorage.getItem(STORAGE_KEY_FIQH_LAST_TOPIC));
    };
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('thabat_data_reset', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('thabat_data_reset', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggleBookmark = useCallback((topicId: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [topicId, ...prev];
      safeWriteJson(STORAGE_KEY_FIQH_BOOKMARKS, next);
      return next;
    });
  }, []);

  const toggleCompleted = useCallback((topicId: string) => {
    setCompletedTopics((prev) => {
      const next = prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [...prev, topicId];
      safeWriteJson(STORAGE_KEY_FIQH_COMPLETED, next);
      return next;
    });
  }, []);

  const markLastTopic = useCallback((topicId: string) => {
    setLastTopicId(topicId);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem(STORAGE_KEY_FIQH_LAST_TOPIC, topicId);
        window.dispatchEvent(new Event(SYNC_EVENT));
      } catch {}
    }
  }, []);

  return {
    bookmarks,
    completedTopics,
    lastTopicId,
    isBookmarked: (id: string) => bookmarks.includes(id),
    isCompleted: (id: string) => completedTopics.includes(id),
    toggleBookmark,
    toggleCompleted,
    markLastTopic,
  };
}

// =============================================================================
// 4. Quran Reflection Journal (دفتر التدبّر) Pure CRUD + React Hook
// =============================================================================
export function isValidTadabburEntry(raw: unknown): raw is TadabburEntry {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    obj.id.trim().length > 0 &&
    typeof obj.surahNumber === 'number' &&
    Number.isInteger(obj.surahNumber) &&
    obj.surahNumber >= 1 &&
    obj.surahNumber <= 114 &&
    typeof obj.ayahNumber === 'number' &&
    Number.isInteger(obj.ayahNumber) &&
    obj.ayahNumber >= 1 &&
    typeof obj.verseKey === 'string' &&
    typeof obj.note === 'string' &&
    typeof obj.createdAt === 'string' &&
    typeof obj.updatedAt === 'string'
  );
}

export function loadTadabburEntries(): TadabburEntry[] {
  const parsed = safeReadJson<unknown>(STORAGE_KEY_TADABBUR_ENTRIES, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(isValidTadabburEntry);
}

export function saveTadabburEntries(entries: TadabburEntry[]): void {
  safeWriteJson(STORAGE_KEY_TADABBUR_ENTRIES, entries);
}

export interface CreateTadabburInput {
  surahNumber: number;
  ayahNumber: number;
  verseTextSnapshot: string;
  title?: string;
  note: string;
}

export function createTadabburRecord(
  existing: TadabburEntry[],
  input: CreateTadabburInput,
  nowIso: string = new Date().toISOString()
): { entries: TadabburEntry[]; created: TadabburEntry } {
  const trimmedNote = input.note.trim();
  const trimmedTitle = input.title?.trim();
  const created: TadabburEntry = {
    id: `tadabbur_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    surahNumber: input.surahNumber,
    ayahNumber: input.ayahNumber,
    verseKey: `${input.surahNumber}:${input.ayahNumber}`,
    verseTextSnapshot: input.verseTextSnapshot.trim(),
    ...(trimmedTitle ? { title: trimmedTitle } : {}),
    note: trimmedNote,
    isFavorite: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  return {
    created,
    entries: [created, ...existing],
  };
}

export function updateTadabburRecord(
  existing: TadabburEntry[],
  id: string,
  patch: Partial<Pick<TadabburEntry, 'title' | 'note' | 'surahNumber' | 'ayahNumber' | 'verseTextSnapshot'>>,
  nowIso: string = new Date().toISOString()
): TadabburEntry[] {
  return existing.map((entry) => {
    if (entry.id !== id) return entry;
    const surahNumber = patch.surahNumber ?? entry.surahNumber;
    const ayahNumber = patch.ayahNumber ?? entry.ayahNumber;
    const nextTitle = patch.title !== undefined ? patch.title.trim() : entry.title;
    return {
      ...entry,
      surahNumber,
      ayahNumber,
      verseKey: `${surahNumber}:${ayahNumber}`,
      verseTextSnapshot:
        patch.verseTextSnapshot !== undefined
          ? patch.verseTextSnapshot.trim()
          : entry.verseTextSnapshot,
      ...(nextTitle ? { title: nextTitle } : { title: undefined }),
      note: patch.note !== undefined ? patch.note.trim() : entry.note,
      updatedAt: nowIso,
    };
  });
}

export function deleteTadabburRecord(existing: TadabburEntry[], id: string): TadabburEntry[] {
  return existing.filter((entry) => entry.id !== id);
}

export function toggleTadabburFavoriteRecord(existing: TadabburEntry[], id: string): TadabburEntry[] {
  return existing.map((entry) =>
    entry.id === id ? { ...entry, isFavorite: !entry.isFavorite } : entry
  );
}

export interface TadabburFilterOptions {
  query?: string;
  surahNumber?: number | 'all';
  favoritesOnly?: boolean;
  sortOrder?: 'newest' | 'oldest';
  surahNameLookup?: (surahNumber: number) => string;
}

export function filterAndSortTadabburEntries(
  entries: TadabburEntry[],
  options: TadabburFilterOptions = {}
): TadabburEntry[] {
  const {
    query = '',
    surahNumber = 'all',
    favoritesOnly = false,
    sortOrder = 'newest',
    surahNameLookup,
  } = options;

  const trimmedQuery = query.trim();
  const normQuery = trimmedQuery ? normalizeQuranSearchText(trimmedQuery).toLowerCase() : '';
  const rawLower = trimmedQuery.toLowerCase();

  const filtered = entries.filter((entry) => {
    if (favoritesOnly && !entry.isFavorite) return false;
    if (surahNumber !== 'all' && entry.surahNumber !== surahNumber) return false;
    if (!normQuery) return true;

    const surahName = surahNameLookup ? surahNameLookup(entry.surahNumber) : '';
    const searchable = [
      entry.title || '',
      entry.note,
      entry.verseTextSnapshot,
      entry.verseKey,
      surahName,
    ].join(' ');

    return (
      normalizeQuranSearchText(searchable).toLowerCase().includes(normQuery) ||
      searchable.toLowerCase().includes(rawLower)
    );
  });

  return [...filtered].sort((a, b) => {
    const timeA = Date.parse(a.createdAt) || 0;
    const timeB = Date.parse(b.createdAt) || 0;
    return sortOrder === 'oldest' ? timeA - timeB : timeB - timeA;
  });
}

export function useTadabburJournal() {
  const [entries, setEntries] = useState<TadabburEntry[]>(() => loadTadabburEntries());

  useEffect(() => {
    const sync = () => {
      setEntries(loadTadabburEntries());
    };
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('thabat_data_reset', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('thabat_data_reset', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const createEntry = useCallback((input: CreateTadabburInput) => {
    setEntries((prev) => {
      const { entries: next } = createTadabburRecord(prev, input);
      saveTadabburEntries(next);
      return next;
    });
  }, []);

  const updateEntry = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<TadabburEntry, 'title' | 'note' | 'surahNumber' | 'ayahNumber' | 'verseTextSnapshot'>
      >
    ) => {
      setEntries((prev) => {
        const next = updateTadabburRecord(prev, id, patch);
        saveTadabburEntries(next);
        return next;
      });
    },
    []
  );

  const deleteEntry = useCallback((id: string) => {
    setEntries((prev) => {
      const next = deleteTadabburRecord(prev, id);
      saveTadabburEntries(next);
      return next;
    });
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setEntries((prev) => {
      const next = toggleTadabburFavoriteRecord(prev, id);
      saveTadabburEntries(next);
      return next;
    });
  }, []);

  return {
    entries,
    createEntry,
    updateEntry,
    deleteEntry,
    toggleFavorite,
  };
}
