import { GUIDE_CATEGORIES } from './categories';
import { GUIDE_TOPICS } from './topics';
import { GUIDE_FAQS } from './faq';
import { GuideCategory, GuideTopic, GuideFaq } from './types';
import { normalizeArabicText } from '../../lib/guideIdentity';

export * from './types';
export * from './categories';
export * from './topics';
export * from './faq';

export function getGuideCategories(): GuideCategory[] {
  return GUIDE_CATEGORIES;
}

export function getGuideTopics(categoryId?: string): GuideTopic[] {
  if (!categoryId || categoryId === 'all') {
    return GUIDE_TOPICS;
  }
  return GUIDE_TOPICS.filter((t) => t.categoryId === categoryId);
}

export function getGuideFaqs(category?: string): GuideFaq[] {
  if (!category || category === 'all') {
    return GUIDE_FAQS;
  }
  return GUIDE_FAQS.filter((f) => f.category === category);
}

export interface GuideSearchResults {
  topics: GuideTopic[];
  faqs: GuideFaq[];
  query: string;
}

/**
 * Searches across all guide topics and FAQs using Arabic-aware normalization:
 * - Strips tashkeel
 * - Normalizes Alef variants, Taa Marbuta, Alif Maqsura
 * - Matches title, summary, steps, notes, and keywords
 */
export function searchGuide(query: string, lang: 'ar' | 'en' = 'ar'): GuideSearchResults {
  const rawQuery = (query || '').trim();
  if (!rawQuery) {
    return { topics: [], faqs: [], query: '' };
  }

  const normalizedQuery = normalizeArabicText(rawQuery);
  const words = normalizedQuery.split(/\s+/).filter(Boolean);

  const matchedTopics = GUIDE_TOPICS.filter((topic) => {
    const isAr = lang === 'ar';
    const title = normalizeArabicText(isAr ? topic.titleAr : topic.titleEn);
    const summary = normalizeArabicText(isAr ? topic.summaryAr : topic.summaryEn);
    const steps = (isAr ? topic.stepsAr || [] : topic.stepsEn || [])
      .map((s) => normalizeArabicText(s))
      .join(' ');
    const notes = (isAr ? topic.notesAr || [] : topic.notesEn || [])
      .map((n) => normalizeArabicText(n))
      .join(' ');
    const keywords = (topic.keywords || []).map((k) => normalizeArabicText(k)).join(' ');

    const fullSearchHaystack = `${title} ${summary} ${steps} ${notes} ${keywords}`;

    return words.every((w) => fullSearchHaystack.includes(w));
  });

  const matchedFaqs = GUIDE_FAQS.filter((faq) => {
    const isAr = lang === 'ar';
    const question = normalizeArabicText(isAr ? faq.questionAr : faq.questionEn);
    const answer = normalizeArabicText(isAr ? faq.answerAr : faq.answerEn);
    const keywords = (faq.keywords || []).map((k) => normalizeArabicText(k)).join(' ');

    const fullSearchHaystack = `${question} ${answer} ${keywords}`;

    return words.every((w) => fullSearchHaystack.includes(w));
  });

  return {
    topics: matchedTopics,
    faqs: matchedFaqs,
    query: rawQuery,
  };
}
