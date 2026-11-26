export type Language = 'ar' | 'en';
export type ThemeMode = 'gold' | 'emerald' | 'dark' | 'warm-cream';

export type ScreenId =
  | 'thabati'
  | 'today'
  | 'progress'
  | 'challenges'
  | 'games'
  | 'quran'
  | 'dhikr'
  | 'guide'
  | 'account'
  | 'hadith'
  | 'hadith-qudsi'
  | 'onboarding'
  | 'challenge-detail'
  | 'search'
  | 'saved-verses'
  | 'explain-simply'
  | 'verse-detail'
  | 'prophets'
  | 'seerah'
  | 'library'
  | 'asma-allah'
  | 'prophetic-seerah'
  | 'fiqh'
  | 'tadabbur';

export interface SavedVerse {
  verseKey: string; // e.g. "2:255"
  surahNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  ayahNumber: number;
  textArabic: string;
  savedAt: string;
  note?: string; // personal reflection note
}

export interface Goal {
  id: string;
  icon: string;
  labelKey: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  color: string;
}

export interface DailyTask {
  id: string;
  title: string;
  titleAr: string;
  category: 'salah' | 'quran' | 'dhikr' | 'charity' | 'habit' | 'knowledge';
  completed: boolean;
  targetCount?: number;
  currentCount?: number;
  unit?: string;
  unitAr?: string;
  isCustom?: boolean;
}

export interface DailyActivity {
  date: string;
  completedTasks: number;
  totalTasks: number;
  active: boolean;
}

export interface Challenge {
  id: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  category: string;
  daysTotal: number;
  completedDays: number[];
  color: string;
  iconName: string;
  startedAt?: string | null;
}

export interface UserProfile {
  name: string;
  email: string;
  selectedGoal: string;
  language: Language;
  theme: ThemeMode;
  notificationsEnabled: boolean;
  joinedDate: string;
}

export interface StreakData {
  currentStreak: number;
  bestStreak: number;
  totalActiveDays: number;
  lastActiveDate: string;
}

export interface DhikrItem {
  id: string;
  textAr: string;
  textEn: string;
  transliteration: string;
  meaning: string;
  target: number;
  rewardAr: string;
  rewardEn: string;
  category?: 'morning' | 'evening' | 'post_prayer' | 'sleep' | 'tasbeeh' | 'general';
  categoryAr?: string;
  categoryEn?: string;
}

export type DhikrDailyHistory = Record<string, Record<string, number>>;
export type DhikrCustomTargets = Record<string, number>;

export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerTimeItem {
  id: PrayerName;
  nameAr: string;
  nameEn: string;
  time: Date;
  timeString: string;
  isNext: boolean;
  isCurrent: boolean;
  reminderEnabled: boolean;
}

export interface PrayerSettings {
  cityName: string;
  cityNameAr: string;
  latitude: number;
  longitude: number;
  calculationMethod: string;
  reminders: {
    fajr: boolean;
    dhuhr: boolean;
    asr: boolean;
    maghrib: boolean;
    isha: boolean;
    morningDhikr: boolean;
    eveningDhikr: boolean;
    sleepDhikr: boolean;
    duha?: boolean;
    kahfFriday?: boolean;
    fastingMondayThursday?: boolean;
    witrNight?: boolean;
  };
}

export type GroupKhatmahJuzStatus = 'available' | 'reserved' | 'completed';

export interface GroupKhatmahJuz {
  juzNumber: number;
  status: GroupKhatmahJuzStatus;
  reservedBy: string;
  updatedAt: number;
  note?: string;
}

export interface GroupKhatmah {
  id: string;
  title: string;
  targetDate?: string;
  createdAt: number;
  updatedAt: number;
  parts: GroupKhatmahJuz[];
}

export type HadithGrade = 'صحيح' | 'متفق عليه' | 'حسن' | 'ضعيف' | 'صحيح لغيره' | 'حسن لغيره' | 'غير متوفر';

export type HadithCategory =
  | 'faith'
  | 'manners'
  | 'worship'
  | 'dhikr'
  | 'dealings'
  | 'family'
  | 'afterlife';

export type HadithBookId =
  | 'bukhari'
  | 'muslim'
  | 'abudawud'
  | 'tirmidhi'
  | 'nasai'
  | 'ibnmajah'
  | 'malik'
  | 'ahmad';

export type HadithVerificationStatus = 'verified' | 'partial' | 'under_review' | 'weak';

export interface HadithPartialAuthentication {
  isPartial: true;
  authenticPortionAr: string;
  authenticPortionEn?: string;
  weakPortionAr?: string;
  weakPortionEn?: string;
  partialNoteAr: string;
  partialNoteEn: string;
  weakGradeAr?: string;
  weakGradeEn?: string;
  weakReferenceAr?: string;
  weakReferenceEn?: string;
}

export interface HadithAuthenticityRecord {
  gradeAr: string;
  gradeEn?: string;
  scholarAr: string;
  scholarEn?: string;
  referenceAr: string;
  referenceEn?: string;
  notesAr?: string;
  notesEn?: string;
}

export interface HadithVerificationMeta {
  status: HadithVerificationStatus;
  isEligibleForDaily: boolean;
  originalFullTextAr?: string;
  originalFullTextEn?: string;
  partial?: HadithPartialAuthentication;
  primaryGrading: HadithAuthenticityRecord;
  secondaryGradings?: HadithAuthenticityRecord[];
  reviewStatus?: 'approved' | 'pending_review' | 'flagged';
  reviewNotesAr?: string;
  reviewNotesEn?: string;
}

export interface HadithItem {
  id: string;
  hadithNumber: number | string;
  bookId: HadithBookId;
  bookNameAr: string;
  bookNameEn: string;
  chapterAr?: string;
  chapterEn?: string;
  narratorAr: string;
  narratorEn: string;
  textAr: string;
  textEn?: string;
  gradeAr: HadithGrade | string;
  gradeEn?: string;
  gradeSourceAr?: string;
  category: HadithCategory;
  categoryAr: string;
  categoryEn: string;
  explanationAr?: string;
  benefitsAr?: string[];
  verification?: HadithVerificationMeta;
}

export interface HadithVerificationStageResult {
  stage: number;
  name: string;
  nameAr: string;
  passed: boolean;
  details: string;
}

export interface HadithVerificationWorkflowReport {
  hadithId: string;
  isValid: boolean;
  passedStagesCount: number;
  totalStagesCount: number;
  stages: HadithVerificationStageResult[];
  isEligibleForDaily: boolean;
  errors: string[];
  warnings: string[];
}

export interface HadithDatabaseAuditReport {
  total: number;
  verified: number;
  partial: number;
  underReview: number;
  weak: number;
  dailyEligible: number;
  // Granular classifications requested by audit
  sahihCount: number;
  hasanCount: number;
  daifCount: number;
  daifJiddanCount: number;
  mawduCount: number;
  conflictingCount: number;
  missingReferencesCount: number;
  incorrectWordingCount: number;
  requiringManualReviewCount: number;
  problematicRecords: Array<{
    id: string;
    textAr: string;
    displayedGrade: string;
    verifiedGrade: string;
    correctSourceReference: string;
    exactProblem: string;
    recommendedCorrection: string;
    verificationSource: string;
  }>;
}

export type HadithQudsiCollectionId = 'muttafaqun' | 'bukhari' | 'muslim';
export type HadithQudsiBookFilter = 'all' | HadithQudsiCollectionId;

export interface HadithQudsiItem {
  id: string;
  titleAr: string;
  titleEn: string;
  textAr: string;
  textEn?: string;
  collectionId: HadithQudsiCollectionId;
  collectionNameAr: string;
  collectionNameEn: string;
  hadithNumber?: string;
  bookOrChapterAr?: string;
  bookOrChapterEn?: string;
  gradeAr: string;
  gradeEn: string;
  gradeSourceAr: string;
  narratorAr: string;
  narratorEn: string;
  meaningAr: string;
  meaningEn?: string;
  lessonsAr: string[];
  lessonsEn?: string[];
  scholarlyNoteAr?: string;
}

export type LibraryLineHeight = 'comfortable' | 'relaxed';

export interface DivineNameEvidenceVerse {
  verseKey: string;
  noteAr?: string;
  noteEn?: string;
}

export interface DivineNameHadithEvidence {
  textAr: string;
  textEn?: string;
  sourceAr: string;
  sourceEn?: string;
}

export interface DivineNameDetail {
  id: number;
  meaningSimpleAr: string;
  meaningSimpleEn?: string;
  explanationAr: string;
  explanationEn?: string;
  worshipAr: string[];
  worshipEn?: string[];
  lessonsAr: string[];
  lessonsEn?: string[];
  quranRefs: DivineNameEvidenceVerse[];
  hadithEvidence?: DivineNameHadithEvidence[];
  isVerifiedDetail: boolean;
}

export interface SeerahHadithRef {
  textAr: string;
  textEn?: string;
  sourceAr: string;
  sourceEn?: string;
}

export interface SeerahChapter {
  id: string;
  order: number;
  titleAr: string;
  titleEn: string;
  periodAr: string;
  periodEn: string;
  summaryAr: string;
  summaryEn: string;
  paragraphsAr: string[];
  paragraphsEn?: string[];
  quranEvidence: Array<{
    verseKey: string;
    contextAr: string;
    contextEn?: string;
  }>;
  hadithEvidence: SeerahHadithRef[];
  lessonsAr: string[];
  lessonsEn?: string[];
  historicalNoteAr?: string;
  sourcesAr: string[];
}

export type FiqhCategoryId =
  | 'taharah'
  | 'wudu'
  | 'ghusl'
  | 'tayammum'
  | 'salah'
  | 'siyam'
  | 'zakah'
  | 'hajj-umrah'
  | 'muamalat';

export interface FiqhSubtopic {
  id: string;
  titleAr: string;
  titleEn: string;
  explanationAr: string;
  stepsAr?: string[];
  evidenceQuran?: Array<{ verseKey: string; noteAr: string }>;
  evidenceHadith?: Array<{ textAr: string; sourceAr: string }>;
  pillarsOrConditionsAr?: Array<{ labelAr: string; itemsAr: string[] }>;
  invalidatorsAr?: string[];
}

export interface FiqhCategoryTopic {
  id: FiqhCategoryId;
  order: number;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  introAr: string;
  introEn: string;
  subtopics: FiqhSubtopic[];
  consensusPointsAr: string[];
  scholarlyDifferences: Array<{ issueAr: string; noteAr: string }>;
  commonMistakesAr: string[];
  faqs: Array<{ questionAr: string; answerAr: string }>;
  referencesAr: string[];
}

export interface TadabburEntry {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  verseKey: string;
  verseTextSnapshot: string;
  title?: string;
  note: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}
