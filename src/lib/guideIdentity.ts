import { Language } from '../types';

export const GUIDE_NAME_AR = 'الدليل';
export const GUIDE_NAME_EN = 'Guide';

export const GUIDE_TAGLINE_AR = 'دليلك الشامل لجميع مزايا وأحكام تطبيق ثبات دون إنترنت';
export const GUIDE_TAGLINE_EN = 'Your complete offline guide to all Thabat features';

/**
 * Returns the localized guide name.
 */
export function getGuideName(lang: Language): string {
  return lang === 'ar' ? GUIDE_NAME_AR : GUIDE_NAME_EN;
}

/**
 * Returns the localized guide tagline.
 */
export function getGuideTagline(lang: Language): string {
  return lang === 'ar' ? GUIDE_TAGLINE_AR : GUIDE_TAGLINE_EN;
}

/**
 * Arabic-aware text normalization helper for search and indexing:
 * - Strips diacritics / tashkeel (fatha, damma, kasra, sukun, shadda, tanween)
 * - Normalizes Alef variants (أ, إ, آ, ٱ -> ا)
 * - Normalizes Taa Marbuta (ة -> ه)
 * - Normalizes Alif Maqsura (ى -> ي)
 * - Lowercases and trims whitespace
 */
export function normalizeArabicText(text: string): string {
  if (!text) return '';
  return text
    // Remove Arabic diacritics / tashkeel
    .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '')
    // Normalize Alefs
    .replace(/[أإآٱ]/g, 'ا')
    // Normalize Taa Marbuta
    .replace(/ة/g, 'ه')
    // Normalize Alif Maqsura
    .replace(/ى/g, 'ي')
    // Clean and normalize spacing
    .toLowerCase()
    .trim();
}
