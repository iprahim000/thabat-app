import { Coordinates, CalculationMethod, PrayerTimes, Prayer } from 'adhan';
import { PrayerName, PrayerTimeItem, PrayerSettings } from '../types';

export const STORAGE_KEY_PRAYER_LOCATION = 'thabat_prayer_location_v1';
export const STORAGE_KEY_PRAYER_SETTINGS = 'thabat_prayer_settings_v1';
export const STORAGE_KEY_LAST_NOTIFIED = 'thabat_prayer_last_notified_v1';

export interface PresetCity {
  id: string;
  nameAr: string;
  nameEn: string;
  countryAr: string;
  countryEn: string;
  latitude: number;
  longitude: number;
  defaultMethod: 'UmmAlQura' | 'Egyptian' | 'MuslimWorldLeague' | 'Karachi' | 'NorthAmerica';
}

export const PRESET_CITIES: PresetCity[] = [
  {
    id: 'makkah',
    nameAr: 'مكة المكرمة',
    nameEn: 'Makkah',
    countryAr: 'السعودية',
    countryEn: 'Saudi Arabia',
    latitude: 21.4225,
    longitude: 39.8262,
    defaultMethod: 'UmmAlQura',
  },
  {
    id: 'madinah',
    nameAr: 'المدينة المنورة',
    nameEn: 'Madinah',
    countryAr: 'السعودية',
    countryEn: 'Saudi Arabia',
    latitude: 24.4672,
    longitude: 39.6111,
    defaultMethod: 'UmmAlQura',
  },
  {
    id: 'cairo',
    nameAr: 'القاهرة',
    nameEn: 'Cairo',
    countryAr: 'مصر',
    countryEn: 'Egypt',
    latitude: 30.0444,
    longitude: 31.2357,
    defaultMethod: 'Egyptian',
  },
  {
    id: 'alexandria',
    nameAr: 'الإسكندرية',
    nameEn: 'Alexandria',
    countryAr: 'مصر',
    countryEn: 'Egypt',
    latitude: 31.2001,
    longitude: 29.9187,
    defaultMethod: 'Egyptian',
  },
  {
    id: 'giza',
    nameAr: 'الجيزة',
    nameEn: 'Giza',
    countryAr: 'مصر',
    countryEn: 'Egypt',
    latitude: 30.0131,
    longitude: 31.2089,
    defaultMethod: 'Egyptian',
  },
  {
    id: 'riyadh',
    nameAr: 'الرياض',
    nameEn: 'Riyadh',
    countryAr: 'السعودية',
    countryEn: 'Saudi Arabia',
    latitude: 24.7136,
    longitude: 46.6753,
    defaultMethod: 'UmmAlQura',
  },
  {
    id: 'jeddah',
    nameAr: 'جدة',
    nameEn: 'Jeddah',
    countryAr: 'السعودية',
    countryEn: 'Saudi Arabia',
    latitude: 21.5433,
    longitude: 39.1728,
    defaultMethod: 'UmmAlQura',
  },
  {
    id: 'jerusalem',
    nameAr: 'القدس الشريف',
    nameEn: 'Jerusalem',
    countryAr: 'فلسطين',
    countryEn: 'Palestine',
    latitude: 31.7683,
    longitude: 35.2137,
    defaultMethod: 'Egyptian',
  },
  {
    id: 'gaza',
    nameAr: 'غزة',
    nameEn: 'Gaza',
    countryAr: 'فلسطين',
    countryEn: 'Palestine',
    latitude: 31.5017,
    longitude: 34.4668,
    defaultMethod: 'Egyptian',
  },
  {
    id: 'amman',
    nameAr: 'عمّان',
    nameEn: 'Amman',
    countryAr: 'الأردن',
    countryEn: 'Jordan',
    latitude: 31.9454,
    longitude: 35.9284,
    defaultMethod: 'Egyptian',
  },
  {
    id: 'dubai',
    nameAr: 'دبي',
    nameEn: 'Dubai',
    countryAr: 'الإمارات',
    countryEn: 'UAE',
    latitude: 25.2048,
    longitude: 55.2708,
    defaultMethod: 'UmmAlQura',
  },
  {
    id: 'abudhabi',
    nameAr: 'أبوظبي',
    nameEn: 'Abu Dhabi',
    countryAr: 'الإمارات',
    countryEn: 'UAE',
    latitude: 24.4539,
    longitude: 54.3773,
    defaultMethod: 'UmmAlQura',
  },
  {
    id: 'doha',
    nameAr: 'الدوحة',
    nameEn: 'Doha',
    countryAr: 'قطر',
    countryEn: 'Qatar',
    latitude: 25.2854,
    longitude: 51.531,
    defaultMethod: 'UmmAlQura',
  },
  {
    id: 'kuwait',
    nameAr: 'الكويت',
    nameEn: 'Kuwait City',
    countryAr: 'الكويت',
    countryEn: 'Kuwait',
    latitude: 29.3759,
    longitude: 47.9774,
    defaultMethod: 'UmmAlQura',
  },
  {
    id: 'manama',
    nameAr: 'المنامة',
    nameEn: 'Manama',
    countryAr: 'البحرين',
    countryEn: 'Bahrain',
    latitude: 26.2285,
    longitude: 50.586,
    defaultMethod: 'UmmAlQura',
  },
  {
    id: 'muscat',
    nameAr: 'مسقط',
    nameEn: 'Muscat',
    countryAr: 'عُمان',
    countryEn: 'Oman',
    latitude: 23.588,
    longitude: 58.3829,
    defaultMethod: 'UmmAlQura',
  },
  {
    id: 'beirut',
    nameAr: 'بيروت',
    nameEn: 'Beirut',
    countryAr: 'لبنان',
    countryEn: 'Lebanon',
    latitude: 33.8938,
    longitude: 35.5018,
    defaultMethod: 'Egyptian',
  },
  {
    id: 'damascus',
    nameAr: 'دمشق',
    nameEn: 'Damascus',
    countryAr: 'سوريا',
    countryEn: 'Syria',
    latitude: 33.5138,
    longitude: 36.2765,
    defaultMethod: 'Egyptian',
  },
  {
    id: 'baghdad',
    nameAr: 'بغداد',
    nameEn: 'Baghdad',
    countryAr: 'العراق',
    countryEn: 'Iraq',
    latitude: 33.3152,
    longitude: 44.3661,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'tunis',
    nameAr: 'تونس',
    nameEn: 'Tunis',
    countryAr: 'تونس',
    countryEn: 'Tunisia',
    latitude: 36.8065,
    longitude: 10.1815,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'algiers',
    nameAr: 'الجزائر',
    nameEn: 'Algiers',
    countryAr: 'الجزائر',
    countryEn: 'Algeria',
    latitude: 36.7538,
    longitude: 3.0588,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'rabat',
    nameAr: 'الرباط',
    nameEn: 'Rabat',
    countryAr: 'المغرب',
    countryEn: 'Morocco',
    latitude: 34.0209,
    longitude: -6.8416,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'casablanca',
    nameAr: 'الدار البيضاء',
    nameEn: 'Casablanca',
    countryAr: 'المغرب',
    countryEn: 'Morocco',
    latitude: 33.5731,
    longitude: -7.5898,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'tripoli',
    nameAr: 'طرابلس',
    nameEn: 'Tripoli',
    countryAr: 'ليبيا',
    countryEn: 'Libya',
    latitude: 32.8872,
    longitude: 13.1913,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'khartoum',
    nameAr: 'الخرطوم',
    nameEn: 'Khartoum',
    countryAr: 'السودان',
    countryEn: 'Sudan',
    latitude: 15.5007,
    longitude: 32.5599,
    defaultMethod: 'Egyptian',
  },
  {
    id: 'istanbul',
    nameAr: 'إسطنبول',
    nameEn: 'Istanbul',
    countryAr: 'تركيا',
    countryEn: 'Turkey',
    latitude: 41.0082,
    longitude: 28.9784,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'kualalumpur',
    nameAr: 'كوالالمبور',
    nameEn: 'Kuala Lumpur',
    countryAr: 'ماليزيا',
    countryEn: 'Malaysia',
    latitude: 3.139,
    longitude: 101.6869,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'jakarta',
    nameAr: 'جاكرتا',
    nameEn: 'Jakarta',
    countryAr: 'إندونيسيا',
    countryEn: 'Indonesia',
    latitude: -6.2088,
    longitude: 106.8456,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'karachi',
    nameAr: 'كراتشي',
    nameEn: 'Karachi',
    countryAr: 'باكستان',
    countryEn: 'Pakistan',
    latitude: 24.8607,
    longitude: 67.0011,
    defaultMethod: 'Karachi',
  },
  {
    id: 'london',
    nameAr: 'لندن',
    nameEn: 'London',
    countryAr: 'بريطانيا',
    countryEn: 'UK',
    latitude: 51.5074,
    longitude: -0.1278,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'paris',
    nameAr: 'باريس',
    nameEn: 'Paris',
    countryAr: 'فرنسا',
    countryEn: 'France',
    latitude: 48.8566,
    longitude: 2.3522,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'berlin',
    nameAr: 'برلين',
    nameEn: 'Berlin',
    countryAr: 'ألمانيا',
    countryEn: 'Germany',
    latitude: 52.52,
    longitude: 13.405,
    defaultMethod: 'MuslimWorldLeague',
  },
  {
    id: 'newyork',
    nameAr: 'نيويورك',
    nameEn: 'New York',
    countryAr: 'أمريكا',
    countryEn: 'USA',
    latitude: 40.7128,
    longitude: -74.006,
    defaultMethod: 'NorthAmerica',
  },
  {
    id: 'toronto',
    nameAr: 'تورونتو',
    nameEn: 'Toronto',
    countryAr: 'كندا',
    countryEn: 'Canada',
    latitude: 43.6532,
    longitude: -79.3832,
    defaultMethod: 'NorthAmerica',
  },
  {
    id: 'sydney',
    nameAr: 'سيدني',
    nameEn: 'Sydney',
    countryAr: 'أستراليا',
    countryEn: 'Australia',
    latitude: -33.8688,
    longitude: 151.2093,
    defaultMethod: 'MuslimWorldLeague',
  },
];

/**
 * Infer most suitable prayer calculation method based on country name or code
 */
export function inferCalculationMethod(country: string): 'UmmAlQura' | 'Egyptian' | 'MuslimWorldLeague' | 'Karachi' | 'NorthAmerica' {
  const c = country.toLowerCase();
  if (c.includes('egypt') || c.includes('مصر') || c.includes('sudan') || c.includes('السودان') || c.includes('jordan') || c.includes('الأردن') || c.includes('palest') || c.includes('فلسطين') || c.includes('syria') || c.includes('سوريا') || c.includes('leban') || c.includes('لبنان')) {
    return 'Egyptian';
  }
  if (c.includes('saudi') || c.includes('السعود') || c.includes('emirates') || c.includes('الإمارات') || c.includes('qatar') || c.includes('قطر') || c.includes('kuwait') || c.includes('الكويت') || c.includes('bahrain') || c.includes('البحرين') || c.includes('oman') || c.includes('عمان') || c.includes('yemen') || c.includes('اليمن')) {
    return 'UmmAlQura';
  }
  if (c.includes('pakistan') || c.includes('باكستان') || c.includes('india') || c.includes('الهند') || c.includes('bangladesh') || c.includes('بنغلاديش') || c.includes('afghan') || c.includes('أفغانستان')) {
    return 'Karachi';
  }
  if (c.includes('united states') || c.includes('usa') || c.includes('america') || c.includes('أمريكا') || c.includes('canada') || c.includes('كندا')) {
    return 'NorthAmerica';
  }
  return 'MuslimWorldLeague';
}

/**
 * Normalizes text for tolerant searching (removes Tashkeel, normalizes alefs/hamzas)
 */
export function normalizeSearchString(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

/**
 * Global city search supporting both local preset list and Open-Meteo Geocoding API
 */
export async function searchGlobalCities(
  query: string,
  lang: 'ar' | 'en' = 'ar'
): Promise<PresetCity[]> {
  const trimmed = query.trim();
  if (!trimmed) return PRESET_CITIES;

  const normalizedQuery = normalizeSearchString(trimmed);

  // 1. First, search local presets
  const localMatches = PRESET_CITIES.filter((city) => {
    const arNorm = normalizeSearchString(city.nameAr);
    const enNorm = normalizeSearchString(city.nameEn);
    const countryArNorm = normalizeSearchString(city.countryAr);
    const countryEnNorm = normalizeSearchString(city.countryEn);
    return (
      arNorm.includes(normalizedQuery) ||
      enNorm.includes(normalizedQuery) ||
      countryArNorm.includes(normalizedQuery) ||
      countryEnNorm.includes(normalizedQuery)
    );
  });

  // If we already have strong local matches and query is short, return local immediately
  if (localMatches.length >= 4 && trimmed.length < 3) {
    return localMatches;
  }

  // 2. Fetch from free global Geocoding API (Open-Meteo)
  try {
    const endpoint = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=8&language=${lang}`;
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.results) && data.results.length > 0) {
        const geocodedList: PresetCity[] = data.results.map((item: any) => {
          const countryName = item.country || (lang === 'ar' ? 'عالمي' : 'Global');
          const adminStr = item.admin1 ? ` (${item.admin1})` : '';
          const cityName = `${item.name}${adminStr}`;
          const method = inferCalculationMethod(countryName);

          return {
            id: `geo-${item.id || `${item.latitude}-${item.longitude}`}`,
            nameAr: cityName,
            nameEn: cityName,
            countryAr: countryName,
            countryEn: countryName,
            latitude: item.latitude,
            longitude: item.longitude,
            defaultMethod: method,
          };
        });

        // Merge and deduplicate by close latitude/longitude coordinates
        const combined = [...localMatches];
        for (const geo of geocodedList) {
          const alreadyExists = combined.some(
            (c) =>
              Math.abs(c.latitude - geo.latitude) < 0.1 &&
              Math.abs(c.longitude - geo.longitude) < 0.1
          );
          if (!alreadyExists) {
            combined.push(geo);
          }
        }
        return combined;
      }
    }
  } catch (err) {
    // Network offline or timeout - return local matches cleanly
  }

  return localMatches;
}

export const CALCULATION_METHODS = [
  { id: 'Egyptian', nameAr: 'الهيئة المصرية العامة للمساحة', nameEn: 'Egyptian General Authority' },
  { id: 'UmmAlQura', nameAr: 'جامعة أم القرى (مكة المكرمة)', nameEn: 'Umm Al-Qura University' },
  { id: 'MuslimWorldLeague', nameAr: 'رابطة العالم الإسلامي', nameEn: 'Muslim World League' },
  { id: 'NorthAmerica', nameAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)', nameEn: 'ISNA' },
  { id: 'Karachi', nameAr: 'جامعة العلوم الإسلامية بكراتشي', nameEn: 'University of Islamic Sciences, Karachi' },
];

export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  cityName: 'Makkah',
  cityNameAr: 'مكة المكرمة',
  latitude: 21.4225,
  longitude: 39.8262,
  calculationMethod: 'UmmAlQura',
  reminders: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
    morningDhikr: true,
    eveningDhikr: true,
    sleepDhikr: true,
    duha: true,
    kahfFriday: true,
    fastingMondayThursday: true,
    witrNight: true,
  },
};

export function getPrayerSettings(): PrayerSettings {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_PRAYER_SETTINGS);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_PRAYER_SETTINGS,
        ...parsed,
        reminders: {
          ...DEFAULT_PRAYER_SETTINGS.reminders,
          ...(parsed.reminders || {}),
        },
      };
    }
  } catch {
    // fallback
  }
  return DEFAULT_PRAYER_SETTINGS;
}

export function savePrayerSettings(settings: PrayerSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY_PRAYER_SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

function getCalculationParams(methodId: string) {
  switch (methodId) {
    case 'Egyptian':
      return CalculationMethod.Egyptian();
    case 'MuslimWorldLeague':
      return CalculationMethod.MuslimWorldLeague();
    case 'Karachi':
      return CalculationMethod.Karachi();
    case 'NorthAmerica':
      return CalculationMethod.NorthAmerica();
    case 'UmmAlQura':
    default:
      return CalculationMethod.UmmAlQura();
  }
}

export function formatPrayerTime(date: Date, lang: 'ar' | 'en' = 'ar'): string {
  try {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const isPM = hours >= 12;
    hours = hours % 12 || 12;

    const formattedMinutes = minutes < 10 ? `0${minutes}` : `${minutes}`;
    const period = lang === 'ar' ? (isPM ? 'م' : 'ص') : (isPM ? 'PM' : 'AM');

    return `${hours}:${formattedMinutes} ${period}`;
  } catch {
    return '--:--';
  }
}

export interface CalculatedPrayerData {
  items: PrayerTimeItem[];
  nextPrayer: PrayerTimeItem | null;
  currentPrayer: PrayerTimeItem | null;
  timeToNextMs: number;
  timeRemainingFormatted: string;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

export function calculateDailyPrayerTimes(
  settings: PrayerSettings = getPrayerSettings(),
  currentDate: Date = new Date(),
  lang: 'ar' | 'en' = 'ar'
): CalculatedPrayerData {
  const coordinates = new Coordinates(settings.latitude, settings.longitude);
  const params = getCalculationParams(settings.calculationMethod);
  const prayerTimes = new PrayerTimes(coordinates, currentDate, params);

  const rawPrayers: { id: PrayerName; nameAr: string; nameEn: string; time: Date }[] = [
    { id: 'fajr', nameAr: 'الفجر', nameEn: 'Fajr', time: prayerTimes.fajr },
    { id: 'sunrise', nameAr: 'الشروق', nameEn: 'Sunrise', time: prayerTimes.sunrise },
    { id: 'dhuhr', nameAr: 'الظهر', nameEn: 'Dhuhr', time: prayerTimes.dhuhr },
    { id: 'asr', nameAr: 'العصر', nameEn: 'Asr', time: prayerTimes.asr },
    { id: 'maghrib', nameAr: 'المغرب', nameEn: 'Maghrib', time: prayerTimes.maghrib },
    { id: 'isha', nameAr: 'العشاء', nameEn: 'Isha', time: prayerTimes.isha },
  ];

  const nowMs = currentDate.getTime();
  let nextPrayerItem: PrayerTimeItem | null = null;
  let currentPrayerItem: PrayerTimeItem | null = null;

  // Determine current and next
  const currentPrayerEnum = prayerTimes.currentPrayer();
  const nextPrayerEnum = prayerTimes.nextPrayer();

  const items: PrayerTimeItem[] = rawPrayers.map((p) => {
    const isNext = (nextPrayerEnum as string) === p.id;
    const isCurrent = (currentPrayerEnum as string) === p.id;
    const reminderEnabled = p.id === 'sunrise' ? false : (settings.reminders[p.id] ?? true);

    const item: PrayerTimeItem = {
      id: p.id,
      nameAr: p.nameAr,
      nameEn: p.nameEn,
      time: p.time,
      timeString: formatPrayerTime(p.time, lang),
      isNext,
      isCurrent,
      reminderEnabled,
    };

    if (isNext) nextPrayerItem = item;
    if (isCurrent) currentPrayerItem = item;

    return item;
  });

  // If next is none for today, next is tomorrow's Fajr
  let timeToNextMs = 0;
  if (nextPrayerItem) {
    timeToNextMs = Math.max(0, (nextPrayerItem as PrayerTimeItem).time.getTime() - nowMs);
  } else {
    // Tomorrow Fajr calculation
    const tomorrow = new Date(currentDate);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowTimes = new PrayerTimes(coordinates, tomorrow, params);
    timeToNextMs = Math.max(0, tomorrowTimes.fajr.getTime() - nowMs);
    const reminderEnabled = settings.reminders.fajr ?? true;
    nextPrayerItem = {
      id: 'fajr',
      nameAr: 'الفجر (غداً)',
      nameEn: 'Fajr (Tomorrow)',
      time: tomorrowTimes.fajr,
      timeString: formatPrayerTime(tomorrowTimes.fajr, lang),
      isNext: true,
      isCurrent: false,
      reminderEnabled,
    };
  }

  // Format countdown string
  const totalSeconds = Math.floor(timeToNextMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const timeRemainingFormatted =
    lang === 'ar'
      ? `${hours > 0 ? `${hours} س و ` : ''}${minutes} دقيقة`
      : `${hours > 0 ? `${hours}h ` : ''}${minutes}m`;

  return {
    items,
    nextPrayer: nextPrayerItem,
    currentPrayer: currentPrayerItem,
    timeToNextMs,
    timeRemainingFormatted,
    fajr: prayerTimes.fajr,
    sunrise: prayerTimes.sunrise,
    dhuhr: prayerTimes.dhuhr,
    asr: prayerTimes.asr,
    maghrib: prayerTimes.maghrib,
    isha: prayerTimes.isha,
  };
}

/**
 * Request standard Web Notification permission
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  try {
    if (Notification.permission === 'granted') {
      return true;
    }
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  } catch {
    return false;
  }
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/**
 * Dispatch web notification or return false if not permitted
 */
export function sendPrayerNotification(title: string, body: string): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  try {
    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/brand/app-icon.svg',
        badge: '/brand/favicon.svg',
      });
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}
