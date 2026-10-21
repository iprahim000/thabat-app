// Verified Curated Verses of the Day
// Stored deterministically so the verse stays constant for the entire day, changing at midnight.

export interface DailyVerseItem {
  verseKey: string;
  surahNumber: number;
  ayahNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  textArabic: string;
  simpleMeaningAr: string;
  simpleMeaningEn: string;
  tafsirSummaryAr: string;
  lessonsAr: string[];
}

export const DAILY_VERSES_LIST: DailyVerseItem[] = [
  {
    verseKey: '2:152',
    surahNumber: 2,
    ayahNumber: 152,
    surahNameAr: 'البقرة',
    surahNameEn: 'Al-Baqarah',
    textArabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    simpleMeaningAr: 'فاذكروني بطاعتي وشكري بالقلب واللسان والجوارح، أذكركم بالثواب والمغفرة والرحمة، واشكروا نعمتي ولا تجحدوها.',
    simpleMeaningEn: 'So remember Me; I will remember you. And be grateful to Me and do not deny Me.',
    tafsirSummaryAr: 'أمر الله تعالى عباده بذكره ووعدهم على ذلك بأجل جزاء وهو ذكره سبحانه لهم، وأمرهم بشكر نعمه الدينية والدنيوية.',
    lessonsAr: [
      'ذكر الله يجلب معية الله الخاصة وعنايته بعبده.',
      'الشكر قيد النعم الموجودة وصيد النعم المفقودة.',
      'المداومة على الأذكار اليومية حصن للقلب والروح.',
    ],
  },
  {
    verseKey: '94:5-6',
    surahNumber: 94,
    ayahNumber: 5,
    surahNameAr: 'الشرح',
    surahNameEn: 'Ash-Sharh',
    textArabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا • إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    simpleMeaningAr: 'فإن مع كل ضيق وشدة فرجاً وتيسيراً قريباً عظيماً يلازمه.',
    simpleMeaningEn: 'For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.',
    tafsirSummaryAr: 'بشارة عظيمة بأن كل ضيق يعقبه يسر وفضل، وأن العسر الواحد لن يغلب يسرين من الله جل جلاله.',
    lessonsAr: [
      'اليقين بأن المحن تحمل في طياتها المنح الإلهية.',
      'التفاؤل وحسن الظن بالله في أوقات الشدة والابتلاء.',
      'الصبر مفتاح الفرج واليسر.',
    ],
  },
  {
    verseKey: '2:286',
    surahNumber: 2,
    ayahNumber: 286,
    surahNameAr: 'البقرة',
    surahNameEn: 'Al-Baqarah',
    textArabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    simpleMeaningAr: 'لا يوجب الله على أحد من عباده ما لا يطيقه أو يعجز عنه، فرسالته وشريعته مبنية على التيسير والرحمة.',
    simpleMeaningEn: 'Allah does not charge a soul except [with that within] its capacity.',
    tafsirSummaryAr: 'من كرم الله تعالى ولطفه بعباده أنه لم يكلفهم بما يشق عليهم مشقة تخرج عن وسع طاقتهم.',
    lessonsAr: [
      'شريعة الإسلام قائمة على اليسر ورفع الحرج.',
      'مهما عظمت تحدياتك، فالله أعطاك القدرة على تجاوزها بالاستعانة به.',
      'الرضا بقدر الله والاطمئنان لرحمته الواسعة.',
    ],
  },
  {
    verseKey: '65:3',
    surahNumber: 65,
    ayahNumber: 3,
    surahNameAr: 'الطلاق',
    surahNameEn: 'At-Talaq',
    textArabic: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ ۚ إِنَّ اللَّهَ بَالِغُ أَمْرِهِ',
    simpleMeaningAr: 'ومن يفوض أمره إلى الله ويثق به في كل شؤونه، فالله كافيه كل ما أهمه من أمر دنياه وآخرته.',
    simpleMeaningEn: 'And whoever relies upon Allah - then He is sufficient for him. Indeed, Allah will accomplish His purpose.',
    tafsirSummaryAr: 'أي كافيه ما ينوبه، فالتوكل الصادق هو اعتماد القلب على الله تعالى في جلب المنافع ودفع المضار.',
    lessonsAr: [
      'التوكل الصادق مع الأخذ بالأسباب يجلب كفاية الله ومعونته.',
      'راحة القلب تبدأ من تسليم النتائج لحكمة الله وإرادته.',
      'الله متم أمره وحافظ لأوليائه.',
    ],
  },
  {
    verseKey: '13:28',
    surahNumber: 13,
    ayahNumber: 28,
    surahNameAr: 'الرعد',
    surahNameEn: 'Ar-Ra\'d',
    textArabic: 'الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    simpleMeaningAr: 'الذين صدقوا بالله ورسوله تسكن قلوبهم وتهدأ نفوسهم بتوحيد الله وتسبيحه وقراءة كتابه؛ ألا بذكره وحده تسكن النفوس.',
    simpleMeaningEn: 'Those who have believed and whose hearts are assured by the remembrance of Allah. Unquestionably, by the remembrance of Allah hearts are assured.',
    tafsirSummaryAr: 'حقيقة طمأنينة القلوب لا تكون في زخرف الدنيا بل بالاتصال بالحي القيوم وذكره باللسان والجنان.',
    lessonsAr: [
      'علاج القلق واضطراب النفوس هو الإقبال على ذكر الله وتلاوة كتابه.',
      'القلب المؤمن يجد سكينته في طاعة الله.',
      'كثرة الاستغفار والتسبيح تورث انشراح الصدر.',
    ],
  },
  {
    verseKey: '3:139',
    surahNumber: 3,
    ayahNumber: 139,
    surahNameAr: 'آل عمران',
    surahNameEn: 'Ali \'Imran',
    textArabic: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ',
    simpleMeaningAr: 'ولا تضعفوا عن جهاد عدوكم، ولا تحزنوا على ما أصابكم، فأنتم أصحاب العاقبة والنصر والغلبة بإيمانكم الصادق.',
    simpleMeaningEn: 'So do not weaken and do not grieve, and you will be superior if you are [true] believers.',
    tafsirSummaryAr: 'تسلية للمؤمنين وتقوية لعزائمهم، فالإيمان يعلو بصاحبه ويمنحه العزة والكرامة والثبات.',
    lessonsAr: [
      'العزة والرفعة ملازمان لصدق الإيمان والعمل الصالح.',
      'طرد الحزن واليأس والتمسك بالرجاء في نصر الله وفضله.',
      'الثبات في مواجهة الصعاب.',
    ],
  },
  {
    verseKey: '39:53',
    surahNumber: 39,
    ayahNumber: 53,
    surahNameAr: 'الزمر',
    surahNameEn: 'Az-Zumar',
    textArabic: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا ۚ إِنَّهُ هُوَ الْغَفُورُ الرَّحِيمُ',
    simpleMeaningAr: 'قل أيها النبي لعبادي الذين أسرفوا بالمعاصي: لا تيأسوا من رحمة الله ومغفرته، فإن الله يمحو الذنوب كلها لمن تاب إليه.',
    simpleMeaningEn: 'Say, "O My servants who have transgressed against themselves, do not despair of the mercy of Allah. Indeed, Allah forgives all sins. Indeed, it is He who is the Forgiving, the Merciful."',
    tafsirSummaryAr: 'أرجى آية في كتاب الله تعالى، تفتح باب الأمل والتوبة على مصراعيه لكل تائب ومستغفر مهما عظمت ذنوبه.',
    lessonsAr: [
      'باب التوبة مفتوح دائماً ولا مكان لليأس من رحمة أرحم الراحمين.',
      'التوبة النصوح تمحو ما قبلها.',
      'محبة الله للعبد التائب ورضاه عن أوبته.',
    ],
  },
  {
    verseKey: '2:186',
    surahNumber: 2,
    ayahNumber: 186,
    surahNameAr: 'البقرة',
    surahNameEn: 'Al-Baqarah',
    textArabic: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ',
    simpleMeaningAr: 'وإذا سألك عبادي عني فإني قريب منهم أسمع دعاءهم وأجيب سائلهم إذا توجه إليّ بالدعاء الخالص.',
    simpleMeaningEn: 'And when My servants ask you concerning Me - indeed I am near. I respond to the invocation of the supplicant when he calls upon Me.',
    tafsirSummaryAr: 'دلالة واضحة على قرب الله تعالى من عباده ولطفه بهم، وحث على الإكثار من الدعاء والتضرع إليه في كل وقت.',
    lessonsAr: [
      'الدعاء هو العبادة، وصلة العبد المباشرة بربه دون واسطة.',
      'اليقين في الإجابة وحسن الظن بالله.',
      'قرب الله من عباده يبعث الطمأنينة والأمان في القلب.',
    ],
  },
  {
    verseKey: '14:7',
    surahNumber: 14,
    ayahNumber: 7,
    surahNameAr: 'إبراهيم',
    surahNameEn: 'Ibrahim',
    textArabic: 'وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِن كَفَرْتُمْ إِنَّ عَذَابِي لَشَدِيدٌ',
    simpleMeaningAr: 'وإذ أعلم ربكم إعلاماً مؤكداً: لئن شكرتموني على نعمي لأزيدنكم من فضلي وخيري، ولئن جحدتم النعم فإن عقابي شديد.',
    simpleMeaningEn: 'And [remember] when your Lord proclaimed, "If you are grateful, I will surely increase you [in favor]; but if you deny, indeed, My punishment is severe."',
    tafsirSummaryAr: 'وعد إلهي بالزيادة لكل شاكر؛ بالشكر تدوم النعم وتزيد، وبكفرانها تزول.',
    lessonsAr: [
      'الشكر سبب رئيسي لدوام النعم ونمائها وبركتها.',
      'استشعار النعم الصغيرة والكبيرة والثناء على الله بها.',
      'التحذير من الغفلة وجحود فضل المنعم جل شأنه.',
    ],
  },
  {
    verseKey: '49:10',
    surahNumber: 49,
    ayahNumber: 10,
    surahNameAr: 'الحجرات',
    surahNameEn: 'Al-Hujurat',
    textArabic: 'إِنَّمَا الْمُؤْمِنُونَ إِخْوَةٌ فَأَصْلِحُوا بَيْنَ أَخَوَيْكُمْ ۚ وَاتَّقُوا اللَّهَ لَعَلَّكُمْ تُرْحَمُونَ',
    simpleMeaningAr: 'إنما المؤمنون في دين الله إخوة في الإيمان، فأصلحوا بين المتخاصمين منهم، وخافوا الله في جميع أموركم لتنالوا رحمته.',
    simpleMeaningEn: 'The believers are but brothers, so make settlement between your brothers. And fear Allah that you may receive mercy.',
    tafsirSummaryAr: 'بيان رابطة الأخوة الإيمانية الوثيقة التي تجمع القلوب، ووجوب السعي في الإصلاح وتوحيد الكلمة.',
    lessonsAr: [
      'رابطة الإيمان أسمى الروابط الإنسانية.',
      'فضل السعي في الصلح بين الناس ورأب الصدع.',
      'تقوى الله مفتاح الرحمة في الدنيا والآخرة.',
    ],
  },
  {
    verseKey: '21:87',
    surahNumber: 21,
    ayahNumber: 87,
    surahNameAr: 'الأنبياء',
    surahNameEn: 'Al-Anbiya',
    textArabic: 'لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    simpleMeaningAr: 'لا معبود بحق إلا أنت وحدك لا شريك لك، تنزهت عن كل نقص، إني كنت مقصراً وظالماً لنفسي بالمعصية.',
    simpleMeaningEn: 'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
    tafsirSummaryAr: 'دعاء ذي النون عليه السلام في بطن الحوت، لم يدع به مكروب إلا فرّج الله عنه لكلمة التوحيد والتنزيه والاعتراف بالذنب.',
    lessonsAr: [
      'دعاء الكرب الأعظم المشتمل على التوحيد والتسبيح والاستغفار.',
      'الاعتراف بالتقصير بداية النجاة ورفع البلاء.',
      'لا ملجأ من الله إلا إليه سبحانه.',
    ],
  },
];

/**
 * Returns the deterministic verse of the day based on the calendar date.
 * Guarantees that refreshing the page never changes the verse throughout the day.
 */
export function getVerseOfTheDay(date: Date = new Date()): DailyVerseItem {
  // Compute day of year (0 to 365)
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - startOfYear.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);

  const index = Math.abs(dayOfYear) % DAILY_VERSES_LIST.length;
  return DAILY_VERSES_LIST[index];
}
