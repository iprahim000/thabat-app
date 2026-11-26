import { useState, useEffect, useCallback } from 'react';

export const HADITH_QUDSI_FAVORITES_KEY = 'thabat_hadith_qudsi_favorites_v1';
export const HADITH_QUDSI_BOOKMARKS_KEY = 'thabat_hadith_qudsi_bookmarks_v1';
export const HADITH_QUDSI_LAST_READ_KEY = 'thabat_hadith_qudsi_last_read_v1';
export const HADITH_QUDSI_FONT_SIZE_KEY = 'thabat_hadith_qudsi_font_size_v1';

const DEFAULT_FONT_SIZE = 20;
const MIN_FONT_SIZE = 16;
const MAX_FONT_SIZE = 28;
const UPDATE_EVENT = 'thabat_hadith_qudsi_updated';

function emitUpdate(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new Event(UPDATE_EVENT));
  } catch {}
}

function readStringArray(key: string): string[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeStringArray(key: string, values: string[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    localStorage.setItem(key, JSON.stringify(values));
    emitUpdate();
  } catch {}
}

export function getHadithQudsiFavorites(): string[] {
  return readStringArray(HADITH_QUDSI_FAVORITES_KEY);
}

export function toggleHadithQudsiFavorite(id: string): boolean {
  const current = getHadithQudsiFavorites();
  const exists = current.includes(id);
  const updated = exists ? current.filter((x) => x !== id) : [...current, id];
  writeStringArray(HADITH_QUDSI_FAVORITES_KEY, updated);
  return !exists;
}

export function getHadithQudsiBookmarks(): string[] {
  return readStringArray(HADITH_QUDSI_BOOKMARKS_KEY);
}

export function toggleHadithQudsiBookmark(id: string): boolean {
  const current = getHadithQudsiBookmarks();
  const exists = current.includes(id);
  const updated = exists ? current.filter((x) => x !== id) : [...current, id];
  writeStringArray(HADITH_QUDSI_BOOKMARKS_KEY, updated);
  return !exists;
}

export function getHadithQudsiLastRead(): string | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const val = localStorage.getItem(HADITH_QUDSI_LAST_READ_KEY);
    return val && val.trim().length > 0 ? val.trim() : null;
  } catch {
    return null;
  }
}

export function setHadithQudsiLastRead(id: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    localStorage.setItem(HADITH_QUDSI_LAST_READ_KEY, id);
    emitUpdate();
  } catch {}
}

export function getHadithQudsiFontSize(): number {
  if (typeof window === 'undefined' || !window.localStorage) return DEFAULT_FONT_SIZE;
  try {
    const raw = localStorage.getItem(HADITH_QUDSI_FONT_SIZE_KEY);
    if (!raw) return DEFAULT_FONT_SIZE;
    const parsed = parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= MIN_FONT_SIZE && parsed <= MAX_FONT_SIZE) {
      return parsed;
    }
    return DEFAULT_FONT_SIZE;
  } catch {
    return DEFAULT_FONT_SIZE;
  }
}

export function setHadithQudsiFontSize(size: number): number {
  const clamped = Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, Math.round(size)));
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorage.setItem(HADITH_QUDSI_FONT_SIZE_KEY, String(clamped));
      emitUpdate();
    } catch {}
  }
  return clamped;
}

export function useHadithQudsiState() {
  const [favorites, setFavorites] = useState<string[]>(() => getHadithQudsiFavorites());
  const [bookmarks, setBookmarks] = useState<string[]>(() => getHadithQudsiBookmarks());
  const [lastReadId, setLastReadId] = useState<string | null>(() => getHadithQudsiLastRead());
  const [fontSize, setFontSizeState] = useState<number>(() => getHadithQudsiFontSize());

  const refresh = useCallback(() => {
    setFavorites(getHadithQudsiFavorites());
    setBookmarks(getHadithQudsiBookmarks());
    setLastReadId(getHadithQudsiLastRead());
    setFontSizeState(getHadithQudsiFontSize());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onUpdate = () => refresh();
    window.addEventListener(UPDATE_EVENT, onUpdate);
    window.addEventListener('storage', onUpdate);
    window.addEventListener('thabat_data_reset', onUpdate);
    return () => {
      window.removeEventListener(UPDATE_EVENT, onUpdate);
      window.removeEventListener('storage', onUpdate);
      window.removeEventListener('thabat_data_reset', onUpdate);
    };
  }, [refresh]);

  const toggleFavorite = useCallback((id: string) => {
    const next = toggleHadithQudsiFavorite(id);
    refresh();
    return next;
  }, [refresh]);

  const toggleBookmark = useCallback((id: string) => {
    const next = toggleHadithQudsiBookmark(id);
    refresh();
    return next;
  }, [refresh]);

  const markLastRead = useCallback((id: string) => {
    setHadithQudsiLastRead(id);
    refresh();
  }, [refresh]);

  const updateFontSize = useCallback((nextSize: number) => {
    const clamped = setHadithQudsiFontSize(nextSize);
    setFontSizeState(clamped);
    return clamped;
  }, []);

  return {
    favorites,
    bookmarks,
    lastReadId,
    fontSize,
    minFontSize: MIN_FONT_SIZE,
    maxFontSize: MAX_FONT_SIZE,
    isFavorite: (id: string) => favorites.includes(id),
    isBookmarked: (id: string) => bookmarks.includes(id),
    toggleFavorite,
    toggleBookmark,
    markLastRead,
    updateFontSize,
    refresh,
  };
}
