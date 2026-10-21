// Widget Data Bridge & Sync Service
// Exports real-time widget payloads for PWA Homescreen Widgets & Web Shortcuts

import { calculateDailyPrayerTimes, formatPrayerTime, getPrayerSettings } from './prayerTimes';
import { getDailyInspiration } from '../data/initialData';

export interface WidgetDailyVerse {
  verseKey: string;
  surahNumber: number;
  ayahNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  textAr: string;
  textEn: string;
  theme: string;
}

export interface WidgetThabatProgress {
  streakDays: number;
  completedHabits: number;
  totalHabits: number;
  ratioStringAr: string;
  ratioStringEn: string;
  percent: number;
  statusAr: string;
  statusEn: string;
  lastActiveDate: string;
}

export interface WidgetNextPrayerCountdown {
  nextPrayerKey: string;
  nextPrayerNameAr: string;
  nextPrayerNameEn: string;
  nextPrayerTime: string;
  remainingMinutes: number;
  remainingFormattedAr: string;
  remainingFormattedEn: string;
  fajr: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

export interface CompleteWidgetData {
  version: string;
  updatedAt: string;
  dailyVerse: WidgetDailyVerse;
  thabatProgress: WidgetThabatProgress;
  nextPrayerCountdown: WidgetNextPrayerCountdown;
}

const STORAGE_KEY_WIDGET = 'thabat_widget_data_v1';

export function generateCurrentWidgetData(
  streakDays: number = 7,
  completedHabits: number = 3,
  totalHabits: number = 5
): CompleteWidgetData {
  // 1. Daily Verse
  const inspiration = getDailyInspiration();
  const dailyVerse: WidgetDailyVerse = {
    verseKey: inspiration.referenceEn || '2:152',
    surahNumber: 2,
    ayahNumber: 152,
    surahNameAr: inspiration.referenceAr.split(' ')[0] || 'البقرة',
    surahNameEn: inspiration.referenceEn.split(' ')[0] || 'Al-Baqarah',
    textAr: inspiration.textAr,
    textEn: inspiration.textEn,
    theme: 'الاستقامة والذكر / Istiqama & Remembrance',
  };

  // 2. Thabat Progress
  const safeTotal = Math.max(1, totalHabits);
  const percent = Math.min(100, Math.round((completedHabits / safeTotal) * 100));
  const thabatProgress: WidgetThabatProgress = {
    streakDays,
    completedHabits,
    totalHabits,
    ratioStringAr: `${completedHabits} من ${totalHabits} مكتمل`,
    ratioStringEn: `${completedHabits} of ${totalHabits} Done`,
    percent,
    statusAr: percent === 100 ? 'تم إنجاز ورد اليوم مباركاً!' : 'مستمر بثبات على الطاعة',
    statusEn: percent === 100 ? 'All daily habits completed!' : 'Steady on your journey',
    lastActiveDate: new Date().toISOString().split('T')[0],
  };

  // 3. Next Prayer Countdown
  const settings = getPrayerSettings();
  const prayerData = calculateDailyPrayerTimes(settings, new Date(), 'ar');
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  interface PrayerTimeEntry {
    key: string;
    nameAr: string;
    nameEn: string;
    date: Date;
    formatted: string;
  }

  const prayerEntries: PrayerTimeEntry[] = [
    { key: 'fajr', nameAr: 'الفجر', nameEn: 'Fajr', date: prayerData.fajr, formatted: formatPrayerTime(prayerData.fajr, 'ar') },
    { key: 'dhuhr', nameAr: 'الظهر', nameEn: 'Dhuhr', date: prayerData.dhuhr, formatted: formatPrayerTime(prayerData.dhuhr, 'ar') },
    { key: 'asr', nameAr: 'العصر', nameEn: 'Asr', date: prayerData.asr, formatted: formatPrayerTime(prayerData.asr, 'ar') },
    { key: 'maghrib', nameAr: 'المغرب', nameEn: 'Maghrib', date: prayerData.maghrib, formatted: formatPrayerTime(prayerData.maghrib, 'ar') },
    { key: 'isha', nameAr: 'العشاء', nameEn: 'Isha', date: prayerData.isha, formatted: formatPrayerTime(prayerData.isha, 'ar') },
  ];

  let nextPrayer = prayerEntries.find((p) => p.date.getTime() > now.getTime());
  let remainingMinutes = 0;

  if (nextPrayer) {
    remainingMinutes = Math.max(1, Math.round((nextPrayer.date.getTime() - now.getTime()) / 60000));
  } else {
    // Tomorrow Fajr
    nextPrayer = prayerEntries[0];
    remainingMinutes = Math.max(1, 24 * 60 - currentMinutes + (prayerData.fajr.getHours() * 60 + prayerData.fajr.getMinutes()));
  }

  const hours = Math.floor(remainingMinutes / 60);
  const mins = remainingMinutes % 60;
  const remainingFormattedAr = hours > 0 ? `بعد ${hours} س و ${mins} د` : `بعد ${mins} دقيقة`;
  const remainingFormattedEn = hours > 0 ? `in ${hours}h ${mins}m` : `in ${mins}m`;

  const nextPrayerCountdown: WidgetNextPrayerCountdown = {
    nextPrayerKey: nextPrayer.key,
    nextPrayerNameAr: nextPrayer.nameAr,
    nextPrayerNameEn: nextPrayer.nameEn,
    nextPrayerTime: nextPrayer.formatted,
    remainingMinutes,
    remainingFormattedAr,
    remainingFormattedEn,
    fajr: formatPrayerTime(prayerData.fajr, 'ar'),
    dhuhr: formatPrayerTime(prayerData.dhuhr, 'ar'),
    asr: formatPrayerTime(prayerData.asr, 'ar'),
    maghrib: formatPrayerTime(prayerData.maghrib, 'ar'),
    isha: formatPrayerTime(prayerData.isha, 'ar'),
  };

  return {
    version: '1.0',
    updatedAt: new Date().toISOString(),
    dailyVerse,
    thabatProgress,
    nextPrayerCountdown,
  };
}

export function syncWidgetData(
  streakDays: number,
  completedHabits: number,
  totalHabits: number
): CompleteWidgetData {
  const data = generateCurrentWidgetData(streakDays, completedHabits, totalHabits);

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY_WIDGET, JSON.stringify(data));
    } catch {
      // Storage unavailable
    }

    // Broadcast to service worker if active
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'SYNC_WIDGET_DATA',
        payload: data,
      });
    }
  }

  return data;
}

export function getCachedWidgetData(): CompleteWidgetData {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_WIDGET);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Fallback
    }
  }
  return generateCurrentWidgetData();
}
