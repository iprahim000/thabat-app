export interface SurahMeta {
  number: number;
  nameAr: string;
  nameEn: string;
  meaningEn: string;
  startPage: number;
  versesCount: number;
  typeAr: 'مكية' | 'مدنية';
  typeEn: 'Meccan' | 'Medinan';
}

export interface JuzMeta {
  number: number;
  startPage: number;
  nameAr: string;
  nameEn: string;
}

export interface HizbMeta {
  number: number;
  startPage: number;
  nameAr: string;
  nameEn: string;
}

// Canonical Madinah Mushaf (604 pages) Surah Index with authentic English meanings
export const SURAHS_META: SurahMeta[] = [
  { number: 1, nameAr: 'الفاتحة', nameEn: 'Al-Fatihah', meaningEn: 'The Opener', startPage: 1, versesCount: 7, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 2, nameAr: 'البقرة', nameEn: 'Al-Baqarah', meaningEn: 'The Cow', startPage: 2, versesCount: 286, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 3, nameAr: 'آل عمران', nameEn: 'Ali \'Imran', meaningEn: 'Family of Imran', startPage: 50, versesCount: 200, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 4, nameAr: 'النساء', nameEn: 'An-Nisa', meaningEn: 'The Women', startPage: 77, versesCount: 176, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 5, nameAr: 'المائدة', nameEn: 'Al-Ma\'idah', meaningEn: 'The Table Spread', startPage: 106, versesCount: 120, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 6, nameAr: 'الأنعام', nameEn: 'Al-An\'am', meaningEn: 'The Cattle', startPage: 128, versesCount: 165, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 7, nameAr: 'الأعراف', nameEn: 'Al-A\'raf', meaningEn: 'The Heights', startPage: 151, versesCount: 206, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 8, nameAr: 'الأنفال', nameEn: 'Al-Anfal', meaningEn: 'The Spoils of War', startPage: 177, versesCount: 75, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 9, nameAr: 'التوبة', nameEn: 'At-Tawbah', meaningEn: 'The Repentance', startPage: 187, versesCount: 129, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 10, nameAr: 'يونس', nameEn: 'Yunus', meaningEn: 'Jonah', startPage: 208, versesCount: 109, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 11, nameAr: 'هود', nameEn: 'Hud', meaningEn: 'Hud', startPage: 221, versesCount: 123, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 12, nameAr: 'يوسف', nameEn: 'Yusuf', meaningEn: 'Joseph', startPage: 235, versesCount: 111, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 13, nameAr: 'الرعد', nameEn: 'Ar-Ra\'d', meaningEn: 'The Thunder', startPage: 249, versesCount: 43, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 14, nameAr: 'إبراهيم', nameEn: 'Ibrahim', meaningEn: 'Abraham', startPage: 255, versesCount: 52, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 15, nameAr: 'الحجر', nameEn: 'Al-Hijr', meaningEn: 'The Rocky Tract', startPage: 262, versesCount: 99, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 16, nameAr: 'النحل', nameEn: 'An-Nahl', meaningEn: 'The Bee', startPage: 267, versesCount: 128, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 17, nameAr: 'الإسراء', nameEn: 'Al-Isra', meaningEn: 'The Night Journey', startPage: 282, versesCount: 111, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 18, nameAr: 'الكهف', nameEn: 'Al-Kahf', meaningEn: 'The Cave', startPage: 293, versesCount: 110, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 19, nameAr: 'مريم', nameEn: 'Maryam', meaningEn: 'Mary', startPage: 305, versesCount: 98, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 20, nameAr: 'طه', nameEn: 'Taha', meaningEn: 'Ta-Ha', startPage: 312, versesCount: 135, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 21, nameAr: 'الأنبياء', nameEn: 'Al-Anbiya', meaningEn: 'The Prophets', startPage: 322, versesCount: 112, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 22, nameAr: 'الحج', nameEn: 'Al-Hajj', meaningEn: 'The Pilgrimage', startPage: 332, versesCount: 78, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 23, nameAr: 'المؤمنون', nameEn: 'Al-Mu\'minun', meaningEn: 'The Believers', startPage: 342, versesCount: 118, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 24, nameAr: 'النور', nameEn: 'An-Nur', meaningEn: 'The Light', startPage: 350, versesCount: 64, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 25, nameAr: 'الفرقان', nameEn: 'Al-Furqan', meaningEn: 'The Criterion', startPage: 359, versesCount: 77, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 26, nameAr: 'الشعراء', nameEn: 'Ash-Shu\'ara', meaningEn: 'The Poets', startPage: 367, versesCount: 227, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 27, nameAr: 'النمل', nameEn: 'An-Naml', meaningEn: 'The Ants', startPage: 377, versesCount: 93, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 28, nameAr: 'القصص', nameEn: 'Al-Qasas', meaningEn: 'The Stories', startPage: 385, versesCount: 88, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 29, nameAr: 'العنكبوت', nameEn: 'Al-\'Ankabut', meaningEn: 'The Spider', startPage: 396, versesCount: 69, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 30, nameAr: 'الروم', nameEn: 'Ar-Rum', meaningEn: 'The Romans', startPage: 404, versesCount: 60, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 31, nameAr: 'لقمان', nameEn: 'Luqman', meaningEn: 'Luqman', startPage: 411, versesCount: 34, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 32, nameAr: 'السجدة', nameEn: 'As-Sajdah', meaningEn: 'The Prostration', startPage: 415, versesCount: 30, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 33, nameAr: 'الأحزاب', nameEn: 'Al-Ahzab', meaningEn: 'The Combined Forces', startPage: 418, versesCount: 73, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 34, nameAr: 'سبأ', nameEn: 'Saba', meaningEn: 'Sheba', startPage: 428, versesCount: 54, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 35, nameAr: 'فاطر', nameEn: 'Fatir', meaningEn: 'The Originator', startPage: 434, versesCount: 45, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 36, nameAr: 'يس', nameEn: 'Ya-Sin', meaningEn: 'Ya-Sin', startPage: 440, versesCount: 83, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 37, nameAr: 'الصافات', nameEn: 'As-Saffat', meaningEn: 'Those Who Set The Ranks', startPage: 446, versesCount: 182, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 38, nameAr: 'ص', nameEn: 'Sad', meaningEn: 'The Letter Sad', startPage: 453, versesCount: 88, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 39, nameAr: 'الزمر', nameEn: 'Az-Zumar', meaningEn: 'The Troops', startPage: 458, versesCount: 75, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 40, nameAr: 'غافر', nameEn: 'Ghafir', meaningEn: 'The Forgiver', startPage: 467, versesCount: 85, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 41, nameAr: 'فصلت', nameEn: 'Fussilat', meaningEn: 'Explained in Detail', startPage: 477, versesCount: 54, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 42, nameAr: 'الشورى', nameEn: 'Ash-Shura', meaningEn: 'The Consultation', startPage: 483, versesCount: 53, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 43, nameAr: 'الزخرف', nameEn: 'Az-Zukhruf', meaningEn: 'The Ornaments of Gold', startPage: 489, versesCount: 89, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 44, nameAr: 'الدخان', nameEn: 'Ad-Dukhan', meaningEn: 'The Smoke', startPage: 496, versesCount: 59, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 45, nameAr: 'الجاثية', nameEn: 'Al-Jathiyah', meaningEn: 'The Crouching', startPage: 499, versesCount: 37, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 46, nameAr: 'الأحقاف', nameEn: 'Al-Ahqaf', meaningEn: 'The Wind-Curved Sandhills', startPage: 502, versesCount: 35, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 47, nameAr: 'محمد', nameEn: 'Muhammad', meaningEn: 'Muhammad', startPage: 507, versesCount: 38, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 48, nameAr: 'الفتح', nameEn: 'Al-Fath', meaningEn: 'The Victory', startPage: 511, versesCount: 29, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 49, nameAr: 'الحجرات', nameEn: 'Al-Hujurat', meaningEn: 'The Rooms', startPage: 515, versesCount: 18, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 50, nameAr: 'ق', nameEn: 'Qaf', meaningEn: 'The Letter Qaf', startPage: 518, versesCount: 45, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 51, nameAr: 'الذاريات', nameEn: 'Adh-Dhariyat', meaningEn: 'The Winnowing Winds', startPage: 520, versesCount: 60, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 52, nameAr: 'الطور', nameEn: 'At-Tur', meaningEn: 'The Mount', startPage: 523, versesCount: 49, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 53, nameAr: 'النجم', nameEn: 'An-Najm', meaningEn: 'The Star', startPage: 526, versesCount: 62, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 54, nameAr: 'القمر', nameEn: 'Al-Qamar', meaningEn: 'The Moon', startPage: 528, versesCount: 55, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 55, nameAr: 'الرحمن', nameEn: 'Ar-Rahman', meaningEn: 'The Beneficent', startPage: 531, versesCount: 78, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 56, nameAr: 'الواقعة', nameEn: 'Al-Waqi\'ah', meaningEn: 'The Inevitable', startPage: 534, versesCount: 96, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 57, nameAr: 'الحديد', nameEn: 'Al-Hadid', meaningEn: 'The Iron', startPage: 537, versesCount: 29, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 58, nameAr: 'المجادلة', nameEn: 'Al-Mujadila', meaningEn: 'The Pleading Woman', startPage: 542, versesCount: 22, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 59, nameAr: 'الحشر', nameEn: 'Al-Hashr', meaningEn: 'The Exile', startPage: 545, versesCount: 24, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 60, nameAr: 'الممتحنة', nameEn: 'Al-Mumtahanah', meaningEn: 'She That Is To Be Examined', startPage: 549, versesCount: 13, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 61, nameAr: 'الصف', nameEn: 'As-Saff', meaningEn: 'The Ranks', startPage: 551, versesCount: 14, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 62, nameAr: 'الجمعة', nameEn: 'Al-Jumu\'ah', meaningEn: 'The Congregation', startPage: 553, versesCount: 11, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 63, nameAr: 'المنافقون', nameEn: 'Al-Munafiqun', meaningEn: 'The Hypocrites', startPage: 554, versesCount: 11, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 64, nameAr: 'التغابن', nameEn: 'At-Taghabun', meaningEn: 'The Mutual Disillusion', startPage: 556, versesCount: 18, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 65, nameAr: 'الطلاق', nameEn: 'At-Talaq', meaningEn: 'The Divorce', startPage: 558, versesCount: 12, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 66, nameAr: 'التحريم', nameEn: 'At-Tahrim', meaningEn: 'The Prohibition', startPage: 560, versesCount: 12, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 67, nameAr: 'الملك', nameEn: 'Al-Mulk', meaningEn: 'The Sovereignty', startPage: 562, versesCount: 30, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 68, nameAr: 'القلم', nameEn: 'Al-Qalam', meaningEn: 'The Pen', startPage: 564, versesCount: 52, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 69, nameAr: 'الحاقة', nameEn: 'Al-Haqqah', meaningEn: 'The Reality', startPage: 566, versesCount: 52, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 70, nameAr: 'المعارج', nameEn: 'Al-Ma\'arij', meaningEn: 'The Ascending Stairways', startPage: 568, versesCount: 44, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 71, nameAr: 'نوح', nameEn: 'Nuh', meaningEn: 'Noah', startPage: 570, versesCount: 28, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 72, nameAr: 'الجن', nameEn: 'Al-Jinn', meaningEn: 'The Jinn', startPage: 572, versesCount: 28, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 73, nameAr: 'المزمل', nameEn: 'Al-Muzzammil', meaningEn: 'The Enshrouded One', startPage: 574, versesCount: 20, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 74, nameAr: 'المدثر', nameEn: 'Al-Muddaththir', meaningEn: 'The Cloaked One', startPage: 575, versesCount: 56, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 75, nameAr: 'القيامة', nameEn: 'Al-Qiyamah', meaningEn: 'The Resurrection', startPage: 577, versesCount: 40, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 76, nameAr: 'الإنسان', nameEn: 'Al-Insan', meaningEn: 'The Human', startPage: 578, versesCount: 31, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 77, nameAr: 'المرسلات', nameEn: 'Al-Mursalat', meaningEn: 'The Emissaries', startPage: 580, versesCount: 50, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 78, nameAr: 'النبأ', nameEn: 'An-Naba', meaningEn: 'The Tidings', startPage: 582, versesCount: 40, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 79, nameAr: 'النازعات', nameEn: 'An-Nazi\'at', meaningEn: 'Those Who Drag Forth', startPage: 583, versesCount: 46, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 80, nameAr: 'عبس', nameEn: '\'Abasa', meaningEn: 'He Frowned', startPage: 585, versesCount: 42, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 81, nameAr: 'التكوير', nameEn: 'At-Takwir', meaningEn: 'The Overthrowing', startPage: 586, versesCount: 29, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 82, nameAr: 'الانفطار', nameEn: 'Al-Infitar', meaningEn: 'The Cleaving', startPage: 587, versesCount: 19, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 83, nameAr: 'المطففين', nameEn: 'Al-Mutaffifin', meaningEn: 'The Defrauding', startPage: 587, versesCount: 36, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 84, nameAr: 'الانشقاق', nameEn: 'Al-Inshiqaq', meaningEn: 'The Splitting Open', startPage: 589, versesCount: 25, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 85, nameAr: 'البروج', nameEn: 'Al-Buruj', meaningEn: 'The Mansions of the Stars', startPage: 590, versesCount: 22, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 86, nameAr: 'الطارق', nameEn: 'At-Tariq', meaningEn: 'The Nightcomer', startPage: 591, versesCount: 17, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 87, nameAr: 'الأعلى', nameEn: 'Al-A\'la', meaningEn: 'The Most High', startPage: 591, versesCount: 19, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 88, nameAr: 'الغاشية', nameEn: 'Al-Ghashiyah', meaningEn: 'The Overwhelming', startPage: 592, versesCount: 26, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 89, nameAr: 'الفجر', nameEn: 'Al-Fajr', meaningEn: 'The Dawn', startPage: 593, versesCount: 30, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 90, nameAr: 'البلد', nameEn: 'Al-Balad', meaningEn: 'The City', startPage: 594, versesCount: 20, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 91, nameAr: 'الشمس', nameEn: 'Ash-Shams', meaningEn: 'The Sun', startPage: 595, versesCount: 15, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 92, nameAr: 'الليل', nameEn: 'Al-Layl', meaningEn: 'The Night', startPage: 595, versesCount: 21, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 93, nameAr: 'الضحى', nameEn: 'Ad-Duha', meaningEn: 'The Morning Hours', startPage: 596, versesCount: 11, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 94, nameAr: 'الشرح', nameEn: 'Ash-Sharh', meaningEn: 'The Relief', startPage: 596, versesCount: 8, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 95, nameAr: 'التين', nameEn: 'At-Tin', meaningEn: 'The Fig', startPage: 597, versesCount: 8, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 96, nameAr: 'العلق', nameEn: 'Al-\'Alaq', meaningEn: 'The Cling', startPage: 597, versesCount: 19, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 97, nameAr: 'القدر', nameEn: 'Al-Qadr', meaningEn: 'The Power', startPage: 598, versesCount: 5, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 98, nameAr: 'البينة', nameEn: 'Al-Bayyinah', meaningEn: 'The Clear Proof', startPage: 598, versesCount: 8, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 99, nameAr: 'الزلزلة', nameEn: 'Az-Zalzalah', meaningEn: 'The Earthquake', startPage: 599, versesCount: 8, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 100, nameAr: 'العاديات', nameEn: 'Al-\'Adiyat', meaningEn: 'The Courser', startPage: 599, versesCount: 11, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 101, nameAr: 'القارعة', nameEn: 'Al-Qari\'ah', meaningEn: 'The Calamity', startPage: 600, versesCount: 11, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 102, nameAr: 'التكاثر', nameEn: 'At-Takathur', meaningEn: 'The Rivalry in World Increase', startPage: 600, versesCount: 8, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 103, nameAr: 'العصر', nameEn: 'Al-\'Asr', meaningEn: 'The Declining Day', startPage: 601, versesCount: 3, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 104, nameAr: 'الهمزة', nameEn: 'Al-Humazah', meaningEn: 'The Traducer', startPage: 601, versesCount: 9, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 105, nameAr: 'الفيل', nameEn: 'Al-Fil', meaningEn: 'The Elephant', startPage: 601, versesCount: 5, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 106, nameAr: 'قريش', nameEn: 'Quraysh', meaningEn: 'Quraysh', startPage: 602, versesCount: 4, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 107, nameAr: 'الماعون', nameEn: 'Al-Ma\'un', meaningEn: 'The Small Kindness', startPage: 602, versesCount: 7, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 108, nameAr: 'الكوثر', nameEn: 'Al-Kawthar', meaningEn: 'The Abundance', startPage: 602, versesCount: 3, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 109, nameAr: 'الكافرون', nameEn: 'Al-Kafirun', meaningEn: 'The Disbelievers', startPage: 603, versesCount: 6, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 110, nameAr: 'النصر', nameEn: 'An-Nasr', meaningEn: 'The Divine Support', startPage: 603, versesCount: 3, typeAr: 'مدنية', typeEn: 'Medinan' },
  { number: 111, nameAr: 'المسد', nameEn: 'Al-Masad', meaningEn: 'The Palm Fiber', startPage: 603, versesCount: 5, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 112, nameAr: 'الإخلاص', nameEn: 'Al-Ikhlas', meaningEn: 'The Sincerity', startPage: 604, versesCount: 4, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 113, nameAr: 'الفلق', nameEn: 'Al-Falaq', meaningEn: 'The Daybreak', startPage: 604, versesCount: 5, typeAr: 'مكية', typeEn: 'Meccan' },
  { number: 114, nameAr: 'الناس', nameEn: 'An-Nas', meaningEn: 'Mankind', startPage: 604, versesCount: 6, typeAr: 'مكية', typeEn: 'Meccan' },
];

export const JUZ_META: JuzMeta[] = [
  { number: 1, startPage: 1, nameAr: 'الجزء الأول', nameEn: 'Juz 1' },
  { number: 2, startPage: 22, nameAr: 'الجزء الثاني', nameEn: 'Juz 2' },
  { number: 3, startPage: 42, nameAr: 'الجزء الثالث', nameEn: 'Juz 3' },
  { number: 4, startPage: 62, nameAr: 'الجزء الرابع', nameEn: 'Juz 4' },
  { number: 5, startPage: 82, nameAr: 'الجزء الخامس', nameEn: 'Juz 5' },
  { number: 6, startPage: 102, nameAr: 'الجزء السادس', nameEn: 'Juz 6' },
  { number: 7, startPage: 122, nameAr: 'الجزء السابع', nameEn: 'Juz 7' },
  { number: 8, startPage: 142, nameAr: 'الجزء الثامن', nameEn: 'Juz 8' },
  { number: 9, startPage: 162, nameAr: 'الجزء التاسع', nameEn: 'Juz 9' },
  { number: 10, startPage: 182, nameAr: 'الجزء العاشر', nameEn: 'Juz 10' },
  { number: 11, startPage: 202, nameAr: 'الجزء الحادي عشر', nameEn: 'Juz 11' },
  { number: 12, startPage: 222, nameAr: 'الجزء الثاني عشر', nameEn: 'Juz 12' },
  { number: 13, startPage: 242, nameAr: 'الجزء الثالث عشر', nameEn: 'Juz 13' },
  { number: 14, startPage: 262, nameAr: 'الجزء الرابع عشر', nameEn: 'Juz 14' },
  { number: 15, startPage: 282, nameAr: 'الجزء الخامس عشر', nameEn: 'Juz 15' },
  { number: 16, startPage: 302, nameAr: 'الجزء السادس عشر', nameEn: 'Juz 16' },
  { number: 17, startPage: 322, nameAr: 'الجزء السابع عشر', nameEn: 'Juz 17' },
  { number: 18, startPage: 342, nameAr: 'الجزء الثامن عشر', nameEn: 'Juz 18' },
  { number: 19, startPage: 362, nameAr: 'الجزء التاسع عشر', nameEn: 'Juz 19' },
  { number: 20, startPage: 382, nameAr: 'الجزء العشرون', nameEn: 'Juz 20' },
  { number: 21, startPage: 402, nameAr: 'الجزء الحادي والعشرون', nameEn: 'Juz 21' },
  { number: 22, startPage: 422, nameAr: 'الجزء الثاني والعشرون', nameEn: 'Juz 22' },
  { number: 23, startPage: 442, nameAr: 'الجزء الثالث والعشرون', nameEn: 'Juz 23' },
  { number: 24, startPage: 462, nameAr: 'الجزء الرابع والعشرون', nameEn: 'Juz 24' },
  { number: 25, startPage: 482, nameAr: 'الجزء الخامس والعشرون', nameEn: 'Juz 25' },
  { number: 26, startPage: 502, nameAr: 'الجزء السادس والعشرون', nameEn: 'Juz 26' },
  { number: 27, startPage: 522, nameAr: 'الجزء السابع والعشرون', nameEn: 'Juz 27' },
  { number: 28, startPage: 542, nameAr: 'الجزء الثامن والعشرون', nameEn: 'Juz 28' },
  { number: 29, startPage: 562, nameAr: 'الجزء التاسع والعشرون', nameEn: 'Juz 29' },
  { number: 30, startPage: 582, nameAr: 'الجزء الثلاثون', nameEn: 'Juz 30' },
];

export const HIZB_META: HizbMeta[] = Array.from({ length: 60 }, (_, idx) => {
  const num = idx + 1;
  const startP = Math.max(1, Math.min(604, Math.round((idx * 604) / 60) + 1));
  return {
    number: num,
    startPage: num === 1 ? 1 : startP,
    nameAr: `الحزب ${num}`,
    nameEn: `Hizb ${num}`,
  };
});

export function getSurahForPage(page: number): SurahMeta {
  if (page <= 1) return SURAHS_META[0];
  let maxStartPage = 1;
  for (const s of SURAHS_META) {
    if (s.startPage <= page && s.startPage > maxStartPage) {
      maxStartPage = s.startPage;
    }
  }
  const found = SURAHS_META.find((s) => s.startPage === maxStartPage);
  return found || SURAHS_META[0];
}

export function getSurahForRenderedPage(
  page: number,
  pageVerses?: { verse_key?: string }[] | null
): SurahMeta {
  if (pageVerses && pageVerses.length > 0 && pageVerses[0]?.verse_key) {
    const sNum = parseInt(pageVerses[0].verse_key.split(':')[0], 10);
    if (!isNaN(sNum) && sNum >= 1 && sNum <= 114) {
      const found = SURAHS_META.find((s) => s.number === sNum);
      if (found) return found;
    }
  }
  return getSurahForPage(page);
}

export function getJuzForPage(page: number): JuzMeta {
  for (let i = JUZ_META.length - 1; i >= 0; i--) {
    if (page >= JUZ_META[i].startPage) {
      return JUZ_META[i];
    }
  }
  return JUZ_META[0];
}

export function getJuzEndPage(juzNumber: number): number {
  if (juzNumber < 1) return 21;
  if (juzNumber >= 30) return 604;
  const nextJuz = JUZ_META[juzNumber];
  return nextJuz ? nextJuz.startPage - 1 : 604;
}

export function isJuzFullyVisited(
  juzNumber: number,
  visitedPages: number[] | Set<number>
): boolean {
  if (juzNumber < 1 || juzNumber > 30) return false;
  const juz = JUZ_META[juzNumber - 1];
  if (!juz) return false;
  const startP = juz.startPage;
  const endP = getJuzEndPage(juzNumber);
  const set = visitedPages instanceof Set ? visitedPages : new Set(visitedPages);
  for (let p = startP; p <= endP; p++) {
    if (!set.has(p)) {
      return false;
    }
  }
  return true;
}

export function getHizbNumberForPage(page: number): number {
  if (page <= 1) return 1;
  const hizb = Math.min(60, Math.max(1, Math.floor((page - 1) / 10.06) + 1));
  return hizb;
}

/**
 * Returns Surahs sorted alphabetically by English name
 */
export function getSurahsSortedAlphabetically(): SurahMeta[] {
  return [...SURAHS_META].sort((a, b) => a.nameEn.localeCompare(b.nameEn));
}

/**
 * Searches Surahs by English name, English meaning, Arabic name, or number
 */
export function searchSurahs(query: string): SurahMeta[] {
  if (!query || !query.trim()) return SURAHS_META;
  const q = query.trim().toLowerCase();
  return SURAHS_META.filter(
    (s) =>
      s.nameEn.toLowerCase().includes(q) ||
      s.meaningEn.toLowerCase().includes(q) ||
      s.nameAr.includes(query.trim()) ||
      String(s.number).includes(q) ||
      String(s.startPage).includes(q)
  );
}

/**
 * Calculates / estimates canonical page number (1-604) for a given Surah and Ayah number
 */
export function getPageForSurahAyah(surahNumber: number, ayahNumber: number): number {
  const surah = SURAHS_META.find((s) => s.number === surahNumber);
  if (!surah) return 1;
  if (ayahNumber <= 1) return surah.startPage;
  const nextSurah = SURAHS_META.find((s) => s.number === surahNumber + 1);
  const endPage = nextSurah ? nextSurah.startPage : 604;
  if (endPage <= surah.startPage) return surah.startPage;
  const pageSpan = endPage - surah.startPage;
  const ratio = Math.min(1, Math.max(0, (ayahNumber - 1) / Math.max(1, surah.versesCount)));
  return Math.min(604, Math.max(surah.startPage, Math.floor(surah.startPage + ratio * pageSpan)));
}
