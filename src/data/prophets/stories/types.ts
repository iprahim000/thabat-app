export interface ProphetQuranRef {
  key: string; // e.g. "28:7"
  noteAr?: string;
}

export interface ProphetHadithRef {
  collectionAr: string; // e.g. "صحيح البخاري وصحيح مسلم"
  topicAr: string;
}

export interface ProphetStoryPage {
  id: string;
  headingAr?: string;
  paragraphsAr: string[];
  quranRefs: ProphetQuranRef[];
  hadithRefs?: ProphetHadithRef[];
}

export interface ProphetStoryChapter {
  id: string;
  number: number;
  titleAr: string;
  transitionAr?: string;
  pages: ProphetStoryPage[];
}

export interface ProphetStoryBook {
  id: string;
  nameAr: string;
  bookTitleAr: string;
  subtitleAr: string;
  introductionAr: string;
  chapters: ProphetStoryChapter[];
  lessonsAr: string[];
  authenticityNoteAr: string;
}
