import { GroupKhatmah, GroupKhatmahJuz, GroupKhatmahJuzStatus } from '../types';
import { queueOfflineAction } from './offlineDatabase';

export interface JuzDetailMeta {
  number: number;
  nameAr: string;
  popularNameAr: string;
  surahRangeAr: string;
  startPage: number;
}

export const JUZ_DETAILS: JuzDetailMeta[] = [
  { number: 1, nameAr: 'الجزء الأول', popularNameAr: 'الفاتحة', surahRangeAr: 'من سورة الفاتحة إلى البقرة 141', startPage: 1 },
  { number: 2, nameAr: 'الجزء الثاني', popularNameAr: 'سيقول السفهاء', surahRangeAr: 'من سورة البقرة 142 إلى البقرة 252', startPage: 22 },
  { number: 3, nameAr: 'الجزء الثالث', popularNameAr: 'تلك الرسل', surahRangeAr: 'من سورة البقرة 253 إلى آل عمران 92', startPage: 42 },
  { number: 4, nameAr: 'الجزء الرابع', popularNameAr: 'لن تنالوا البر', surahRangeAr: 'من سورة آل عمران 93 إلى النساء 23', startPage: 62 },
  { number: 5, nameAr: 'الجزء الخامس', popularNameAr: 'والمحصنات', surahRangeAr: 'من سورة النساء 24 إلى النساء 147', startPage: 82 },
  { number: 6, nameAr: 'الجزء السادس', popularNameAr: 'لا يحب الله', surahRangeAr: 'من سورة النساء 148 إلى المائدة 81', startPage: 102 },
  { number: 7, nameAr: 'الجزء السابع', popularNameAr: 'وإذا سمعوا', surahRangeAr: 'من سورة المائدة 82 إلى الأنعام 110', startPage: 122 },
  { number: 8, nameAr: 'الجزء الثامن', popularNameAr: 'ولو أننا نزلنا', surahRangeAr: 'من سورة الأنعام 111 إلى الأعراف 87', startPage: 142 },
  { number: 9, nameAr: 'الجزء التاسع', popularNameAr: 'قال الملأ', surahRangeAr: 'من سورة الأعراف 88 إلى الأنفال 40', startPage: 162 },
  { number: 10, nameAr: 'الجزء العاشر', popularNameAr: 'واعلموا', surahRangeAr: 'من سورة الأنفال 41 إلى التوبة 92', startPage: 182 },
  { number: 11, nameAr: 'الجزء الحادي عشر', popularNameAr: 'يعتذرون', surahRangeAr: 'من سورة التوبة 93 إلى هود 5', startPage: 202 },
  { number: 12, nameAr: 'الجزء الثاني عشر', popularNameAr: 'وما من دابة', surahRangeAr: 'من سورة هود 6 إلى يوسف 52', startPage: 222 },
  { number: 13, nameAr: 'الجزء الثالث عشر', popularNameAr: 'وما أبرئ نفسي', surahRangeAr: 'من سورة يوسف 53 إلى إبراهيم 52', startPage: 242 },
  { number: 14, nameAr: 'الجزء الرابع عشر', popularNameAr: 'ربما يود', surahRangeAr: 'من سورة الحجر 1 إلى النحل 128', startPage: 262 },
  { number: 15, nameAr: 'الجزء الخامس عشر', popularNameAr: 'سبحان الذي أسرى', surahRangeAr: 'من سورة الإسراء 1 إلى الكهف 74', startPage: 282 },
  { number: 16, nameAr: 'الجزء السادس عشر', popularNameAr: 'قال ألم أقل لك', surahRangeAr: 'من سورة الكهف 75 إلى طه 135', startPage: 302 },
  { number: 17, nameAr: 'الجزء السابع عشر', popularNameAr: 'اقترب للناس', surahRangeAr: 'من سورة الأنبياء 1 إلى الحج 78', startPage: 322 },
  { number: 18, nameAr: 'الجزء الثامن عشر', popularNameAr: 'قد أفلح المؤمنون', surahRangeAr: 'من سورة المؤمنون 1 إلى الفرقان 20', startPage: 342 },
  { number: 19, nameAr: 'الجزء التاسع عشر', popularNameAr: 'وقال الذين لا يرجون', surahRangeAr: 'من سورة الفرقان 21 إلى النمل 55', startPage: 362 },
  { number: 20, nameAr: 'الجزء العشرون', popularNameAr: 'أمن خلق', surahRangeAr: 'من سورة النمل 56 إلى العنكبوت 45', startPage: 382 },
  { number: 21, nameAr: 'الجزء الحادي والعشرون', popularNameAr: 'اتل ما أوحي', surahRangeAr: 'من سورة العنكبوت 46 إلى الأحزاب 30', startPage: 402 },
  { number: 22, nameAr: 'الجزء الثاني والعشرون', popularNameAr: 'ومن يقنت', surahRangeAr: 'من سورة الأحزاب 31 إلى يس 27', startPage: 422 },
  { number: 23, nameAr: 'الجزء الثالث والعشرون', popularNameAr: 'وما لي لا أعبد', surahRangeAr: 'من سورة يس 28 إلى الزمر 31', startPage: 442 },
  { number: 24, nameAr: 'الجزء الرابع والعشرون', popularNameAr: 'فمن أظلم', surahRangeAr: 'من سورة الزمر 32 إلى فصلت 46', startPage: 462 },
  { number: 25, nameAr: 'الجزء الخامس والعشرون', popularNameAr: 'إليه يرد علم الساعة', surahRangeAr: 'من سورة فصلت 47 إلى الجاثية 37', startPage: 482 },
  { number: 26, nameAr: 'الجزء السادس والعشرون', popularNameAr: 'حم (الأحقاف)', surahRangeAr: 'من سورة الأحقاف 1 إلى الذاريات 30', startPage: 502 },
  { number: 27, nameAr: 'الجزء السابع والعشرون', popularNameAr: 'قال فما خطبكم', surahRangeAr: 'من سورة الذاريات 31 إلى الحديد 29', startPage: 522 },
  { number: 28, nameAr: 'الجزء الثامن والعشرون', popularNameAr: 'قد سمع الله', surahRangeAr: 'من سورة المجادلة 1 إلى التحريم 12', startPage: 542 },
  { number: 29, nameAr: 'الجزء التاسع والعشرون', popularNameAr: 'تبارك الذي', surahRangeAr: 'من سورة الملك 1 إلى المرسلات 50', startPage: 562 },
  { number: 30, nameAr: 'الجزء الثلاثون', popularNameAr: 'عمّ يتساءلون', surahRangeAr: 'من سورة النبأ 1 إلى الناس 6', startPage: 582 },
];

export const DUA_KHATM_AL_QURAN_PARAGRAPHS = [
  'اللَّهُمَّ ارْحَمْنِي بالقُرْآنِ، وَاجْعَلْهُ لِي إِمَاماً وَنُوراً وَهُدًى وَرَحْمَةً.',
  'اللَّهُمَّ ذَكِّرْنِي مِنْهُ مَا نَسِيتُ، وَعَلِّمْنِي مِنْهُ مَا جَهِلْتُ، وَارْزُقْنِي تِلاَوَتَهُ آنَاءَ اللَّيْلِ وَأَطْرَافَ النَّهَارِ، وَاجْعَلْهُ لِي حُجَّةً يَا رَبَّ العَالَمِينَ.',
  'اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي، وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي، وَاجْعَلِ الحَيَاةَ زِيَادَةً لِي فِي كُلِّ خَيْرٍ، وَاجْعَلِ المَوْتَ رَاحَةً لِي مِنْ كُلِّ شَرٍّ.',
  'اللَّهُمَّ اجْعَلْ خَيْرَ عُمْرِي آخِرَهُ، وَخَيْرَ عَمَلِي خَوَاتِمَهُ، وَخَيْرَ أَيَّامِي يَوْمَ أَلْقَاكَ فِيهِ.',
  'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِيشَةً هَنِيَّةً، وَمِيتَةً سَوِيَّةً، وَمَرَدّاً غَيْرَ مُخْزٍ وَلاَ فَاضِحٍ.',
  'اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ المَسْأَلَةِ، وَخَيْرَ الدُّعَاءِ، وَخَيْرَ النَّجَاحِ، وَخَيْرَ العِلْمِ، وَخَيْرَ العَمَلِ، وَخَيْرَ الثَّوَابِ، وَخَيْرَ الحَيَاةِ، وَخَيْرَ المَمَاتِ، وَثَبِّتْنِي وَثَقِّلْ مَوَازِينِي، وَحَقِّقْ إِيمَانِي، وَارْفَعْ دَرَجَتِي، وَتَقَبَّلْ صَلاَتِي، وَاغْفِرْ خَطِيئَاتِي، وَأَسْأَلُكَ العُلَى مِنَ الجَنَّةِ.',
  'اللَّهُمَّ إِنَّا نَسْأَلُكَ مُوجِبَاتِ رَحْمَتِكَ، وَعَزَائِمَ مَغْفِرَتِكَ، وَالسَّلاَمَةَ مِنْ كُلِّ إِثْمٍ، وَالغَنِيمَةَ مِنْ كُلِّ بِرٍّ، وَالفَوْزَ بِالجَنَّةِ، وَالنَّجَاةَ مِنَ النَّارِ.',
  'اللَّهُمَّ تَقَبَّلْ خَتْمَتَنَا هَذِهِ وَاجْعَلْهَا خَالِصَةً لِوَجْهِكَ الكَرِيمِ، وَاغْفِرْ لَنَا وَلِوَالِدَيْنَا وَلِكُلِّ مَنْ شَارَكَ وَقَرَأَ وَاسْتَمَعَ، وَصَلِّ اللَّهُمَّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ.',
];

export const FULL_DUA_KHATM_TEXT = DUA_KHATM_AL_QURAN_PARAGRAPHS.join('\n\n');

const STORAGE_KEY_KHATMAHS = 'thabat_group_khatmahs_v1';
const STORAGE_KEY_ACTIVE_ID = 'thabat_active_group_khatmah_id_v1';

export function createDefaultParts(): GroupKhatmahJuz[] {
  return Array.from({ length: 30 }, (_, index) => ({
    juzNumber: index + 1,
    status: 'available' as GroupKhatmahJuzStatus,
    reservedBy: '',
    updatedAt: Date.now(),
  }));
}

export function createDefaultKhatmah(title?: string, targetDate?: string): GroupKhatmah {
  const now = Date.now();
  return {
    id: `khatmah_${now}_${Math.random().toString(36).substring(2, 7)}`,
    title: title?.trim() || 'ختمة العائلة والأحباب',
    targetDate: targetDate || '',
    createdAt: now,
    updatedAt: now,
    parts: createDefaultParts(),
  };
}

function normalizeKhatmah(raw: unknown): GroupKhatmah | null {
  if (!raw || typeof raw !== 'object') return null;
  const k = raw as Record<string, unknown>;
  const id = typeof k.id === 'string' && k.id.trim() ? k.id : `khatmah_${Date.now()}`;
  const title = typeof k.title === 'string' && k.title.trim() ? k.title.trim() : 'ختمة القرآن المباركة';
  const targetDate = typeof k.targetDate === 'string' ? k.targetDate : '';
  const createdAt = typeof k.createdAt === 'number' ? k.createdAt : Date.now();
  const updatedAt = typeof k.updatedAt === 'number' ? k.updatedAt : Date.now();

  const rawParts = Array.isArray(k.parts) ? k.parts : [];
  const partsMap = new Map<number, GroupKhatmahJuz>();

  rawParts.forEach((p) => {
    if (p && typeof p === 'object') {
      const part = p as Record<string, unknown>;
      const juzNumber = Number(part.juzNumber);
      if (juzNumber >= 1 && juzNumber <= 30) {
        const rawStatus = String(part.status);
        const status: GroupKhatmahJuzStatus =
          rawStatus === 'completed' ? 'completed' : rawStatus === 'reserved' ? 'reserved' : 'available';
        const reservedBy = typeof part.reservedBy === 'string' ? part.reservedBy.trim() : '';
        const partUpdatedAt = typeof part.updatedAt === 'number' ? part.updatedAt : Date.now();
        partsMap.set(juzNumber, {
          juzNumber,
          status,
          reservedBy,
          updatedAt: partUpdatedAt,
        });
      }
    }
  });

  const parts: GroupKhatmahJuz[] = [];
  for (let i = 1; i <= 30; i++) {
    const existing = partsMap.get(i);
    if (existing) {
      parts.push(existing);
    } else {
      parts.push({
        juzNumber: i,
        status: 'available',
        reservedBy: '',
        updatedAt: Date.now(),
      });
    }
  }

  return {
    id,
    title,
    targetDate,
    createdAt,
    updatedAt,
    parts,
  };
}

export function loadAllKhatmahs(): GroupKhatmah[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_KHATMAHS);
    if (!raw) {
      const initial = createDefaultKhatmah();
      saveAllKhatmahs([initial]);
      localStorage.setItem(STORAGE_KEY_ACTIVE_ID, initial.id);
      return [initial];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initial = createDefaultKhatmah();
      saveAllKhatmahs([initial]);
      localStorage.setItem(STORAGE_KEY_ACTIVE_ID, initial.id);
      return [initial];
    }
    const validated = parsed
      .map(normalizeKhatmah)
      .filter((k): k is GroupKhatmah => k !== null);

    if (validated.length === 0) {
      const initial = createDefaultKhatmah();
      saveAllKhatmahs([initial]);
      localStorage.setItem(STORAGE_KEY_ACTIVE_ID, initial.id);
      return [initial];
    }

    return validated;
  } catch (e) {
    console.error('Error loading group khatmahs:', e);
    const initial = createDefaultKhatmah();
    return [initial];
  }
}

export function saveAllKhatmahs(list: GroupKhatmah[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_KHATMAHS, JSON.stringify(list));
  } catch (e) {
    console.error('Error saving group khatmahs:', e);
  }
}

export function getActiveKhatmah(): GroupKhatmah {
  const all = loadAllKhatmahs();
  try {
    const activeId = localStorage.getItem(STORAGE_KEY_ACTIVE_ID);
    if (activeId) {
      const found = all.find((k) => k.id === activeId);
      if (found) return found;
    }
  } catch {
    // fallback
  }
  return all[0] || createDefaultKhatmah();
}

export function saveActiveKhatmah(khatmah: GroupKhatmah): void {
  const all = loadAllKhatmahs();
  const idx = all.findIndex((k) => k.id === khatmah.id);
  const updated = { ...khatmah, updatedAt: Date.now() };

  if (idx >= 0) {
    all[idx] = updated;
  } else {
    all.unshift(updated);
  }

  saveAllKhatmahs(all);
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVE_ID, updated.id);
  } catch {
    // ignore
  }
}

export function updateJuzReservation(
  khatmah: GroupKhatmah,
  juzNumber: number,
  readerName: string
): GroupKhatmah {
  const updatedParts = khatmah.parts.map((p) => {
    if (p.juzNumber === juzNumber) {
      return {
        ...p,
        status: 'reserved' as GroupKhatmahJuzStatus,
        reservedBy: readerName.trim(),
        updatedAt: Date.now(),
      };
    }
    return p;
  });

  const updated: GroupKhatmah = {
    ...khatmah,
    updatedAt: Date.now(),
    parts: updatedParts,
  };
  saveActiveKhatmah(updated);
  queueOfflineAction('khatmah_part_update', {
    khatmahId: updated.id,
    juzNumber,
    status: 'reserved',
    reservedBy: readerName.trim(),
  }).catch(() => {});
  return updated;
}

export function markJuzCompleted(khatmah: GroupKhatmah, juzNumber: number): GroupKhatmah {
  const updatedParts = khatmah.parts.map((p) => {
    if (p.juzNumber === juzNumber) {
      return {
        ...p,
        status: 'completed' as GroupKhatmahJuzStatus,
        updatedAt: Date.now(),
      };
    }
    return p;
  });

  const updated: GroupKhatmah = {
    ...khatmah,
    updatedAt: Date.now(),
    parts: updatedParts,
  };
  saveActiveKhatmah(updated);
  queueOfflineAction('khatmah_part_update', {
    khatmahId: updated.id,
    juzNumber,
    status: 'completed',
  }).catch(() => {});
  return updated;
}

export function resetJuzStatus(khatmah: GroupKhatmah, juzNumber: number): GroupKhatmah {
  const updatedParts = khatmah.parts.map((p) => {
    if (p.juzNumber === juzNumber) {
      return {
        ...p,
        status: 'available' as GroupKhatmahJuzStatus,
        reservedBy: '',
        updatedAt: Date.now(),
      };
    }
    return p;
  });

  const updated: GroupKhatmah = {
    ...khatmah,
    updatedAt: Date.now(),
    parts: updatedParts,
  };
  saveActiveKhatmah(updated);
  queueOfflineAction('khatmah_part_update', {
    khatmahId: updated.id,
    juzNumber,
    status: 'available',
  }).catch(() => {});
  return updated;
}

export function computeKhatmahStats(khatmah: GroupKhatmah) {
  let completed = 0;
  let reserved = 0;
  let available = 0;

  for (const part of khatmah.parts) {
    if (part.status === 'completed') completed++;
    else if (part.status === 'reserved') reserved++;
    else available++;
  }

  const percent = Math.round((completed / 30) * 100);
  const isAllCompleted = completed === 30;

  return {
    completed,
    reserved,
    available,
    percent,
    isAllCompleted,
  };
}

export function encodeKhatmahForSharing(khatmah: GroupKhatmah): string {
  try {
    const compact = {
      i: khatmah.id,
      t: khatmah.title,
      d: khatmah.targetDate || '',
      p: khatmah.parts.map((p) => [
        p.juzNumber,
        p.status === 'completed' ? 2 : p.status === 'reserved' ? 1 : 0,
        p.reservedBy || '',
      ]),
    };
    const jsonStr = JSON.stringify(compact);
    const encoded = encodeURIComponent(btoa(unescape(encodeURIComponent(jsonStr))));
    return encoded;
  } catch (e) {
    console.error('Error encoding khatmah for sharing:', e);
    return '';
  }
}

export function decodeKhatmahFromSharePayload(payload: string): GroupKhatmah | null {
  try {
    const decodedUri = decodeURIComponent(payload);
    const jsonStr = decodeURIComponent(escape(atob(decodedUri)));
    const compact = JSON.parse(jsonStr);

    if (!compact || typeof compact !== 'object') return null;

    const parts: GroupKhatmahJuz[] = [];
    const rawParts = Array.isArray(compact.p) ? compact.p : [];

    for (let i = 1; i <= 30; i++) {
      const found = rawParts.find((rp: unknown[]) => Array.isArray(rp) && rp[0] === i);
      if (found) {
        const statusCode = found[1];
        const status: GroupKhatmahJuzStatus =
          statusCode === 2 ? 'completed' : statusCode === 1 ? 'reserved' : 'available';
        const reservedBy = typeof found[2] === 'string' ? found[2] : '';
        parts.push({
          juzNumber: i,
          status,
          reservedBy,
          updatedAt: Date.now(),
        });
      } else {
        parts.push({
          juzNumber: i,
          status: 'available',
          reservedBy: '',
          updatedAt: Date.now(),
        });
      }
    }

    return {
      id: typeof compact.i === 'string' ? compact.i : `shared_${Date.now()}`,
      title: typeof compact.t === 'string' ? compact.t : 'ختمة القرآن المشتركة',
      targetDate: typeof compact.d === 'string' ? compact.d : '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      parts,
    };
  } catch (e) {
    console.error('Error decoding shared khatmah:', e);
    return null;
  }
}

export function generateKhatmahShareText(khatmah: GroupKhatmah, currentUrl?: string): string {
  const stats = computeKhatmahStats(khatmah);
  const remainingJuz = khatmah.parts
    .filter((p) => p.status === 'available')
    .map((p) => p.juzNumber);

  const remainingText =
    remainingJuz.length === 0
      ? 'تم حجز جميع الأجزاء ولله الحمد!'
      : remainingJuz.length > 10
      ? `${remainingJuz.slice(0, 10).join('، ')} ... و${remainingJuz.length - 10} أجزاء أخرى`
      : remainingJuz.join('، ');

  const shareUrl = currentUrl || (typeof window !== 'undefined' ? window.location.href.split('?')[0] : '');
  const encodedPayload = encodeKhatmahForSharing(khatmah);
  const fullShareUrl = encodedPayload ? `${shareUrl}?khatmah=${encodedPayload}` : shareUrl;

  return [
    '﷽',
    `📖 *دعوة للمشاركة في الختمة الجماعية*`,
    `*{${khatmah.title}}*`,
    khatmah.targetDate ? `📅 الموعد المستهدف: ${khatmah.targetDate}` : '',
    '',
    `📊 *نسبة الإنجاز:* ${stats.completed} من 30 جزءاً (${stats.percent}%)`,
    `✅ المكتمل: ${stats.completed} جزء`,
    `⏳ قيد القراءة: ${stats.reserved} جزء`,
    `🟢 المتاح للحجز: ${stats.available} جزء`,
    '',
    `✨ *الأجزاء المتاحة للحجز الآن:*`,
    `[ ${remainingText} ]`,
    '',
    `🔗 *للانضمام وحجز جزئك مباشرة في التطبيق:*`,
    fullShareUrl,
    '',
    'تقبل الله منا ومنكم صالح الأعمال، وجعلها في ميزان حسنات الجميع 🤲🌿',
  ]
    .filter(Boolean)
    .join('\n');
}

export function openWhatsAppShare(text: string): void {
  const encoded = encodeURIComponent(text);
  const waUrl = `https://api.whatsapp.com/send?text=${encoded}`;
  if (typeof window !== 'undefined') {
    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
