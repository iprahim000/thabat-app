export interface StorySource {
  title: string;
  author: string;
  url?: string;
  license: string;
  licenseUrl?: string;
}

export interface StoryReview {
  by: string;
  date: string;
}

export interface StorySection {
  heading: string;
  paragraphs: string[];
  quranRefs?: string[];
}

export interface ProphetStory {
  id: string;
  kind: 'prophet';
  title: string;
  summary?: string;
  sections: StorySection[];
  source: StorySource;
  reviewed?: StoryReview;
}

export interface SeerahEvent {
  id: string;
  title: string;
  hijriDate?: string;
  gregorianYear?: string;
  paragraphs: string[];
  quranRefs?: string[];
  source: StorySource;
  reviewed?: StoryReview;
}

export interface SeerahData {
  id: string;
  kind: 'seerah';
  title: string;
  summary?: string;
  events: SeerahEvent[];
  source: StorySource;
  reviewed?: StoryReview;
}

export type StoryDocument = ProphetStory | SeerahData;
