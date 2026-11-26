export interface GuideCategory {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  iconName: string;
  badgeAr?: string;
  badgeEn?: string;
}

export interface GuideTopic {
  id: string;
  categoryId: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  stepsAr?: string[];
  stepsEn?: string[];
  notesAr?: string[];
  notesEn?: string[];
  keywords: string[];
  sources: string[];
}

export interface GuideFaq {
  id: string;
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
  category: string;
  keywords: string[];
  sources: string[];
}
