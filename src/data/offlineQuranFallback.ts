// Verified Offline Fallback Quran Verses and Tafsirs
// Allows seamless reading of Quran text and Tafsir without an internet connection

import { QuranVerse } from '../lib/quranApi';

export interface OfflinePageBundle {
  pageNumber: number;
  surahNumber: number;
  surahNameAr: string;
  verses: QuranVerse[];
}

export const OFFLINE_PAGES_FALLBACK: Record<number, QuranVerse[]> = {
  // Page 1: Al-Fatihah
  1: [
    {
      id: 1,
      verse_key: '1:1',
      text_uthmani_tajweed:
        'بِسْمِ <tajweed class="ham_wasl">ٱ</tajweed>للَّهِ <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>رَّحْمَـٰنِ <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>رَّحِيمِ <span class="end">١</span>',
    },
    {
      id: 2,
      verse_key: '1:2',
      text_uthmani_tajweed:
        '<tajweed class="ham_wasl">ٱ</tajweed>لْحَمْدُ لِلَّهِ رَبِّ <tajweed class="ham_wasl">ٱ</tajweed>لْعَـٰلَمِينَ <span class="end">٢</span>',
    },
    {
      id: 3,
      verse_key: '1:3',
      text_uthmani_tajweed:
        '<tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>رَّحْمَـٰنِ <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>رَّحِيمِ <span class="end">٣</span>',
    },
    {
      id: 4,
      verse_key: '1:4',
      text_uthmani_tajweed:
        'مَـٰلِكِ يَوْمِ <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>دِّينِ <span class="end">٤</span>',
    },
    {
      id: 5,
      verse_key: '1:5',
      text_uthmani_tajweed:
        'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ <span class="end">٥</span>',
    },
    {
      id: 6,
      verse_key: '1:6',
      text_uthmani_tajweed:
        '<tajweed class="ham_wasl">ٱ</tajweed>هْدِنَا <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>صِّرَٰطَ <tajweed class="ham_wasl">ٱ</tajweed>لْمُسْتَقِيمَ <span class="end">٦</span>',
    },
    {
      id: 7,
      verse_key: '1:7',
      text_uthmani_tajweed:
        'صِرَٰطَ <tajweed class="ham_wasl">ٱ</tajweed>لَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ <tajweed class="ham_wasl">ٱ</tajweed>لْمَغْضُوبِ عَلَيْهِمْ وَلَا <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>ضَّ<tajweed class="madda_necessary">آ</tajweed>لِّينَ <span class="end">٧</span>',
    },
  ],

  // Page 2: Al-Baqarah 1-5
  2: [
    {
      id: 8,
      verse_key: '2:1',
      text_uthmani_tajweed: 'ال<tajweed class="madda_necessary">ٓ</tajweed>م<tajweed class="madda_necessary">ٓ</tajweed> <span class="end">١</span>',
    },
    {
      id: 9,
      verse_key: '2:2',
      text_uthmani_tajweed:
        'ذَٰلِكَ <tajweed class="ham_wasl">ٱ</tajweed>لْكِتَـٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًۭى لِّلْمُتَّقِينَ <span class="end">٢</span>',
    },
    {
      id: 10,
      verse_key: '2:3',
      text_uthmani_tajweed:
        '<tajweed class="ham_wasl">ٱ</tajweed>لَّذِينَ يُؤْمِنُونَ بِ<tajweed class="ham_wasl">ٱ</tajweed>لْغَيْبِ وَيُقِيمُونَ <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>صَّلَوٰةَ وَمِمَّا رَزَقْنَـٰهُمْ يُنفِقُونَ <span class="end">٣</span>',
    },
    {
      id: 11,
      verse_key: '2:4',
      text_uthmani_tajweed:
        'وَ<tajweed class="ham_wasl">ٱ</tajweed>لَّذِينَ يُؤْمِنُونَ بِمَ<tajweed class="madda_permissible">آ</tajweed> أُنزِلَ إِلَيْكَ وَمَ<tajweed class="madda_permissible">آ</tajweed> أُنزِلَ مِن قَبْلِكَ وَبِ<tajweed class="ham_wasl">ٱ</tajweed>لْـَٔاخِرَةِ هُمْ يُوقِنُونَ <span class="end">٤</span>',
    },
    {
      id: 12,
      verse_key: '2:5',
      text_uthmani_tajweed:
        'أُو۟لَـٰٓئِكَ عَلَىٰ هُدًۭى مِّن رَّبِّهِمْ ۖ وَأُو۟لَـٰٓئِكَ هُمُ <tajweed class="ham_wasl">ٱ</tajweed>لْمُفْلِحُونَ <span class="end">٥</span>',
    },
  ],

  // Page 604: Al-Ikhlas, Al-Falaq, An-Nas
  604: [
    {
      id: 6222,
      verse_key: '112:1',
      text_uthmani_tajweed: 'قُلْ هُوَ <tajweed class="ham_wasl">ٱ</tajweed>للَّهُ أَحَدٌ <span class="end">١</span>',
    },
    {
      id: 6223,
      verse_key: '112:2',
      text_uthmani_tajweed: '<tajweed class="ham_wasl">ٱ</tajweed>للَّهُ <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>صَّمَدُ <span class="end">٢</span>',
    },
    {
      id: 6224,
      verse_key: '112:3',
      text_uthmani_tajweed: 'لَمْ يَلِدْ وَلَمْ يُولَدْ <span class="end">٣</span>',
    },
    {
      id: 6225,
      verse_key: '112:4',
      text_uthmani_tajweed: 'وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ <span class="end">٤</span>',
    },
    {
      id: 6226,
      verse_key: '113:1',
      text_uthmani_tajweed: 'قُلْ أَعُوذُ بِرَبِّ <tajweed class="ham_wasl">ٱ</tajweed>لْفَلَقِ <span class="end">١</span>',
    },
    {
      id: 6227,
      verse_key: '113:2',
      text_uthmani_tajweed: 'مِن شَرِّ مَا خَلَقَ <span class="end">٢</span>',
    },
    {
      id: 6228,
      verse_key: '113:3',
      text_uthmani_tajweed: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ <span class="end">٣</span>',
    },
    {
      id: 6229,
      verse_key: '113:4',
      text_uthmani_tajweed: 'وَمِن شَرِّ <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>نَّفَّـٰثَـٰتِ فِى <tajweed class="ham_wasl">ٱ</tajweed>لْعُقَدِ <span class="end">٤</span>',
    },
    {
      id: 6230,
      verse_key: '113:5',
      text_uthmani_tajweed: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ <span class="end">٥</span>',
    },
    {
      id: 6231,
      verse_key: '114:1',
      text_uthmani_tajweed: 'قُلْ أَعُوذُ بِرَبِّ <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>نَّاسِ <span class="end">١</span>',
    },
    {
      id: 6232,
      verse_key: '114:2',
      text_uthmani_tajweed: 'مَلِكِ <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>نَّاسِ <span class="end">٢</span>',
    },
    {
      id: 6233,
      verse_key: '114:3',
      text_uthmani_tajweed: 'إِلَـٰهِ <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>نَّاسِ <span class="end">٣</span>',
    },
    {
      id: 6234,
      verse_key: '114:4',
      text_uthmani_tajweed: 'مِن شَرِّ <tajweed class="ham_wasl">ٱ</tajweed>لْوَسْوَاسِ <tajweed class="ham_wasl">ٱ</tajweed>لْخَنَّاسِ <span class="end">٤</span>',
    },
    {
      id: 6235,
      verse_key: '114:5',
      text_uthmani_tajweed: '<tajweed class="ham_wasl">ٱ</tajweed>لَّذِى يُوَسْوِسُ فِى صُدُورِ <tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>نَّاسِ <span class="end">٥</span>',
    },
    {
      id: 6236,
      verse_key: '114:6',
      text_uthmani_tajweed: 'مِنَ <tajweed class="ham_wasl">ٱ</tajweed>لْجِنَّةِ وَ<tajweed class="ham_wasl">ٱ</tajweed><tajweed class="laam_shamsiyah">ل</tajweed>نَّاسِ <span class="end">٦</span>',
    },
  ],
};

export const OFFLINE_TAFSIR_FALLBACK: Record<string, string> = {
  '1:1': 'أبدأ قراءتي مستعيناً باسم الله الرحمن الرحيم، المستحق وحده للعبادة.',
  '1:2': 'الثناء التام والمحمدة الخالصة لله رب العالمين ومالك أمر الخلق أجمعين.',
  '1:3': 'الرحمن الذي وسعت رحمته كل شيء، والرحيم بالمؤمنين خصوصاً.',
  '1:4': 'مالك يوم الحساب والجزاء يوم القيامة، لا ملك سواه.',
  '1:5': 'نخصك وحدك بالعبادة والطاعة، ونخصك بالاستعانة في كل شؤوننا.',
  '1:6': 'وفقنا وسددنا ولزمنا الصراط المستقيم وهو الإسلام ودين الحق.',
  '1:7': 'طريق الذين أنعمت عليهم من النبيين والصديقين والشهداء والصالحين.',
  '2:255':
    'آية الكرسي: الله لا إله إلا هو الحي القيوم، لا تأخذه سنة ولا نوم، له ما في السماوات وما في الأرض، وهو العلي العظيم الذي وسع كرسيه السماوات والأرض.',
  '112:1': 'قل يا محمد لهؤلاء المشركين: الله هو الواحد الأحد المتفرد بالكمال والألوهية.',
  '112:2': 'الله الصمد الذي تصمد إليه جميع الخلائق في قضاء حوائجها ورغائبها.',
  '112:3': 'لم يلد ولم يولد، منزه عن الولد والوالد والشبيه والمثيل.',
  '112:4': 'ولم يكن له كفواً أو مكافئاً أحد من خلقه جل جلاله.',
};

export function getOfflinePageVerses(pageNumber: number): QuranVerse[] | null {
  return OFFLINE_PAGES_FALLBACK[pageNumber] || null;
}

export function getOfflineVerseTafsir(verseKey: string): string | null {
  return OFFLINE_TAFSIR_FALLBACK[verseKey] || null;
}
