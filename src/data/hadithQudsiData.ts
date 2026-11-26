import {
  HadithQudsiBookFilter,
  HadithQudsiCollectionId,
  HadithQudsiItem,
} from '../types';
import { normalizeQuranSearchText } from '../lib/quranSearch';

export interface HadithQudsiCollectionMeta {
  id: HadithQudsiCollectionId;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
}

export const HADITH_QUDSI_COLLECTIONS: HadithQudsiCollectionMeta[] = [
  {
    id: 'muttafaqun',
    nameAr: 'متفق عليه (البخاري ومسلم)',
    nameEn: 'Agreed Upon (Bukhari & Muslim)',
    descriptionAr: 'أحاديث قدسية اتفق الإمامان البخاري ومسلم على روايتها في الصحيحين.',
  },
  {
    id: 'bukhari',
    nameAr: 'صحيح البخاري',
    nameEn: 'Sahih al-Bukhari',
    descriptionAr: 'أحاديث قدسية انفرد بروايتها الإمام البخاري في صحيحه.',
  },
  {
    id: 'muslim',
    nameAr: 'صحيح مسلم',
    nameEn: 'Sahih Muslim',
    descriptionAr: 'أحاديث قدسية انفرد بروايتها الإمام مسلم في صحيحه.',
  },
];

export const HADITH_QUDSI_LIST: HadithQudsiItem[] = [
  {
    id: 'qudsi-1',
    titleAr: 'أنا عند ظن عبدي بي',
    titleEn: 'I Am As My Servant Thinks of Me',
    textAr:
      'يقولُ اللهُ تعالى: «أنا عندَ ظنِّ عبدي بي، وأنا معهُ إذا ذَكرَني، فإن ذَكرَني في نفسِهِ ذَكرتُهُ في نفسي، وإن ذَكرَني في ملأٍ ذَكرتُهُ في ملأٍ خيرٍ منهم، وإن تقرَّبَ إليَّ بشبرٍ تقرَّبتُ إليهِ ذراعًا، وإن تقرَّبَ إليَّ ذراعًا تقرَّبتُ إليهِ باعًا، وإن أتاني يمشي أتيتُهُ هرولةً».',
    textEn:
      'Allah the Almighty says: "I am as My servant thinks of Me, and I am with him when he remembers Me. If he remembers Me to himself, I remember him to Myself; and if he remembers Me in an assembly, I remember him in an assembly better than theirs. If he draws near to Me a handspan, I draw near to him an arm’s length; if he draws near to Me an arm’s length, I draw near to him a fathom’s length; and if he comes to Me walking, I go to him at speed."',
    collectionId: 'muttafaqun',
    collectionNameAr: 'متفق عليه (صحيح البخاري وصحيح مسلم)',
    collectionNameEn: 'Sahih al-Bukhari & Sahih Muslim',
    hadithNumber: 'البخاري (7405) ومسلم (2675)',
    bookOrChapterAr: 'كتاب التوحيد — باب قول الله تعالى: ويحذركم الله نفسه (البخاري) / كتاب الذكر والدعاء (مسلم)',
    bookOrChapterEn: 'Book of Tawhid (Bukhari) / Book of Dhikr & Supplication (Muslim)',
    gradeAr: 'متفق عليه (صحيح)',
    gradeEn: 'Muttafaqun Alayh (Authentic)',
    gradeSourceAr: 'رواه البخاري ومسلم في الصحيحين',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'يبشّر هذا الحديث القدسي العظيم العبد بأنّ معاملة الله له تكون بحسب حسن ظنه بربه وإقباله عليه؛ فكلما أحسن المؤمن الظن بالله وأكثر من ذكره سراً وعلانية، وأقبل على طاعته ولو بخطوة يسيرة، قابله الله بعطاءٍ أعظم وقربٍ وتوفيقٍ أوسع يليق بجلاله سبحانه.',
    meaningEn:
      'This blessed Hadith Qudsi reassures believers that Allah responds abundantly to sincere hope, remembrance, and every small step taken toward obedience.',
    lessonsAr: [
      'إحسان الظن بالله تعالى في الدعاء والرجاء وتوقع الفرج مع بذل العمل الصالح.',
      'عِظم فضل ذكر الله في الخلوات وفي مجالس الخير والعبادة.',
      'عطاء الله وقربه وتوفيقه للعبد يتضاعف بأضعاف ما يبذله العبد من إقبال وطاعة.',
    ],
    lessonsEn: [
      'Maintain sincere good expectations of Allah alongside righteous action.',
      'Remember Allah both privately and in righteous gatherings.',
      'Every small sincere step toward Allah brings greater divine grace.',
    ],
  },
  {
    id: 'qudsi-2',
    titleAr: 'يا عبادي إني حرمت الظلم على نفسي',
    titleEn: 'O My Servants, I Have Forbidden Injustice',
    textAr:
      '«يا عبادي إنِّي حرَّمتُ الظُّلمَ على نفسي وجعلتُهُ بينَكم محرَّمًا فلا تظالموا، يا عبادي كلُّكم ضالٌّ إلَّا من هديتُهُ فاستهدوني أهدِكم، يا عبادي كلُّكم جائعٌ إلَّا من أطعمتُهُ فاستطعموني أطعمْكم، يا عبادي كلُّكم عارٍ إلَّا من كسوتُهُ فاستكسوني أكسُكم، يا عبادي إنَّكم تخطئونَ باللَّيلِ والنَّهارِ وأنا أغفرُ الذُّنوبَ جميعًا فاستغفروني أغفرْ لكم، يا عبادي إنَّكم لن تبلغوا ضرِّي فتضرُّوني، ولن تبلغوا نفعي فتنفعوني، يا عبادي لو أنَّ أوَّلَكم وآخرَكم وإنسَكم وجنَّكم كانوا على أتقى قلبِ رجلٍ واحدٍ منكم ما زادَ ذلكَ في ملكي شيئًا، يا عبادي لو أنَّ أوَّلَكم وآخرَكم وإنسَكم وجنَّكم كانوا على أفجرِ قلبِ رجلٍ واحدٍ ما نقصَ ذلكَ من ملكي شيئًا، يا عبادي لو أنَّ أوَّلَكم وآخرَكم وإنسَكم وجنَّكم قاموا في صعيدٍ واحدٍ فسألوني فأعطيتُ كلَّ إنسانٍ مسألتَهُ ما نقصَ ذلكَ ممَّا عندي إلَّا كما ينقصُ المخيطُ إذا أُدخلَ البحرَ، يا عبادي إنَّما هي أعمالُكم أحصيها لكم ثمَّ أوفِّيكم إيَّاها، فمن وجدَ خيرًا فليحمدِ اللهَ، ومن وجدَ غيرَ ذلكَ فلا يلومنَّ إلَّا نفسَهُ».',
    textEn:
      'Allah the Almighty says: "O My servants, I have forbidden oppression for Myself and have made it forbidden amongst you, so do not oppress one another..."',
    collectionId: 'muslim',
    collectionNameAr: 'صحيح مسلم',
    collectionNameEn: 'Sahih Muslim',
    hadithNumber: '2577',
    bookOrChapterAr: 'كتاب البر والصلة والآداب — باب تحريم الظلم',
    bookOrChapterEn: 'Book of Virtue & Good Manners — Prohibition of Oppression',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih (Authentic)',
    gradeSourceAr: 'رواه الإمام مسلم في صحيحه',
    narratorAr: 'أبو ذر الغفاري رضي الله عنه',
    narratorEn: 'Abu Dharr al-Ghifari (RA)',
    meaningAr:
      'أصل جامع في العدل والتوحيد والافتقار إلى الله؛ يبيّن فيه رب العزة تنزهه عن الظلم وتحريمه على العباد، وأن الخلق جميعهم مفتقرون إلى الله في الهداية والرزق والمغفرة، وأن طاعة الخلق أو معصيتهم لا تزيد في ملك الله ولا تنقص منه، وإنما تعود آثار الأعمال على أصحابها يوم الجزاء.',
    lessonsAr: [
      'حرمة الظلم بجميع صوره سواء في النفس أو المال أو العرض أو الحقوق.',
      'كمال افتقار العبد إلى ربه في الهداية والرزق والمغفرة في كل شؤون حياته.',
      'غنى الله التام عن الخلق، وسعة خزائنه التي لا تنفد بالعطاء.',
      'استشعار المسؤولية الفردية عن الأعمال وحمد الله عند التوفيق للخير.',
    ],
  },
  {
    id: 'qudsi-3',
    titleAr: 'من عادى لي ولياً فقد آذنته بالحرب',
    titleEn: 'Whoever Shows Enmity to a Friend of Mine',
    textAr:
      'إنَّ اللهَ قالَ: «من عادى لي وليًّا فقد آذنتُهُ بالحربِ، وما تقرَّبَ إليَّ عبدي بشيءٍ أحبَّ إليَّ ممَّا افترضتُ عليهِ، وما يزالُ عبدي يتقرَّبُ إليَّ بالنَّوافلِ حتَّى أحبَّهُ، فإذا أحببتُهُ كنتُ سمعَهُ الذي يسمعُ بهِ، وبصرَهُ الذي يبصرُ بهِ، ويدَهُ التي يبطشُ بها، ورجلَهُ التي يمشي بها، وإن سألني لأعطينَّهُ، ولئن استعاذني لأعيذنَّهُ».',
    textEn:
      'Allah says: "Whoever shows enmity to a friend of Mine, I declare war upon him. My servant does not draw near to Me with anything more beloved to Me than the religious duties I have obligated upon him..."',
    collectionId: 'bukhari',
    collectionNameAr: 'صحيح البخاري',
    collectionNameEn: 'Sahih al-Bukhari',
    hadithNumber: '6502',
    bookOrChapterAr: 'كتاب الرقاق — باب التواضع',
    bookOrChapterEn: 'Book of Heart-Softening Traditions — Chapter on Humility',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih (Authentic)',
    gradeSourceAr: 'رواه الإمام البخاري في صحيحه',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'يوضّح الحديث مقام أولياء الله الصالحين الذين آمنوا واتقوا، وأن أعظم ما يتقرب به العبد إلى ربه هو أداء الفرائض بإخلاص، ثم المداومة على النوافل حتى ينال محبة الله؛ فيسدد الله سمعه وبصره ويده ورجله إلى ما يرضيه، ويستجيب دعاءه ويعيذه مما يخشاه.',
    lessonsAr: [
      'أداء الفرائض في أوقاتها مقدم على سائر الطاعات وأحب إلى الله من كل عمل.',
      'المداومة على النوافل والأذكار بعد الفرائض طريق موصل إلى محبة الله.',
      'النهي الشديد عن إيذاء عباد الله الصالحين والمؤمنين المتقين.',
    ],
  },
  {
    id: 'qudsi-4',
    titleAr: 'قسمت الصلاة بيني وبين عبدي نصفين',
    titleEn: 'I Have Divided the Prayer Between Myself and My Servant',
    textAr:
      'قالَ اللهُ تعالى: «قسمتُ الصَّلاةَ بيني وبينَ عبدي نصفينِ، ولعبدي ما سألَ، فإذا قالَ العبدُ: ﴿الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ﴾، قالَ اللهُ تعالى: حمدني عبدي، وإذا قالَ: ﴿الرَّحْمَٰنِ الرَّحِيمِ﴾، قالَ اللهُ تعالى: أثنى عليَّ عبدي، وإذا قالَ: ﴿مَالِكِ يَوْمِ الدِّينِ﴾، قالَ: مجَّدني عبدي، فإذا قالَ: ﴿إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ﴾، قالَ: هذا بيني وبينَ عبدي ولعبدي ما سألَ، فإذا قالَ: ﴿اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ﴾، قالَ: هذا لعبدي ولعبدي ما سألَ».',
    textEn:
      'Allah the Exalted said: "I have divided the prayer between Myself and My servant into two halves, and My servant shall have what he has asked for..."',
    collectionId: 'muslim',
    collectionNameAr: 'صحيح مسلم',
    collectionNameEn: 'Sahih Muslim',
    hadithNumber: '395',
    bookOrChapterAr: 'كتاب الصلاة — باب وجوب قراءة الفاتحة في كل ركعة',
    bookOrChapterEn: 'Book of Prayer — Recitation of Al-Fatihah',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih (Authentic)',
    gradeSourceAr: 'رواه الإمام مسلم في صحيحه',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'يكشف هذا الحديث الشريف عن مناجاةٍ حية بين المصلي وربه عند قراءة سورة الفاتحة في كل ركعة؛ فنصفها الأول ثناء وتمجيد لله عز وجل، وأوسطها إقرار بالعبودية والاستعانة به وحده، ونصفها الأخير دعاء بالهداية يجيب الله فيه عبده بما سأل.',
    lessonsAr: [
      'استحضار القلب والسكينة عند قراءة الفاتحة لأنها مناجاة مباشرة مع الله.',
      'تعليم الأدب في الدعاء بتقديم الثناء على الله وتمجيده قبل الطلب والمسألة.',
      'التأني عند كل آية من الفاتحة لتذوق حلاوة الصلاة والخشوع فيها.',
    ],
  },
  {
    id: 'qudsi-5',
    titleAr: 'كل عمل ابن آدم له إلا الصيام',
    titleEn: 'Every Deed of the Son of Adam is For Him Except Fasting',
    textAr:
      'قالَ اللهُ: «كلُّ عملِ ابنِ آدمَ لهُ إلَّا الصِّيامَ، فإنَّهُ لي وأنا أجزي بهِ، والصِّيامُ جُنَّةٌ، وإذا كانَ يومُ صومِ أحدِكم فلا يرفثْ ولا يصخبْ، فإن سابَّهُ أحدٌ أو قاتلهُ فليقلْ: إنِّي امرؤٌ صائمٌ. والذي نفسُ محمَّدٍ بيدِهِ لخلوفُ فمِ الصَّائمِ أطيبُ عندَ اللهِ من ريحِ المسكِ. للصَّائمِ فرحتانِ يفرحُهما: إذا أفطرَ فرحَ، وإذا لقيَ ربَّهُ فرحَ بصومِهِ».',
    collectionId: 'muttafaqun',
    collectionNameAr: 'متفق عليه (صحيح البخاري وصحيح مسلم)',
    collectionNameEn: 'Sahih al-Bukhari & Sahih Muslim',
    hadithNumber: 'البخاري (1904) ومسلم (1151)',
    bookOrChapterAr: 'كتاب الصوم — باب هل يقول إني صائم إذا شتم (البخاري) / كتاب الصيام (مسلم)',
    bookOrChapterEn: 'Book of Fasting',
    gradeAr: 'متفق عليه (صحيح)',
    gradeEn: 'Muttafaqun Alayh (Authentic)',
    gradeSourceAr: 'رواه البخاري ومسلم في الصحيحين',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'اختص الله الصيام لنفسه لعظم الإخلاص فيه؛ إذ هو سرٌ بين العبد وربه يترك فيه طعامه وشرابه وشهوته طاعةً لله، ورتّب عليه جزاءً عظيماً بغير حساب، وأرشد الصائم إلى صيانة صومه بحفظ اللسان وكظم الغيظ واجتناب الصخب والرفث.',
    lessonsAr: [
      'الإخلاص في الصيام سبب لعظم الأجر الذي تكفل الله به مباشرة.',
      'الصيام وقاية للمؤمن من الآثام في الدنيا ومن النار في الآخرة.',
      'تهذيب الأخلاق وكف اللسان عن الأذى من تمام الصيام المقبول.',
    ],
  },
  {
    id: 'qudsi-6',
    titleAr: 'أعددت لعبادي الصالحين ما لا عين رأت',
    titleEn: 'I Have Prepared for My Righteous Servants What No Eye Has Seen',
    textAr:
      'قالَ اللهُ: «أعددتُ لعبادي الصَّالحينَ ما لا عينٌ رأتْ، ولا أذنٌ سمعتْ، ولا خطرَ على قلبِ بشرٍ». فاقرؤوا إن شئتُم: ﴿فَلَا تَعْلَمُ نَفْسٌ مَّا أُخْفِيَ لَهُم مِّن قُرَّةِ أَعْيُنٍ﴾.',
    collectionId: 'muttafaqun',
    collectionNameAr: 'متفق عليه (صحيح البخاري وصحيح مسلم)',
    collectionNameEn: 'Sahih al-Bukhari & Sahih Muslim',
    hadithNumber: 'البخاري (3244) ومسلم (2824)',
    bookOrChapterAr: 'كتاب بدء الخلق — باب ما جاء في صفة الجنة وأنها مخلوقة',
    bookOrChapterEn: 'Book of Creation — Description of Paradise',
    gradeAr: 'متفق عليه (صحيح)',
    gradeEn: 'Muttafaqun Alayh (Authentic)',
    gradeSourceAr: 'رواه البخاري ومسلم في الصحيحين',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'يصف رب العالمين ما أعده لأهل الجنة من النعيم المقيم؛ فمهما تخيل الإنسان أو سمع أو أبصر من جمال الدنيا ولذائذها، فإن نعيم الجنة يفوق كل إدراك وتصور بشري، تشويقاً للقلوب الصادقة إلى المسارعة في الخيرات.',
    lessonsAr: [
      'اليقين بأن نعيم الآخرة أعظم وأكمل من كل ما تتخيله العقول.',
      'التهوين من مشاق الطاعة والصبر في الدنيا رجاءً لما عند الله.',
      'المنافسة في الأعمال الصالحة التي تقرب من دار الكرامة.',
    ],
  },
  {
    id: 'qudsi-7',
    titleAr: 'ينزل ربنا كل ليلة إلى السماء الدنيا',
    titleEn: 'Our Lord Descends Every Night to the Lowest Heaven',
    textAr:
      'ينزلُ ربُّنا تباركَ وتعالى كلَّ ليلةٍ إلى السَّماءِ الدُّنيا حينَ يبقى ثلثُ اللَّيلِ الآخرُ، يقولُ: «من يدعوني فأستجيبَ لهُ، من يسألني فأعطيهُ، من يستغفرني فأغفرَ لهُ».',
    collectionId: 'muttafaqun',
    collectionNameAr: 'متفق عليه (صحيح البخاري وصحيح مسلم)',
    collectionNameEn: 'Sahih al-Bukhari & Sahih Muslim',
    hadithNumber: 'البخاري (1145) ومسلم (758)',
    bookOrChapterAr: 'كتاب التهجد — باب الدعاء والصلاة من آخر الليل',
    bookOrChapterEn: 'Book of Night Prayer — Supplication at Night',
    gradeAr: 'متفق عليه (صحيح)',
    gradeEn: 'Muttafaqun Alayh (Authentic)',
    gradeSourceAr: 'رواه البخاري ومسلم في الصحيحين',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'نداء رباني متجدد كل ليلة في وقت السحر، يفتح فيه الله سبحانه أبواب الرحمة والإجابة والمغفرة لعباده السائلين والمستغفرين، ليكون الثلث الأخير من الليل أعظم مواسم القرب والمناجاة وقضاء الحوائج.',
    lessonsAr: [
      'اغتنام الثلث الأخير من الليل بالقيام والدعاء والاستغفار ولو بركعات يسيرة.',
      'الخشوع والصدق في المسألة وقت الخلوة والهدوء قبل الفجر.',
      'سعة رحمة الله وحبه لإجابة عباده حين يقبلون عليه بالتوبة والدعاء.',
    ],
  },
  {
    id: 'qudsi-8',
    titleAr: 'إن رحمتي غلبت غضبي',
    titleEn: 'My Mercy Prevails Over My Wrath',
    textAr:
      'لما قضى اللهُ الخلقَ كتبَ في كتابِهِ، فهوَ عندَهُ فوقَ العرشِ: «إنَّ رحمتي غَلبتْ غضبي».',
    collectionId: 'muttafaqun',
    collectionNameAr: 'متفق عليه (صحيح البخاري وصحيح مسلم)',
    collectionNameEn: 'Sahih al-Bukhari & Sahih Muslim',
    hadithNumber: 'البخاري (3194) ومسلم (2751)',
    bookOrChapterAr: 'كتاب بدء الخلق (البخاري) / كتاب التوبة — باب في سعة رحمة الله تعالى (مسلم)',
    bookOrChapterEn: 'Book of Creation / Book of Repentance',
    gradeAr: 'متفق عليه (صحيح)',
    gradeEn: 'Muttafaqun Alayh (Authentic)',
    gradeSourceAr: 'رواه البخاري ومسلم في الصحيحين',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'تأصيل عظيم لسعة رحمة الله تبارك وتعالى التي وسعت كل شيء، وغلبة جانب الرحمة والفضل على جانب العقوبة؛ مما يملأ قلب المؤمن بالرجاء والسكينة، ويدفعه إلى الإقبال على التوبة دون قنوط.',
    lessonsAr: [
      'عدم اليأس أو القنوط من رحمة الله مهما كثرت الذنوب والتقصير.',
      'الجمع في القلب بين الرجاء في رحمة الله والخوف من معصيته.',
      'الرحمة بالخلق والتلطف بهم اقتداءً بهذا المعنى الرباني العظيم.',
    ],
  },
  {
    id: 'qudsi-9',
    titleAr: 'يا ابن آدم أنفق أنفق عليك',
    titleEn: 'O Son of Adam, Spend and I Will Spend on You',
    textAr:
      'قالَ اللهُ تباركَ وتعالى: «يا ابنَ آدمَ أنفقْ أُنفقْ عليكَ».',
    collectionId: 'muttafaqun',
    collectionNameAr: 'متفق عليه (صحيح البخاري وصحيح مسلم)',
    collectionNameEn: 'Sahih al-Bukhari & Sahih Muslim',
    hadithNumber: 'البخاري (5352) ومسلم (993)',
    bookOrChapterAr: 'كتاب النفقات — باب فضل النفقة على الأهل (البخاري) / كتاب الزكاة (مسلم)',
    bookOrChapterEn: 'Book of Expenses (Bukhari) / Book of Zakah (Muslim)',
    gradeAr: 'متفق عليه (صحيح)',
    gradeEn: 'Muttafaqun Alayh (Authentic)',
    gradeSourceAr: 'رواه البخاري ومسلم في الصحيحين',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'وعد إلهي صادق بالخلف والبركة لكل من أنفق في وجوه الخير وعلى أهله والمحتاجين؛ فالنفقة في طاعة الله لا تنقص المال بل تجلب العوض والرزق الواسع من الكريم الرزاق.',
    lessonsAr: [
      'المداومة على الصدقة والإنفاق على الأهل والمحتاجين بطيب نفس.',
      'الثقة بوعد الله بالخلف والبركة لمن يجود بما رزقه الله.',
      'معالجة الشح والبخل باستشعار أن الرزق بيد الله وحده.',
    ],
  },
  {
    id: 'qudsi-10',
    titleAr: 'يا ابن آدم مرضت فلم تعدني',
    titleEn: 'O Son of Adam, I Fell Ill and You Did Not Visit Me',
    textAr:
      'إنَّ اللهَ عزَّ وجلَّ يقولُ يومَ القيامةِ: «يا ابنَ آدمَ مرضتُ فلم تعُدني»، قالَ: يا ربِّ كيفَ أعودُكَ وأنتَ ربُّ العالمينَ؟ قالَ: «أما علمتَ أنَّ عبدي فلانًا مرضَ فلم تعُدهُ، أما علمتَ أنَّكَ لو عدتَهُ لوجدتني عندَهُ؟ يا ابنَ آدمَ استطعمتُكَ فلم تطعمني»، قالَ: يا ربِّ وكيفَ أطعمُكَ وأنتَ ربُّ العالمينَ؟ قالَ: «أما علمتَ أنَّهُ استطعمَكَ عبدي فلانٌ فلم تطعمهُ، أما علمتَ أنَّكَ لو أطعمتَهُ لوجدتَ ذلكَ عندي؟ يا ابنَ آدمَ استسقيتُكَ فلم تسقني»، قالَ: يا ربِّ كيفَ أسقيكَ وأنتَ ربُّ العالمينَ؟ قالَ: «استسقاكَ عبدي فلانٌ فلم تسقهِ، أما إنَّكَ لو سقيتَهُ وجدتَ ذلكَ عندي».',
    collectionId: 'muslim',
    collectionNameAr: 'صحيح مسلم',
    collectionNameEn: 'Sahih Muslim',
    hadithNumber: '2569',
    bookOrChapterAr: 'كتاب البر والصلة والآداب — باب فضل عيادة المريض',
    bookOrChapterEn: 'Book of Virtue — Merit of Visiting the Sick',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih (Authentic)',
    gradeSourceAr: 'رواه الإمام مسلم في صحيحه',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'توجيه مؤثر يعظّم شأن الإحسان إلى الضعفاء والمرضى والمحتاجين؛ فقد نسب الله حاجتهم إليه تشريفاً لهذه العبادات الاجتماعية، وبيّن أن أجر عيادة المريض وإطعام الجائع وسقي العطشان مدّخرٌ عند الله يلقاه العبد يوم القيامة.',
    lessonsAr: [
      'عِظم ثواب عيادة المرضى ومواساتهم وتفقد أحوالهم.',
      'فضل إطعام الطعام وسقي الماء وإغاثة الملهوفين في سبيل الله.',
      'الإحسان إلى الناس من أعظم القربات التي يُبتغى بها وجه الله.',
    ],
  },
  {
    id: 'qudsi-11',
    titleAr: 'إذا هم عبدي بحسنة أو بسيئة',
    titleEn: 'When My Servant Intends a Good Deed or Bad Deed',
    textAr:
      'يقولُ اللهُ عزَّ وجلَّ: «إذا همَّ عبدي بحسنةٍ ولم يعملها كتبتُها لهُ حسنةً، فإن عملها كتبتُها عشْرَ حسناتٍ إلى سبعِ مائةِ ضعفٍ، وإذا همَّ بسيِّئةٍ ولم يعملها لم أكتبها عليهِ، فإن عملها كتبتُها سيِّئةً واحدةً».',
    collectionId: 'muslim',
    collectionNameAr: 'صحيح مسلم',
    collectionNameEn: 'Sahih Muslim',
    hadithNumber: '128',
    bookOrChapterAr: 'كتاب الإيمان — باب إذا هم العبد بحسنة أو بسيئة',
    bookOrChapterEn: 'Book of Faith — Intending a Good or Bad Deed',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih (Authentic)',
    gradeSourceAr: 'رواه الإمام مسلم في صحيحه',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'بيان جليّ لكرم الله وفضله في حساب الحسنات والسيئات؛ فمن نوى الخير بصدق أُجر على مجرد نيته، وإذا فعله ضوعف له أضعافاً كثيرة، أما السيئة فلا تُكتب بالهمّ والنية، بل إن تركها خوفاً من الله نال خيراً، وإن فعلها لم تُكتب إلا واحدة.',
    lessonsAr: [
      'كثرة استحضار النيات الصالحة في اليوم والليلة وإن حال العذر دون العمل.',
      'استعظام فضل الله وكرمه الذي يغلب عدله في مضاعفة الأجور.',
      'المسارعة إلى التوبة والاستغفار إذا وقع الإنسان في معصية.',
    ],
  },
  {
    id: 'qudsi-12',
    titleAr: 'لا تسبوا الدهر فإن الله هو الدهر',
    titleEn: 'Do Not Curse Time, For Allah Controls Night and Day',
    textAr:
      'قالَ اللهُ عزَّ وجلَّ: «يُؤذيني ابنُ آدمَ يسبُّ الدَّهرَ، وأنا الدَّهرُ، بيدي الأمرُ، أقلِّبُ اللَّيلَ والنَّهارَ».',
    collectionId: 'muttafaqun',
    collectionNameAr: 'متفق عليه (صحيح البخاري وصحيح مسلم)',
    collectionNameEn: 'Sahih al-Bukhari & Sahih Muslim',
    hadithNumber: 'البخاري (4826) ومسلم (2246)',
    bookOrChapterAr: 'كتاب التفسير (البخاري) / كتاب الألفاظ من الأدب (مسلم)',
    bookOrChapterEn: 'Book of Tafsir / Book of Proper Speech',
    gradeAr: 'متفق عليه (صحيح)',
    gradeEn: 'Muttafaqun Alayh (Authentic)',
    gradeSourceAr: 'رواه البخاري ومسلم في الصحيحين',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'ينهي الحديث عن سب الأيام والسنين والزمان عند نزول المصائب أو تغيّر الأحوال؛ لأن الدهر والزمان مخلوق لا يملك نفعاً ولا ضراً، وإنما الله سبحانه هو مقلّب الليل والنهار ومقدّر الأحداث بحكمته، فسب الزمان يرجع في حقيقته إلى الاعتراض على مدبره.',
    lessonsAr: [
      'حفظ اللسان عن سب الزمان أو الأيام أو الحظ عند الشدائد.',
      'الإيمان بأن الأمور كلها بتدبير الله وحكمته وتقديره.',
      'الاستعانة بالصبر والاسترجاع والدعاء عند تقلب الأحوال.',
    ],
    scholarlyNoteAr:
      'المراد بقوله تعالى «وأنا الدهر» كما فسره الحديث نفسه: «بيدي الأمر أقلب الليل والنهار» أي أن الله هو خالق الدهر ومقلبه، وليس الدهر اسماً من أسماء الله.',
  },
  {
    id: 'qudsi-13',
    titleAr: 'أحل عليكم رضواني فلا أسخط عليكم أبداً',
    titleEn: 'I Bestow My Pleasure Upon You Forever',
    textAr:
      'إنَّ اللهَ تباركَ وتعالى يقولُ لأهلِ الجنَّةِ: «يا أهلَ الجنَّةِ»، فيقولونَ: لبَّيكَ ربَّنا وسعديكَ، والخيرُ في يديكَ، فيقولُ: «هل رضيتُم؟» فيقولونَ: وما لنا لا نرضى يا ربِّ وقد أعطيتنا ما لم تعطِ أحدًا من خلقِكَ، فيقولُ: «ألا أعطيكم أفضلَ من ذلكَ؟» فيقولونَ: يا ربِّ وأيُّ شيءٍ أفضلُ من ذلكَ؟ فيقولُ: «أُحلُّ عليكم رضواني فلا أسخطُ عليكم بعدَهُ أبدًا».',
    collectionId: 'muttafaqun',
    collectionNameAr: 'متفق عليه (صحيح البخاري وصحيح مسلم)',
    collectionNameEn: 'Sahih al-Bukhari & Sahih Muslim',
    hadithNumber: 'البخاري (6549) ومسلم (2829)',
    bookOrChapterAr: 'كتاب الرقاق (البخاري) / كتاب الجنة وصفة نعيمها وأهلها (مسلم)',
    bookOrChapterEn: 'Book of Paradise and Its Delights',
    gradeAr: 'متفق عليه (صحيح)',
    gradeEn: 'Muttafaqun Alayh (Authentic)',
    gradeSourceAr: 'رواه البخاري ومسلم في الصحيحين',
    narratorAr: 'أبو سعيد الخدري رضي الله عنه',
    narratorEn: 'Abu Sa’id al-Khudri (RA)',
    meaningAr:
      'أعلى نعيم يبلغه أهل الجنة بعد دخولها ليس المأكل ولا القصور، بل رضوان الله الأكبر الذي لا سخط بعده أبداً؛ فيهنأ المؤمنون بأمنٍ أبدي وقربٍ روحي لا يزول ولا ينقطع.',
    lessonsAr: [
      'جعل رضا الله تعالى هو الغاية العظمى في كل عمل وطاعة.',
      'الطمأنينة والشوق إلى لقاء الله ونيل رضوانه الكريم.',
      'استشعار أن رضا الله أكبر من كل نعيم مادي في الدنيا والآخرة.',
    ],
  },
  {
    id: 'qudsi-14',
    titleAr: 'أذنب عبدي فعلم أن له رباً يغفر الذنب',
    titleEn: 'My Servant Committed a Sin and Knew He Has a Lord Who Forgives',
    textAr:
      'أذنبَ عبدٌ ذنبًا فقالَ: اللَّهمَّ اغفرْ لي ذنبي، فقالَ تباركَ وتعالى: «أذنبَ عبدي ذنبًا فعلمَ أنَّ لهُ ربًّا يغفرُ الذَّنبَ ويأخذُ بالذَّنبِ»، ثمَّ عادَ فأذنبَ فقالَ: أي ربِّ اغفرْ لي ذنبي، فقالَ تباركَ وتعالى: «عبدي أذنبَ ذنبًا فعلمَ أنَّ لهُ ربًّا يغفرُ الذَّنبَ ويأخذُ بالذَّنبِ»، ثمَّ عادَ فأذنبَ فقالَ: أي ربِّ اغفرْ لي ذنبي، فقالَ تباركَ وتعالى: «أذنبَ عبدي ذنبًا فعلمَ أنَّ لهُ ربًّا يغفرُ الذَّنبَ ويأخذُ بالذَّنبِ، اعملْ ما شئتَ فقد غفرتُ لكَ».',
    collectionId: 'muttafaqun',
    collectionNameAr: 'متفق عليه (صحيح البخاري وصحيح مسلم)',
    collectionNameEn: 'Sahih al-Bukhari & Sahih Muslim',
    hadithNumber: 'البخاري (7507) ومسلم (2758)',
    bookOrChapterAr: 'كتاب التوحيد (البخاري) / كتاب التوبة — باب قبول التوبة من الذنوب (مسلم)',
    bookOrChapterEn: 'Book of Repentance — Acceptance of Sincere Repentance',
    gradeAr: 'متفق عليه (صحيح)',
    gradeEn: 'Muttafaqun Alayh (Authentic)',
    gradeSourceAr: 'رواه البخاري ومسلم في الصحيحين',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'يبشّر هذا الحديث العبد الذي يقع في الذنب ثم يندم ويستغفر بصدق؛ فما دام المؤمن لا يصر على المعصية، وكلما زلّ تاب وأناب مستشعراً أن له رباً يغفر الذنوب ويحاسب عليها، فإن الله يقبل توبته ولا يمل من المغفرة ما دام العبد يرجع إليه.',
    lessonsAr: [
      'تجديد التوبة والاستغفار كلما أخطأ العبد وعدم الاستسلام لليأس.',
      'معنى «اعمل ما شئت» هو ما دمت تذنب فتتوب توبةً صادقةً نصوحاً، لا الإباحة للمعاصي.',
      'اقتران الخوف من الله بالرجاء في مغفرته علامة صدق الإيمان.',
    ],
  },
  {
    id: 'qudsi-15',
    titleAr: 'أنا أغنى الشركاء عن الشرك',
    titleEn: 'I Am the Most Self-Sufficient Against Any Partnership',
    textAr:
      'قالَ اللهُ تباركَ وتعالى: «أنا أغنى الشُّركاءِ عنِ الشِّركِ، من عملَ عملًا أشركَ فيهِ معي غيري تركتُهُ وشركَهُ».',
    collectionId: 'muslim',
    collectionNameAr: 'صحيح مسلم',
    collectionNameEn: 'Sahih Muslim',
    hadithNumber: '2985',
    bookOrChapterAr: 'كتاب الزهد والرقائق — باب من أشرك في عمله غير الله',
    bookOrChapterEn: 'Book of Asceticism & Heart-Softeners',
    gradeAr: 'صحيح',
    gradeEn: 'Sahih (Authentic)',
    gradeSourceAr: 'رواه الإمام مسلم في صحيحه',
    narratorAr: 'أبو هريرة رضي الله عنه',
    narratorEn: 'Abu Hurayrah (RA)',
    meaningAr:
      'قاعدة عظيمة في وجوب إخلاص الأعمال لله وحده والتحذير من الرياء؛ فالله سبحانه غني عن كل عمل يُشرك فيه غيره طلباً لمدح الناس أو ثنائهم، ولا يقبل من العمل إلا ما كان خالصاً لوجهه الكريم وموافقاً لهدي نبيه ﷺ.',
    lessonsAr: [
      'تصفية النية من الرياء وطلب ثناء الناس عند أداء العبادات والصدقات.',
      'مراجعة القلب قبل العمل وأثناءه وبعده ليبقى خالصاً لله وحده.',
      'العمل القليل الخالص لله خير وأبقى من العمل الكثير الممزوج بالرياء.',
    ],
  },
];

export function searchHadithQudsi(params: {
  query?: string;
  collection?: HadithQudsiBookFilter;
  favoritesOnly?: boolean;
  bookmarksOnly?: boolean;
  favoriteIds?: string[];
  bookmarkIds?: string[];
}): HadithQudsiItem[] {
  const {
    query = '',
    collection = 'all',
    favoritesOnly = false,
    bookmarksOnly = false,
    favoriteIds = [],
    bookmarkIds = [],
  } = params;

  const qNormalized = normalizeQuranSearchText(query.trim());
  const qLower = query.trim().toLowerCase();

  return HADITH_QUDSI_LIST.filter((item) => {
    if (collection !== 'all' && item.collectionId !== collection) {
      return false;
    }

    if (favoritesOnly && !favoriteIds.includes(item.id)) {
      return false;
    }

    if (bookmarksOnly && !bookmarkIds.includes(item.id)) {
      return false;
    }

    if (!qNormalized && !qLower) {
      return true;
    }

    const arFields = [
      item.titleAr,
      item.textAr,
      item.narratorAr,
      item.collectionNameAr,
      item.bookOrChapterAr || '',
      item.meaningAr,
      item.gradeAr,
      item.hadithNumber || '',
      ...item.lessonsAr,
    ];

    const enFields = [
      item.titleEn,
      item.textEn || '',
      item.narratorEn,
      item.collectionNameEn,
      item.bookOrChapterEn || '',
      item.meaningEn || '',
      item.gradeEn,
    ];

    const arMatch = qNormalized
      ? arFields.some((f) => normalizeQuranSearchText(f).includes(qNormalized))
      : false;
    const enMatch = qLower
      ? enFields.some((f) => f.toLowerCase().includes(qLower))
      : false;

    return arMatch || enMatch;
  });
}

export function getAdjacentHadithQudsi(
  currentId: string,
  list: HadithQudsiItem[] = HADITH_QUDSI_LIST
): { prev?: HadithQudsiItem; next?: HadithQudsiItem } {
  const idx = list.findIndex((item) => item.id === currentId);
  if (idx === -1) return {};
  return {
    prev: idx > 0 ? list[idx - 1] : undefined,
    next: idx < list.length - 1 ? list[idx + 1] : undefined,
  };
}
