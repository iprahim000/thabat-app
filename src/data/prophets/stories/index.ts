import type { ProphetStoryBook, ProphetStoryChapter, ProphetStoryPage } from './types';
import { EARLY_PROPHETS_STORIES } from './earlyProphets';
import { IBRAHIM_FAMILY_STORIES } from './ibrahimFamily';
import { PATIENT_AND_MESSENGERS_STORIES } from './patientAndMessengers';
import { MUSA_STORY } from './musa';
import { LATER_PROPHETS_STORIES } from './laterProphets';
import { isValidQuranRef } from '../../stories/loader';

export type {
  ProphetQuranRef,
  ProphetHadithRef,
  ProphetStoryPage,
  ProphetStoryChapter,
  ProphetStoryBook,
} from './types';

export const PROPHET_STORY_BOOKS: ProphetStoryBook[] = [
  ...EARLY_PROPHETS_STORIES,
  ...IBRAHIM_FAMILY_STORIES,
  ...PATIENT_AND_MESSENGERS_STORIES,
  MUSA_STORY,
  ...LATER_PROPHETS_STORIES,
];

const STORY_BOOK_BY_ID = new Map<string, ProphetStoryBook>(
  PROPHET_STORY_BOOKS.map((book) => [book.id, book])
);

export function getProphetStoryBook(prophetId: string): ProphetStoryBook | null {
  return STORY_BOOK_BY_ID.get(prophetId) ?? null;
}

export interface FlattenedStoryPage {
  globalIndex: number;
  totalPages: number;
  chapter: ProphetStoryChapter;
  chapterPageIndex: number;
  page: ProphetStoryPage;
}

export function flattenBookPages(book: ProphetStoryBook): FlattenedStoryPage[] {
  const flat: FlattenedStoryPage[] = [];
  for (const chapter of book.chapters) {
    chapter.pages.forEach((page, chapterPageIndex) => {
      flat.push({
        globalIndex: flat.length,
        totalPages: 0, // populated below
        chapter,
        chapterPageIndex,
        page,
      });
    });
  }
  const totalPages = flat.length;
  for (const item of flat) {
    item.totalPages = totalPages;
  }
  return flat;
}

export function getBookStats(book: ProphetStoryBook): {
  chaptersCount: number;
  pagesCount: number;
} {
  let pagesCount = 0;
  for (const ch of book.chapters) {
    pagesCount += ch.pages.length;
  }
  return {
    chaptersCount: book.chapters.length,
    pagesCount,
  };
}

export function validateProphetBookQuranRefs(book: ProphetStoryBook): string[] {
  const invalid: string[] = [];
  for (const chapter of book.chapters) {
    for (const page of chapter.pages) {
      for (const ref of page.quranRefs) {
        if (!isValidQuranRef(ref.key)) {
          invalid.push(`${book.id}:${page.id}:${ref.key}`);
        }
      }
    }
  }
  return invalid;
}
