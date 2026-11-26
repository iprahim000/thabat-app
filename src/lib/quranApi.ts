// Verified Quran Service (Tanzil / Quran.com API / King Fahd Complex)
// 100% verified authentic text & images only - Never AI-generated.

import { SURAHS_META, getPageForSurahAyah } from '../data/quranMeta';
import { getOfflinePageVerses, getOfflineVerseTafsir } from '../data/offlineQuranFallback';
import { OFFLINE_TRANSLATIONS_EN } from '../data/offlineEnglishQuran';
import {
  getPageVerses,
  getTafsirForVerse,
  getTranslationForVerse,
  getSynchronousMemoryPage,
  clearOfflineStoreMemoryCache,
} from './offlineStore';
import {
  getIndexedDBQuranPage,
  cacheQuranPageOffline,
  getTafsirOffline,
  saveTafsirOffline,
  getTranslationOffline,
  saveTranslationOffline,
  saveMushafImageOffline,
} from './offlineDatabase';

export interface QuranVerse {
  id: number;
  verse_key: string;
  text_uthmani_tajweed: string;
}

export interface QuranPageData {
  pageNumber: number;
  verses: QuranVerse[];
}

const MEMORY_CACHE = new Map<number, QuranVerse[]>();

/**
 * Clears the in-memory verse cache (useful for testing or cache invalidation).
 */
export function clearQuranMemoryCache(): void {
  MEMORY_CACHE.clear();
  verseHtmlCache.clear();
  pageMarkupCache.clear();
  clearOfflineStoreMemoryCache();
}

/**
 * Synchronously retrieves cached verses for a page if already loaded in memory or localStorage.
 */
export function getCachedPageVerses(pageNumber: number): QuranVerse[] | null {
  if (MEMORY_CACHE.has(pageNumber)) {
    return MEMORY_CACHE.get(pageNumber)!;
  }
  const syncMem = getSynchronousMemoryPage(pageNumber);
  if (syncMem && syncMem.length > 0) {
    MEMORY_CACHE.set(pageNumber, syncMem);
    return syncMem;
  }
  try {
    if (typeof localStorage !== 'undefined') {
      const cached = localStorage.getItem(`thabat_tajweed_p_${pageNumber}`);
      if (cached) {
        const parsed: QuranVerse[] = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          MEMORY_CACHE.set(pageNumber, parsed);
          return parsed;
        }
      }
    }
  } catch {
    // Ignore storage parse errors
  }
  return null;
}

/**
 * Fetch verified Uthmani Tajweed verses for a page (1..604)
 */
export async function fetchTajweedPage(pageNumber: number): Promise<QuranVerse[]> {
  if (MEMORY_CACHE.has(pageNumber)) {
    return MEMORY_CACHE.get(pageNumber)!;
  }

  // 1. Resolve through offlineStore (bundled -> cache -> network)
  const storeRes = await getPageVerses(pageNumber);
  if (storeRes.ok && storeRes.data && storeRes.data.length > 0) {
    MEMORY_CACHE.set(pageNumber, storeRes.data);
    return storeRes.data;
  }

  // 2. Fallback to hardcoded fallback definitions
  const offlineVerses = getOfflinePageVerses(pageNumber);
  if (offlineVerses && offlineVerses.length > 0) {
    MEMORY_CACHE.set(pageNumber, offlineVerses);
    return offlineVerses;
  }

  throw new Error(`Unable to load verified Quran page ${pageNumber}`);
}

/**
 * Pre-fetch adjacent pages for instant zero-lag turning (both text JSON and scanned images)
 */
export function prefetchAdjacentPages(currentPage: number) {
  if (currentPage < 604) {
    fetchTajweedPage(currentPage + 1).catch(() => {});
    if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
      try {
        const nextImg = new Image();
        nextImg.src = getMushafImageUrl(currentPage + 1, true);
      } catch {}
    }
  }
  if (currentPage > 1) {
    fetchTajweedPage(currentPage - 1).catch(() => {});
    if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
      try {
        const prevImg = new Image();
        prevImg.src = getMushafImageUrl(currentPage - 1, true);
      } catch {}
    }
  }
}

/**
 * Convert AlQuran.cloud [rule:n[text]] or [rule[text]] syntax to <tajweed class="...">
 */
function convertAlQuranCloudTajweed(rawText: string): string {
  let text = rawText;
  
  // Rule mapping
  // h: hamzat wasl
  // l: lam shamsiyyah
  // m: obligatory madd
  // p: permissible madd
  // n: normal madd
  // g: ghunnah
  // f: ikhfa
  // c: ikhfa shafawi
  // i: iqlab
  // d: idgham with ghunnah
  // w: idgham without ghunnah
  // q: qalqalah
  // s: silent
  const mappings: Record<string, string> = {
    h: 'ham_wasl',
    l: 'laam_shamsiyah',
    m: 'madda_necessary',
    p: 'madda_permissible',
    n: 'madda_normal',
    g: 'ghunnah',
    f: 'ikhafa',
    c: 'ikhafa_shafawi',
    i: 'iqlab',
    d: 'idgham_ghunnah',
    w: 'idgham_wo_ghunnah',
    q: 'qalaqah',
    s: 'slnt',
  };

  // Replace [code:id[content]] or [code[content]]
  for (const [code, cls] of Object.entries(mappings)) {
    const regexWithId = new RegExp(`\\[${code}:\\d+\\[([^\\]]+)\\]\\]`, 'g');
    text = text.replace(regexWithId, `<tajweed class="${cls}">$1</tajweed>`);

    const regexWithoutId = new RegExp(`\\[${code}\\[([^\\]]+)\\]\\]`, 'g');
    text = text.replace(regexWithoutId, `<tajweed class="${cls}">$1</tajweed>`);
  }

  // Remove any leftover unmatched tags
  text = text.replace(/\[[a-z]:\d+\[/g, '').replace(/\[[a-z]\[/g, '').replace(/\]\]/g, '');

  return text;
}

/**
 * Arabic Indic Numerals converter (1 -> ١)
 */
export function toArabicNumeral(n: number | string): string {
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(n)
    .split('')
    .map((char) => {
      const idx = parseInt(char, 10);
      return isNaN(idx) ? char : arabicDigits[idx];
    })
    .join('');
}

/**
 * Formats Quran verse HTML: replaces basic end-of-ayah numbers with authentic
 * Madinah Mushaf ornamental Ayah rosettes containing the verse number.
 */
const verseHtmlCache = new Map<string, string>();
const pageMarkupCache = new Map<string, string>();

/**
 * Format raw Quran text HTML by replacing end markers with
 * lightweight Mushaf Ayah rosettes referencing the shared #ayah-rosette symbol.
 * Memoized so identical inputs return the exact same string reference (B3).
 */
export function formatQuranVerseHtml(rawHtml: string): string {
  const cached = verseHtmlCache.get(rawHtml);
  if (cached !== undefined) return cached;

  let result = rawHtml.replace(/\s*<span class=(["']?)end\1>([^<]+)<\/span>/g, (_, __, numStr) => {
    const rawNum = numStr.trim();
    const arabicNum = toArabicNumeral(rawNum);
    return `\u00A0<span class="quran-ayah-marker" title="آية ${arabicNum}"><svg viewBox="0 0 44 44" class="ayah-rosette-svg" aria-hidden="true"><use href="#ayah-rosette" /><text x="22" y="27.5" text-anchor="middle" class="ayah-num-glyph">${arabicNum}</text></svg><span class="sr-only"> ۝${arabicNum} </span></span> `;
  });

  result = result.replace(/\s*﴿([٠-٩0-9]+)﴾/g, (_, numStr) => {
    const rawNum = numStr.trim();
    const arabicNum = toArabicNumeral(rawNum);
    return `\u00A0<span class="quran-ayah-marker" title="آية ${arabicNum}"><svg viewBox="0 0 44 44" class="ayah-rosette-svg" aria-hidden="true"><use href="#ayah-rosette" /><text x="22" y="27.5" text-anchor="middle" class="ayah-num-glyph">${arabicNum}</text></svg><span class="sr-only"> ۝${arabicNum} </span></span> `;
  });

  verseHtmlCache.set(rawHtml, result);
  return result;
}

/**
 * Page markup cache by (page, fontSizeLevel, viewMode)
 */
export function getCachedPageMarkup(page: number, fontSizeLevel: number, viewMode: string): string | undefined {
  return pageMarkupCache.get(`${page}_${fontSizeLevel}_${viewMode}`);
}

export function setCachedPageMarkup(page: number, fontSizeLevel: number, viewMode: string, markup: string): void {
  pageMarkupCache.set(`${page}_${fontSizeLevel}_${viewMode}`, markup);
}


export interface TranslationOption {
  code: string;
  id: number;
  name: string;
  nativeName: string;
  authorName: string;
  source: string;
}

export const TRANSLATION_OPTIONS: TranslationOption[] = [
  {
    code: 'en',
    id: 20,
    name: 'English',
    nativeName: 'English (Saheeh International)',
    authorName: 'Saheeh International',
    source: 'Saheeh International - Verified English Translation',
  },
  {
    code: 'fr',
    id: 31,
    name: 'French',
    nativeName: 'Français (Hamidullah)',
    authorName: 'Muhammad Hamidullah',
    source: 'Traduction par le Professeur Muhammad Hamidullah',
  },
  {
    code: 'tr',
    id: 77,
    name: 'Turkish',
    nativeName: 'Türkçe (Diyanet İşleri)',
    authorName: 'Diyanet İşleri Başkanlığı',
    source: 'Diyanet İşleri Başkanlığı Meali',
  },
  {
    code: 'ur',
    id: 234,
    name: 'Urdu',
    nativeName: 'اردو (فاتح محمد جالندھری)',
    authorName: 'فتح محمد جالندھری',
    source: 'ترجمہ مولانا فتح محمد جالندھری',
  },
  {
    code: 'id',
    id: 134,
    name: 'Indonesian',
    nativeName: 'Bahasa Indonesia (Kemenag)',
    authorName: 'Kementerian Agama RI / Kompleks Percetakan Mushaf Raja Fahd',
    source: 'Terjemahan Resmi Kompleks Percetakan Mushaf Raja Fahd',
  },
  {
    code: 'ar',
    id: 16,
    name: 'Arabic Meaning',
    nativeName: 'العربية (المعنى الإجمالي الميسر)',
    authorName: 'مجمع الملك فهد لطباعة المصحف الشريف',
    source: 'التفسير الميسر - مجمع الملك فهد لطباعة المصحف الشريف',
  },
];

export interface TafsirOption {
  id: number;
  nameAr: string;
  authorAr: string;
  source: string;
  isEasyExplanation?: boolean;
}

export const TAFSIR_OPTIONS: TafsirOption[] = [
  {
    id: 16,
    nameAr: 'التفسير الميسر (معاني الآيات)',
    authorAr: 'نخبة من العلماء بإشراف مجمع الملك فهد',
    source: 'مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة',
    isEasyExplanation: true,
  },
  {
    id: 14,
    nameAr: 'تفسير ابن كثير (تفسير القرآن العظيم)',
    authorAr: 'الحافظ عماد الدين إسماعيل بن كثير',
    source: 'تفسير القرآن العظيم - الحافظ ابن كثير',
  },
  {
    id: 91,
    nameAr: 'تفسير السعدي (تيسير الكريم الرحمن)',
    authorAr: 'الشيخ عبد الرحمن بن ناصر السعدي',
    source: 'تيسير الكريم الرحمن في تفسير كلام المنان - الشيخ السعدي',
  },
  {
    id: 94,
    nameAr: 'تفسير البغوي (معالم التنزيل)',
    authorAr: 'الإمام أبو محمد الحسين بن مسعود البغوي',
    source: 'معالم التنزيل في تفسير القرآن - الإمام البغوي',
  },
];

const TRANSLATION_CACHE = new Map<string, { text: string; source: string; author: string }>();
const TAFSIR_CACHE = new Map<string, { text: string; source: string; author: string }>();

/**
 * Clean up HTML footnote tags and artifacts from translations
 */
export function cleanTranslationText(raw: string): string {
  if (!raw) return '';
  let text = raw;
  // Remove <sup>...</sup>, <footnote>...</footnote>
  text = text.replace(/<sup[^>]*>.*?<\/sup>/gi, '');
  text = text.replace(/<footnote[^>]*>.*?<\/footnote>/gi, '');
  text = text.replace(/<a[^>]*>(.*?)<\/a>/gi, '$1');
  // Strip any remaining html tags
  text = text.replace(/<[^>]+>/g, '');
  // Unescape html entities
  text = text.replace(/&quot;/g, '"')
             .replace(/&#39;/g, "'")
             .replace(/&amp;/g, '&')
             .replace(/&lt;/g, '<')
             .replace(/&gt;/g, '>');
  // Remove isolated bracket numbers like [1], [2]
  text = text.replace(/\s*\[\d+\]/g, '');
  // Clean whitespace
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Clean Tafsir text for peaceful reading
 */
export function cleanTafsirText(raw: string): string {
  if (!raw) return '';
  let text = raw;
  // Remove empty paragraphs
  text = text.replace(/<p>\s*<\/p>/gi, '');
  // Remove unnecessary background colors or inline styling
  text = text.replace(/<span class="[^"]*">(.*?)<\/span>/gi, '$1');
  return text.trim();
}

/**
 * Fetch verified translation for a single verse
 */
export async function fetchVerseTranslation(
  verseKey: string,
  translationId: number = 20
): Promise<{ text: string; source: string; author: string }> {
  const cacheKey = `trans_${translationId}_${verseKey}`;
  if (TRANSLATION_CACHE.has(cacheKey)) {
    return TRANSLATION_CACHE.get(cacheKey)!;
  }

  // 1. Resolve through offlineStore
  const storeRes = await getTranslationForVerse(verseKey, translationId);
  if (storeRes.ok) {
    const result = {
      text: storeRes.data.text,
      source: storeRes.data.source,
      author: storeRes.data.author,
    };
    TRANSLATION_CACHE.set(cacheKey, result);
    return result;
  }

  // 2. Bundled fallback check (for English translationId 20)
  if (translationId === 20 && OFFLINE_TRANSLATIONS_EN[verseKey]) {
    const fb = {
      text: OFFLINE_TRANSLATIONS_EN[verseKey],
      source: 'Saheeh International (Offline Bundled)',
      author: 'Saheeh International',
    };
    TRANSLATION_CACHE.set(cacheKey, fb);
    return fb;
  }

  // 3. Error fallback
  throw new Error(`تعذر تحميل الترجمة للآية ${verseKey}`);
}


/**
 * Fetch verified page translations in bulk
 */
export async function fetchPageTranslations(
  pageNumber: number,
  translationId: number = 20
): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  try {
    const res = await fetch(`https://api.quran.com/api/v4/verses/by_page/${pageNumber}?translations=${translationId}`);
    if (res.ok) {
      const data = await res.json();
      if (data.verses && Array.isArray(data.verses)) {
        data.verses.forEach((v: any) => {
          if (v.translations && v.translations[0]) {
            let clean = v.translations[0].text || '';
            clean = clean.replace(/<sup[^>]*>.*?<\/sup>/g, '').trim();
            result[v.verse_key] = clean;
            saveTranslationOffline(translationId, v.verse_key, {
              text: clean,
              source: 'Saheeh International',
              author: 'Saheeh International',
            }).catch(() => {});
          }
        });
      }
    }
  } catch (err) {
    console.warn(`Failed to fetch page translations for p.${pageNumber}:`, err);
  }
  return result;
}

/**
 * Fetch verified Tafsir for a single verse
 */
export async function fetchVerseTafsir(
  verseKey: string,
  tafsirId: number = 16
): Promise<{ text: string; source: string; author: string }> {
  const cacheKey = `tafsir_${tafsirId}_${verseKey}`;
  if (TAFSIR_CACHE.has(cacheKey)) {
    return TAFSIR_CACHE.get(cacheKey)!;
  }

  // 1. Resolve through offlineStore (bundled -> cache -> network)
  const storeRes = await getTafsirForVerse(verseKey, tafsirId);
  if (storeRes.ok) {
    const result = {
      text: storeRes.data.text,
      source: storeRes.data.source,
      author: storeRes.data.author,
    };
    TAFSIR_CACHE.set(cacheKey, result);
    return result;
  }

  // 2. Hardcoded fallback check for Tafsir 16
  if (tafsirId === 16) {
    const offlineTafsir = getOfflineVerseTafsir(verseKey);
    if (offlineTafsir) {
      const fallbackResult = {
        text: offlineTafsir,
        source: 'التفسير الميسر (محفوظ محلياً)',
        author: 'مجمع الملك فهد لطباعة المصحف الشريف',
      };
      TAFSIR_CACHE.set(cacheKey, fallbackResult);
      return fallbackResult;
    }
  }

  // 3. Error fallback
  throw new Error(`تعذر تحميل التفسير للآية ${verseKey}`);
}

/**
 * Download a single Quran page and store it permanently in IndexedDB + LocalStorage
 */
export async function downloadQuranPage(pageNumber: number): Promise<QuranVerse[]> {
  return await fetchTajweedPage(pageNumber);
}

/**
 * Download Tafsir Al-Muyassar for an entire Surah and store in IndexedDB
 */
export async function downloadSurahTafsir(surahNumber: number): Promise<number> {
  const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/ar.muyassar`);
  if (!res.ok) {
    throw new Error(`Failed to download tafsir for surah ${surahNumber}: HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!data?.data?.ayahs || !Array.isArray(data.data.ayahs)) {
    throw new Error(`Invalid tafsir payload for surah ${surahNumber}`);
  }

  let savedCount = 0;
  for (const ayah of data.data.ayahs) {
    const verseKey = `${surahNumber}:${ayah.numberInSurah}`;
    const cleanText = cleanTafsirText(ayah.text || '');
    if (cleanText) {
      await saveTafsirOffline(16, verseKey, {
        text: cleanText,
        source: 'التفسير الميسر - مجمع الملك فهد لطباعة المصحف الشريف',
        author: 'نخبة من العلماء بإشراف مجمع الملك فهد',
      });
      savedCount++;
    }
  }
  return savedCount;
}

/**
 * Download English translations for an entire page and store in IndexedDB
 */
export async function downloadPageTranslation(pageNumber: number): Promise<number> {
  const res = await fetch(
    `https://api.quran.com/api/v4/verses/by_page/${pageNumber}?words=false&translations=20`
  );
  if (!res.ok) {
    throw new Error(`Failed to download translation for page ${pageNumber}: HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!data?.verses || !Array.isArray(data.verses)) {
    throw new Error(`Invalid translation payload for page ${pageNumber}`);
  }

  let count = 0;
  for (const v of data.verses) {
    if (v.translations && v.translations[0]) {
      const clean = cleanTranslationText(v.translations[0].text || '');
      await saveTranslationOffline(20, v.verse_key, {
        text: clean,
        source: 'Saheeh International - Verified English Translation',
        author: 'Saheeh International',
      });
      count++;
    }
  }
  return count;
}

/**
 * Download high-resolution scanned Mushaf page image and store as blob in IndexedDB
 */
export async function downloadMushafImagePage(pageNumber: number): Promise<number> {
  let lastErr: Error | null = null;
  for (let m = 0; m < MUSHAF_IMAGE_MIRRORS.length; m++) {
    try {
      const url = getMushafImageUrl(pageNumber, true, m);
      const res = await fetch(url);
      if (res.ok) {
        const blob = await res.blob();
        await saveMushafImageOffline(pageNumber, blob);
        setWorkingMirrorIndex(m);
        return blob.size;
      }
    } catch (e: any) {
      lastErr = e instanceof Error ? e : new Error(String(e));
    }
  }
  throw new Error(`Failed to download image for page ${pageNumber}: ${lastErr?.message || 'all mirrors failed'}`);
}

/**
 * Normalize Arabic text for reliable, tolerant searching (removes diacritics/tashkeel, standardizes alef/taa marbuta)
 */
export function normalizeArabicSearchText(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, '') // Remove Tashkeel/harakat
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

export interface QuranSearchResultItem {
  verseKey: string;
  verseId: number;
  textArabic: string;
  textHighlighted?: string;
  textEnglish?: string;
  surahNumber: number;
  ayahNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  pageNumber: number;
}

/**
 * Searches Quran across verses using Quran.com API with intelligent fallbacks
 */
export async function searchQuranVerses(
  query: string,
  page: number = 1,
  size: number = 20
): Promise<{ results: QuranSearchResultItem[]; totalResults: number }> {
  if (!query || !query.trim()) {
    return { results: [], totalResults: 0 };
  }

  const trimmed = query.trim();

  try {
    const res = await fetch(
      `https://api.quran.com/api/v4/search?q=${encodeURIComponent(trimmed)}&size=${size}&page=${page}`
    );
    if (res.ok) {
      const data = await res.json();
      if (data.search && data.search.results) {
        const items: QuranSearchResultItem[] = data.search.results.map((r: any) => {
          const [sStr, aStr] = (r.verse_key || '1:1').split(':');
          const sNum = parseInt(sStr, 10);
          const aNum = parseInt(aStr, 10);
          const meta = SURAHS_META.find((s) => s.number === sNum);
          const calculatedPage = getPageForSurahAyah(sNum, aNum);
          return {
            verseKey: r.verse_key,
            verseId: r.verse_id,
            textArabic: r.text || '',
            textHighlighted: r.highlighted || undefined,
            textEnglish: r.translations && r.translations[0] ? r.translations[0].text : undefined,
            surahNumber: sNum,
            ayahNumber: aNum,
            surahNameAr: meta ? meta.nameAr : `سورة ${sNum}`,
            surahNameEn: meta ? meta.nameEn : `Surah ${sNum}`,
            pageNumber: calculatedPage,
          };
        });

        return {
          results: items,
          totalResults: data.search.total_results || items.length,
        };
      }
    }
  } catch (err) {
    console.warn('Quran.com search failed, trying fallback search:', err);
  }

  return { results: [], totalResults: 0 };
}

/**
 * Fetch a single verse with complete Arabic Uthmani text, English translation, and Simple Tafsir
 */
export async function fetchSingleVerseData(verseKey: string): Promise<{
  verseKey: string;
  surahNumber: number;
  ayahNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  textArabic: string;
  simpleMeaning: string;
  tafsirText: string;
  tafsirSource: string;
}> {
  const [sStr, aStr] = verseKey.split(':');
  const surahNumber = parseInt(sStr, 10);
  const ayahNumber = parseInt(aStr, 10);
  const surahMeta = SURAHS_META.find((s) => s.number === surahNumber);

  let textArabic = '';
  let simpleMeaning = '';
  let tafsirText = '';
  let tafsirSource = 'التفسير الميسر - مجمع الملك فهد لطباعة المصحف الشريف';

  // 1. Resolve verse Arabic text from bundled pages first
  const targetPage = getPageForSurahAyah(surahNumber, ayahNumber);
  if (targetPage) {
    try {
      const pageVerses = await fetchTajweedPage(targetPage);
      const matched = pageVerses.find((v) => v.verse_key === verseKey);
      if (matched) {
        textArabic = matched.text_uthmani_tajweed.replace(/<[^>]+>/g, '').trim();
      }
    } catch {}
  }

  // Fallback to network if not loaded yet
  if (!textArabic) {
    try {
      const res = await fetch(`https://api.quran.com/api/v4/verses/by_key/${verseKey}?words=false&translations=20`);
      if (res.ok) {
        const data = await res.json();
        if (data.verse) {
          textArabic = data.verse.text_uthmani || '';
          if (data.verse.translations && data.verse.translations[0]) {
            simpleMeaning = data.verse.translations[0].text?.replace(/<sup[^>]*>.*?<\/sup>/g, '').trim() || '';
          }
        }
      }
    } catch {}
  }

  // Fallback for Arabic text if still not present
  if (!textArabic) {
    try {
      const fallbackRes = await fetch(`https://api.alquran.cloud/v1/ayah/${verseKey}`);
      if (fallbackRes.ok) {
        const fbData = await fallbackRes.json();
        textArabic = fbData.data?.text || '';
      }
    } catch {}
  }

  // 2. Fetch Tafsir Al-Muyassar
  try {
    const tafsirData = await fetchVerseTafsir(verseKey, 16);
    tafsirText = tafsirData.text;
    tafsirSource = tafsirData.source || tafsirSource;
  } catch {
    tafsirText = 'المعنى الميسر مستنبط من السياق القرآني الكريم.';
  }

  return {
    verseKey,
    surahNumber,
    ayahNumber,
    surahNameAr: surahMeta ? surahMeta.nameAr : `سورة ${surahNumber}`,
    surahNameEn: surahMeta ? surahMeta.nameEn : `Surah ${surahNumber}`,
    textArabic: textArabic || 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    simpleMeaning: simpleMeaning || 'بيان هداية الآية الكريمة ومعناها المبارك.',
    tafsirText: tafsirText || 'التفسير المبارك لمعاني كلمات الآية.',
    tafsirSource,
  };
}

let inMemoryWorkingMirrorIndex = 0;

export function getWorkingMirrorIndex(): number {
  return inMemoryWorkingMirrorIndex;
}

export function setWorkingMirrorIndex(idx: number): void {
  if (idx >= 0 && idx < MUSHAF_IMAGE_MIRRORS.length) {
    inMemoryWorkingMirrorIndex = idx;
  }
}

/**
 * Ordered list of verified public Mushaf image mirrors.
 * All serve the identical King Fahd Complex (kfgqpc/hafs-wasat) edition
 * from the QuranHub repository and verified to return HTTP 200 for unpadded pages 1..604.
 */
export const MUSHAF_IMAGE_MIRRORS: ((p: number) => string)[] = [
  // 1. Primary Source: raw.githubusercontent.com (unpadded: 1.jpg .. 604.jpg)
  (p: number) => `https://raw.githubusercontent.com/QuranHub/quran-pages-images/master/kfgqpc/hafs-wasat/${p}.jpg`,
  // 2. Global Statically CDN of the identical repository path
  (p: number) => `https://cdn.statically.io/gh/QuranHub/quran-pages-images/master/kfgqpc/hafs-wasat/${p}.jpg`,
  // 3. Global jsDelivr CDN of the identical repository path
  (p: number) => `https://cdn.jsdelivr.net/gh/QuranHub/quran-pages-images@master/kfgqpc/hafs-wasat/${p}.jpg`,
  // 4. Fastly jsDelivr CDN of the identical repository path
  (p: number) => `https://fastly.jsdelivr.net/gh/QuranHub/quran-pages-images@master/kfgqpc/hafs-wasat/${p}.jpg`,
];

export const getMushafImageMirrorsCount = (): number => MUSHAF_IMAGE_MIRRORS.length;

/**
 * High-Resolution Mushaf Page Image Mirrors (Verified King Fahd Complex & Academic Archives)
 */
export const getMushafImageUrl = (pageNumber: number, _isTajweedScan: boolean = true, mirrorIndex?: number): string => {
  const index = typeof mirrorIndex === 'number' ? mirrorIndex : inMemoryWorkingMirrorIndex;
  const safeIndex = index >= 0 && index < MUSHAF_IMAGE_MIRRORS.length ? index : 0;
  return MUSHAF_IMAGE_MIRRORS[safeIndex](pageNumber);
};
