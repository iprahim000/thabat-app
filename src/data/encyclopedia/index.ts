export * from './types';
export * from './sections';
export * from './items';

import { ENCYCLOPEDIA_ITEMS } from './items';
import { ENCYCLOPEDIA_SECTIONS, EncSection } from './sections';
import { EncItem } from './types';

export function getSectionById(sectionId: string): EncSection | undefined {
  return ENCYCLOPEDIA_SECTIONS.find((s) => s.id === sectionId);
}

export function getItemsBySection(sectionId: string): EncItem[] {
  return ENCYCLOPEDIA_ITEMS.filter((item) => item.sectionId === sectionId);
}

export function getItemsByGroup(group: 'adhkar' | 'duas' | 'hadith'): EncItem[] {
  const sectionIds = new Set(
    ENCYCLOPEDIA_SECTIONS.filter((s) => s.group === group).map((s) => s.id)
  );
  return ENCYCLOPEDIA_ITEMS.filter((item) => sectionIds.has(item.sectionId));
}

export function searchEncyclopedia(
  query: string,
  group?: 'all' | 'adhkar' | 'duas' | 'hadith'
): EncItem[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return group && group !== 'all' ? getItemsByGroup(group) : ENCYCLOPEDIA_ITEMS;
  }

  const base = group && group !== 'all' ? getItemsByGroup(group) : ENCYCLOPEDIA_ITEMS;
  const stripTashkeel = (s: string) =>
    s
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[إأآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .toLowerCase();

  const normQ = stripTashkeel(q);

  return base.filter((item) => {
    const normText = stripTashkeel(item.textAr);
    const normTitle = stripTashkeel(item.titleAr);
    const normSource = stripTashkeel(item.source);
    const enTitle = (item.titleEn || '').toLowerCase();

    return (
      normText.includes(normQ) ||
      normTitle.includes(normQ) ||
      normSource.includes(normQ) ||
      enTitle.includes(q)
    );
  });
}