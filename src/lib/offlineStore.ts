/**
 * offlineStore.ts
 * Data access layer for Thabat Quran reader and study data.
 * Resolves data in order:
 * 1. Bundled file via fetch('/offline/...')
 * 2. Existing localStorage / memory / IndexedDB caches
 * 3. Network (fallback)
 */

import { OFFLINE_TRANSLATIONS_EN } from '../data/offlineEnglishQuran';
import { getOfflinePageVerses, getOfflineVerseTafsir } from '../data/offlineQuranFallback';

export interface QuranVerse {
  id: number;
  verse_key: string;
  text_uthmani_tajweed: string;
}

export type StoreSource = 'bundled' | 'cache' | 'network';
export type StoreFailureReason = 'offline' | 'not-available' | 'error';

export type StoreResult<T> =
  | { ok: true; data: T; source: StoreSource }
  | { ok: false; reason: StoreFailureReason };

export interface TafsirContent {
  text: string;
  source: string;
  author: string;
  groupFrom?: number;
  groupTo?: number;
}

export interface TranslationContent {
  text: string;
  source: string;
  author: string;
}

// In-memory runtime caches
const MEMORY_PAGE_CACHE = new Map<number, QuranVerse[]>();
const MEMORY_TAFSIR_CACHE = new Map<string, TafsirContent>();
const MEMORY_TRANSLATION_CACHE = new Map<string, TranslationContent>();
const BUNDLED_SURAH_TAFSIR_CACHE = new Map<
  string,
  Record<string, { text: string; groupFrom: number; groupTo: number }>
>();
const BUNDLED_SURAH_TRANSLATION_CACHE = new Map<
  string,
  Record<string, { text: string }>
>();

export const BUNDLED_TAFSIR_INFO: Record<
  number,
  { slug: string; nameAr: string; authorAr: string; source: string }
> = {
  16: {
    slug: 'muyassar',
    nameAr: 'التفسير الميسر',
    authorAr: 'نخبة من العلماء بإشراف مجمع الملك فهد',
    source: 'التفسير الميسر - مجمع الملك فهد لطباعة المصحف الشريف',
  },
  14: {
    slug: 'ibn-kathir',
    nameAr: 'تفسير ابن كثير',
    authorAr: 'الحافظ عماد الدين إسماعيل بن كثير',
    source: 'تفسير القرآن العظيم - الحافظ ابن كثير',
  },
  91: {
    slug: 'saadi',
    nameAr: 'تفسير السعدي',
    authorAr: 'الشيخ عبد الرحمن بن ناصر السعدي',
    source: 'تيسير الكريم الرحمن في تفسير كلام المنان - الشيخ السعدي',
  },
  94: {
    slug: 'baghawi',
    nameAr: 'تفسير البغوي',
    authorAr: 'الإمام أبو محمد الحسين بن مسعود البغوي',
    source: 'معالم التنزيل في تفسير القرآن - الإمام البغوي',
  },
};

export const BUNDLED_TRANSLATION_INFO: Record<
  number,
  { slug: string; name: string; author: string; source: string }
> = {
  20: {
    slug: 'en',
    name: 'English (Saheeh International)',
    author: 'Saheeh International',
    source: 'Saheeh International - Verified English Translation',
  },
  31: {
    slug: 'fr',
    name: 'Français (Hamidullah)',
    author: 'Muhammad Hamidullah',
    source: 'Traduction par le Professeur Muhammad Hamidullah',
  },
  77: {
    slug: 'tr',
    name: 'Türkçe (Diyanet İşleri)',
    author: 'Diyanet İşleri Başkanlığı',
    source: 'Diyanet İşleri Başkanlığı Meali',
  },
  234: {
    slug: 'ur',
    name: 'اردو (فاتح محمد جالندھری)',
    author: 'فتح محمد جالندھری',
    source: 'ترجمہ مولانا فتح محمد جالندھری',
  },
  134: {
    slug: 'id',
    name: 'Bahasa Indonesia (Kemenag)',
    author: 'Kementerian Agama RI / KFGQPC',
    source: 'Terjemahan Resmi Kompleks Percetakan Mushaf Raja Fahd',
  },
  16: {
    slug: 'ar',
    name: 'العربية (المعنى الإجمالي الميسر)',
    author: 'مجمع الملك فهد لطباعة المصحف الشريف',
    source: 'التفسير الميسر - مجمع الملك فهد لطباعة المصحف الشريف',
  },
};

/**
 * Universal bundled JSON loader:
 * Works in browser / Capacitor assets via fetch('/offline/...'),
 * and in Node.js test environments via direct fs read.
 */
export async function loadBundledJson<T>(subPath: string): Promise<T | null> {
  // 1. In Node.js environment (e.g. test runner), read directly from disk
  if (typeof process !== 'undefined' && process.versions?.node && typeof process.cwd === 'function') {
    try {
      const fs = await import('fs');
      const path = await import('path');
      const filePath = path.join(process.cwd(), 'public', 'offline', subPath);
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(raw) as T;
      }
    } catch {
      // Fall through to fetch
    }
  }

  // 2. In browser / Capacitor assets
  try {
    const rawBase = import.meta.env?.BASE_URL || '/';
    const baseUrl = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
    const cleanSubPath = subPath.startsWith('/') ? subPath.slice(1) : subPath;
    const res = await fetch(`${baseUrl}offline/${cleanSubPath}`);
    if (res.ok) {
      return (await res.json()) as T;
    }
  } catch {
    // Relative fetch may fail in Node test runner without base URL
  }

  return null;
}

/**
 * Clean Tafsir text helper
 */
export function cleanTafsirText(raw: string): string {
  if (!raw) return '';
  let text = raw;
  text = text.replace(/<p>\s*<\/p>/gi, '');
  text = text.replace(/<span class="[^"]*">(.*?)<\/span>/gi, '$1');
  return text.trim();
}

/**
 * Check if the browser or webview is currently offline
 */
export function isDeviceOffline(): boolean {
  return typeof navigator !== 'undefined' && !navigator.onLine;
}

/**
 * 1. getPageVerses(page):
 * Resolves (1) bundled -> (2) cache -> (3) network
 */
export async function getPageVerses(page: number): Promise<StoreResult<QuranVerse[]>> {
  if (page < 1 || page > 604) {
    return { ok: false, reason: 'error' };
  }

  // Quick check memory cache
  if (MEMORY_PAGE_CACHE.has(page)) {
    return { ok: true, data: MEMORY_PAGE_CACHE.get(page)!, source: 'bundled' };
  }

  // Step 1: Bundled file (quran/pages/<page>.json)
  try {
    const bundled = await loadBundledJson<{ verses: QuranVerse[] } | QuranVerse[]>(
      `quran/pages/${page}.json`
    );
    if (bundled) {
      const verses = Array.isArray(bundled) ? bundled : bundled.verses;
      if (Array.isArray(verses) && verses.length > 0) {
        MEMORY_PAGE_CACHE.set(page, verses);
        return { ok: true, data: verses, source: 'bundled' };
      }
    }
  } catch (err) {
    console.warn(`[offlineStore] Bundled page ${page} read notice:`, err);
  }

  // Step 2: Existing localStorage / IndexedDB cache
  try {
    if (typeof localStorage !== 'undefined') {
      const cached = localStorage.getItem(`thabat_tajweed_p_${page}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          MEMORY_PAGE_CACHE.set(page, parsed);
          return { ok: true, data: parsed, source: 'cache' };
        }
      }
    }
  } catch {}

  // Fallback to static offline fallback definition if available
  const hardcodedFallback = getOfflinePageVerses(page);
  if (hardcodedFallback && hardcodedFallback.length > 0) {
    MEMORY_PAGE_CACHE.set(page, hardcodedFallback);
    return { ok: true, data: hardcodedFallback, source: 'cache' };
  }

  // Step 3: Network
  try {
    const res = await fetch(
      `https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?page_number=${page}`
    );
    if (res.ok) {
      const data = await res.json();
      if (data?.verses && Array.isArray(data.verses) && data.verses.length > 0) {
        MEMORY_PAGE_CACHE.set(page, data.verses);
        return { ok: true, data: data.verses, source: 'network' };
      }
    }
  } catch (err) {
    console.warn(`[offlineStore] Primary API fetch failed for page ${page}:`, err);
  }

  // Secondary network fallback: AlQuran Cloud
  try {
    const fallbackRes = await fetch(`https://api.alquran.cloud/v1/page/${page}/quran-tajweed`);
    if (fallbackRes.ok) {
      const fbData = await fallbackRes.json();
      if (fbData?.data?.ayahs && Array.isArray(fbData.data.ayahs)) {
        const verses: QuranVerse[] = fbData.data.ayahs.map((ayah: any) => ({
          id: ayah.number,
          verse_key: `${ayah.surah.number}:${ayah.numberInSurah}`,
          text_uthmani_tajweed: ayah.text,
        }));
        if (verses.length > 0) {
          MEMORY_PAGE_CACHE.set(page, verses);
          return { ok: true, data: verses, source: 'network' };
        }
      }
    }
  } catch {}

  // Failed
  return {
    ok: false,
    reason: isDeviceOffline() ? 'offline' : 'error',
  };
}

/**
 * 2. getTafsirForVerse(verseKey, tafsirId):
 * Resolves (1) bundled (all 4 books) -> (2) cache -> (3) network
 */
export async function getTafsirForVerse(
  verseKey: string,
  tafsirId: number = 16
): Promise<StoreResult<TafsirContent>> {
  const cacheKey = `${tafsirId}_${verseKey}`;
  if (MEMORY_TAFSIR_CACHE.has(cacheKey)) {
    return { ok: true, data: MEMORY_TAFSIR_CACHE.get(cacheKey)!, source: 'cache' };
  }

  const [surahStr, ayahStr] = verseKey.split(':');
  const surahNum = parseInt(surahStr, 10);
  const ayahNum = parseInt(ayahStr, 10);

  // Step 1: Check bundled tafsir files (16, 14, 91, 94)
  const tafsirMeta = BUNDLED_TAFSIR_INFO[tafsirId];
  if (tafsirMeta && surahNum >= 1 && surahNum <= 114) {
    try {
      const surahCacheKey = `${tafsirId}_${surahNum}`;
      let ayahsRecord = BUNDLED_SURAH_TAFSIR_CACHE.get(surahCacheKey);
      if (!ayahsRecord) {
        const surahPayload = await loadBundledJson<{
          surah: number;
          ayahs: Record<string, { text: string; groupFrom: number; groupTo: number }>;
        }>(`tafsir/${tafsirMeta.slug}/${surahNum}.json`);
        if (surahPayload?.ayahs) {
          ayahsRecord = surahPayload.ayahs;
          BUNDLED_SURAH_TAFSIR_CACHE.set(surahCacheKey, ayahsRecord);
        }
      }

      if (ayahsRecord && ayahsRecord[String(ayahNum)]) {
        const item = ayahsRecord[String(ayahNum)];
        const tafsirObj: TafsirContent = {
          text: cleanTafsirText(item.text),
          source: tafsirMeta.source,
          author: tafsirMeta.authorAr,
          groupFrom: item.groupFrom,
          groupTo: item.groupTo,
        };
        MEMORY_TAFSIR_CACHE.set(cacheKey, tafsirObj);
        return { ok: true, data: tafsirObj, source: 'bundled' };
      }
    } catch (err) {
      console.warn(`[offlineStore] Failed to read bundled tafsir for ${verseKey}:`, err);
    }
  }

  // Step 2: Cache check (localStorage)
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(`thabat_tafsir_tafsir_${cacheKey}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.text) {
          MEMORY_TAFSIR_CACHE.set(cacheKey, parsed);
          return { ok: true, data: parsed, source: 'cache' };
        }
      }
    }
  } catch {}

  // Check hardcoded fallback for 16
  if (tafsirId === 16) {
    const fallbackText = getOfflineVerseTafsir(verseKey);
    if (fallbackText) {
      const fallbackObj: TafsirContent = {
        text: fallbackText,
        source: 'التفسير الميسر',
        author: 'مجمع الملك فهد',
      };
      MEMORY_TAFSIR_CACHE.set(cacheKey, fallbackObj);
      return { ok: true, data: fallbackObj, source: 'cache' };
    }
  }

  // Step 3: Network fetch (if not bundled)
  if (!tafsirMeta) {
    try {
      const res = await fetch(`https://api.quran.com/api/v4/tafsirs/${tafsirId}/by_ayah/${verseKey}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.tafsir?.text) {
          const clean = cleanTafsirText(data.tafsir.text);
          const result: TafsirContent = {
            text: clean,
            source: data.tafsir.translated_name?.name || 'Quran.com',
            author: data.tafsir.resource_name || 'تفسير القرآن',
          };
          MEMORY_TAFSIR_CACHE.set(cacheKey, result);
          if (typeof localStorage !== 'undefined') {
            try {
              localStorage.setItem(`thabat_tafsir_tafsir_${cacheKey}`, JSON.stringify(result));
            } catch {}
          }
          return { ok: true, data: result, source: 'network' };
        }
      }
    } catch (err) {
      console.warn(`[offlineStore] Tafsir network fetch failed for ${verseKey}:`, err);
    }
  }

  return {
    ok: false,
    reason: isDeviceOffline() ? 'offline' : 'error',
  };
}

/**
 * 3. getTranslationForVerse(verseKey, translationId):
 * Resolves (1) bundled (all 6 translations) -> (2) cache -> (3) network
 */
export async function getTranslationForVerse(
  verseKey: string,
  translationId: number = 20
): Promise<StoreResult<TranslationContent>> {
  const cacheKey = `${translationId}_${verseKey}`;
  if (MEMORY_TRANSLATION_CACHE.has(cacheKey)) {
    return { ok: true, data: MEMORY_TRANSLATION_CACHE.get(cacheKey)!, source: 'cache' };
  }

  const [surahStr, ayahStr] = verseKey.split(':');
  const surahNum = parseInt(surahStr, 10);
  const ayahNum = parseInt(ayahStr, 10);

  // Step 1: Check bundled translation files (20, 31, 77, 234, 134, 16)
  const transMeta = BUNDLED_TRANSLATION_INFO[translationId];
  if (transMeta && surahNum >= 1 && surahNum <= 114) {
    try {
      const surahCacheKey = `${translationId}_${surahNum}`;
      let ayahsRecord = BUNDLED_SURAH_TRANSLATION_CACHE.get(surahCacheKey);
      if (!ayahsRecord) {
        const surahPayload = await loadBundledJson<{
          surah: number;
          ayahs: Record<string, { text: string }>;
        }>(`translation/${transMeta.slug}/${surahNum}.json`);
        if (surahPayload?.ayahs) {
          ayahsRecord = surahPayload.ayahs;
          BUNDLED_SURAH_TRANSLATION_CACHE.set(surahCacheKey, ayahsRecord);
        }
      }

      if (ayahsRecord && ayahsRecord[String(ayahNum)]) {
        const item = ayahsRecord[String(ayahNum)];
        let cleanText = item.text || '';
        cleanText = cleanText.replace(/<sup[^>]*>.*?<\/sup>/gi, '');
        cleanText = cleanText.replace(/<[^>]+>/g, '').trim();

        const result: TranslationContent = {
          text: cleanText,
          source: transMeta.source,
          author: transMeta.author,
        };
        MEMORY_TRANSLATION_CACHE.set(cacheKey, result);
        return { ok: true, data: result, source: 'bundled' };
      }
    } catch (err) {
      console.warn(`[offlineStore] Failed to read bundled translation for ${verseKey}:`, err);
    }
  }

  // Step 2: Built-in English translation cache for ID 20 (Sahih International)
  if (translationId === 20 && OFFLINE_TRANSLATIONS_EN[verseKey]) {
    const result: TranslationContent = {
      text: OFFLINE_TRANSLATIONS_EN[verseKey],
      source: 'The Clear Quran / Sahih International',
      author: 'Dr. Mustafa Khattab & Sahih International',
    };
    MEMORY_TRANSLATION_CACHE.set(cacheKey, result);
    return { ok: true, data: result, source: 'cache' };
  }

  // Step 3: Local storage cache
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(`thabat_trans_trans_${cacheKey}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.text) {
          MEMORY_TRANSLATION_CACHE.set(cacheKey, parsed);
          return { ok: true, data: parsed, source: 'cache' };
        }
      }
    }
  } catch {}

  // Step 4: Network fetch (if not bundled)
  if (!transMeta) {
    try {
      const res = await fetch(
        `https://api.quran.com/api/v4/quran/translations/${translationId}?verse_key=${verseKey}`
      );
      if (res.ok) {
        const data = await res.json();
        const translationItem = data.translations?.[0];
        if (translationItem?.text) {
          let cleanText = translationItem.text;
          cleanText = cleanText.replace(/<sup[^>]*>.*?<\/sup>/gi, '');
          cleanText = cleanText.replace(/<[^>]+>/g, '').trim();

          const result: TranslationContent = {
            text: cleanText,
            source: data.meta?.translation_name || 'Quran.com Translation',
            author: data.meta?.author_name || 'Verified Translation',
          };
          MEMORY_TRANSLATION_CACHE.set(cacheKey, result);
          if (typeof localStorage !== 'undefined') {
            try {
              localStorage.setItem(`thabat_trans_trans_${cacheKey}`, JSON.stringify(result));
            } catch {}
          }
          return { ok: true, data: result, source: 'network' };
        }
      }
    } catch (err) {
      console.warn(`[offlineStore] Translation network fetch failed for ${verseKey}:`, err);
    }
  }

  return {
    ok: false,
    reason: isDeviceOffline() ? 'offline' : 'error',
  };
}

/**
 * Synchronous memory cache lookup for instant zero-lag page reads
 */
export function getSynchronousMemoryPage(pageNumber: number): QuranVerse[] | null {
  return MEMORY_PAGE_CACHE.get(pageNumber) || null;
}

/**
 * Pre-populate memory cache
 */
export function setSynchronousMemoryPage(pageNumber: number, verses: QuranVerse[]): void {
  MEMORY_PAGE_CACHE.set(pageNumber, verses);
}

/**
 * Clear in-memory caches
 */
export function clearOfflineStoreMemoryCache(): void {
  MEMORY_PAGE_CACHE.clear();
  MEMORY_TAFSIR_CACHE.clear();
  MEMORY_TRANSLATION_CACHE.clear();
  BUNDLED_SURAH_TAFSIR_CACHE.clear();
  BUNDLED_SURAH_TRANSLATION_CACHE.clear();
}
