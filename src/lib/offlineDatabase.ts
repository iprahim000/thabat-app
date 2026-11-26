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
export const DB_VERSION = 2;

export interface QueuedOfflineUpdate {
  id: string;
  type: 'habit_toggle' | 'prayer_check' | 'khatmah_part_update' | 'bookmark_save' | 'note_save';
  payload: Record<string, unknown>;
  timestamp: number;
}

export interface OfflineTafsirRecord {
  id: string; // `${tafsirId}_${verseKey}`
  tafsirId: number;
  verseKey: string;
  text: string;
  source: string;
  author: string;
  cachedAt: number;
}

export interface OfflineTranslationRecord {
  id: string; // `${translationId}_${verseKey}`
  translationId: number;
  verseKey: string;
  text: string;
  source: string;
  author: string;
  cachedAt: number;
}

export interface DownloadJobRecord {
  id: string;
  category: 'quran_text' | 'tafsir_muyassar' | 'translation_en' | 'mushaf_images';
  status: 'not_downloaded' | 'downloading' | 'completed' | 'paused' | 'error';
  totalItems: number;
  completedItems: number;
  failedItemIds: (number | string)[];
  downloadedBytes: number;
  estimatedBytes: number;
  lastUpdated: number;
  errorMessage?: string;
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

        // New in Version 2: Complete Tafsir repository
        if (!db.objectStoreNames.contains('tafsirs')) {
          db.createObjectStore('tafsirs', { keyPath: 'id' });
        }

        // New in Version 2: Multilingual Translations repository
        if (!db.objectStoreNames.contains('translations')) {
          db.createObjectStore('translations', { keyPath: 'id' });
        }

        // New in Version 2: Scanned Mushaf Page Images
        if (!db.objectStoreNames.contains('mushaf_images')) {
          db.createObjectStore('mushaf_images', { keyPath: 'pageNumber' });
        }

        // New in Version 2: Offline Download Manager Jobs
        if (!db.objectStoreNames.contains('download_jobs')) {
          db.createObjectStore('download_jobs', { keyPath: 'id' });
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

/**
 * Retrieve list of all cached Quran page numbers (1..604) from IndexedDB and LocalStorage
 */
export async function getAllCachedPageNumbers(): Promise<number[]> {
  const pageSet = new Set<number>();

  // Check localStorage keys
  try {
    for (let i = 1; i <= 604; i++) {
      if (localStorage.getItem(`thabat_tajweed_p_${i}`)) {
        pageSet.add(i);
      }
    }
  } catch {
    // Ignore
  }

  // Check IndexedDB
  const db = await getOfflineDB();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(['quran_pages'], 'readonly');
        const store = tx.objectStore('quran_pages');
        const req = store.getAllKeys();
        req.onsuccess = () => {
          if (Array.isArray(req.result)) {
            req.result.forEach((k) => {
              const num = Number(k);
              if (num >= 1 && num <= 604) pageSet.add(num);
            });
          }
          resolve();
        };
        req.onerror = () => resolve();
      });
    } catch {
      // Ignore
    }
  }

  return Array.from(pageSet).sort((a, b) => a - b);
}

/**
 * Save Tafsir record for offline reading
 */
export async function saveTafsirOffline(
  tafsirId: number,
  verseKey: string,
  data: { text: string; source: string; author: string }
): Promise<void> {
  const id = `${tafsirId}_${verseKey}`;
  const record: OfflineTafsirRecord = {
    id,
    tafsirId,
    verseKey,
    text: data.text,
    source: data.source,
    author: data.author,
    cachedAt: Date.now(),
  };

  // Sync to localStorage
  try {
    localStorage.setItem(`thabat_tafsir_tafsir_${id}`, JSON.stringify(record));
  } catch {
    // LocalStorage full
  }

  // Save to IndexedDB
  const db = await getOfflineDB();
  if (!db) return;

  try {
    const tx = db.transaction(['tafsirs'], 'readwrite');
    const store = tx.objectStore('tafsirs');
    store.put(record);
  } catch {
    // Non-fatal
  }
}

/**
 * Retrieve cached Tafsir record from IndexedDB or LocalStorage
 */
export async function getTafsirOffline(
  tafsirId: number,
  verseKey: string
): Promise<{ text: string; source: string; author: string } | null> {
  const id = `${tafsirId}_${verseKey}`;

  // 1. Fast localStorage check
  try {
    const raw = localStorage.getItem(`thabat_tafsir_tafsir_${id}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.text) {
        return { text: parsed.text, source: parsed.source, author: parsed.author };
      }
    }
  } catch {}

  // 2. IndexedDB check
  const db = await getOfflineDB();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['tafsirs'], 'readonly');
      const store = tx.objectStore('tafsirs');
      const req = store.get(id);
      req.onsuccess = () => {
        if (req.result?.text) {
          resolve({
            text: req.result.text,
            source: req.result.source,
            author: req.result.author,
          });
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
 * Count cached tafsir verses for a specific tafsir ID
 */
export async function countTafsirVersesCached(tafsirId: number): Promise<number> {
  const db = await getOfflineDB();
  if (!db) return 0;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['tafsirs'], 'readonly');
      const store = tx.objectStore('tafsirs');
      const req = store.getAllKeys();
      req.onsuccess = () => {
        if (Array.isArray(req.result)) {
          const prefix = `${tafsirId}_`;
          const count = req.result.filter((k) => String(k).startsWith(prefix)).length;
          resolve(count);
        } else {
          resolve(0);
        }
      };
      req.onerror = () => resolve(0);
    } catch {
      resolve(0);
    }
  });
}

/**
 * Save translation record for offline reading
 */
export async function saveTranslationOffline(
  translationId: number,
  verseKey: string,
  data: { text: string; source: string; author: string }
): Promise<void> {
  const id = `${translationId}_${verseKey}`;
  const record: OfflineTranslationRecord = {
    id,
    translationId,
    verseKey,
    text: data.text,
    source: data.source,
    author: data.author,
    cachedAt: Date.now(),
  };

  try {
    localStorage.setItem(`thabat_trans_trans_${id}`, JSON.stringify(record));
  } catch {}

  const db = await getOfflineDB();
  if (!db) return;

  try {
    const tx = db.transaction(['translations'], 'readwrite');
    const store = tx.objectStore('translations');
    store.put(record);
  } catch {}
}

/**
 * Retrieve cached translation record from IndexedDB or LocalStorage
 */
export async function getTranslationOffline(
  translationId: number,
  verseKey: string
): Promise<{ text: string; source: string; author: string } | null> {
  const id = `${translationId}_${verseKey}`;

  // 1. LocalStorage
  try {
    const raw = localStorage.getItem(`thabat_trans_trans_${id}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.text) {
        return { text: parsed.text, source: parsed.source, author: parsed.author };
      }
    }
  } catch {}

  // 2. IndexedDB
  const db = await getOfflineDB();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['translations'], 'readonly');
      const store = tx.objectStore('translations');
      const req = store.get(id);
      req.onsuccess = () => {
        if (req.result?.text) {
          resolve({
            text: req.result.text,
            source: req.result.source,
            author: req.result.author,
          });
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
 * Count cached translation verses
 */
export async function countTranslationVersesCached(translationId: number): Promise<number> {
  const db = await getOfflineDB();
  if (!db) return 0;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['translations'], 'readonly');
      const store = tx.objectStore('translations');
      const req = store.getAllKeys();
      req.onsuccess = () => {
        if (Array.isArray(req.result)) {
          const prefix = `${translationId}_`;
          const count = req.result.filter((k) => String(k).startsWith(prefix)).length;
          resolve(count);
        } else {
          resolve(0);
        }
      };
      req.onerror = () => resolve(0);
    } catch {
      resolve(0);
    }
  });
}

/**
 * Save Mushaf scanned image blob for a specific page
 */
export async function saveMushafImageOffline(pageNumber: number, blob: Blob): Promise<void> {
  const db = await getOfflineDB();
  if (!db) return;

  try {
    const tx = db.transaction(['mushaf_images'], 'readwrite');
    const store = tx.objectStore('mushaf_images');
    store.put({
      pageNumber,
      blob,
      size: blob.size,
      mimeType: blob.type || 'image/jpeg',
      cachedAt: Date.now(),
    });
  } catch {
    // Non-fatal
  }
}

/**
 * Retrieve Mushaf scanned image blob for a specific page
 */
export async function getMushafImageOffline(pageNumber: number): Promise<Blob | null> {
  const db = await getOfflineDB();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['mushaf_images'], 'readonly');
      const store = tx.objectStore('mushaf_images');
      const req = store.get(pageNumber);
      req.onsuccess = () => {
        if (req.result?.blob instanceof Blob) {
          resolve(req.result.blob);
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
 * Check if a scanned page image exists in offline storage
 */
export async function hasMushafImageOffline(pageNumber: number): Promise<boolean> {
  const db = await getOfflineDB();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['mushaf_images'], 'readonly');
      const store = tx.objectStore('mushaf_images');
      const req = store.getKey(pageNumber);
      req.onsuccess = () => resolve(req.result !== undefined);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Retrieve list of all cached Mushaf scanned image page numbers
 */
export async function getAllCachedImagePageNumbers(): Promise<number[]> {
  const db = await getOfflineDB();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['mushaf_images'], 'readonly');
      const store = tx.objectStore('mushaf_images');
      const req = store.getAllKeys();
      req.onsuccess = () => {
        if (Array.isArray(req.result)) {
          resolve(req.result.map(Number).sort((a, b) => a - b));
        } else {
          resolve([]);
        }
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

/**
 * Save or update an offline download job record
 */
export async function saveDownloadJob(job: DownloadJobRecord): Promise<void> {
  try {
    localStorage.setItem(`thabat_download_job_${job.category}`, JSON.stringify(job));
  } catch {}

  const db = await getOfflineDB();
  if (!db) return;

  try {
    const tx = db.transaction(['download_jobs'], 'readwrite');
    const store = tx.objectStore('download_jobs');
    store.put(job);
  } catch {}
}

/**
 * Retrieve an offline download job record
 */
export async function getDownloadJob(id: string): Promise<DownloadJobRecord | null> {
  try {
    const raw = localStorage.getItem(`thabat_download_job_${id}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {}

  const db = await getOfflineDB();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['download_jobs'], 'readonly');
      const store = tx.objectStore('download_jobs');
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Retrieve all download jobs
 */
export async function getAllDownloadJobs(): Promise<DownloadJobRecord[]> {
  const db = await getOfflineDB();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(['download_jobs'], 'readonly');
      const store = tx.objectStore('download_jobs');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

/**
 * Estimate storage usage using navigator.storage.estimate()
 */
export async function getStorageUsageEstimate(): Promise<{
  usedBytes: number;
  quotaBytes: number;
  percent: number;
}> {
  if (typeof navigator !== 'undefined' && 'storage' in navigator && 'estimate' in navigator.storage) {
    try {
      const est = await navigator.storage.estimate();
      const usedBytes = est.usage || 0;
      const quotaBytes = est.quota || 0;
      const percent = quotaBytes > 0 ? Math.round((usedBytes / quotaBytes) * 100) : 0;
      return { usedBytes, quotaBytes, percent };
    } catch {}
  }

  // Fallback estimate
  let usedBytes = 0;
  try {
    if (typeof localStorage !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('thabat_')) {
          usedBytes += (localStorage.getItem(key) || '').length * 2;
        }
      }
    }
  } catch {}

  return { usedBytes, quotaBytes: 500 * 1024 * 1024, percent: 0 };
}

