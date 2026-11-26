import { DailyChallengeItem } from '../../types/games';

export interface DailyChallengeSet {
  dateKey: string;
  questions: DailyChallengeItem[];
}

export const DAILY_CHALLENGE_POOL: DailyChallengeItem[] = [
  // 1. Quran Question
  {
    id: 'dc-quran-1',
    type: 'quran',
    typeLabelAr: 'القرآن الكريم',
    typeLabelEn: 'Holy Quran',
    questionAr: 'ما هي السورة الكريمة التي تعدل ثلث القرآن الكريم كما ثبت في الصحيح؟',
    questionEn: 'Which Surah is equivalent to one third of the Quran according to authentic Hadith?',
    optionsAr: ['سورة الإخلاص', 'سورة الفاتحة', 'سورة يس', 'سورة الكوثر'],
    optionsEn: ['Surah Al-Ikhlas', 'Surah Al-Fatihah', 'Surah Ya-Sin', 'Surah Al-Kawthar'],
    correctIndex: 0,
    explanationAr: 'ثبت في صحيح البخاري عن أبي سعيد الخدري رضي الله عنه أن النبي ﷺ قال في سورة {قُلْ هُوَ اللَّهُ أَحَدٌ}: «والذي نفسي بيده إنها لتعدل ثلث القرآن».',
    explanationEn: 'The Prophet (ﷺ) swore that Surah Al-Ikhlas equals one third of the Quran because of its pure focus on Tawheed.',
    referenceAr: 'صحيح البخاري (5013)',
  },
  // 2. Hadith Question
  {
    id: 'dc-hadith-1',
    type: 'hadith',
    typeLabelAr: 'الحديث الشريف',
    typeLabelEn: 'Noble Hadith',
    questionAr: 'أكمل قول النبي ﷺ في الحديث المتفق عليه: «المسلم من سَلِمَ المسلمون من لسانه و...»؟',
    questionEn: 'Complete the Prophet’s (ﷺ) statement: "A Muslim is one from whose tongue and [...] other Muslims are safe"?',
    optionsAr: ['يده', 'عينه', 'غضبه', 'ماله'],
    optionsEn: ['his hand', 'his eye', 'his anger', 'his wealth'],
    correctIndex: 0,
    explanationAr: 'قال النبي ﷺ: «المسلمُ مَن سلِمَ المسلمون مِن لسانِه ويدِه، والمهاجرُ مَن هجرَ ما نهى اللهُ عنه».',
    explanationEn: 'The Prophet (ﷺ) said: "The Muslim is the one from whose tongue and hand the Muslims are safe."',
    referenceAr: 'صحيح البخاري (10) وصحيح مسلم (40)',
  },
  // 3. Knowledge Question
  {
    id: 'dc-know-1',
    type: 'knowledge',
    typeLabelAr: 'العقيدة والمعرفة',
    typeLabelEn: 'Creed & Knowledge',
    questionAr: 'ما هو معنى اسم الله تعالى «الرزاق»؟',
    questionEn: 'What is the meaning of Allah’s name "Ar-Razzaq"?',
    optionsAr: [
      'المتفضل بالأرزاق والمدبر لأقوات جميع الخلائق بلا انقطاع',
      'العليم بخفايا الصدور',
      'السامع لجميع الأصوات',
      'القوي الذي لا يغلبه شيء',
    ],
    optionsEn: [
      'The continuous Provider who sustains all creation without cessation',
      'The Knower of hidden thoughts',
      'The Hearer of all voices',
      'The Almighty whom nothing overpowers',
    ],
    correctIndex: 0,
    explanationAr: '«الرزاق» صيغة مبالغة تدل على كثرة الرزق وسعته وعمومه لجميع المخلوقات من إنس وجن ودواب.',
    explanationEn: 'Ar-Razzaq denotes the infinite and abundant Sustainer of all creations.',
    referenceAr: 'سورة الذاريات: 58',
  },
  // 4. Sirah Question
  {
    id: 'dc-sirah-1',
    type: 'sirah',
    typeLabelAr: 'السيرة النبوية',
    typeLabelEn: 'Prophetic Biography',
    questionAr: 'من هو أول من آمن برسول الله ﷺ من الرجال الأحرار البالغين؟',
    questionEn: 'Who was the first free adult male to believe in the Messenger of Allah (ﷺ)?',
    optionsAr: ['أبو بكر الصديق رضي الله عنه', 'عمر بن الخطاب رضي الله عنه', 'علي بن أبي طالب رضي الله عنه', 'عثمان بن عفان رضي الله عنه'],
    optionsEn: ['Abu Bakr As-Siddiq (RA)', 'Umar ibn al-Khattab (RA)', 'Ali ibn Abi Talib (RA)', 'Uthman ibn Affan (RA)'],
    correctIndex: 0,
    explanationAr: 'أبو بكر الصديق رضي الله عنه هو أول من أسلم من الرجال الأحرار، ولم يتردد لحظة حين دعاه النبي ﷺ.',
    explanationEn: 'Abu Bakr As-Siddiq (RA) was the first adult male to accept Islam without hesitation.',
    referenceAr: 'سيرة ابن هشام وصحيح البخاري',
  },
  // 5. Manners & Worship Question
  {
    id: 'dc-manners-1',
    type: 'manners',
    typeLabelAr: 'الآداب والعبادة',
    typeLabelEn: 'Manners & Worship',
    questionAr: 'ما هو الذكر الوارد عن النبي ﷺ عند الاستيقاظ من النوم؟',
    questionEn: 'What is the authentic remembrance upon waking up from sleep?',
    optionsAr: [
      'الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور',
      'بسم الله ولجنا وبسم الله خرجنا',
      'اللهم بك أمسينا وبك أصبحنا',
      'أستغفر الله وأتوب إليه مائة مرة',
    ],
    optionsEn: [
      'Praise be to Allah who brought us back to life after causing us to die, and to Him is the resurrection',
      'In the name of Allah we enter and in the name of Allah we exit',
      'O Allah, by You we reach the evening and morning',
      'I seek Allah’s forgiveness 100 times',
    ],
    correctIndex: 0,
    explanationAr: 'كان النبي ﷺ إذا استيقظ قال: «الحمدُ للهِ الذي أحيانا بعدَ ما أماتَنا وإليه النُّشورُ».',
    explanationEn: 'Upon waking, the Prophet (ﷺ) praised Allah for granting life after sleep.',
    referenceAr: 'صحيح البخاري (6312)',
  },
  // Set 2 for alternate day rotation
  {
    id: 'dc-quran-2',
    type: 'quran',
    typeLabelAr: 'القرآن الكريم',
    typeLabelEn: 'Holy Quran',
    questionAr: 'ما هي السورة التي تسمى «عروس القرآن»؟',
    questionEn: 'Which Surah is popularly called "The Bride of the Quran"?',
    optionsAr: ['سورة الرحمن', 'سورة يس', 'سورة الملك', 'سورة الواقعة'],
    optionsEn: ['Surah Ar-Rahman', 'Surah Ya-Sin', 'Surah Al-Mulk', 'Surah Al-Waqi’ah'],
    correctIndex: 0,
    explanationAr: 'اشتهرت سورة الرحمن بجمال نظمها وتكرار آية {فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ} 31 مرة معددة لنعم الله الظاهرة والباطنة.',
    explanationEn: 'Surah Ar-Rahman is renowned for its rhythm and the 31-time refrain "So which of the favors of your Lord would you deny?"',
    referenceAr: 'شعب الإيمان للبيهقي',
  },
  {
    id: 'dc-hadith-2',
    type: 'hadith',
    typeLabelAr: 'الحديث الشريف',
    typeLabelEn: 'Noble Hadith',
    questionAr: 'قال النبي ﷺ: «خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ و...»؟',
    questionEn: 'The Prophet (ﷺ) said: "The best among you are those who learn the Quran and [...]"?',
    optionsAr: ['وَعَلَّمَهُ', 'وَحَفِظَهُ', 'وَتَلَاهُ', 'وَكَتَبَهُ'],
    optionsEn: ['and teach it', 'and memorize it', 'and recite it', 'and write it'],
    correctIndex: 0,
    explanationAr: 'عن عثمان بن عفان رضي الله عنه عن النبي ﷺ قال: «خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ».',
    explanationEn: 'Narrated by Uthman (RA), the Prophet (ﷺ) highlighted the excellence of learning and teaching the Quran.',
    referenceAr: 'صحيح البخاري (5027)',
  },
  {
    id: 'dc-know-2',
    type: 'knowledge',
    typeLabelAr: 'العقيدة والمعرفة',
    typeLabelEn: 'Creed & Knowledge',
    questionAr: 'كم عدد أبواب الجنة التي يدخل منها المؤمنون؟',
    questionEn: 'How many gates of Paradise are there through which the believers enter?',
    optionsAr: ['ستة أبواب', 'سبعة أبواب', 'ثمانية أبواب', 'اثنا عشر باباً'],
    optionsEn: ['Six gates', 'Seven gates', 'Eight gates', 'Twelve gates'],
    correctIndex: 2,
    explanationAr: 'ثبت في الصحيحين أن للجنة ثمانية أبواب، منها باب الصلاة وباب الجهاد وباب الريان للصائمين وباب الصدقة.',
    explanationEn: 'Authentic traditions in Bukhari and Muslim confirm that Paradise has eight gates, including Ar-Rayyan for the fasting.',
    referenceAr: 'صحيح البخاري (1897) وصحيح مسلم (1027)',
  },
  {
    id: 'dc-sirah-2',
    type: 'sirah',
    typeLabelAr: 'السيرة النبوية',
    typeLabelEn: 'Prophetic Biography',
    questionAr: 'من هو الصحابي الذي نام في فراش النبي ﷺ ليلة الهجرة الشريفة لرد الأمانات؟',
    questionEn: 'Which companion slept in the Prophet’s (ﷺ) bed on the night of Hijrah to return trusts?',
    optionsAr: ['علي بن أبي طالب رضي الله عنه', 'أبو بكر الصديق رضي الله عنه', 'زيد بن حارثة رضي الله عنه', 'بلال بن رباح رضي الله عنه'],
    optionsEn: ['Ali ibn Abi Talib (RA)', 'Abu Bakr As-Siddiq (RA)', 'Zayd ibn Harithah (RA)', 'Bilal ibn Rabah (RA)'],
    correctIndex: 0,
    explanationAr: 'بات علي بن أبي طالب رضي الله عنه في فراش النبي ﷺ متوشحاً ببرده ومخاطراً بنفسه، وأمره النبي ﷺ برد الأمانات إلى أهلها في مكة.',
    explanationEn: 'Ali ibn Abi Talib (RA) courageously slept in the Prophet’s bed and was entrusted with returning people’s belongings.',
    referenceAr: 'سيرة ابن هشام والمستدرك للحاكم',
  },
  {
    id: 'dc-manners-2',
    type: 'manners',
    typeLabelAr: 'الآداب والعبادة',
    typeLabelEn: 'Manners & Worship',
    questionAr: 'ما هي الكلمة الطيبة التي عدها النبي ﷺ صدقة في الحديث الصحيح؟',
    questionEn: 'Which spoken goodness did the Prophet (ﷺ) declare as a charity in authentic Hadith?',
    optionsAr: ['الكلمة الطيبة', 'الضحك بصوت عالٍ', 'الجدال بالحق', 'كثرة الكلام'],
    optionsEn: ['A good word (Al-Kalimah at-Tayyibah)', 'Loud laughter', 'Disputing for truth', 'Excessive speaking'],
    correctIndex: 0,
    explanationAr: 'قال رسول الله ﷺ: «والكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ، وكُلُّ خُطْوَةٍ تَمْشِيها إلى الصَّلاةِ صَدَقَةٌ».',
    explanationEn: 'The Prophet (ﷺ) said: "A good word is a charity, and every step taken towards prayer is a charity."',
    referenceAr: 'صحيح البخاري (2989) وصحيح مسلم (1009)',
  },
];

/**
 * Returns the deterministic 5-question daily challenge set for any reference date.
 * Shifts questions each day deterministically based on days since epoch.
 */
export function getDailyChallengeForDate(date: Date = new Date()): DailyChallengeItem[] {
  const epoch = new Date(2024, 0, 1).getTime();
  const currentMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const daysSinceEpoch = Math.floor((currentMidnight - epoch) / 86400000);

  // Group by category
  const quranPool = DAILY_CHALLENGE_POOL.filter((q) => q.type === 'quran');
  const hadithPool = DAILY_CHALLENGE_POOL.filter((q) => q.type === 'hadith');
  const knowPool = DAILY_CHALLENGE_POOL.filter((q) => q.type === 'knowledge');
  const sirahPool = DAILY_CHALLENGE_POOL.filter((q) => q.type === 'sirah');
  const mannersPool = DAILY_CHALLENGE_POOL.filter((q) => q.type === 'manners');

  const quranQ = quranPool[Math.abs(daysSinceEpoch) % quranPool.length];
  const hadithQ = hadithPool[Math.abs(daysSinceEpoch) % hadithPool.length];
  const knowQ = knowPool[Math.abs(daysSinceEpoch) % knowPool.length];
  const sirahQ = sirahPool[Math.abs(daysSinceEpoch) % sirahPool.length];
  const mannersQ = mannersPool[Math.abs(daysSinceEpoch) % mannersPool.length];

  return [quranQ, hadithQ, knowQ, sirahQ, mannersQ];
}
