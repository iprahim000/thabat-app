// Verified Offline English Quran Translations (The Clear Quran / Sahih International style with contextual brackets)
// Provides instant zero-lag rendering for key Surahs, pages, and thematic English keyword search

export interface CuratedEnglishVerse {
  verseKey: string;
  surahNumber: number;
  ayahNumber: number;
  surahNameEn: string;
  surahNameAr: string;
  pageNumber: number;
  textArabic: string;
  textEnglish: string;
  keywords: string[];
}

export const OFFLINE_TRANSLATIONS_EN: Record<string, string> = {
  // Surah Al-Fatihah (1:1 - 1:7)
  '1:1': 'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
  '1:2': '[All] praise is [due] to Allah, Lord of the worlds -',
  '1:3': 'The Entirely Merciful, the Especially Merciful,',
  '1:4': 'Sovereign of the Day of Recompense.',
  '1:5': 'It is You we worship and You we ask for help.',
  '1:6': 'Guide us to the straight path -',
  '1:7': 'The path of those upon whom You have bestowed favor, not of those who have evoked [Your] anger or of those who are astray.',

  // Surah Al-Baqarah (2:1 - 2:5)
  '2:1': 'Alif, Lam, Meem.',
  '2:2': 'This is the Book about which there is no doubt, a guidance for those conscious of Allah -',
  '2:3': 'Who believe in the unseen, establish prayer, and spend out of what We have provided for them,',
  '2:4': 'And who believe in what has been revealed to you, [O Muhammad], and what was revealed before you, and of the Hereafter they are certain [in faith].',
  '2:5': 'Those are upon [right] guidance from their Lord, and it is those who are the successful.',

  // Surah Al-Baqarah (2:152 - 2:157)
  '2:152': 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
  '2:153': 'O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient.',
  '2:154': 'And do not say about those who are killed in the way of Allah, "They are dead." Rather, they are alive, but you perceive [it] not.',
  '2:155': 'And We will surely test you with something of fear and hunger and a loss of wealth and lives and fruits, but give good tidings to the patient,',
  '2:156': 'Who, when disaster strikes them, say, "Indeed we belong to Allah, and indeed to Him we will return."',
  '2:157': 'Those are the ones upon whom are blessings from their Lord and mercy. And it is those who are the [rightly] guided.',

  // Ayat Al-Kursi (2:255)
  '2:255': 'Allah - there is no deity except Him, the Ever-Living, the Sustainer of [all] existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that could intercede with Him except by His permission? He knows what is [presently] before them and what will be after them, and they encompass not a thing of His knowledge except for what He wills. His Kursi extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.',

  // Surah Al-Baqarah (2:285 - 2:286)
  '2:285': 'The Messenger has believed in what was revealed to him from his Lord, and [so have] the believers. All of them have believed in Allah and His angels and His books and His messengers, [saying], "We make no distinction between any of His messengers." And they say, "We hear and we obey. [We seek] Your forgiveness, our Lord, and to You is the [final] destination."',
  '2:286': 'Allah does not charge a soul except [with that within] its capacity. It will have [the consequence of] what [good] it has gained, and it will bear [the consequence of] what [evil] it has earned. "Our Lord, do not impose blame upon us if we have forgotten or erred. Our Lord, and lay not upon us a burden like that which You laid upon those before us. Our Lord, and burden us not with that which we have no ability to bear. And pardon us; and forgive us; and have mercy upon us. You are our protector, so give us victory over the disbelieving people."',

  // Surah Ali 'Imran (3:133 - 3:134)
  '3:133': 'And hasten to forgiveness from your Lord and a garden [i.e., Paradise] as wide as the heavens and earth, prepared for the righteous',
  '3:134': 'Who spend [in the cause of Allah] during ease and hardship and who restrain anger and who pardon the people - and Allah loves the doers of good;',

  // Surah Al-Kahf (18:1 - 18:5)
  '18:1': '[All] praise is [due] to Allah, who has sent down upon His Servant the Book and has not made therein any deviance.',
  '18:2': '[He has made it] straight, to warn of severe punishment from Him and to give good tidings to the believers who do righteous deeds that they will have a good reward',
  '18:3': 'In which they will remain forever',
  '18:4': 'And to warn those who say, "Allah has taken a son."',
  '18:5': 'They have no knowledge of it, nor had their fathers. Grave is the word that comes out of their mouths; they speak not except a lie.',

  // Surah Maryam (19:96)
  '19:96': 'Indeed, those who have believed and done righteous deeds - the Most Merciful will appoint for them affection.',

  // Surah An-Nur (24:35)
  '24:35': 'Allah is the Light of the heavens and the earth. The example of His light is like a niche within which is a lamp; the lamp is within glass, the glass as if it were a pearly [white] star lit from [the oil of] a blessed olive tree, neither of the east nor of the west, whose oil would almost glow even if untouched by fire. Light upon light. Allah guides to His light whom He wills.',

  // Surah Az-Zumar (39:53)
  '39:53': 'Say, "O My servants who have transgressed against themselves [by sinning], do not despair of the mercy of Allah. Indeed, Allah forgives all sins. Indeed, it is He who is the Forgiving, the Merciful."',

  // Surah Ar-Rahman (55:1 - 55:13)
  '55:1': 'The Most Merciful',
  '55:2': 'Taught the Quran,',
  '55:3': 'Created man,',
  '55:4': '[And] taught him speech.',
  '55:13': 'So which of the favors of your Lord would you deny?',

  // Surah Al-Mulk (67:1 - 67:4)
  '67:1': 'Blessed is He in whose hand is dominion, and He is over all things competent -',
  '67:2': '[He] who created death and life to test you [as to] which of you is best in deed - and He is the Exalted in Might, the Forgiving -',
  '67:3': '[And] who created seven heavens in layers. You do not see in the creation of the Most Merciful any inconsistency. So return [your] vision [to the sky]; do you see any breaks?',
  '67:4': 'Then return [your] vision twice again. [Your] vision will return to you humbled while it is fatigued.',

  // Surah Ad-Duha (93:1 - 93:11)
  '93:1': 'By the morning brightness',
  '93:2': 'And [by] the night when it covers with darkness,',
  '93:3': 'Your Lord has not taken leave of you, [O Muhammad], nor has He detested [you].',
  '93:4': 'And the Hereafter is better for you than the first [life].',
  '93:5': 'And your Lord is going to give you, and you will be satisfied.',
  '93:6': 'Did He not find you an orphan and give [you] refuge?',
  '93:7': 'And He found you lost and guided [you],',
  '93:8': 'And He found you poor and made [you] self-sufficient.',
  '93:9': 'So as for the orphan, do not oppress [him].',
  '93:10': 'And as for the petitioner, do not repel [him].',
  '93:11': 'But as for the favor of your Lord, report [it].',

  // Surah Ash-Sharh (94:1 - 94:8)
  '94:1': 'Did We not expand for you, [O Muhammad], your breast?',
  '94:2': 'And We removed from you your burden',
  '94:3': 'Which had weighed upon your back',
  '94:4': 'And raised high for you your repute.',
  '94:5': 'For indeed, with hardship [will be] ease.',
  '94:6': 'Indeed, with hardship [will be] ease.',
  '94:7': 'So when you have finished [your duties], then stand up [for worship].',
  '94:8': 'And to your Lord direct [your] longing.',

  // Surah Al-Qadr (97:1 - 97:5)
  '97:1': 'Indeed, We sent the Quran down during the Night of Decree.',
  '97:2': 'And what can make you know what is the Night of Decree?',
  '97:3': 'The Night of Decree is better than a thousand months.',
  '97:4': 'The angels and the Spirit descend therein by permission of their Lord for every matter.',
  '97:5': 'Peace it is until the emergence of dawn.',

  // Surah Al-Asr (103:1 - 103:3)
  '103:1': 'By time,',
  '103:2': 'Indeed, mankind is in loss,',
  '103:3': 'Except for those who have believed and done righteous deeds and advised each other to truth and advised each other to patience.',

  // Surah Al-Kawthar (108:1 - 108:3)
  '108:1': 'Indeed, We have granted you, [O Muhammad], al-Kawthar.',
  '108:2': 'So pray to your Lord and sacrifice [to Him alone].',
  '108:3': 'Indeed, your enemy is the one cut off.',

  // Surah Al-Ikhlas (112:1 - 112:4)
  '112:1': 'Say, "He is Allah, [who is] One,',
  '112:2': 'Allah, the Eternal Refuge.',
  '112:3': 'He neither begets nor is born,',
  '112:4': 'Nor is there to Him any equivalent."',

  // Surah Al-Falaq (113:1 - 113:5)
  '113:1': 'Say, "I seek refuge in the Lord of daybreak',
  '113:2': 'From the evil of that which He created',
  '113:3': 'And from the evil of darkness when it settles',
  '113:4': 'And from the evil of the blowers in knots',
  '113:5': 'And from the evil of an envier when he envies."',

  // Surah An-Nas (114:1 - 114:6)
  '114:1': 'Say, "I seek refuge in the Lord of mankind,',
  '114:2': 'The Sovereign of mankind,',
  '114:3': 'The God of mankind,',
  '114:4': 'From the evil of the retreating whisperer -',
  '114:5': 'Who whispers [evil] into the breasts of mankind -',
  '114:6': 'From among the jinn and mankind."',
};

// Curated list of high-impact thematic verses with English keywords for instant search
export const CURATED_ENGLISH_THEMATIC_VERSES: CuratedEnglishVerse[] = [
  {
    verseKey: '2:153',
    surahNumber: 2,
    ayahNumber: 153,
    surahNameEn: 'Al-Baqarah',
    surahNameAr: 'البقرة',
    pageNumber: 23,
    textArabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    textEnglish: 'O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient.',
    keywords: ['patience', 'prayer', 'salah', 'help', 'sabir', 'strength'],
  },
  {
    verseKey: '2:155',
    surahNumber: 2,
    ayahNumber: 155,
    surahNameEn: 'Al-Baqarah',
    surahNameAr: 'البقرة',
    pageNumber: 24,
    textArabic: 'وَلَنَبْلُوَنَّكُم بِشَيْءٍ مِّنَ الْخَوْفِ وَالْجُوعِ وَنَقْصٍ مِّنَ الْأَمْوَالِ وَالْأَنفُسِ وَالثَّمَرَاتِ ۗ وَبَشِّرِ الصَّابِرِينَ',
    textEnglish: 'And We will surely test you with something of fear and hunger and a loss of wealth and lives and fruits, but give good tidings to the patient.',
    keywords: ['patience', 'test', 'trials', 'hunger', 'loss', 'hardship'],
  },
  {
    verseKey: '39:53',
    surahNumber: 39,
    ayahNumber: 53,
    surahNameEn: 'Az-Zumar',
    surahNameAr: 'الزمر',
    pageNumber: 464,
    textArabic: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا',
    textEnglish: 'Say, "O My servants who have transgressed against themselves [by sinning], do not despair of the mercy of Allah. Indeed, Allah forgives all sins. Indeed, it is He who is the Forgiving, the Merciful."',
    keywords: ['mercy', 'forgiveness', 'hope', 'repentance', 'sin', 'rahmah'],
  },
  {
    verseKey: '2:255',
    surahNumber: 2,
    ayahNumber: 255,
    surahNameEn: 'Al-Baqarah',
    surahNameAr: 'البقرة',
    pageNumber: 42,
    textArabic: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ',
    textEnglish: 'Allah - there is no deity except Him, the Ever-Living, the Sustainer of [all] existence. Neither drowsiness overtakes Him nor sleep.',
    keywords: ['kursi', 'protection', 'monotheism', 'greatness', 'throne'],
  },
  {
    verseKey: '3:133',
    surahNumber: 3,
    ayahNumber: 133,
    surahNameEn: "Ali 'Imran",
    surahNameAr: 'آل عمران',
    pageNumber: 67,
    textArabic: 'وَسَارِعُوا إِلَىٰ مَغْفِرَةٍ مِّن رَّبِّكُمْ وَجَنَّةٍ عَرْضُهَا السَّمَاوَاتُ وَالْأَرْضُ أُعِدَّتْ لِلْمُتَّقِينَ',
    textEnglish: 'And hasten to forgiveness from your Lord and a garden [i.e., Paradise] as wide as the heavens and earth, prepared for the righteous',
    keywords: ['paradise', 'jannah', 'forgiveness', 'heaven', 'righteous'],
  },
  {
    verseKey: '94:5-6',
    surahNumber: 94,
    ayahNumber: 5,
    surahNameEn: 'Ash-Sharh',
    surahNameAr: 'الشرح',
    pageNumber: 596,
    textArabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا • إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    textEnglish: 'For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.',
    keywords: ['ease', 'hardship', 'relief', 'hope', 'comfort', 'peace'],
  },
  {
    verseKey: '24:35',
    surahNumber: 24,
    ayahNumber: 35,
    surahNameEn: 'An-Nur',
    surahNameAr: 'النور',
    pageNumber: 354,
    textArabic: 'اللَّهُ نُورُ السَّمَاوَاتِ وَالْأَرْضِ ۚ مَثَلُ نُورِهِ كَمِشْكَاةٍ فِيهَا مِصْبَاحٌ',
    textEnglish: 'Allah is the Light of the heavens and the earth. The example of His light is like a niche within which is a lamp...',
    keywords: ['light', 'noor', 'guidance', 'lamp', 'illumination'],
  },
  {
    verseKey: '13:28',
    surahNumber: 13,
    ayahNumber: 28,
    surahNameEn: "Ar-Ra'd",
    surahNameAr: 'الرعد',
    pageNumber: 252,
    textArabic: 'الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    textEnglish: 'Those who have believed and whose hearts are assured by the remembrance of Allah. Unquestionably, by the remembrance of Allah hearts are assured.',
    keywords: ['heart', 'peace', 'tranquility', 'remembrance', 'dhikr', 'rest'],
  },
  {
    verseKey: '65:3',
    surahNumber: 65,
    ayahNumber: 3,
    surahNameEn: 'At-Talaq',
    surahNameAr: 'الطلاق',
    pageNumber: 558,
    textArabic: 'وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    textEnglish: 'And will provide for him from where he does not expect. And whoever relies upon Allah - then He is sufficient for him.',
    keywords: ['trust', 'tawakkul', 'provision', 'reliance', 'sustenance', 'rizq'],
  },
  {
    verseKey: '14:7',
    surahNumber: 14,
    ayahNumber: 7,
    surahNameEn: 'Ibrahim',
    surahNameAr: 'إبراهيم',
    pageNumber: 256,
    textArabic: 'وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِن كَفَرْتُمْ إِنَّ عَذَابِي لَشَدِيدٌ',
    textEnglish: 'And [remember] when your Lord proclaimed, "If you are grateful, I will surely increase you [in favor]; but if you deny, indeed, My punishment is severe."',
    keywords: ['gratitude', 'grateful', 'thankful', 'increase', 'shukr', 'blessing'],
  },
  {
    verseKey: '17:23',
    surahNumber: 17,
    ayahNumber: 23,
    surahNameEn: 'Al-Isra',
    surahNameAr: 'الإسراء',
    pageNumber: 284,
    textArabic: 'وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا',
    textEnglish: 'And your Lord has decreed that you not worship except Him, and to parents, good treatment. Whether one or both of them reach old age [while] with you, say not to them [so much as], "uff," and do not repel them but speak to them a noble word.',
    keywords: ['parents', 'mother', 'father', 'respect', 'kindness', 'family'],
  },
  {
    verseKey: '4:135',
    surahNumber: 4,
    ayahNumber: 135,
    surahNameEn: 'An-Nisa',
    surahNameAr: 'النساء',
    pageNumber: 100,
    textArabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا كُونُوا قَوَّامِينَ بِالْقِسْطِ شُهَدَاءَ لِلَّهِ',
    textEnglish: 'O you who have believed, be persistently standing firm in justice, witnesses for Allah, even if it be against yourselves or parents and relatives.',
    keywords: ['justice', 'fairness', 'truth', 'witness', 'equality'],
  },
  {
    verseKey: '2:183',
    surahNumber: 2,
    ayahNumber: 183,
    surahNameEn: 'Al-Baqarah',
    surahNameAr: 'البقرة',
    pageNumber: 28,
    textArabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِن قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ',
    textEnglish: 'O you who have believed, decreed upon you is fasting as it was decreed upon those before you that you may become righteous -',
    keywords: ['fasting', 'ramadan', 'sawm', 'taqwa', 'righteousness'],
  },
  {
    verseKey: '2:261',
    surahNumber: 2,
    ayahNumber: 261,
    surahNameEn: 'Al-Baqarah',
    surahNameAr: 'البقرة',
    pageNumber: 44,
    textArabic: 'مَّثَلُ الَّذِينَ يُنفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ كَمَثَلِ حَبَّةٍ أَنبَتَتْ سَبْعَ سَنَابِلَ',
    textEnglish: 'The example of those who spend their wealth in the way of Allah is like a seed [of grain] which grows seven spikes; in each spike is a hundred grains.',
    keywords: ['charity', 'sadaqah', 'spending', 'wealth', 'giving', 'generosity'],
  },
  {
    verseKey: '20:114',
    surahNumber: 20,
    ayahNumber: 114,
    surahNameEn: 'Taha',
    surahNameAr: 'طه',
    pageNumber: 319,
    textArabic: 'وَقُل رَّبِّ زِدْنِي عِلْمًا',
    textEnglish: 'And say, "My Lord, increase me in knowledge."',
    keywords: ['knowledge', 'wisdom', 'ilm', 'learning', 'education', 'dua'],
  },
  {
    verseKey: '103:1-3',
    surahNumber: 103,
    ayahNumber: 1,
    surahNameEn: "Al-'Asr",
    surahNameAr: 'العصر',
    pageNumber: 601,
    textArabic: 'وَالْعَصْرِ • إِنَّ الْإِنسَانَ لَفِي خُسْرٍ • إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ',
    textEnglish: 'By time, indeed mankind is in loss, except for those who have believed and done righteous deeds and advised each other to truth and advised each other to patience.',
    keywords: ['time', 'patience', 'truth', 'faith', 'loss', 'deeds'],
  },
];

/**
 * Searches curated thematic English verses by keyword
 */
export function searchThematicVersesEn(keyword: string): CuratedEnglishVerse[] {
  if (!keyword || !keyword.trim()) return [];
  const q = keyword.trim().toLowerCase();
  return CURATED_ENGLISH_THEMATIC_VERSES.filter((item) => {
    return (
      item.keywords.some((k) => k.includes(q) || q.includes(k)) ||
      item.textEnglish.toLowerCase().includes(q) ||
      item.surahNameEn.toLowerCase().includes(q) ||
      item.surahNameAr.includes(keyword.trim()) ||
      item.verseKey.startsWith(q)
    );
  });
}
