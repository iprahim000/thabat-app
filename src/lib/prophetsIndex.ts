import { loadBundledJson, getPageVerses } from './offlineStore';
import { cleanArabicVerseText, getSearchIndex } from './quranSearch';
import { SURAHS_META, getPageForSurahAyah } from '../data/quranMeta';
import { normalizeQuranSearchText } from './quranNormalize.mjs';

export type VerseMatchStatus = 'auto' | 'needs-review';

export interface ProphetVerseRef {
  key: string;
  page: number;
  status: VerseMatchStatus;
}

export interface ProphetIndexEntry {
  id: string;
  nameAr: string;
  firstPage: number;
  autoCount: number;
  reviewCount: number;
  totalCount: number;
  note?: string;
  verses: ProphetVerseRef[];
}

export interface ProphetsIndexPayload {
  version: string;
  totalProphets: number;
  totalMatchedVerses: number;
  prophets: ProphetIndexEntry[];
}

export type ProphetApprovalsMap = Record<string, Record<string, boolean> | string[]>;

export interface ResolvedProphet {
  id: string;
  nameAr: string;
  nameEn: string;
  firstPage: number;
  shownVerses: ProphetVerseRef[];
  hasUnreviewed: boolean;
  totalMatchedCount: number;
  note?: string;
}

export const PROPHET_NAMES_EN: Record<string, string> = {
  adam: 'Adam (آدم)',
  idris: 'Idris (إدريس)',
  nuh: 'Nuh / Noah (نوح)',
  hud: 'Hud (هود)',
  salih: 'Salih (صالح)',
  ibrahim: 'Ibrahim / Abraham (إبراهيم)',
  lut: 'Lut / Lot (لوط)',
  ismail: 'Ismail / Ishmael (إسماعيل)',
  ishaq: 'Ishaq / Isaac (إسحاق)',
  yaqub: 'Yaqub / Jacob (يعقوب)',
  yusuf: 'Yusuf / Joseph (يوسف)',
  ayyub: 'Ayyub / Job (أيوب)',
  shuayb: 'Shuayb (شعيب)',
  musa: 'Musa / Moses (موسى)',
  harun: 'Harun / Aaron (هارون)',
  dhulkifl: 'Dhul-Kifl (ذو الكفل)',
  dawud: 'Dawud / David (داود)',
  sulayman: 'Sulayman / Solomon (سليمان)',
  ilyas: 'Ilyas / Elijah (إلياس)',
  alyasa: 'Al-Yasa / Elisha (اليسع)',
  yunus: 'Yunus / Jonah (يونس)',
  zakariya: 'Zakariya / Zechariah (زكريا)',
  yahya: 'Yahya / John (يحيى)',
  isa: 'Isa / Jesus (عيسى)',
  muhammad: 'Muhammad ﷺ (محمد)',
};

let cachedIndex: ProphetsIndexPayload | null = null;
let cachedApprovals: ProphetApprovalsMap | null = null;

export function clearProphetsCache(): void {
  cachedIndex = null;
  cachedApprovals = null;
}

export function isVerseApproved(
  prophetId: string,
  verseKey: string,
  approvals: ProphetApprovalsMap | null | undefined
): boolean {
  if (!approvals || typeof approvals !== 'object') return false;
  const entry = approvals[prophetId];
  if (!entry) return false;
  if (Array.isArray(entry)) {
    return entry.includes(verseKey);
  }
  return entry[verseKey] === true;
}

export function resolveProphetVisibility(
  entry: ProphetIndexEntry,
  approvals: ProphetApprovalsMap | null | undefined
): ResolvedProphet {
  const shownVerses: ProphetVerseRef[] = [];
  let hasUnreviewed = false;

  for (const v of entry.verses) {
    if (v.status === 'auto' || isVerseApproved(entry.id, v.key, approvals)) {
      shownVerses.push(v);
    } else {
      hasUnreviewed = true;
    }
  }

  return {
    id: entry.id,
    nameAr: entry.nameAr,
    nameEn: PROPHET_NAMES_EN[entry.id] || entry.nameAr,
    firstPage: entry.firstPage,
    shownVerses,
    hasUnreviewed,
    totalMatchedCount: entry.totalCount,
    note: entry.note,
  };
}

export async function loadProphetsIndex(): Promise<ResolvedProphet[]> {
  if (!cachedIndex) {
    cachedIndex = await loadBundledJson<ProphetsIndexPayload>('prophets/index.json');
  }
  if (!cachedApprovals) {
    cachedApprovals = (await loadBundledJson<ProphetApprovalsMap>('prophets/approvals.json')) || {};
  }

  if (!cachedIndex || !Array.isArray(cachedIndex.prophets)) {
    return [];
  }

  return cachedIndex.prophets
    .filter((p) => Array.isArray(p.verses) && p.verses.length > 0)
    .map((p) => resolveProphetVisibility(p, cachedApprovals));
}

export function filterProphetsByQuery(prophets: ResolvedProphet[], query: string): ResolvedProphet[] {
  const trimmed = query.trim();
  if (!trimmed) return prophets;
  const normQuery = normalizeQuranSearchText(trimmed).toLowerCase();
  const rawLower = trimmed.toLowerCase();

  return prophets.filter((p) => {
    const normAr = normalizeQuranSearchText(p.nameAr);
    return (
      normAr.includes(normQuery) ||
      p.nameAr.includes(trimmed) ||
      p.nameEn.toLowerCase().includes(rawLower) ||
      p.id.includes(rawLower)
    );
  });
}

export interface SurahVerseGroup {
  surahNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  verses: (ProphetVerseRef & { surahNumber: number; ayahNumber: number })[];
}

export function groupProphetVersesBySurah(verses: ProphetVerseRef[]): SurahVerseGroup[] {
  const groups: SurahVerseGroup[] = [];
  let currentGroup: SurahVerseGroup | null = null;

  for (const v of verses) {
    const [sStr, aStr] = v.key.split(':');
    const surahNumber = parseInt(sStr, 10);
    const ayahNumber = parseInt(aStr, 10);
    const meta = SURAHS_META[surahNumber - 1];

    if (!currentGroup || currentGroup.surahNumber !== surahNumber) {
      currentGroup = {
        surahNumber,
        surahNameAr: meta?.nameAr || `سورة ${surahNumber}`,
        surahNameEn: meta?.nameEn || `Surah ${surahNumber}`,
        verses: [],
      };
      groups.push(currentGroup);
    }

    currentGroup.verses.push({
      ...v,
      surahNumber,
      ayahNumber,
    });
  }

  return groups;
}

let versePageMapCache: Map<string, number> | null = null;

/**
 * Resolves the exact Mushaf page number (1-604) for a verseKey from the bundled
 * offline search index, falling back to getPageForSurahAyah if index is unavailable.
 */
export async function getExactPageForVerseKey(verseKey: string): Promise<number> {
  if (!versePageMapCache) {
    const idx = await getSearchIndex();
    if (Array.isArray(idx) && idx.length > 0) {
      const map = new Map<string, number>();
      for (const entry of idx) {
        map.set(entry[0], entry[1]);
      }
      versePageMapCache = map;
    }
  }
  const exact = versePageMapCache?.get(verseKey);
  if (typeof exact === 'number' && exact >= 1 && exact <= 604) {
    return exact;
  }
  const [sStr, aStr] = verseKey.split(':');
  return getPageForSurahAyah(parseInt(sStr, 10) || 1, parseInt(aStr, 10) || 1);
}

/**
 * Resolves exact Arabic verse text for a verseKey from the bundled page JSON
 * without verse-end marker artifacts.
 */
export async function getBundledVerseDisplayText(page: number, verseKey: string): Promise<string> {
  const res = await getPageVerses(page);
  if (!res.ok || !Array.isArray(res.data)) return '';
  const found = res.data.find((v) => v.verse_key === verseKey);
  if (!found?.text_uthmani_tajweed) return '';
  return cleanArabicVerseText(found.text_uthmani_tajweed);
}
