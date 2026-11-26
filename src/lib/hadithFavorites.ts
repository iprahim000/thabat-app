import { useState, useEffect, useCallback } from 'react';

export const HADITH_FAVORITES_STORAGE_KEY = 'thabat_hadith_favorites_v1';

export function getHadithFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HADITH_FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHadithFavorites(favorites: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(HADITH_FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    // Dispatch local custom event for same-tab reactive update
    window.dispatchEvent(new Event('thabat_hadith_favorites_updated'));
  } catch {}
}

export function isHadithFavorite(id: string): boolean {
  return getHadithFavorites().includes(id);
}

export function toggleHadithFavorite(id: string): boolean {
  const current = getHadithFavorites();
  const exists = current.includes(id);
  const updated = exists ? current.filter((item) => item !== id) : [...current, id];
  saveHadithFavorites(updated);
  return !exists;
}

export function useHadithFavorites() {
  const [favorites, setFavorites] = useState<string[]>(() => getHadithFavorites());

  const refresh = useCallback(() => {
    setFavorites(getHadithFavorites());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleUpdate = () => refresh();
    window.addEventListener('thabat_hadith_favorites_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener('thabat_hadith_favorites_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [refresh]);

  const toggle = useCallback((id: string) => {
    const newStatus = toggleHadithFavorite(id);
    refresh();
    return newStatus;
  }, [refresh]);

  const isFav = useCallback((id: string) => favorites.includes(id), [favorites]);

  return {
    favorites,
    isFavorite: isFav,
    toggleFavorite: toggle,
    count: favorites.length,
    refresh,
  };
}
