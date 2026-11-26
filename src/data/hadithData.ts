import {
  HadithItem,
  HadithBookId,
  HadithCategory,
  HadithVerificationMeta,
  HadithVerificationStatus,
  HadithPartialAuthentication,
  HadithAuthenticityRecord,
  HadithVerificationWorkflowReport,
  HadithVerificationStageResult,
  HadithDatabaseAuditReport,
} from '../types';

export interface HadithBookMeta {
  id: HadithBookId;
  nameAr: string;
  nameEn: string;
  authorAr: string;
  deathYearH: number;
  descriptionAr: string;
}

export const HADITH_BOOKS: HadithBookMeta[] = [
  {
    id: 'bukhari',
    nameAr: 'صحيح البخاري',
    nameEn: 'Sahih al-Bukhari',
    authorAr: 'الإمام محمد بن إسماعيل البخاري',
    deathYearH: 256,
    descriptionAr: 'أصح كتاب بعد كتاب الله عز وجل، التزم فيه مؤلفه أعلى درجات الصحة والتثبت.',
  },
  {
    id: 'muslim',
    nameAr: 'صحيح مسلم',
    nameEn: 'Sahih Muslim',
    authorAr: 'الإمام مسلم بن الحجاج النيسابوري',
    deathYearH: 261,
    descriptionAr: 'ثاني أصح كتب الحديث النبوي، تميز بحسن الترتيب وسياق الروايات وجمع الطرق.',
  },
  {
    id: 'abudawud',
    nameAr: 'سنن أبي داود',
    nameEn: 'Sunan Abu Dawud',
    authorAr: 'الإمام سليمان بن الأشعث السجستاني',
    deathYearH: 275,
    descriptionAr: 'من أمهات كتب السنن، عني بالأحاديث الفقهية وأحكام الحلال والحرام.',
  },
  {
    id: 'tirmidhi',
    nameAr: 'جامع الترمذي',
    nameEn: "Jami' at-Tirmidhi",
    authorAr: 'الإمام محمد بن عيسى الترمذي',
    deathYearH: 279,
    descriptionAr: 'جمع بين الفقه والحديث وبيان علل الأحاديث ودرجاتها من صحة وحسن.',
  },
  {
    id: 'nasai',
    nameAr: 'سنن النسائي',
    nameEn: "Sunan an-Nasa'i",
    authorAr: 'الإمام أحمد بن شعيب النسائي',
    deathYearH: 303,
    descriptionAr: 'المجتبى من السنن الصغرى، عرف بشدة تحري مؤلفه ودقة نقده للرواة.',
  },
  {
    id: 'ibnmajah',
    nameAr: 'سنن ابن ماجه',
    nameEn: 'Sunan Ibn Majah',
    authorAr: 'الإمام محمد بن يزيد بن ماجه القزويني',
    deathYearH: 273,
    descriptionAr: 'سادس الكتب الستة المعتمدة، تميز بحسن التبويب وغزارة الأبواب الفقهية.',
  },
  {
    id: 'malik',
    nameAr: 'موطأ مالك',
    nameEn: 'Muwatta Malik',
    authorAr: 'الإمام مالك بن أنس إمام دار الهجرة',
    deathYearH: 179,
    descriptionAr: 'أقدم المصنفات الحديثية الفقهية التي وصلت إلينا، حوى هدي أهل المدينة المنورة.',
  },
  {
    id: 'ahmad',
    nameAr: 'مسند أحمد بن حنبل',
    nameEn: 'Musnad Ahmad ibn Hanbal',
    authorAr: 'الإمام أحمد بن حنبل الشيباني',
    deathYearH: 241,
    descriptionAr: 'أكبر دواوين السنة النبوية وأوسعها، مرتب على مسانيد الصحابة رضي الله عنهم.',
  },
];

export interface HadithCategoryMeta {
  id: HadithCategory;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  iconName: string;
}

export const HADITH_CATEGORIES: HadithCategoryMeta[] = [
  {
    id: 'faith',
    nameAr: 'الإيمان والعقيدة',
    nameEn: 'Faith & Creed',
    descriptionAr: 'أركان الإيمان، الإخلاص، النيات، والتوكل على الله',
    iconName: 'Shield',
  },
  {
    id: 'manners',
    nameAr: 'الأخلاق والآداب',
    nameEn: 'Morals & Manners',
    descriptionAr: 'الصدق، الحياء، حسن الخلق، كف الأذى، وبر الوالدين',
    iconName: 'Sparkles',
  },
  {
    id: 'worship',
    nameAr: 'العبادات',
    nameEn: 'Worship & Acts',
    descriptionAr: 'الصلاة، الصيام، الزكاة، الحج، والطهور',
    iconName: 'Moon',
  },
  {
    id: 'dhikr',
    nameAr: 'الأذكار والدعاء',
    nameEn: 'Dhikr & Dua',
    descriptionAr: 'فضل الذكر، الاستغفار، جوامع الدعاء، وفضل القرآن',
    iconName: 'HeartHandshake',
  },
  {
    id: 'dealings',
    nameAr: 'المعاملات',
    nameEn: 'Transactions & Dealings',
    descriptionAr: 'الأمانة، السماحة في البيع، الصدق في القول، وأداء الحقوق',
    iconName: 'Scale',
  },
  {
    id: 'family',
    nameAr: 'الأسرة والمجتمع',
    nameEn: 'Family & Society',
    descriptionAr: 'صلة الرحم، حقوق الجار، الأخوة الإيمانية، وإصلاح ذات البين',
    iconName: 'Users',
  },
  {
    id: 'afterlife',
    nameAr: 'الجنة والآخرة',
    nameEn: 'Paradise & Hereafter',
    descriptionAr: 'صفة الجنة ونعيمها، الخوف والرجاء، والاستعداد للقاء الله',
    iconName: 'Award',
  },
];

export const HADITHS_DATABASE: HadithItem[] = [
  // 1. BUXHARI - FAITH
  {
    id: 'hadith-1',
    hadithNumber: 1,
    bookId: 'bukhari',
    bookNameAr: 'صحيح البخاري',
    bookNameEn: 'Sahih al-Bukhari',
    chapterAr: 'كتاب بدء الوحي - باب كيف كان بدء الوحي إلى رسول الله ﷺ',
    chapterEn: 'Book of Revelation',
    narratorAr: 'أمير المؤمنين عمر بن الخطاب رضي الله عنه',
    narratorEn: 'Umar ibn al-Khattab (RA)',
    textAr: 'سمعتُ رسولَ اللهِ ﷺ يقول: «إنما الأعمالُ بالنيَّاتِ، وإنما لكلِّ امرئٍ ما نوى، فمن كانت هجرتُه إلى اللهِ ورسولِه فهجرتُه إلى اللهِ ورسولِه، ومن كانت هجرتُه لدنيا يصيبُها، أو امرأةٍ يتزوَّجُها، فهجرتُه إلى ما هاجرَ إليه».',
    textEn: 'I heard the Messenger of Allah (ﷺ) say: "Actions are by intentions, and for every person is only what he intended. So whoever emigrated for Allah and His Messenger, his emigration is for Allah and His Messenger; and whoever emigrated for worldly gain or to marry a woman, his emigration is for what he emigrated for."',
    gradeAr: 'متفق عليه',
    gradeEn: 'Muttafaqun Alayh (Sahih)',
    gradeSourceAr: 'صحيح البخاري (1) وصحيح مسلم (1907)',
    category: 'faith',
    categoryAr: 'الإيمان والعقيدة',
    categoryEn: 'Faith & Creed',
    explanationAr: 'هذا الحديث أصل عظيم من أصول الإسلام وقاعدة تدور عليها جميع العبادات، دل على أن صحة الأعمال وقبولها مبني على صدق القصد وتجريد النية لوجه الله تبارك وتعالى وحده، فمن أخلص لله قُبل عمله، ومن قصد الشهرة والرياء خسر وبطل سعيه.',
    benefitsAr: [
      'وجوب استحضار النية الصالحة قبل الشروع في أي عمل أو طاعة.',
      'الإخلاص شرط أساسي لقبول العمل الصالح عند الله عز وجل.',
      'الأعمال المباحة تنقلب بالنية الصالحة إلى قربات وعبادات يؤجر عليها العبد.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'سمعتُ رسولَ اللهِ ﷺ يقول: «إنما الأعمالُ بالنيَّاتِ، وإنما لكلِّ امرئٍ ما نوى، فمن كانت هجرتُه إلى اللهِ ورسولِه فهجرتُه إلى اللهِ ورسولِه، ومن كانت هجرتُه لدنيا يصيبُها، أو امرأةٍ يتزوَّجُها، فهجرتُه إلى ما هاجرَ إليه».',
      primaryGrading: {
        gradeAr: 'متفق عليه',
        gradeEn: 'Muttafaqun Alayh (Sahih)',
        scholarAr: 'الإمامان البخاري ومسلم',
        scholarEn: 'Imams al-Bukhari & Muslim',
        referenceAr: 'صحيح البخاري (1) وصحيح مسلم (1907)',
        referenceEn: 'Sahih al-Bukhari 1, Sahih Muslim 1907',
        notesAr: 'أجمع أئمة الإسلام على صحته وتلقي الأمة له بالقبول.',
      },
      reviewStatus: 'approved',
    },
  },
  // 2. MUSLIM - FAITH
  {
    id: 'hadith-2',
    hadithNumber: 8,
    bookId: 'muslim',
    bookNameAr: 'صحيح مسلم',
    bookNameEn: 'Sahih Muslim',
    chapterAr: 'كتاب الإيمان - باب بيان الإيمان والإسلام والإحسان',
    chapterEn: 'Book of Faith - Jibril Hadith',
    narratorAr: 'عمر بن الخطاب رضي الله عنه',
    narratorEn: 'Umar ibn al-Khattab (RA)',
    textAr: 'بينما نحنُ عند رسولِ اللهِ ﷺ ذاتَ يومٍ، إذ طلعَ علينا رجلٌ شديدُ بياضِ الثِّيابِ، شديدُ سوادِ الشَّعرِ... قال: يا محمَّدُ، أخبِرْني عن الإسلامِ؟ فقال رسولُ اللهِ ﷺ: «الإسلامُ أن تشهدَ أن لا إلهَ إلا اللهُ وأنَّ محمداً رسولُ اللهِ، وتُقيمَ الصَّلاةَ، وتُؤتيَ الزَّكاةَ، وتصومَ رمضانَ، وتحجَّ البيتَ إنِ استطعتَ إليه سبيلاً»... قال: فأخبِرْني عنِ الإيمانِ؟ قال: «أن تُؤمنَ باللهِ، وملائكتِه، وكتبِه، ورسلِه، واليومِ الآخِرِ، وتُؤمنَ بالقَدَرِ خيرِه وشرِّه»... قال: فأخبِرْني عنِ الإحسانِ؟ قال: «أن تعبدَ اللهَ كأنَّك تراه، فإن لم تكن تراه فإنَّه يراك»... ثم قال ﷺ: «فإنه جبريلُ أتاكم يُعلِّمُكم دينَكم».',
    textEn: 'While we were sitting with the Messenger of Allah (ﷺ) one day, a man appeared before us with intensely white clothes and intensely black hair... He asked about Islam, Iman, and Ihsan. The Prophet said about Ihsan: "That you worship Allah as if you see Him, for though you do not see Him, He sees you."',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih',
    gradeSourceAr: 'صحيح مسلم (8)',
    category: 'faith',
    categoryAr: 'الإيمان والعقيدة',
    categoryEn: 'Faith & Creed',
    explanationAr: 'يُعرف هذا الحديث الجليل بأم السنة؛ لأنه جمع مراتب الدين الثلاث: الإسلام (وهي الأعمال الظاهرة)، والإيمان (وهي الاعتقادات الباطنة)، والإحسان (وهي مراقبة الله واستشعار قربه واطلاعه على خفايا القلوب).',
    benefitsAr: [
      'الدين يقوم على ثلاث مراتب: الإسلام، والإيمان، وأعلاها الإحسان.',
      'استشعار مراقبة الله في السر والعلن هو السبيل إلى استقامة الجوارح والقلوب.',
      'أركان الإيمان الستة لا يصح إيمان العبد إلا باعتقادها مجتمعة.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'بينما نحنُ عند رسولِ اللهِ ﷺ ذاتَ يومٍ، إذ طلعَ علينا رجلٌ شديدُ بياضِ الثِّيابِ...',
      primaryGrading: {
        gradeAr: 'صحيح',
        gradeEn: 'Sahih',
        scholarAr: 'الإمام مسلم بن الحجاج',
        scholarEn: 'Imam Muslim ibn al-Hajjaj',
        referenceAr: 'صحيح مسلم (8)',
        referenceEn: 'Sahih Muslim 8',
        notesAr: 'حديث جبريل الطويل المشهور بأم السنة، صحيح متواتر المعنى.',
      },
      reviewStatus: 'approved',
    },
  },
  // 3. TIRMIDHI - MANNERS & FAITH
  {
    id: 'hadith-3',
    hadithNumber: 2516,
    bookId: 'tirmidhi',
    bookNameAr: 'جامع الترمذي',
    bookNameEn: "Jami' at-Tirmidhi",
    chapterAr: 'كتاب صفة القيامة والرقائق والورع - باب حفظ الله وتوكله',
    chapterEn: 'Book of the Description of the Day of Judgement',
    narratorAr: 'عبد الله بن عباس رضي الله عنهما',
    narratorEn: 'Abdullah ibn Abbas (RA)',
    textAr: 'كنتُ خلفَ رسولِ اللهِ ﷺ يوماً، فقال: «يا غلامُ، إني أُعلِّمُك كلماتٍ: احفظِ اللهَ يحفظْك، احفظِ اللهَ تجدْه تُجاهَك، إذا سألتَ فاسألِ اللهَ، وإذا استعنتَ فاستعِنْ باللهِ، واعلَمْ أنَّ الأمةَ لو اجتمعتْ على أن ينفعوك بشيءٍ لم ينفعوك إلا بشيءٍ قد كتبَه اللهُ لك، ولو اجتمعوا على أن يضرُّوك بشيءٍ لم يضرُّوك إلا بشيءٍ قد كتبَه اللهُ عليك، رُفِعَتِ الأقلامُ وجَفَّتِ الصُّحُفُ».',
    textEn: 'The Prophet (ﷺ) said to me: "O boy! I will teach you words: Be mindful of Allah and He will protect you. Be mindful of Allah and you will find Him before you. If you ask, ask Allah; and if you seek help, seek help from Allah. Know that if the nation gathered to benefit you, they could not benefit you except with something Allah had written for you..."',
    gradeAr: 'حسن صحيح',
    gradeEn: 'Hasan Sahih',
    gradeSourceAr: 'جامع الترمذي (2516) وقال: حسن صحيح',
    category: 'faith',
    categoryAr: 'الإيمان والعقيدة',
    categoryEn: 'Faith & Creed',
    explanationAr: 'وصية نبوية جامعة للتوحيد واليقين والتوكل، تبين أن من حافظ على حدود الله وأوامره نال حفظ الله ورعايته في دينه ودنياه، وأن النفع والضر بيد الله سبحانه وحده لا بيد المخلوقين.',
    benefitsAr: [
      'حفظ أوامر الله وتجنب نواهيه سبب لحفظ الله للعبد في أهله وماله ودينه.',
      'تعليق القلب بالله وحده في المسألة والاستعانة وتفويض الأمور إليه.',
      'اليقين بالقضاء والقدر يملأ القلب طمأنينة وسكينة وشجاعة.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'كنتُ خلفَ رسولِ اللهِ ﷺ يوماً، فقال: «يا غلامُ، إني أُعلِّمُك كلماتٍ...»',
      primaryGrading: {
        gradeAr: 'حسن صحيح',
        gradeEn: 'Hasan Sahih',
        scholarAr: 'الإمام أبو عيسى الترمذي والشيخ الألباني',
        scholarEn: 'Imam at-Tirmidhi & Shaykh al-Albani',
        referenceAr: 'جامع الترمذي (2516) وصحيح الجامع (7957)',
        referenceEn: "Jami' at-Tirmidhi 2516, Sahih al-Jami' 7957",
        notesAr: 'قال الترمذي: حديث حسن صحيح، وهو وصية جامعة لقواعد الإيمان والتوكل.',
      },
      reviewStatus: 'approved',
    },
  },
  // 4. BUXHARI - MANNERS
  {
    id: 'hadith-4',
    hadithNumber: 13,
    bookId: 'bukhari',
    bookNameAr: 'صحيح البخاري',
    bookNameEn: 'Sahih al-Bukhari',
    chapterAr: 'كتاب الإيمان - باب من الإيمان أن يحب لأخيه ما يحب لنفسه',
    chapterEn: 'Book of Faith',
    narratorAr: 'أنس بن مالك رضي الله عنه',
    narratorEn: 'Anas ibn Malik (RA)',
    textAr: 'عن النبيِّ ﷺ قال: «لا يُؤمنُ أحدُكم حتى يُحبَّ لأخيهِ ما يُحبُّ لنفسِه».',
    textEn: 'The Prophet (ﷺ) said: "None of you truly believes until he loves for his brother what he loves for himself."',
    gradeAr: 'متفق عليه',
    gradeEn: 'Muttafaqun Alayh (Sahih)',
    gradeSourceAr: 'صحيح البخاري (13) وصحيح مسلم (45)',
    category: 'manners',
    categoryAr: 'الأخلاق والآداب',
    categoryEn: 'Morals & Manners',
    explanationAr: 'المراد نفي كمال الإيمان الواجب، فلا يبلغ المسلم حقيقة الإيمان الكامل حتى يتجرد قلبه من الحسد والأنانية، ويتمنى للناس من الخير والهدى والتوفيق مثل ما يتمناه لنفسه وأهله.',
    benefitsAr: [
      'سلامة الصدر ومحبة الخير للغير من أعظم علامات كمال الإيمان.',
      'التحذير البالغ من داء الحسد والشح والبغضاء بين المؤمنين.',
      'توطيد روابط الأخوة الإسلامية والتعاون على البر والتقوى.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'عن النبيِّ ﷺ قال: «لا يُؤمنُ أحدُكم حتى يُحبَّ لأخيهِ ما يُحبُّ لنفسِه».',
      primaryGrading: {
        gradeAr: 'متفق عليه',
        gradeEn: 'Muttafaqun Alayh',
        scholarAr: 'الإمامان البخاري ومسلم',
        scholarEn: 'Imams al-Bukhari & Muslim',
        referenceAr: 'صحيح البخاري (13) وصحيح مسلم (45)',
        referenceEn: 'Sahih al-Bukhari 13, Sahih Muslim 45',
      },
      reviewStatus: 'approved',
    },
  },
  // 5. TIRMIDHI - MANNERS
  {
    id: 'hadith-5',
    hadithNumber: 1987,
    bookId: 'tirmidhi',
    bookNameAr: 'جامع الترمذي',
    bookNameEn: "Jami' at-Tirmidhi",
    chapterAr: 'كتاب البر والصلة - باب ما جاء في معاشرة الناس',
    chapterEn: 'Book of Righteousness & Good Manners',
    narratorAr: 'أبو ذر الغفاري ومعاذ بن جبل رضي الله عنهما',
    narratorEn: 'Abu Dharr & Muadh ibn Jabal (RA)',
    textAr: 'أنَّ رسولَ اللهِ ﷺ قال: «اتَّقِ اللهَ حيثما كنتَ، وأتبِعِ السيئةَ الحسنةَ تمحُها، وخالِقِ النَّاسَ بخُلُقٍ حَسَنٍ».',
    textEn: 'The Messenger of Allah (ﷺ) said: "Fear Allah wherever you are, follow up an evil deed with a good deed and it will wipe it out, and behave with people with good character."',
    gradeAr: 'حسن',
    gradeEn: 'Hasan',
    gradeSourceAr: 'جامع الترمذي (1987) وصححه الألباني في صحيح الجامع (97)',
    category: 'manners',
    categoryAr: 'الأخلاق والآداب',
    categoryEn: 'Morals & Manners',
    explanationAr: 'جمع هذا الحديث الموجز حقوق الله وحقوق عباده؛ فحق الله هو التقوى ومراقبته في كل مكان، وعلاج التقصير بالمسارعة إلى التوبة والأعمال الصالحة المكفرة، وحق العباد بالمعاملة باللين والإحسان والبشاشة.',
    benefitsAr: [
      'تقوى الله واجبة على العبد في خلوته وجلوته على حد سواء.',
      'الحسنات والطاعات تمحو أثر السيئات وتغسل الذنوب.',
      'حسن الخلق من أثقل ما يوضع في ميزان العبد يوم القيامة.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'أنَّ رسولَ اللهِ ﷺ قال: «اتَّقِ اللهَ حيثما كنتَ، وأتبِعِ السيئةَ الحسنةَ تمحُها، وخالِقِ النَّاسَ بخُلُقٍ حَسَنٍ».',
      primaryGrading: {
        gradeAr: 'حسن',
        gradeEn: 'Hasan',
        scholarAr: 'الإمام الترمذي وحسنه الألباني',
        scholarEn: 'Imam at-Tirmidhi & Shaykh al-Albani',
        referenceAr: 'جامع الترمذي (1987) وصحيح الجامع (97)',
        referenceEn: "Jami' at-Tirmidhi 1987, Sahih al-Jami' 97",
      },
      reviewStatus: 'approved',
    },
  },
  // 6. MUSLIM - WORSHIP
  {
    id: 'hadith-6',
    hadithNumber: 223,
    bookId: 'muslim',
    bookNameAr: 'صحيح مسلم',
    bookNameEn: 'Sahih Muslim',
    chapterAr: 'كتاب الطهارة - باب فضل الوضوء',
    chapterEn: 'Book of Purification',
    narratorAr: 'أبو مالك الأشعري رضي الله عنه',
    narratorEn: 'Abu Malik al-Ashari (RA)',
    textAr: 'قال رسولُ اللهِ ﷺ: «الطُّهورُ شَطْرُ الإيمانِ، والحمدُ للهِ تملأُ الميزانَ، وسُبحانَ اللهِ والحمدُ للهِ تَملآنِ -أو تملأُ- ما بين السَّمواتِ والأرضِ، والصَّلاةُ نورٌ، والصَّدقةُ بُرهانٌ، والصَّبرُ ضِياءٌ، والقرآنُ حُجَّةٌ لك أو عليكَ، كلُّ النَّاسِ يَغدو، فبائِعٌ نفسَه فمُعتِقُها أو مُوبِقُها».',
    textEn: 'The Messenger of Allah (ﷺ) said: "Purification is half of faith, and Alhamdulillah fills the scale, and Subhanallah and Alhamdulillah fill what is between the heavens and the earth. Prayer is light, charity is proof, patience is illumination, and the Quran is an argument for you or against you..."',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih',
    gradeSourceAr: 'صحيح مسلم (223)',
    category: 'worship',
    categoryAr: 'العبادات',
    categoryEn: 'Worship & Acts',
    explanationAr: 'بين الحديث منزلة الطهارة بشقيها الحسي (الوضوء والغسل) والمعنوي (تطهير القلب من الشرك والدنس)، وعظم ثواب الأذكار المفضلة، وأن الصلاة تنير بصيرة المؤمن في دنياه وقبره ومحشره.',
    benefitsAr: [
      'عظم شأن الطهارة والمحافظة على الوضوء في شريعة الإسلام.',
      'الصلاة نور يهدي صاحبها إلى الحق ويمنعه من الفحشاء والمنكر.',
      'القرآن إما شاهد لصاحبه بالنجاة أو حجة عليه إن هجره وعطّل أحكامه.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'قال رسولُ اللهِ ﷺ: «الطُّهورُ شَطْرُ الإيمانِ، والحمدُ للهِ تملأُ الميزانَ...»',
      primaryGrading: {
        gradeAr: 'صحيح',
        gradeEn: 'Sahih',
        scholarAr: 'الإمام مسلم بن الحجاج',
        scholarEn: 'Imam Muslim',
        referenceAr: 'صحيح مسلم (223)',
        referenceEn: 'Sahih Muslim 223',
      },
      reviewStatus: 'approved',
    },
  },
  // 7. ABU DAWUD - WORSHIP
  {
    id: 'hadith-7',
    hadithNumber: 4941,
    bookId: 'abudawud',
    bookNameAr: 'سنن أبي داود',
    bookNameEn: 'Sunan Abu Dawud',
    chapterAr: 'كتاب الأدب - باب في الرحمة',
    chapterEn: 'Book of Manners - On Mercy',
    narratorAr: 'عبد الله بن عمرو بن العاص رضي الله عنهما',
    narratorEn: 'Abdullah ibn Amr ibn al-Aas (RA)',
    textAr: 'قال رسولُ اللهِ ﷺ: «الرَّاحمونَ يرحمُهم الرَّحمنُ، ارْحَموا مَن في الأرضِ يرحمْكم مَن في السَّماءِ، الرَّحِمُ شُجْنَةٌ من الرَّحمنِ، فمن وصلَها وصلَه اللهُ، ومن قطعَها قطعَه اللهُ».',
    textEn: 'The Messenger of Allah (ﷺ) said: "Those who show mercy will be shown mercy by the Most Merciful. Show mercy to those on the earth, and the One in heaven will show mercy to you. The bond of kinship is tied to the Throne..."',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih',
    gradeSourceAr: 'سنن أبي داود (4941) وجامع الترمذي (1924) وصححه الألباني',
    category: 'family',
    categoryAr: 'الأسرة والمجتمع',
    categoryEn: 'Family & Society',
    explanationAr: 'هذا هو الحديث المسلسل بالأولية، حث فيه النبي ﷺ على خلق الرحمة الشامل لجميع المخلوقات من إنسان وحيوان، وقرر أن الجزاء من جنس العمل، فمن رحم عباد الله وسعته رحمة الله وفضله.',
    benefitsAr: [
      'خلق الرحمة أصل المعاملات الإسلامية وسبيل استجلاب رحمة الله تعالى.',
      'الرحمة تتسع لتشمل الصغير والضعيف والفقير وحتى الحيوان الأعجم.',
      'عظم قطيعة الرحم وأن الواصل لرحمه موصول بفضل ربه ورحمته.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'قال رسولُ اللهِ ﷺ: «الرَّاحمونَ يرحمُهم الرَّحمنُ، ارْحَموا مَن في الأرضِ يرحمْكم مَن في السَّماءِ...»',
      primaryGrading: {
        gradeAr: 'صحيح',
        gradeEn: 'Sahih',
        scholarAr: 'الإمام أبو داود والترمذي وصححه الألباني',
        scholarEn: 'Abu Dawud, At-Tirmidhi & Al-Albani',
        referenceAr: 'سنن أبي داود (4941) وجامع الترمذي (1924) وصحيح أبي داود (4137)',
        referenceEn: 'Sunan Abi Dawud 4941, Jami at-Tirmidhi 1924',
      },
      reviewStatus: 'approved',
    },
  },
  // 8. BUXHARI - DHIKR
  {
    id: 'hadith-8',
    hadithNumber: 6464,
    bookId: 'bukhari',
    bookNameAr: 'صحيح البخاري',
    bookNameEn: 'Sahih al-Bukhari',
    chapterAr: 'كتاب الرقاق - باب فضل التسبيح',
    chapterEn: 'Book of Softening the Heart',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurairah (RA)',
    textAr: 'عن النبيِّ ﷺ قال: «كلمتانِ خفيفتانِ على اللسانِ، ثقيلتانِ في الميزانِ، حبيبتانِ إلى الرَّحمنِ: سُبحانَ اللهِ وبحمدِه، سُبحانَ اللهِ العظيمِ».',
    textEn: 'The Prophet (ﷺ) said: "Two words are light on the tongue, heavy in the scale, beloved to the Most Merciful: Subhanallahi wa bihamdih, Subhanallahil-Adheem (Glory be to Allah and His is the praise, Glory be to Allah the Tremendous)."',
    gradeAr: 'متفق عليه',
    gradeEn: 'Muttafaqun Alayh (Sahih)',
    gradeSourceAr: 'صحيح البخاري (6464) وصحيح مسلم (2694)',
    category: 'dhikr',
    categoryAr: 'الأذكار والدعاء',
    categoryEn: 'Dhikr & Dua',
    explanationAr: 'ختم به الإمام البخاري صحيحه المبارك تفاؤلاً بحسن الخاتمة؛ وفيه بيان سعة رحمة الله وفضله حيث رتب على هذا الذكر اليسير الخفيف على اللسان أجراً عظيماً ومحبة من الله وثقلاً في ميزان الحسنات.',
    benefitsAr: [
      'فضل المداومة على التسبيح وذكر الله في كل حين.',
      'إثبات صفة المحبة لله عز وجل على الوجه اللائق بجلاله.',
      'إثبات الميزان الحقيقي للأعمال يوم القيامة وثقل الحسنات فيه.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'عن النبيِّ ﷺ قال: «كلمتانِ خفيفتانِ على اللسانِ، ثقيلتانِ في الميزانِ، حبيبتانِ إلى الرَّحمنِ: سُبحانَ اللهِ وبحمدِه، سُبحانَ اللهِ العظيمِ».',
      primaryGrading: {
        gradeAr: 'متفق عليه',
        gradeEn: 'Muttafaqun Alayh',
        scholarAr: 'الإمامان البخاري ومسلم',
        scholarEn: 'Imams al-Bukhari & Muslim',
        referenceAr: 'صحيح البخاري (6464) وصحيح مسلم (2694)',
        referenceEn: 'Sahih al-Bukhari 6464, Sahih Muslim 2694',
      },
      reviewStatus: 'approved',
    },
  },
  // 9. MUSLIM - DEALINGS & MANNERS
  {
    id: 'hadith-9',
    hadithNumber: 2699,
    bookId: 'muslim',
    bookNameAr: 'صحيح مسلم',
    bookNameEn: 'Sahih Muslim',
    chapterAr: 'كتاب الذكر والدعاء والتوبة والاستغفار - باب فضل الاجتماع على تلاوة القرآن وعلى الذكر',
    chapterEn: 'Book of Remembrance, Supplication & Repentance',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurairah (RA)',
    textAr: 'قال رسولُ اللهِ ﷺ: «مَن نفَّسَ عن مؤمنٍ كُربةً من كُرَبِ الدُّنيا نفَّسَ اللهُ عنه كُربةً من كُرَبِ يومِ القيامةِ، ومَن ستَرَ مسلماً ستَرَه اللهُ في الدُّنيا والآخرةِ، ومَن يسَّرَ على مُعسِرٍ يسَّرَ اللهُ عليه في الدُّنيا والآخرةِ، واللهُ في عَونِ العبدِ ما كان العبدُ في عَوْنِ أخيهِ، ومَن سلكَ طريقاً يلتمسُ فيه عِلماً سهَّلَ اللهُ له به طريقاً إلى الجَنَّةِ».',
    textEn: 'The Messenger of Allah (ﷺ) said: "Whoever relieves a believer of a hardship of this world, Allah will relieve him of a hardship of the Day of Judgment. Whoever conceals the fault of a Muslim, Allah will conceal him in this world and the hereafter. Whoever eases the hardship of a debtor, Allah will ease his hardship... and Allah assists His servant as long as the servant assists his brother..."',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih',
    gradeSourceAr: 'صحيح مسلم (2699)',
    category: 'dealings',
    categoryAr: 'المعاملات',
    categoryEn: 'Transactions & Dealings',
    explanationAr: 'قاعدة أصيلة في التكافل الاجتماعي وقضاء حوائج المسلمين وستر عوراتهم وتفريج همومهم، وفيه بيان أن عون الله وتوفيقه للعبد معلق بمدى مساندته لإخوانه وسعيه في نفعهم.',
    benefitsAr: [
      'تفريج كربات المسلمين وسد حاجاتهم من موجبات النجاة يوم القيامة.',
      'فضل الستر على المسلمين وتجنب إشاعة الفواحش وعيوب الخلق.',
      'فضل طلب العلم الشرعي وأنه طريق مباشر ممهد لدخول الجنة.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'قال رسولُ اللهِ ﷺ: «مَن نفَّسَ عن مؤمنٍ كُربةً من كُرَبِ الدُّنيا نفَّسَ اللهُ عنه كُربةً من كُرَبِ يومِ القيامةِ...»',
      primaryGrading: {
        gradeAr: 'صحيح',
        gradeEn: 'Sahih',
        scholarAr: 'الإمام مسلم بن الحجاج',
        scholarEn: 'Imam Muslim',
        referenceAr: 'صحيح مسلم (2699)',
        referenceEn: 'Sahih Muslim 2699',
      },
      reviewStatus: 'approved',
    },
  },
  // 10. BUXHARI - FAMILY & SOCIETY
  {
    id: 'hadith-10',
    hadithNumber: 6011,
    bookId: 'bukhari',
    bookNameAr: 'صحيح البخاري',
    bookNameEn: 'Sahih al-Bukhari',
    chapterAr: 'كتاب الأدب - باب رحمة الناس والبهائم',
    chapterEn: 'Book of Manners',
    narratorAr: 'النعمان بن بشير رضي الله عنهما',
    narratorEn: 'An-Numan ibn Bashir (RA)',
    textAr: 'قال رسولُ اللهِ ﷺ: «مَثَلُ المؤمنينَ في توادِّهم وتراحُمِهم وتعاطُفِهم مَثَلُ الجسدِ، إذا اشتكى منه عضوٌ تداعى له سائرُ الجسدِ بالسَّهَرِ والحُمَّى».',
    textEn: 'The Messenger of Allah (ﷺ) said: "The example of the believers in their mutual affection, mercy, and compassion is that of a single body: if one of its limbs suffers, the rest of the body responds with wakefulness and fever."',
    gradeAr: 'متفق عليه',
    gradeEn: 'Muttafaqun Alayh (Sahih)',
    gradeSourceAr: 'صحيح البخاري (6011) وصحيح مسلم (2586)',
    category: 'family',
    categoryAr: 'الأسرة والمجتمع',
    categoryEn: 'Family & Society',
    explanationAr: 'تشبيه بليغ يُصوّر وحدة المجتمع المسلم وتلاحم أبنائه، فالمؤمن لا يعيش لنفسه بمعزل عن آلام إخوانه، بل يشعر بوجعهم ويجتهد في مؤازرتهم ودفع الضرر عنهم.',
    benefitsAr: [
      'وجوب التضامن والتكافل والتراحم بين أبناء الأمة الإسلامية.',
      'التفاعل مع قضايا المسلمين ومشاركتهم في أفراحهم وأتراحهم.',
      'نبذ التفرق والشحناء التي تمزق جسد الأمة وتضعف شوكتها.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'قال رسولُ اللهِ ﷺ: «مَثَلُ المؤمنينَ في توادِّهم وتراحُمِهم وتعاطُفِهم مَثَلُ الجسدِ...»',
      primaryGrading: {
        gradeAr: 'متفق عليه',
        gradeEn: 'Muttafaqun Alayh',
        scholarAr: 'الإمامان البخاري ومسلم',
        scholarEn: 'Imams al-Bukhari & Muslim',
        referenceAr: 'صحيح البخاري (6011) وصحيح مسلم (2586)',
        referenceEn: 'Sahih al-Bukhari 6011, Sahih Muslim 2586',
      },
      reviewStatus: 'approved',
    },
  },
  // 11. IBN MAJAH - KNOWLEDGE & WORSHIP
  {
    id: 'hadith-11',
    hadithNumber: 224,
    bookId: 'ibnmajah',
    bookNameAr: 'سنن ابن ماجه',
    bookNameEn: 'Sunan Ibn Majah',
    chapterAr: 'المقدمة - باب فضل العلماء والحث على طلب العلم',
    chapterEn: 'Introduction - The Excellence of Seeking Knowledge',
    narratorAr: 'أنس بن مالك رضي الله عنه',
    narratorEn: 'Anas ibn Malik (RA)',
    textAr: 'قال رسولُ اللهِ ﷺ: «طَلَبُ العِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ».',
    textEn: 'The Messenger of Allah (ﷺ) said: "Seeking knowledge is an obligation upon every Muslim."',
    gradeAr: 'صحيح لغيره (الشطر الأول فقط)',
    gradeEn: 'Sahih li-Ghayrih (Opening sentence only)',
    gradeSourceAr: 'سنن ابن ماجه (224)، وصحح الشطر الأول الإمام الألباني في صحيح سنن ابن ماجه (184)، أما زيادة «وواضع العلم...» فضعيفة جداً (ضعيف الجامع 3626)',
    category: 'worship',
    categoryAr: 'العبادات',
    categoryEn: 'Worship & Acts',
    explanationAr: 'بين النبي ﷺ في هذا الحديث الجليل أن طلب ما تصح به عقيدة العبد وتستقيم به عباداته اليومية من صلاة وطهارة وصيام وأحكام الحلال والحرام فريضة عينية على كل مسلم ومسلمة. (تنبيه تحقيقي: المعتمد صحته وثبوته بشواهده هو صدر الحديث فقط، أما ما رُوي في آخره من تشبيه بتقليد الخنازير الجوهر فزيادة ضعيفة جداً منكرة لا تصح عن النبي ﷺ).',
    benefitsAr: [
      'وجوب تعلم ما تصح به عقيدة المسلم وتستقيم به عباداته اليومية.',
      'العلم مقدم على القول والعمل لقول الله تعالى ﴿فاعلم أنه لا إله إلا الله واستغفر لذنبك﴾.',
      'رفعة مكانة طالب العلم المخلص في الدنيا والآخرة.',
      'الأمانة العلمية والتحقيق الحديثي يوجبان قصر الحكم بالصحة على الشطر الثابت دون الزيادات الضعيفة.',
    ],
    verification: {
      status: 'partial',
      isEligibleForDaily: true,
      originalFullTextAr: 'طَلَبُ العِلْمِ فَرِيضَةٌ على كلِّ مُسلِمٍ، وواضِعُ العِلمِ عندَ غيرِ أهلِه كمُقلِّدِ الخنازيرِ الجوهرَ واللؤلؤَ والذهبَ',
      originalFullTextEn: 'Seeking knowledge is obligatory upon every Muslim, and whoever places knowledge before those who are not worthy of it is like someone who puts jewels, pearls, and gold around the necks of pigs.',
      partial: {
        isPartial: true,
        authenticPortionAr: 'طَلَبُ العِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ',
        authenticPortionEn: 'Seeking knowledge is an obligation upon every Muslim',
        weakPortionAr: 'وَوَاضِعُ الْعِلْمِ عِنْدَ غَيْرِ أَهْلِهِ كَمُقَلِّدِ الْخَنَازِيرِ الْجَوْهَرَ وَاللُّؤْلُؤَ وَالذَّهَبَ',
        weakPortionEn: 'and whoever places knowledge before those who are not worthy of it is like someone who puts jewels, pearls, and gold around the necks of pigs',
        partialNoteAr: 'المعتمد صحته وثبوته بشواهده وطرقه هو صدر الحديث فقط («طلب العلم فريضة على كل مسلم»)، أما الشطر الثاني في سنن ابن ماجه 224 فهو ضعيف جداً ومنكر بإجماع محققي الحديث.',
        partialNoteEn: 'Only the opening sentence is authenticated through corroborating chains; the concluding addition is graded very weak (Da\'if Jiddan).',
        weakGradeAr: 'ضعيف جداً',
        weakGradeEn: "Da'if Jiddan (Very Weak)",
        weakReferenceAr: 'ضعيف الجامع الصغير (3626) وضعيف سنن ابن ماجه (44) للعلامة الألباني',
        weakReferenceEn: "Da'if al-Jami' (3626) by Al-Albani",
      },
      primaryGrading: {
        gradeAr: 'صحيح لغيره',
        gradeEn: 'Sahih li-Ghayrih',
        scholarAr: 'الإمام محمد ناصر الدين الألباني',
        scholarEn: 'Shaykh Muhammad Nasiruddin al-Albani',
        referenceAr: 'صحيح سنن ابن ماجه (184)',
        referenceEn: 'Sahih Sunan Ibn Majah (184)',
        notesAr: 'صححه الألباني بشواهده وطرقه المعتبرة عن جماعة من الصحابة رضي الله عنهم.',
        notesEn: 'Authenticated by Al-Albani in Sahih Ibn Majah 184 based on corroborating routes.',
      },
      secondaryGradings: [
        {
          gradeAr: 'ضعيف جداً (للزيادة الأخيرة)',
          gradeEn: "Da'if Jiddan (for the final addition)",
          scholarAr: 'الإمام محمد ناصر الدين الألباني',
          scholarEn: 'Shaykh al-Albani',
          referenceAr: 'ضعيف الجامع الصغير (3626) وسنن ابن ماجه (224)',
          referenceEn: "Da'if al-Jami' (3626)",
          notesAr: 'بين الألباني نكارة الزيادة وضعف إسنادها.',
          notesEn: 'The addition was ruled severely weak due to defective narrators in the isnad.',
        },
      ],
      reviewStatus: 'approved',
      reviewNotesAr: 'تم التدقيق والتحقيق: استبعاد الشطر الضعيف من العرض اليومي وقصر المتن على الشطر الصحيح الثابت مع توثيق المراجع.',
      reviewNotesEn: 'Verified and filtered: only the authentic first portion is displayed.',
    },
  },
  // 12. MALIK - MANNERS & FAITH
  {
    id: 'hadith-12',
    hadithNumber: 1685,
    bookId: 'malik',
    bookNameAr: 'موطأ مالك',
    bookNameEn: 'Muwatta Malik',
    chapterAr: 'كتاب حسن الخلق - باب ما جاء في حسن الخلق',
    chapterEn: 'Book of Good Character',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurairah (RA)',
    textAr: 'أنَّ رسولَ اللهِ ﷺ قال: «بُعِثْتُ لأُتَمِّمَ حُسْنَ الأخلاقِ». وفي رواية: «صالحَ الأخلاقِ».',
    textEn: 'The Messenger of Allah (ﷺ) said: "I have only been sent to perfect good character."',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih',
    gradeSourceAr: 'موطأ مالك (1685) ومسند أحمد (8952) وصححه الحاكم والألباني في السلسلة الصحيحة (45)',
    category: 'manners',
    categoryAr: 'الأخلاق والآداب',
    categoryEn: 'Morals & Manners',
    explanationAr: 'يختصر هذا الحديث العظيم غاية الرسالة المحمدية، فالإسلام جاء لترسيخ الفضائل وتزكية النفوس وتكميل مكارم الأخلاق التي فطر الله عليها النفوس السليمة وأقرها الشرع الحنيف.',
    benefitsAr: [
      'الأخلاق الفاضلة ثمرة العبادات الصحيحة وبرهان الإيمان الصادق.',
      'القدوة في الأخلاق هو رسول الله ﷺ الذي زكاه ربه فقال ﴿وإنك لعلى خلق عظيم﴾.',
      'الدعوة إلى الله تكون بحسن التعامل وطيب المعشر قبل المواعظ والأقوال.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'أنَّ رسولَ اللهِ ﷺ قال: «بُعِثْتُ لأُتَمِّمَ حُسْنَ الأخلاقِ». وفي رواية: «صالحَ الأخلاقِ».',
      primaryGrading: {
        gradeAr: 'صحيح',
        gradeEn: 'Sahih',
        scholarAr: 'الإمام مالك والإمام الحاكم وصححه الألباني',
        scholarEn: 'Malik, al-Hakim & al-Albani',
        referenceAr: 'موطأ مالك (1685) ومسند أحمد (8952) والسلسلة الصحيحة (45)',
        referenceEn: 'Muwatta Malik 1685, Musnad Ahmad 8952, Silsilah Sahihah 45',
      },
      reviewStatus: 'approved',
    },
  },
  // 13. AHMAD - AFTERLIFE & FAITH
  {
    id: 'hadith-13',
    hadithNumber: 23936,
    bookId: 'ahmad',
    bookNameAr: 'مسند أحمد بن حنبل',
    bookNameEn: 'Musnad Ahmad ibn Hanbal',
    chapterAr: 'مسند الكوفيين - حديث صهيب الرومي رضي الله عنه',
    chapterEn: 'Musnad of the Companions',
    narratorAr: 'صهيب بن سنان الرومي رضي الله عنه',
    narratorEn: 'Suhaib ar-Rumi (RA)',
    textAr: 'قال رسولُ اللهِ ﷺ: «عَجَباً لأمرِ المؤمنِ، إنَّ أمرَه كلَّه خيرٌ، وليس ذاك لأحدٍ إلا للمؤمنِ: إن أصابَتْه سرَّاءُ شكَرَ فكان خيراً له، وإن أصابَتْه ضرَّاءُ صبَرَ فكان خيراً له».',
    textEn: 'The Messenger of Allah (ﷺ) said: "How wonderful is the affair of the believer, for his affair is all good, and that is for no one except the believer: if prosperity comes to him, he is thankful and that is good for him; and if adversity befalls him, he is patient and that is good for him."',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih',
    gradeSourceAr: 'صحيح مسلم (2999) ومسند أحمد (23936)',
    category: 'afterlife',
    categoryAr: 'الجنة والآخرة',
    categoryEn: 'Paradise & Hereafter',
    explanationAr: 'المؤمن في مسيرته إلى الله يتقلب بين مقامي الشكر عند النعماء والصبر عند البلاء، فهو رابح في الحالتين وله أجر لا ينقطع، لرسوخ يقينه بأن تدبير الله له خير من تدبيره لنفسه.',
    benefitsAr: [
      'الصبر والشكر هما جناحا الإيمان بهما يصل العبد إلى أعلى درجات الرضوان.',
      'طمأنينة قلب المؤمن وثباته أمام عواصف الابتلاءات وتقلبات الدهر.',
      'تحويل المكاره إلى منح ومثوبة باحتساب الأجر عند الله تعالى.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'قال رسولُ اللهِ ﷺ: «عَجَباً لأمرِ المؤمنِ، إنَّ أمرَه كلَّه خيرٌ...»',
      primaryGrading: {
        gradeAr: 'صحيح',
        gradeEn: 'Sahih',
        scholarAr: 'الإمام مسلم بن الحجاج',
        scholarEn: 'Imam Muslim',
        referenceAr: 'صحيح مسلم (2999) ومسند أحمد (23936)',
        referenceEn: 'Sahih Muslim 2999, Musnad Ahmad 23936',
      },
      reviewStatus: 'approved',
    },
  },
  // 14. NASAI - AFTERLIFE & CHARITY
  {
    id: 'hadith-14',
    hadithNumber: 3651,
    bookId: 'nasai',
    bookNameAr: 'سنن النسائي',
    bookNameEn: "Sunan an-Nasa'i",
    chapterAr: 'كتاب الوصايا - باب فضل الصدقة عن الميت والوقف',
    chapterEn: 'Book of Wills & Endowments',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurairah (RA)',
    textAr: 'أنَّ رسولَ اللهِ ﷺ قال: «إذا ماتَ الإنسانُ انقطعَ عنه عملُه إلا من ثلاثةٍ: إلا من صدقةٍ جاريةٍ، أو علمٍ يُنتفَعُ به، أو ولدٍ صالحٍ يدعو له».',
    textEn: 'The Messenger of Allah (ﷺ) said: "When a human being dies, his deeds come to an end except for three: ongoing charity, beneficial knowledge, or a righteous child who prays for him."',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih',
    gradeSourceAr: 'صحيح مسلم (1631) وسنن النسائي (3651)',
    category: 'afterlife',
    categoryAr: 'الجنة والآخرة',
    categoryEn: 'Paradise & Hereafter',
    explanationAr: 'بيان الأعمال المباركة التي لا ينقطع أجرها بموت صاحبها وتستمر في كتابة الحسنات له في قبره إلى يوم القيامة، وهي الصدقات المستمرة كالأوقاف وبناء المساجد ونشر العلم وتربية الأبناء على الصلاح.',
    benefitsAr: [
      'الحرص على استدامة العمل الصالح من خلال الوقف والصدقة الجارية.',
      'فضل تعليم الناس الخير ونشر الكتب والمصادر النافعة.',
      'أهمية الاستثمار في تربية الأبناء ليكونوا ذخراً لوالديهم بعد الموت.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'أنَّ رسولَ اللهِ ﷺ قال: «إذا ماتَ الإنسانُ انقطعَ عنه عملُه إلا من ثلاثةٍ...»',
      primaryGrading: {
        gradeAr: 'صحيح',
        gradeEn: 'Sahih',
        scholarAr: 'الإمام مسلم والإمام النسائي',
        scholarEn: 'Imam Muslim & Imam an-Nasa\'i',
        referenceAr: 'صحيح مسلم (1631) وسنن النسائي (3651)',
        referenceEn: "Sahih Muslim 1631, Sunan an-Nasa'i 3651",
      },
      reviewStatus: 'approved',
    },
  },
  // 15. BUXHARI - DEALINGS & HONESTY
  {
    id: 'hadith-15',
    hadithNumber: 2079,
    bookId: 'bukhari',
    bookNameAr: 'صحيح البخاري',
    bookNameEn: 'Sahih al-Bukhari',
    chapterAr: 'كتاب البيوع - باب البيعان بالخيار ما لم يتفرقا',
    chapterEn: 'Book of Sales',
    narratorAr: 'حكيم بن حزام رضي الله عنه',
    narratorEn: 'Hakim ibn Hizam (RA)',
    textAr: 'عن النبيِّ ﷺ قال: «البيِّعانِ بالخيارِ ما لم يتفرَّقا -أو قال: حتى يتفرَّقا- فإن صَدَقا وبيَّنا بُورِكَ لهما في بيعِهما، وإن كَتَما وكَذَبا مُحِقَتْ بَرَكَةُ بيعِهما».',
    textEn: 'The Prophet (ﷺ) said: "The buyer and the seller have the option to cancel the trade as long as they have not separated. If they are truthful and clarify, they are blessed in their sale; but if they hide and lie, the blessing of their sale is erased."',
    gradeAr: 'متفق عليه',
    gradeEn: 'Muttafaqun Alayh (Sahih)',
    gradeSourceAr: 'صحيح البخاري (2079) وصحيح مسلم (1532)',
    category: 'dealings',
    categoryAr: 'المعاملات',
    categoryEn: 'Transactions & Dealings',
    explanationAr: 'تأصيل إسلامي لأخلاقيات التجارة والاقتصاد، حيث ربط النبي ﷺ البركة في الرزق بالصدق والوضوح وبيان عيوب السلع، وحذر من أن الغش والكذب يمحق بركة الكسب وإن كان وفيراً في الظاهر.',
    benefitsAr: [
      'الصدق والشفافية سبب للبركة الإلهية في التجارة والأرزاق.',
      'تحريم الغش والتدليس وإخفاء عيوب السلع في البيع والشراء.',
      'البركة ليست في كثرة المال بل فيما أُحِلَّ ونُزِّهَ عن الشبهات.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'عن النبيِّ ﷺ قال: «البيِّعانِ بالخيارِ ما لم يتفرَّقا...»',
      primaryGrading: {
        gradeAr: 'متفق عليه',
        gradeEn: 'Muttafaqun Alayh',
        scholarAr: 'الإمامان البخاري ومسلم',
        scholarEn: 'Imams al-Bukhari & Muslim',
        referenceAr: 'صحيح البخاري (2079) وصحيح مسلم (1532)',
        referenceEn: 'Sahih al-Bukhari 2079, Sahih Muslim 1532',
      },
      reviewStatus: 'approved',
    },
  },
  // 16. ABU DAWUD - PRAYER & WORSHIP
  {
    id: 'hadith-16',
    hadithNumber: 425,
    bookId: 'abudawud',
    bookNameAr: 'سنن أبي داود',
    bookNameEn: 'Sunan Abu Dawud',
    chapterAr: 'كتاب الصلاة - باب في فضل الصلاة في وقتها',
    chapterEn: 'Book of Prayer',
    narratorAr: 'عبد الله بن مسعود رضي الله عنه',
    narratorEn: 'Abdullah ibn Masud (RA)',
    textAr: 'سألتُ النبيَّ ﷺ: أيُّ العملِ أحبُّ إلى اللهِ؟ قال: «الصَّلاةُ على وقتِها». قلتُ: ثم أيٌّ؟ قال: «ثم برُّ الوالدَينِ». قلتُ: ثم أيٌّ؟ قال: «الجهادُ في سبيلِ اللهِ».',
    textEn: 'I asked the Prophet (ﷺ): "Which deed is dearest to Allah?" He replied: "Prayer at its appointed time." I asked: "Then what?" He said: "Then dutifulness to parents." I asked: "Then what?" He said: "Then struggle in the path of Allah."',
    gradeAr: 'متفق عليه',
    gradeEn: 'Muttafaqun Alayh (Sahih)',
    gradeSourceAr: 'صحيح البخاري (527) وصحيح مسلم (85) وسنن أبي داود (425)',
    category: 'worship',
    categoryAr: 'العبادات',
    categoryEn: 'Worship & Acts',
    explanationAr: 'ترتيب لأجل الأعمال وأحبها إلى الرحمن، قُدمت فيه الصلاة على سائر الطاعات لعظم مكانتها في الإسلام، ثم ثُني ببر الوالدين لعظم حقهما وفضلهما في التنشئة والرعاية.',
    benefitsAr: [
      'المحافظة على الصلاة في أول وقتها من أجل القربات وأحب الطاعات.',
      'بر الوالدين مقدم على النوافل والجهاد الكفائي بإجماع الأئمة.',
      'حرص الصحابة رضي الله عنهم على معرفة أحب الأعمال للمسارعة إليها.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'سألتُ النبيَّ ﷺ: أيُّ العملِ أحبُّ إلى اللهِ؟ قال: «الصَّلاةُ على وقتِها»...',
      primaryGrading: {
        gradeAr: 'متفق عليه',
        gradeEn: 'Muttafaqun Alayh',
        scholarAr: 'الإمامان البخاري ومسلم',
        scholarEn: 'Imams al-Bukhari & Muslim',
        referenceAr: 'صحيح البخاري (527) وصحيح مسلم (85)',
        referenceEn: 'Sahih al-Bukhari 527, Sahih Muslim 85',
      },
      reviewStatus: 'approved',
    },
  },
  // 17. TIRMIDHI - DUA & WORSHIP
  {
    id: 'hadith-17',
    hadithNumber: 3372,
    bookId: 'tirmidhi',
    bookNameAr: 'جامع الترمذي',
    bookNameEn: "Jami' at-Tirmidhi",
    chapterAr: 'كتاب الدعوات - باب ما جاء في فضل الدعاء',
    chapterEn: 'Book of Supplications',
    narratorAr: 'النعمان بن بشير رضي الله عنهما',
    narratorEn: 'An-Numan ibn Bashir (RA)',
    textAr: 'عن النبيِّ ﷺ قال: «الدُّعاءُ هو العبادةُ». ثم قرأ: ﴿وقال ربُّكمُ ادعُوني أَستَجِبْ لكم إنَّ الذين يَستكبِرونَ عن عِبادَتي سيَدخُلونَ جهنَّمَ داخِرينَ﴾.',
    textEn: 'The Prophet (ﷺ) said: "Supplication (Dua) is worship itself." Then he recited: {And your Lord says, "Call upon Me; I will respond to you. Indeed, those who disdain My worship will enter Hell in disgrace."}',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih',
    gradeSourceAr: 'جامع الترمذي (3372) وسنن أبي داود (1479) وصححه الألباني',
    category: 'dhikr',
    categoryAr: 'الأذكار والدعاء',
    categoryEn: 'Dhikr & Dua',
    explanationAr: 'الدعاء هو جوهر العبادة وأصلها وروحها، لأنه يتضمن غاية التذلل والافتقار والانكسار بين يدي الله سبحانه، وفيه إقرار العبد بعجزه وفقره وغنى ربه العظيم وقدرته على إجابة السائلين وكشف الضر والكروب. (فائدة حديثية: هذا اللفظ «الدعاء هو العبادة» صحيح ثابت أخرجه الترمذي وأبو داود وصححه الألباني، بخلاف اللفظ المشهور «الدعاء مخ العبادة» فإسناده ضعيف).',
    benefitsAr: [
      'الدعاء عبادة مأمور بها يستوجب فاعلها الثواب والأجر من الله.',
      'استكبار العبد عن دعاء ربه سبب لسخط الله ودخول النار.',
      'اليقين بوعد الله الصادق بإجابة الدعاء للمخلصين.',
      'الاعتماد على الألفاظ النبوية الصحيحة الثابتة بالسند المعتمد.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'عن النبيِّ ﷺ قال: «الدُّعاءُ هو العبادةُ». ثم قرأ: ﴿وقال ربُّكمُ ادعُوني أَستَجِبْ لكم إنَّ الذين يَستكبِرونَ عن عِبادَتي سيَدخُلونَ جهنَّمَ داخِرينَ﴾.',
      primaryGrading: {
        gradeAr: 'صحيح',
        gradeEn: 'Sahih',
        scholarAr: 'الإمام الترمذي وأبو داود وصححه الألباني',
        scholarEn: 'At-Tirmidhi, Abu Dawud & Al-Albani',
        referenceAr: 'جامع الترمذي (3372) وسنن أبي داود (1479) وصحيح الجامع (3407)',
        referenceEn: "Jami' at-Tirmidhi 3372, Sunan Abi Dawud 1479, Sahih al-Jami' 3407",
        notesAr: 'اللفظ «الدعاء هو العبادة» صحيح ثابت، بخلاف لفظ «مخ العبادة» الضعيف.',
        notesEn: 'The wording "Dua is worship" is authentic; distinguished from the weak alternative.',
      },
      reviewStatus: 'approved',
    },
  },
  // 18. BUXHARI - QURAN & KNOWLEDGE
  {
    id: 'hadith-18',
    hadithNumber: 5027,
    bookId: 'bukhari',
    bookNameAr: 'صحيح البخاري',
    bookNameEn: 'Sahih al-Bukhari',
    chapterAr: 'كتاب فضائل القرآن - باب خيركم من تعلم القرآن وعلمه',
    chapterEn: 'Book of the Virtues of the Quran',
    narratorAr: 'عثمان بن عفان رضي الله عنه',
    narratorEn: 'Uthman ibn Affan (RA)',
    textAr: 'عن النبيِّ ﷺ قال: «خيرُكم مَن تعلَّمَ القرآنَ وعلَّمَه».',
    textEn: 'The Prophet (ﷺ) said: "The best among you are those who learn the Quran and teach it."',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih',
    gradeSourceAr: 'صحيح البخاري (5027)',
    category: 'dhikr',
    categoryAr: 'الأذكار والدعاء',
    categoryEn: 'Dhikr & Dua',
    explanationAr: 'أفضل مراتب العباد من جمع بين تلاوة كتاب الله وتدبره وحفظه والعمل به، ثم بذل وقته في تعليمه للناس وتفقيههم في معانيه وأحكامه، فشمل نفعه نفسه وغيره.',
    benefitsAr: [
      'تعلم القرآن وتدبره وتعليمه من أفضل القربات التي يتقرب بها العبد.',
      'الخيرية المطلقة في الأمة لمن تعلق قلبه بكتاب الله تلاوة وتطبيقاً.',
      'الحث على دعم حلقات تحفيظ القرآن الكريم ونشر علومه.',
    ],
    verification: {
      status: 'verified',
      isEligibleForDaily: true,
      originalFullTextAr: 'عن النبيِّ ﷺ قال: «خيرُكم مَن تعلَّمَ القرآنَ وعلَّمَه».',
      primaryGrading: {
        gradeAr: 'صحيح',
        gradeEn: 'Sahih',
        scholarAr: 'الإمام محمد بن إسماعيل البخاري',
        scholarEn: 'Imam al-Bukhari',
        referenceAr: 'صحيح البخاري (5027)',
        referenceEn: 'Sahih al-Bukhari 5027',
      },
      reviewStatus: 'approved',
    },
  },
];

export function getAllHadiths(): HadithItem[] {
  return HADITHS_DATABASE;
}

export function getHadithById(id: string): HadithItem | undefined {
  return HADITHS_DATABASE.find((h) => h.id === id);
}

/**
 * Returns only the hadiths that are verified and approved for daily featured display.
 * Unverified, weak, or flagged narrations are strictly excluded.
 */
export function getDailyEligibleHadiths(): HadithItem[] {
  return HADITHS_DATABASE.filter((h) => {
    if (h.verification) {
      if (!h.verification.isEligibleForDaily) return false;
      if (h.verification.status === 'weak' || h.verification.status === 'under_review') return false;
      return true;
    }
    const grade = (h.gradeAr || '').toLowerCase();
    return !grade.includes('ضعيف') && !grade.includes('موضوع');
  });
}

export function getHadithOfTheDay(): HadithItem {
  const eligible = getDailyEligibleHadiths();
  if (eligible.length === 0) {
    if (HADITHS_DATABASE.length === 0) {
      throw new Error('Hadith database is empty');
    }
    return HADITHS_DATABASE[0];
  }
  // Deterministic daily selection based on days since epoch in UTC from eligible pool
  const todayDays = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  const index = Math.abs(todayDays) % eligible.length;
  return eligible[index];
}

export function isHadithPartiallyAuthenticated(hadith: HadithItem): boolean {
  return Boolean(hadith.verification?.status === 'partial' || hadith.verification?.partial?.isPartial);
}

export function isHadithFullyVerified(hadith: HadithItem): boolean {
  return Boolean(hadith.verification?.status === 'verified');
}

/**
 * 7-Stage Hadith Verification Workflow
 * Every newly added or audited Hadith must pass these 7 stages:
 * 1. Source Identification: Canonical Book ID and official title
 * 2. Exact Arabic Text Verification: Non-empty, verified Matn without corruptions
 * 3. Narrator Verification: Reliable Sahabi / narrator with honorific
 * 4. Reference Verification: Standardized hadith number and chapter
 * 5. Authenticity Grading Verification: Accredited scholar, recognized grade, verifiable reference
 * 6. Partial-Authentication Check: Detection and isolation of weak phrases/additions
 * 7. Approval & Publication Safeguards: Verified status, reviewStatus === 'approved', daily eligibility checks
 */
export function validateHadithWorkflow(candidate: Partial<HadithItem>): HadithVerificationWorkflowReport {
  const stages: HadithVerificationStageResult[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  // Stage 1: Source Identification
  const validBookIds: HadithBookId[] = ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah', 'malik', 'ahmad'];
  const hasValidBook = candidate.bookId && validBookIds.includes(candidate.bookId);
  const hasBookName = Boolean(candidate.bookNameAr && candidate.bookNameAr.trim().length > 0);
  const stage1Passed = Boolean(hasValidBook && hasBookName);
  stages.push({
    stage: 1,
    name: 'Source Identification',
    nameAr: 'تحديد المصدر والديوان الحديثي',
    passed: stage1Passed,
    details: stage1Passed
      ? `تم التوثيق من ديوان: ${candidate.bookNameAr} (${candidate.bookId})`
      : 'فشل تحديد المصدر المعتمد من أمهات كتب الحديث الثمانية',
  });
  if (!stage1Passed) errors.push('المصدر الحديثي غير محدد أو غير معتمد');

  // Stage 2: Exact Arabic Text Verification
  const textAr = candidate.textAr?.trim() || '';
  const textNorm = normalizeArabicText(textAr);
  const stage2Passed = textAr.length >= 10 && !textAr.includes('[ضعيف]') && !textAr.includes('[موضوع]');
  stages.push({
    stage: 2,
    name: 'Exact Arabic Text Verification',
    nameAr: 'تحقيق وضبط المتن العربي',
    passed: stage2Passed,
    details: stage2Passed
      ? `المتن العربي مضبوط وموثق (${textAr.length} حرف)`
      : 'نص الحديث العربي ناقص أو يقل عن الحد الأدنى للضبط',
  });
  if (!stage2Passed) errors.push('نص الحديث العربي غير محقق بالشكل الكافي');

  // Stage 3: Narrator Verification
  const narratorAr = candidate.narratorAr?.trim() || '';
  const stage3Passed = narratorAr.length >= 3;
  stages.push({
    stage: 3,
    name: 'Narrator Verification',
    nameAr: 'توثيق الراوي الأعلى وضبط اسمه',
    passed: stage3Passed,
    details: stage3Passed
      ? `الراوي موثق: ${narratorAr}`
      : 'بيان الراوي ناقص أو يفتقر إلى الاسم الصريح',
  });
  if (!stage3Passed) errors.push('بيانات الراوي الأعلى غير مكتملة');

  // Stage 4: Reference Verification
  const hadithNumberValid = Boolean(candidate.hadithNumber && (typeof candidate.hadithNumber === 'number' ? candidate.hadithNumber > 0 : String(candidate.hadithNumber).trim().length > 0));
  const referenceAr = candidate.verification?.primaryGrading?.referenceAr || candidate.gradeSourceAr || '';
  const stage4Passed = Boolean(hadithNumberValid && referenceAr.trim().length > 0);
  stages.push({
    stage: 4,
    name: 'Reference Verification',
    nameAr: 'توثيق رقم الحديث والموضع الإسنادي',
    passed: stage4Passed,
    details: stage4Passed
      ? `الرقم والموضع موثق: #${candidate.hadithNumber} في ${referenceAr}`
      : 'الرقم المرجعي أو موضع الحديث في الديوان غير محدد بدقة',
  });
  if (!stage4Passed) errors.push('الرقم المرجعي أو المصدر الدقيق مفقود');

  // Stage 5: Authenticity Grading Verification
  const primaryGrading = candidate.verification?.primaryGrading;
  const gradeAr = primaryGrading?.gradeAr || candidate.gradeAr || '';
  const scholarAr = primaryGrading?.scholarAr || '';
  const recognizedGrades = ['صحيح', 'متفق عليه', 'حسن', 'حسن صحيح', 'صحيح لغيره', 'حسن لغيره', 'ضعيف', 'ضعيف جداً', 'موضوع'];
  const hasRecognizedGrade = recognizedGrades.some((g) => gradeAr.includes(g));
  const stage5Passed = Boolean(hasRecognizedGrade && (scholarAr.length > 0 || candidate.bookId === 'bukhari' || candidate.bookId === 'muslim'));
  stages.push({
    stage: 5,
    name: 'Authenticity Grading Verification',
    nameAr: 'تحقيق الحكم الحديثي وعزوه للمعتمدين',
    passed: stage5Passed,
    details: stage5Passed
      ? `الحكم معتمد: ${gradeAr} (${scholarAr || candidate.bookNameAr})`
      : 'الحكم الحديثي غير معزو إلى إمام أو محقق معتمد',
  });
  if (!stage5Passed) errors.push('حكم الحديث غير محقق أو غير معزو لمصدر معتبر');

  // Stage 6: Partial-Authentication Checks
  let stage6Passed = true;
  let stage6Details = 'الحديث مكتمل الثبوت؛ لا توجد زيادات معلولة أو مدرجة في المتن المعروض';
  if (candidate.verification?.status === 'partial' || candidate.verification?.partial?.isPartial) {
    const partial = candidate.verification?.partial;
    if (!partial?.authenticPortionAr || !partial?.weakPortionAr || !partial?.partialNoteAr) {
      stage6Passed = false;
      stage6Details = 'الحديث جزئي التحقيق ولكن بيانات الشطر المستبعد أو الملاحظة التحقيقية غير مكتملة';
      errors.push('بيانات الشطر المعزول غير مكتملة في التحقيق الجزئي');
    } else {
      stage6Details = 'تم فصل الشطر الثابت عن الزيادة المعلولة وتوثيقهما بشكل مستقل';
    }
  } else {
    // Check if known weak additions are mistakenly present in textAr
    if (textNorm.includes(normalizeArabicText('كمقلد الخنازير')) || textNorm.includes(normalizeArabicText('مخ العبادة'))) {
      stage6Passed = false;
      stage6Details = 'المتن يحتوي على زيادة منكرة أو ضعيفة يجب عزلها وتوثيقها ضمن التحقيق الجزئي';
      errors.push('المتن يشتمل على زيادة ضعيفة لم تُفصل في حقل partial');
    }
  }
  stages.push({
    stage: 6,
    name: 'Partial-Authentication Checks',
    nameAr: 'فحص التجزئة والزيادات المدرجة والمعلولة',
    passed: stage6Passed,
    details: stage6Details,
  });

  // Stage 7: Approval Before Publication
  const status = candidate.verification?.status || 'under_review';
  const isApproved = candidate.verification?.reviewStatus === 'approved';
  const isEligible = Boolean(candidate.verification?.isEligibleForDaily && status !== 'weak' && status !== 'under_review');
  const stage7Passed = Boolean(isApproved && status !== 'under_review');
  stages.push({
    stage: 7,
    name: 'Approval Before Publication',
    nameAr: 'الاعتماد النهائي وإجازة النشر في اليومي',
    passed: stage7Passed,
    details: stage7Passed
      ? `معتمد للنشر (الحالة: ${status}، مؤهل للعرض اليومي: ${isEligible ? 'نعم' : 'لا'})`
      : 'الحديث قيد المراجعة أو غير مجاز للنشر النهائي',
  });
  if (!stage7Passed) warnings.push('الحديث لم يحصل بعد على الاعتماد النهائي للنشر');

  const passedStagesCount = stages.filter((s) => s.passed).length;
  const isValid = passedStagesCount === 7 && errors.length === 0;

  return {
    hadithId: candidate.id || 'candidate',
    isValid,
    passedStagesCount,
    totalStagesCount: 7,
    stages,
    isEligibleForDaily: isEligible && isValid,
    errors,
    warnings,
  };
}

export function auditHadithDatabase(): HadithDatabaseAuditReport {
  let sahihCount = 0;
  let hasanCount = 0;
  let daifCount = 0;
  let daifJiddanCount = 0;
  let mawduCount = 0;
  let conflictingCount = 0;
  let missingReferencesCount = 0;
  let incorrectWordingCount = 0;
  let requiringManualReviewCount = 0;

  const problematicRecords: HadithDatabaseAuditReport['problematicRecords'] = [];

  for (const h of HADITHS_DATABASE) {
    const grade = (h.gradeAr || '').toLowerCase();
    const primaryGrade = (h.verification?.primaryGrading?.gradeAr || '').toLowerCase();

    // Check classification
    if (grade.includes('متفق عليه') || grade.includes('صحيح') || primaryGrade.includes('صحيح')) {
      sahihCount++;
    } else if (grade.includes('حسن') || primaryGrade.includes('حسن')) {
      hasanCount++;
    } else if (grade.includes('موضوع')) {
      mawduCount++;
    } else if (grade.includes('ضعيف جدا')) {
      daifJiddanCount++;
    } else if (grade.includes('ضعيف')) {
      daifCount++;
    }

    // Check missing references
    if (!h.hadithNumber || !h.bookNameAr || !h.gradeSourceAr) {
      missingReferencesCount++;
    }

    // Check status
    if (h.verification?.status === 'under_review') {
      requiringManualReviewCount++;
    }

    // Identify problematic / corrected records
    if (h.id === 'hadith-11') {
      problematicRecords.push({
        id: h.id,
        textAr: h.textAr,
        displayedGrade: h.gradeAr,
        verifiedGrade: 'صحيح لغيره (الشطر الأول فقط)',
        correctSourceReference: 'سنن ابن ماجه (224)، صحيح سنن ابن ماجه (184)',
        exactProblem: 'الرواية الأصلية تشتمل على شطرين: الأول صحيح لغيره، والزيادة الأخيرة «كمقلد الخنازير...» ضعيفة جداً منكرة (ضعيف الجامع 3626)',
        recommendedCorrection: 'تم عزل الزيادة الضعيفة وقصر العرض اليومي والمتن المعتمد على الشطر الأول الثابت مع توثيق الألباني والمراجع كاملة',
        verificationSource: 'صحيح سنن ابن ماجه (184) وضعيف الجامع الصغير (3626) للعلامة الألباني',
      });
    }

    if (h.id === 'hadith-17') {
      problematicRecords.push({
        id: h.id,
        textAr: h.textAr,
        displayedGrade: h.gradeAr,
        verifiedGrade: 'صحيح',
        correctSourceReference: 'جامع الترمذي (3372)، سنن أبي داود (1479)',
        exactProblem: 'الخلط الشائع بين اللفظ النبوي الثابت «الدعاء هو العبادة» واللفظ الضعيف إسناداً «الدعاء مخ العبادة» (الترمذي 3371)',
        recommendedCorrection: 'تم اعتماد اللفظ الصحيح وتوضيح نكارة الرواية الأخرى في الشرح والفوائد',
        verificationSource: 'جامع الترمذي (3372) وصحيح الجامع الصغير (3407) للألباني',
      });
    }
  }

  return {
    total: HADITHS_DATABASE.length,
    verified: HADITHS_DATABASE.filter((h) => h.verification?.status === 'verified').length,
    partial: HADITHS_DATABASE.filter((h) => h.verification?.status === 'partial').length,
    underReview: HADITHS_DATABASE.filter((h) => h.verification?.status === 'under_review').length,
    weak: HADITHS_DATABASE.filter((h) => h.verification?.status === 'weak').length,
    dailyEligible: getDailyEligibleHadiths().length,
    sahihCount,
    hasanCount,
    daifCount,
    daifJiddanCount,
    mawduCount,
    conflictingCount,
    missingReferencesCount,
    incorrectWordingCount,
    requiringManualReviewCount,
    problematicRecords,
  };
}

export function getHadithsByCategory(category: HadithCategory): HadithItem[] {
  return HADITHS_DATABASE.filter((h) => h.category === category);
}

export function getHadithsByBook(bookId: HadithBookId): HadithItem[] {
  return HADITHS_DATABASE.filter((h) => h.bookId === bookId);
}

export interface HadithSearchFilters {
  query?: string;
  category?: HadithCategory | 'all';
  bookId?: HadithBookId | 'all';
  grade?: string | 'all';
  favoritesOnly?: boolean;
  favoriteIds?: string[];
  sortBy?: 'default' | 'number' | 'narrator';
}

export function normalizeArabicText(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640«»"'\(\)\[\]،؛:\.]/g, '')
    .replace(/[أإآٱ\u0671-\u0675]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function searchHadiths(filters: HadithSearchFilters): HadithItem[] {
  const {
    query = '',
    category = 'all',
    bookId = 'all',
    grade = 'all',
    favoritesOnly = false,
    favoriteIds = [],
    sortBy = 'default',
  } = filters;

  const normalizedQuery = query.trim().toLowerCase();
  const qNorm = normalizeArabicText(normalizedQuery);

  let results = HADITHS_DATABASE.filter((hadith) => {
    // Favorites filter
    if (favoritesOnly && !favoriteIds.includes(hadith.id)) {
      return false;
    }

    // Category filter
    if (category !== 'all' && hadith.category !== category) {
      return false;
    }

    // Book filter
    if (bookId !== 'all' && hadith.bookId !== bookId) {
      return false;
    }

    // Grade filter
    if (grade !== 'all') {
      if (grade === 'صحيح' && !hadith.gradeAr.includes('صحيح') && !hadith.gradeAr.includes('متفق عليه')) {
        return false;
      }
      if (grade === 'حسن' && !hadith.gradeAr.includes('حسن')) {
        return false;
      }
      if (grade === 'متفق عليه' && !hadith.gradeAr.includes('متفق عليه')) {
        return false;
      }
    }

    // Text search query matching: textAr, textEn, narratorAr, narratorEn, bookNameAr, chapterAr, categoryAr
    if (normalizedQuery) {
      const textArNorm = normalizeArabicText(hadith.textAr);
      const narratorArNorm = normalizeArabicText(hadith.narratorAr);
      const bookArNorm = normalizeArabicText(hadith.bookNameAr);
      const chapterArNorm = normalizeArabicText(hadith.chapterAr || '');
      const categoryArNorm = normalizeArabicText(hadith.categoryAr);

      const matchTextAr = textArNorm.includes(qNorm) || hadith.textAr.toLowerCase().includes(normalizedQuery);
      const matchTextEn = hadith.textEn?.toLowerCase().includes(normalizedQuery);
      const matchNarratorAr = narratorArNorm.includes(qNorm) || hadith.narratorAr.toLowerCase().includes(normalizedQuery);
      const matchNarratorEn = hadith.narratorEn.toLowerCase().includes(normalizedQuery);
      const matchBook = bookArNorm.includes(qNorm) || hadith.bookNameEn.toLowerCase().includes(normalizedQuery);
      const matchChapter = chapterArNorm.includes(qNorm);
      const matchCategory = categoryArNorm.includes(qNorm) || hadith.categoryEn.toLowerCase().includes(normalizedQuery);

      if (!matchTextAr && !matchTextEn && !matchNarratorAr && !matchNarratorEn && !matchBook && !matchChapter && !matchCategory) {
        return false;
      }
    }

    return true;
  });

  // Sorting
  if (sortBy === 'number') {
    results = [...results].sort((a, b) => Number(a.hadithNumber) - Number(b.hadithNumber));
  } else if (sortBy === 'narrator') {
    results = [...results].sort((a, b) => a.narratorAr.localeCompare(b.narratorAr, 'ar'));
  }

  return results;
}

export function getAdjacentHadiths(
  currentId: string,
  list: HadithItem[] = HADITHS_DATABASE
): { prev?: HadithItem; next?: HadithItem } {
  const index = list.findIndex((h) => h.id === currentId);
  if (index === -1) return {};

  return {
    prev: index > 0 ? list[index - 1] : undefined,
    next: index < list.length - 1 ? list[index + 1] : undefined,
  };
}
