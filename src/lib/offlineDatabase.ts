// Production-grade Offline-First Persistence Layer using IndexedDB & LocalStorage
// Provides 100% offline access to Holy Quran, translations, Adhkar, Asma Allah Al-Husna, quotes, and user progress

import { OFFLINE_PAGES_FALLBACK } from '../data/offlineQuranFallback';
import { OFFLINE_TRANSLATIONS_EN } from '../data/offlineEnglishQuran';
import { DHIKR_ITEMS, INITIAL_TASKS, DAILY_INSPIRATIONS } from '../data/initialData';
import { ASMA_ALLAH_AL_HUSNA } from '../data/asmaAllahAlHusna';
import { ISLAMIC_QUOTES } from '../components/IslamicQuotesModal';
import { SURAHS_META } from '../data/quranMeta';
import { QuranVerse } from './quranApi';

export const DB_NAME = 'thabat_offline_v1';
export const DB_VERSION = 1;

export interface QueuedOfflineUpdate {
  id: string;
  type: 'habit_toggle' | 'prayer_check' | 'khatmah_part_update' | 'bookmark_save' | 'note_save';
  payload: Record<string, unknown>;
  timestamp: number;
}

let dbInstance: IDBDatabase | null = null;
let dbInitPromise: Promise<IDBDatabase | null> | null = null;

/**
 * Open or initialize IndexedDB for offline data persistence
 */
export async function getOfflineDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return null;
  }
  if (dbInstance) return dbInstance;
  if (dbInitPromise) return dbInitPromise;

  dbInitPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Quran pages store
        if (!db.objectStoreNames.contains('quran_pages')) {
          db.createObjectStore('quran_pages', { keyPath: 'pageNumber' });
        }

        // English translations store
        if (!db.objectStoreNames.contains('quran_translations_en')) {
          db.createObjectStore('quran_translations_en', { keyPath: 'verseKey' });
        }

        // Hisn Al-Muslim and daily Adhkar
        if (!db.objectStoreNames.contains('adhkar_catalog')) {
          db.createObjectStore('adhkar_catalog', { keyPath: 'id' });
        }

        // Asma Allah Al-Husna (99 Names)
        if (!db.objectStoreNames.contains('asma_allah')) {
          db.createObjectStore('asma_allah', { keyPath: 'id' });
        }

        // Daily quotes and reflections
        if (!db.objectStoreNames.contains('daily_quotes')) {
          db.createObjectStore('daily_quotes', { keyPath: 'id' });
        }

        // Offline queued sync actions
        if (!db.objectStoreNames.contains('offline_queue')) {
          db.createObjectStore('offline_queue', { keyPath: 'id' });
        }

        // Khatmah state snapshots
        if (!db.objectStoreNames.contains('khatmahs')) {
          db.createObjectStore('khatmahs', { keyPath: 'id' });
        }

        // Surah metadata
        if (!db.objectStoreNames.contains('surahs_meta')) {
          db.createObjectStore('surahs_meta', { keyPath: 'number' });
        }
      };

      request.onsuccess = async (event: Event) => {
        dbInstance = (event.target as IDBOpenDBRequest).result;
        try {
          await seedCoreOfflineData(dbInstance);
        } catch (seedErr) {
          console.warn('Non-fatal error seeding IndexedDB:', seedErr);
        }
        resolve(dbInstance);
      };

      request.onerror = () => {
        console.warn('IndexedDB opening failed, falling back gracefully to LocalStorage');
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });

  return dbInitPromise;
}

/**
 * Seed foundational Islamic data on first load into IndexedDB for instant offline reads
 */
async function seedCoreOfflineData(db: IDBDatabase): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(
        ['quran_pages', 'quran_translations_en', 'adhkar_catalog', 'asma_allah', 'daily_quotes', 'surahs_meta'],
        'readwrite'
      );

      // 1. Quran pages
      const pageStore = tx.objectStore('quran_pages');
      Object.entries(OFFLINE_PAGES_FALLBACK).forEach(([pageNumStr, verses]) => {
        const pageNumber = Number(pageNumStr);
        pageStore.put({ pageNumber, verses, cachedAt: Date.now() });
      });

      // 2. English translations
      const transStore = tx.objectStore('quran_translations_en');
      Object.entries(OFFLINE_TRANSLATIONS_EN).forEach(([verseKey, textEnglish]) => {
        transStore.put({ verseKey, textEnglish, cachedAt: Date.now() });
      });

      // 3. Adhkar items
      const adhkarStore = tx.objectStore('adhkar_catalog');
      DHIKR_ITEMS.forEach((item) => {
        adhkarStore.put(item);
      });

      // 4. Asma Allah Al-Husna
      const asmaStore = tx.objectStore('asma_allah');
      ASMA_ALLAH_AL_HUSNA.forEach((name) => {
        asmaStore.put(name);
      });

      // 5. Daily quotes
      const quotesStore = tx.objectStore('daily_quotes');
      ISLAMIC_QUOTES.forEach((quote) => {
        quotesStore.put(quote);
      });

      // 6. Surahs Meta
      const surahsStore = tx.objectStore('surahs_meta');
      SURAHS_META.forEach((surah) => {
        surahsStore.put(surah);
      });

      tx.oncomplete = () => {
        resolve();
      };
      tx.onerror = () => {
        resolve();
      };
    } catch {
      resolve();
    }
  });
}

/**
 * Retrieve cached Quran page verses from IndexedDB
 */
export async function getIndexedDBQuranPage(pageNumber: number): Promise<QuranVerse[] | null> {
  const db = await getOfflineDB();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['quran_pages'], 'readonly');
      const store = tx.objectStore('quran_pages');
      const req = store.get(pageNumber);
      req.onsuccess = () => {
        if (req.result?.verses && Array.isArray(req.result.verses)) {
          resolve(req.result.verses);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Cache Quran page verses into IndexedDB and LocalStorage for dual durability
 */
export async function cacheQuranPageOffline(pageNumber: number, verses: QuranVerse[]): Promise<void> {
  // Always update LocalStorage as immediate synchronous fallback
  try {
    localStorage.setItem(`thabat_tajweed_p_${pageNumber}`, JSON.stringify(verses));
  } catch {
    // LocalStorage full
  }

  // Update IndexedDB for durable large storage
  const db = await getOfflineDB();
  if (!db) return;

  try {
    const tx = db.transaction(['quran_pages'], 'readwrite');
    const store = tx.objectStore('quran_pages');
    store.put({ pageNumber, verses, cachedAt: Date.now() });
  } catch {
    // Non-fatal
  }
}

/**
 * Queue an action when user performs changes offline (e.g. completed Juz, toggled habits)
 */
export async function queueOfflineAction(
  type: QueuedOfflineUpdate['type'],
  payload: Record<string, unknown>
): Promise<void> {
  const item: QueuedOfflineUpdate = {
    id: `sync_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    type,
    payload,
    timestamp: Date.now(),
  };

  // LocalStorage queue backup
  try {
    const rawQueue = localStorage.getItem('thabat_offline_sync_queue_v1');
    const queue: QueuedOfflineUpdate[] = rawQueue ? JSON.parse(rawQueue) : [];
    queue.push(item);
    localStorage.setItem('thabat_offline_sync_queue_v1', JSON.stringify(queue));
  } catch {
    // Ignore
  }

  // IndexedDB queue
  const db = await getOfflineDB();
  if (!db) return;

  try {
    const tx = db.transaction(['offline_queue'], 'readwrite');
    const store = tx.objectStore('offline_queue');
    store.put(item);
  } catch {
    // Ignore
  }
}

/**
 * Retrieve all pending offline actions
 */
export async function getPendingOfflineActions(): Promise<QueuedOfflineUpdate[]> {
  try {
    const rawQueue = localStorage.getItem('thabat_offline_sync_queue_v1');
    if (rawQueue) {
      const parsed = JSON.parse(rawQueue);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore
  }

  const db = await getOfflineDB();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['offline_queue'], 'readonly');
      const store = tx.objectStore('offline_queue');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

/**
 * Clear processed offline actions
 */
export async function clearProcessedOfflineAction(id: string): Promise<void> {
  try {
    const rawQueue = localStorage.getItem('thabat_offline_sync_queue_v1');
    if (rawQueue) {
      const queue: QueuedOfflineUpdate[] = JSON.parse(rawQueue);
      const filtered = queue.filter((i) => i.id !== id);
      localStorage.setItem('thabat_offline_sync_queue_v1', JSON.stringify(filtered));
    }
  } catch {
    // Ignore
  }

  const db = await getOfflineDB();
  if (!db) return;

  try {
    const tx = db.transaction(['offline_queue'], 'readwrite');
    const store = tx.objectStore('offline_queue');
    store.delete(id);
  } catch {
    // Ignore
  }
}

/**
 * Helper to check if offline data is ready
 */
export function isOfflineSupported(): boolean {
  return typeof window !== 'undefined' && ('indexedDB' in window || 'localStorage' in window);
}
