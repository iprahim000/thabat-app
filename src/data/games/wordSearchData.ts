import { WordSearchPuzzle } from '../../types/games';

export const WORD_SEARCH_PUZZLES: WordSearchPuzzle[] = [
  {
    id: 'ws-1',
    themeAr: 'أسماء أنبياء الله الكرام',
    themeEn: 'Names of Noble Prophets',
    gridSize: 6,
    // 6x6 matrix of Arabic letters
    // Row 0: ن  و  ح  م  و  س
    // Row 1: ب  ت  ث  ى  ج  ح
    // Row 2: ه  ـو د  خ  د  ذ
    // Row 3: ر  ز  س  ش  ص  ض
    // Row 4: ي  و  س  ف  ط  ظ
    // Row 5: ع  غ  ف  ق  ك  ل
    grid: [
      ['ن', 'و', 'ح', 'م', 'و', 'س'],
      ['ب', 'ت', 'ث', 'ى', 'ج', 'ح'],
      ['ه', 'و', 'د', 'خ', 'د', 'ذ'],
      ['ر', 'ز', 'س', 'ش', 'ص', 'ض'],
      ['ي', 'و', 'س', 'ف', 'ط', 'ظ'],
      ['ع', 'غ', 'ف', 'ق', 'ك', 'ل'],
    ],
    words: [
      {
        word: 'نوح',
        descriptionAr: 'نبي الله شيخ المرسلين عليه السلام',
        descriptionEn: 'Prophet Nuh (Noah) AS',
        coordinates: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        word: 'موسى',
        descriptionAr: 'كليم الله عليه السلام',
        descriptionEn: 'Prophet Musa (Moses) AS',
        coordinates: [
          [0, 3],
          [0, 4],
          [0, 5],
          [1, 3],
        ],
      },
      {
        word: 'هود',
        descriptionAr: 'نبي الله المرسل إلى قوم عاد',
        descriptionEn: 'Prophet Hud AS to Aad',
        coordinates: [
          [2, 0],
          [2, 1],
          [2, 2],
        ],
      },
      {
        word: 'يوسف',
        descriptionAr: 'الصديق الكريم بن الكريم عليهما السلام',
        descriptionEn: 'Prophet Yusuf (Joseph) AS',
        coordinates: [
          [4, 0],
          [4, 1],
          [4, 2],
          [4, 3],
        ],
      },
    ],
  },
  {
    id: 'ws-2',
    themeAr: 'فضائل ومكارم الأخلاق',
    themeEn: 'Islamic Virtues and Ethics',
    gridSize: 6,
    // Row 0: ص  د  ق  ر  ز  س
    // Row 1: ص  ب  ر  ش  ص  ض
    // Row 2: إ  ح  س  ا  ن  ط
    // Row 3: ع  د  ل  ظ  ع  غ
    // Row 4: ف  ق  ك  ل  م  ن
    // Row 5: ه  ـو ي  ا  ب  ت
    grid: [
      ['ص', 'د', 'ق', 'ر', 'ز', 'س'],
      ['ص', 'ب', 'ر', 'ش', 'ص', 'ض'],
      ['إ', 'ح', 'س', 'ا', 'ن', 'ط'],
      ['ع', 'د', 'ل', 'ظ', 'ع', 'غ'],
      ['ف', 'ق', 'ك', 'ل', 'م', 'ن'],
      ['ه', 'و', 'ي', 'ا', 'ب', 'ت'],
    ],
    words: [
      {
        word: 'صدق',
        descriptionAr: 'رأس الفضائل ويهدي إلى البر',
        descriptionEn: 'Truthfulness (Sidq)',
        coordinates: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
      },
      {
        word: 'صبر',
        descriptionAr: 'ضياء ونصف الإيمان',
        descriptionEn: 'Patience (Sabr)',
        coordinates: [
          [1, 0],
          [1, 1],
          [1, 2],
        ],
      },
      {
        word: 'إحسان',
        descriptionAr: 'أعلى مراتب الدين الثلاث',
        descriptionEn: 'Excellence in worship (Ihsan)',
        coordinates: [
          [2, 0],
          [2, 1],
          [2, 2],
          [2, 3],
          [2, 4],
        ],
      },
      {
        word: 'عدل',
        descriptionAr: 'قوام الملك والإنصاف',
        descriptionEn: 'Justice and Fairness (Adl)',
        coordinates: [
          [3, 0],
          [3, 1],
          [3, 2],
        ],
      },
    ],
  },
  {
    id: 'ws-3',
    themeAr: 'ألفاظ ومفاهيم قرآنية مباركة',
    themeEn: 'Blessed Quranic Words',
    gridSize: 6,
    // Row 0: ف  ر  ق  ا  ن  س
    // Row 1: ت  ق  و  ى  ج  ح
    // Row 2: ر  ح  م  ة  خ  د
    // Row 3: ن  و  ر  ش  ص  ض
    // Row 4: س  ل  ا  م  ط  ظ
    // Row 5: ع  غ  ف  ق  ك  ل
    grid: [
      ['ف', 'ر', 'ق', 'ا', 'ن', 'س'],
      ['ت', 'ق', 'و', 'ى', 'ج', 'ح'],
      ['ر', 'ح', 'م', 'ة', 'خ', 'د'],
      ['ن', 'و', 'ر', 'ش', 'ص', 'ض'],
      ['س', 'ل', 'ا', 'م', 'ط', 'ظ'],
      ['ع', 'غ', 'ف', 'ق', 'ك', 'ل'],
    ],
    words: [
      {
        word: 'فرقان',
        descriptionAr: 'من أسماء القرآن الكريم الفارقة بين الحق والباطل',
        descriptionEn: 'Al-Furqan (The Criterion)',
        coordinates: [
          [0, 0],
          [0, 1],
          [0, 2],
          [0, 3],
          [0, 4],
        ],
      },
      {
        word: 'تقوى',
        descriptionAr: 'وصية الله للأولين والآخرين وخير الزاد',
        descriptionEn: 'Taqwa (God-consciousness)',
        coordinates: [
          [1, 0],
          [1, 1],
          [1, 2],
          [1, 3],
        ],
      },
      {
        word: 'رحمة',
        descriptionAr: 'صفة وسعت كل شيء وجاء بها القرآن',
        descriptionEn: 'Rahmah (Divine Mercy)',
        coordinates: [
          [2, 0],
          [2, 1],
          [2, 2],
          [2, 3],
        ],
      },
      {
        word: 'نور',
        descriptionAr: 'القرآن نور وهدى للمؤمنين',
        descriptionEn: 'Nur (Divine Light)',
        coordinates: [
          [3, 0],
          [3, 1],
          [3, 2],
        ],
      },
    ],
  },
];
