/**
 * Offline Quran search engine
 * Searches the 6,236 verses of the Holy Quran offline using a compact pre-computed search index.
 */

import { normalizeQuranSearchText } from './quranNormalize.mjs';
import { loadBundledJson, getPageVerses } from './offlineStore';
import { SURAHS_META } from '../data/quranMeta';

export { normalizeQuranSearchText };

export type SearchIndexEntry = [string, number, string]; // [verse_key, page, normalizedText]

export interface QuranSearchResultItem {
  verseKey: string;
  page: number;
  surahNumber: number;
  ayahNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  text?: string;
}

export interface SearchQuranOptions {
  limit?: number;
  offset?: number;
}

export interface SearchQuranResponse {
  items: QuranSearchResultItem[];
  total: number;
}

// Cached index in memory once loaded
let searchIndexCache: SearchIndexEntry[] | null = null;
let indexLoadPromise: Promise<SearchIndexEntry[] | null> | null = null;

/**
 * Lazy loads the compact offline search index once
 */
export async function getSearchIndex(): Promise<SearchIndexEntry[]> {
  if (searchIndexCache) return searchIndexCache;
  if (indexLoadPromise) return (await indexLoadPromise) || [];

  indexLoadPromise = (async () => {
    try {
      const data = await loadBundledJson<SearchIndexEntry[]>('search/index.json');
      if (Array.isArray(data) && data.length > 0) {
        searchIndexCache = data;
        return data;
      }
    } catch (err) {
      console.warn('[quranSearch] Failed to load offline search index:', err);
    }
    return [];
  })();

  const res = await indexLoadPromise;
  indexLoadPromise = null;
  return res || [];
}

/**
 * Strip tags from text_uthmani_tajweed keeping diacritics as in source
 */
export function cleanArabicVerseText(rawHtml: string): string {
  if (!rawHtml) return '';
  return rawHtml
    .replace(/<span\s+class=["']?end["']?>[\s\S]*?<\/span>/gi, '')
    .replace(/<tajweed[^>]*>(.*?)<\/tajweed>/gi, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

/**
 * Fetch and format verse text on demand for display
 */
export async function getVerseTextOnDemand(page: number, verseKey: string): Promise<string> {
  try {
    const res = await getPageVerses(page);
    if (res.ok && Array.isArray(res.data)) {
      const v = res.data.find((item) => item.verse_key === verseKey);
      if (v?.text_uthmani_tajweed) {
        return cleanArabicVerseText(v.text_uthmani_tajweed);
      }
    }
  } catch (err) {
    console.warn('[quranSearch] Failed to fetch on-demand verse text:', err);
  }
  return '';
}

/**
 * Normalizes Eastern/Arabic numerals to standard Western numerals
 */
function toWesternDigits(str: string): string {
  return str.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

/**
 * Main Offline Quran Search function
 */
export async function searchQuran(
  query: string,
  options: SearchQuranOptions = {}
): Promise<SearchQuranResponse> {
  const limit = options.limit ?? 30;
  const offset = options.offset ?? 0;
  const trimmed = query.trim();

  if (!trimmed || trimmed.length < 2) {
    return { items: [], total: 0 };
  }

  const index = await getSearchIndex();
  if (!index || index.length === 0) {
    return { items: [], total: 0 };
  }

  // 1. Direct "Surah:Ayah" query pattern (e.g. "2:255" or "٢:٢٥٥")
  const digitQuery = toWesternDigits(trimmed).replace(/\s+/g, '');
  const surahAyahMatch = digitQuery.match(/^(\d{1,3}):(\d{1,3})$/);
  if (surahAyahMatch) {
    const sNum = parseInt(surahAyahMatch[1], 10);
    const aNum = parseInt(surahAyahMatch[2], 10);
    const targetKey = `${sNum}:${aNum}`;
    const matchedEntry = index.find(([vKey]) => vKey === targetKey);
    if (matchedEntry) {
      const [verseKey, page] = matchedEntry;
      const surahMeta = SURAHS_META[sNum - 1];
      const item: QuranSearchResultItem = {
        verseKey,
        page,
        surahNumber: sNum,
        ayahNumber: aNum,
        surahNameAr: surahMeta?.nameAr || `سورة ${sNum}`,
        surahNameEn: surahMeta?.nameEn || `Surah ${sNum}`,
      };
      return { items: [item], total: 1 };
    }
  }

  // 2. Full-text search with normalized keywords
  const normalizedQuery = normalizeQuranSearchText(trimmed);
  if (!normalizedQuery || normalizedQuery.length < 2) {
    return { items: [], total: 0 };
  }

  const queryWords = normalizedQuery.split(/\s+/).filter(Boolean);
  if (queryWords.length === 0) {
    return { items: [], total: 0 };
  }

  const exactPhraseMatches: SearchIndexEntry[] = [];
  const keywordMatches: SearchIndexEntry[] = [];

  for (const entry of index) {
    const normText = entry[2];

    // Every word must be present in the normalized verse text
    let allWordsPresent = true;
    for (const w of queryWords) {
      if (!normText.includes(w)) {
        allWordsPresent = false;
        break;
      }
    }

    if (allWordsPresent) {
      if (normText.includes(normalizedQuery)) {
        exactPhraseMatches.push(entry);
      } else {
        keywordMatches.push(entry);
      }
    }
  }

  // Exact phrase matches rank first, followed by other keyword matches (in Quran page order)
  const allMatches = [...exactPhraseMatches, ...keywordMatches];
  const total = allMatches.length;
  const pagedEntries = allMatches.slice(offset, offset + limit);

  const items: QuranSearchResultItem[] = pagedEntries.map(([verseKey, page]) => {
    const [sStr, aStr] = verseKey.split(':');
    const surahNumber = parseInt(sStr, 10);
    const ayahNumber = parseInt(aStr, 10);
    const surahMeta = SURAHS_META[surahNumber - 1];

    return {
      verseKey,
      page,
      surahNumber,
      ayahNumber,
      surahNameAr: surahMeta?.nameAr || `سورة ${surahNumber}`,
      surahNameEn: surahMeta?.nameEn || `Surah ${surahNumber}`,
    };
  });

  return { items, total };
}
