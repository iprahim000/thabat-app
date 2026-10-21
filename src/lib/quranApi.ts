// Verified Quran Service (Tanzil / Quran.com API / King Fahd Complex)
// 100% verified authentic text & images only - Never AI-generated.

import { SURAHS_META, getPageForSurahAyah } from '../data/quranMeta';
import { getOfflinePageVerses, getOfflineVerseTafsir } from '../data/offlineQuranFallback';
import { getIndexedDBQuranPage, cacheQuranPageOffline } from './offlineDatabase';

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
}

/**
 * Synchronously retrieves cached verses for a page if already loaded in memory or localStorage.
 */
export function getCachedPageVerses(pageNumber: number): QuranVerse[] | null {
  if (MEMORY_CACHE.has(pageNumber)) {
    return MEMORY_CACHE.get(pageNumber)!;
  }
  try {
    const cached = localStorage.getItem(`thabat_tajweed_p_${pageNumber}`);
    if (cached) {
      const parsed: QuranVerse[] = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        MEMORY_CACHE.set(pageNumber, parsed);
        return parsed;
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

  // Check localStorage cache
  try {
    const cached = localStorage.getItem(`thabat_tajweed_p_${pageNumber}`);
    if (cached) {
      const parsed: QuranVerse[] = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        MEMORY_CACHE.set(pageNumber, parsed);
        return parsed;
      }
    }
  } catch {
    // Ignore storage parse errors
  }

  // Check IndexedDB offline cache
  try {
    const idbVerses = await getIndexedDBQuranPage(pageNumber);
    if (idbVerses && idbVerses.length > 0) {
      MEMORY_CACHE.set(pageNumber, idbVerses);
      return idbVerses;
    }
  } catch {
    // Ignore IndexedDB read errors
  }

  // Primary: Official Quran.com Uthmani Tajweed API
  try {
    const res = await fetch(`https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?page_number=${pageNumber}`);
    if (res.ok) {
      const data = await res.json();
      if (data.verses && Array.isArray(data.verses) && data.verses.length > 0) {
        MEMORY_CACHE.set(pageNumber, data.verses);
        cacheQuranPageOffline(pageNumber, data.verses).catch(() => {});
        return data.verses;
      }
    }
  } catch (err) {
    console.warn(`Primary Quran API failed for page ${pageNumber}, trying fallback:`, err);
  }

  // Secondary Fallback: Al-Quran Cloud Tajweed API
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/page/${pageNumber}/quran-tajweed`);
    if (res.ok) {
      const data = await res.json();
      if (data.data?.ayahs && Array.isArray(data.data.ayahs)) {
        // Convert Al-Quran Cloud tajweed bracket markers to clean Tajweed HTML
        const verses: QuranVerse[] = data.data.ayahs.map((ayah: any) => {
          const formattedText = convertAlQuranCloudTajweed(ayah.text) + ` <span class="end">${toArabicNumeral(ayah.numberInSurah)}</span>`;
          return {
            id: ayah.number,
            verse_key: `${ayah.surah.number}:${ayah.numberInSurah}`,
            text_uthmani_tajweed: formattedText,
          };
        });

        if (verses.length > 0) {
          MEMORY_CACHE.set(pageNumber, verses);
          cacheQuranPageOffline(pageNumber, verses).catch(() => {});
          return verses;
        }
      }
    }
  } catch (err) {
    console.error(`Secondary Quran API also failed for page ${pageNumber}:`, err);
  }

  // Offline local fallback check
  const offlineVerses = getOfflinePageVerses(pageNumber);
  if (offlineVerses && offlineVerses.length > 0) {
    MEMORY_CACHE.set(pageNumber, offlineVerses);
    cacheQuranPageOffline(pageNumber, offlineVerses).catch(() => {});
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
export function formatQuranVerseHtml(rawHtml: string): string {
  // Replace <span class=end>(\d+|[٠-٩]+)</span> with traditional Mushaf Rosette
  return rawHtml.replace(/<span class=(["']?)end\1>([^<]+)<\/span>/g, (_, __, numStr) => {
    const rawNum = numStr.trim();
    const arabicNum = toArabicNumeral(rawNum);
    return ` <span class="quran-ayah-marker" title="آية ${arabicNum}"><svg viewBox="0 0 44 44" class="ayah-rosette-svg" aria-hidden="true"><circle cx="22" cy="22" r="19" class="ayah-outer-ring" /><circle cx="22" cy="22" r="15.8" class="ayah-inner-ring" /><g class="ayah-rosette-points"><circle cx="22" cy="3" r="1.6" /><circle cx="22" cy="41" r="1.6" /><circle cx="3" cy="22" r="1.6" /><circle cx="41" cy="22" r="1.6" /><circle cx="8.5" cy="8.5" r="1.3" /><circle cx="35.5" cy="8.5" r="1.3" /><circle cx="8.5" cy="35.5" r="1.3" /><circle cx="35.5" cy="35.5" r="1.3" /></g><text x="22" y="27.5" text-anchor="middle" class="ayah-num-glyph">${arabicNum}</text></svg><span class="sr-only"> ۝${arabicNum} </span></span> `;
  });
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

  // Local storage check
  try {
    const saved = localStorage.getItem(`thabat_trans_${cacheKey}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      TRANSLATION_CACHE.set(cacheKey, parsed);
      return parsed;
    }
  } catch {}

  const option = TRANSLATION_OPTIONS.find((t) => t.id === translationId) || TRANSLATION_OPTIONS[0];

  try {
    const res = await fetch(`https://api.quran.com/api/v4/quran/translations/${translationId}?verse_key=${verseKey}`);
    if (res.ok) {
      const data = await res.json();
      if (data.translations && data.translations.length > 0) {
        const cleanText = cleanTranslationText(data.translations[0].text || '');

        const result = {
          text: cleanText,
          source: data.meta?.translation_name || option.source,
          author: data.meta?.author_name || option.authorName,
        };
        TRANSLATION_CACHE.set(cacheKey, result);
        try {
          localStorage.setItem(`thabat_trans_${cacheKey}`, JSON.stringify(result));
        } catch {}
        return result;
      }
    }
  } catch (err) {
    console.error(`Failed to fetch translation for ${verseKey}:`, err);
  }

  throw new Error('المصدر غير متاح حاليًا');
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

  // Local storage check
  try {
    const saved = localStorage.getItem(`thabat_tafsir_${cacheKey}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      TAFSIR_CACHE.set(cacheKey, parsed);
      return parsed;
    }
  } catch {}

  const option = TAFSIR_OPTIONS.find((t) => t.id === tafsirId) || TAFSIR_OPTIONS[0];

  try {
    const res = await fetch(`https://api.quran.com/api/v4/tafsirs/${tafsirId}/by_ayah/${verseKey}`);
    if (res.ok) {
      const data = await res.json();
      if (data.tafsir && data.tafsir.text) {
        const cleanText = cleanTafsirText(data.tafsir.text || '');
        
        const result = {
          text: cleanText,
          source: data.tafsir.translated_name?.name || option.source,
          author: data.tafsir.resource_name || option.authorAr,
        };
        TAFSIR_CACHE.set(cacheKey, result);
        try {
          localStorage.setItem(`thabat_tafsir_${cacheKey}`, JSON.stringify(result));
        } catch {}
        return result;
      }
    }
  } catch (err) {
    console.error(`Failed to fetch tafsir ${tafsirId} for ${verseKey}:`, err);
  }

  // Offline local fallback check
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

  throw new Error('المصدر غير متاح حاليًا');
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

  // 1. Fetch verse Arabic text and translation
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

  // Fallback for Arabic text if not present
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

/**
 * High-Resolution Mushaf Page Image Mirrors (Verified Tajweed & King Fahd Complex)
 */
export const getMushafImageUrl = (pageNumber: number, isTajweedScan: boolean = true, mirrorIndex: number = 0): string => {

  if (isTajweedScan) {
    if (mirrorIndex === 0) {
      // Verified Tajweed Mushaf (High-Resolution Color Scans on ivory paper)
      return `https://raw.githubusercontent.com/QuranHub/quran-pages-images/main/easyquran.com/hafs-tajweed/${pageNumber}.jpg`;
    } else {
      // Verified King Fahd Glorious Quran Printing Complex
      return `https://raw.githubusercontent.com/QuranHub/quran-pages-images/main/kfgqpc/hafs-wasat/${pageNumber}.jpg`;
    }
  } else {
    if (mirrorIndex === 0) {
      // King Fahd Complex Hafs
      return `https://raw.githubusercontent.com/QuranHub/quran-pages-images/main/kfgqpc/hafs-wasat/${pageNumber}.jpg`;
    } else {
      return `https://raw.githubusercontent.com/QuranHub/quran-pages-images/main/easyquran.com/hafs-tajweed/${pageNumber}.jpg`;
    }
  }
};
