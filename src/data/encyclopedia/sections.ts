export interface EncSection {
  id: string;
  titleAr: string;
  titleEn: string;
  icon: string;
  group: 'adhkar' | 'duas' | 'hadith';
  order: number;
}

export const ENCYCLOPEDIA_SECTIONS: EncSection[] = [
  {
    id: 'morning_evening',
    titleAr: 'أذكار الصباح والمساء',
    titleEn: 'Morning & Evening Adhkar',
    icon: 'Sun',
    group: 'adhkar',
    order: 1,
  },
  {
    id: 'sleep_wake',
    titleAr: 'أذكار النوم والاستيقاظ',
    titleEn: 'Sleep & Waking Up',
    icon: 'Moon',
    group: 'adhkar',
    order: 2,
  },
  {
    id: 'prayer_adhan',
    titleAr: 'أذكار الصلاة والأذان',
    titleEn: 'Prayer & Adhan Adhkar',
    icon: 'Sparkles',
    group: 'adhkar',
    order: 3,
  },
  {
    id: 'home_mosque',
    titleAr: 'أذكار المسجد والمنزل',
    titleEn: 'Mosque & Home Adhkar',
    icon: 'BookOpen',
    group: 'adhkar',
    order: 4,
  },
  {
    id: 'virtues_dhikr',
    titleAr: 'فضل الذكر والتسبيح',
    titleEn: 'Virtues of Dhikr & Tasbeeh',
    icon: 'Award',
    group: 'adhkar',
    order: 5,
  },
  {
    id: 'distress_debt',
    titleAr: 'أدعية الكرب والهم وقضاء الدين',
    titleEn: 'Distress, Anxiety & Debt',
    icon: 'Heart',
    group: 'duas',
    order: 6,
  },
  {
    id: 'forgiveness_repentance',
    titleAr: 'الاستغفار والتوبة',
    titleEn: 'Forgiveness & Repentance',
    icon: 'RotateCcw',
    group: 'duas',
    order: 7,
  },
  {
    id: 'travel_riding',
    titleAr: 'أدعية السفر والركوب',
    titleEn: 'Travel & Journeys',
    icon: 'ChevronRight',
    group: 'duas',
    order: 8,
  },
  {
    id: 'food_drink',
    titleAr: 'أدعية الطعام والشراب والصيام',
    titleEn: 'Food, Drink & Fasting',
    icon: 'CheckCircle2',
    group: 'duas',
    order: 9,
  },
  {
    id: 'sickness_ruqyah',
    titleAr: 'عيادة المريض والرقى',
    titleEn: 'Sickness, Healing & Ruqyah',
    icon: 'Heart',
    group: 'duas',
    order: 10,
  },
  {
    id: 'nature_occasions',
    titleAr: 'الرياح والمطر ومناسبات متفرقة',
    titleEn: 'Weather & Daily Occasions',
    icon: 'Sun',
    group: 'duas',
    order: 11,
  },
  {
    id: 'nawawi_forty',
    titleAr: 'الأربعون النووية (أحاديث صحيحة)',
    titleEn: 'An-Nawawi Forty Hadiths',
    icon: 'BookOpen',
    group: 'hadith',
    order: 12,
  },
];
