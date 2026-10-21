// Spiritual Notification Center & Local Web Notification Scheduler
// Provides gentle, mindful alerts for prayers, adhkar, and spiritual milestones

export interface SpiritualNotification {
  id: string;
  category: 'prayer' | 'quran' | 'khatmah' | 'milestone' | 'dhikr';
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  timestamp: string;
  read: boolean;
  actionUrl?: string;
  actionType?: 'quran' | 'khatmah' | 'milestones' | 'dhikr' | 'today';
}

export interface NotificationPreferences {
  prayerAlerts: boolean;
  morningAdhkarAlert: boolean;
  eveningAdhkarAlert: boolean;
  dailyAyahAlert: boolean;
  khatmahCircleAlert: boolean;
  soundEnabled: boolean;
}

const DEFAULT_PREFS: NotificationPreferences = {
  prayerAlerts: true,
  morningAdhkarAlert: true,
  eveningAdhkarAlert: true,
  dailyAyahAlert: true,
  khatmahCircleAlert: true,
  soundEnabled: true,
};

const STORAGE_KEY_NOTIFS = 'thabat_notification_feed_v1';
const STORAGE_KEY_PREFS = 'thabat_notification_prefs_v1';

const INITIAL_NOTIFICATIONS: SpiritualNotification[] = [
  {
    id: 'notif-welcome',
    category: 'milestone',
    titleAr: 'مرحباً بك في ثبات 🌿',
    titleEn: 'Welcome to Thabat 🌿',
    bodyAr: 'نسأل الله أن يبارك في مسيرتك الإيمانية ويثبت قلبك على طاعته.',
    bodyEn: 'May Allah bless your spiritual journey and grant you steadfastness.',
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    read: false,
    actionType: 'today',
  },
  {
    id: 'notif-prayer-asr',
    category: 'prayer',
    titleAr: 'حي على الصلاة • صلاة العصر',
    titleEn: 'Call to Prayer • Asr Time',
    bodyAr: 'أقبل على صلاتك بخشوع وطمأنينة: «حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ»',
    bodyEn: 'Time for Asr prayer: "Maintain with care the [obligatory] prayers and [in particular] the middle prayer."',
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
    read: false,
    actionType: 'today',
  },
  {
    id: 'notif-ayah-contemplate',
    category: 'quran',
    titleAr: 'آية اليوم وتدبر 📖',
    titleEn: 'Daily Quranic Contemplation 📖',
    bodyAr: '«فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ» • افتح المصحف وتدبر معانيها.',
    bodyEn: '"So remember Me; I will remember you. And be grateful to Me and do not deny Me."',
    timestamp: new Date(Date.now() - 3600000 * 10).toISOString(),
    read: true,
    actionType: 'quran',
  },
  {
    id: 'notif-khatmah-invite',
    category: 'khatmah',
    titleAr: 'ختمة جماعية نشطة 👥',
    titleEn: 'Active Khatmah Circle 👥',
    bodyAr: 'متبقي ٧ أجزاء لاكتمال ختمة العائلة والأصدقاء. شارك بحجز جزء اليوم!',
    bodyEn: '7 Juz remaining to complete the shared circle. Reserve your Juz today!',
    timestamp: new Date(Date.now() - 3600000 * 20).toISOString(),
    read: true,
    actionType: 'khatmah',
  },
];

export function getStoredNotifications(): SpiritualNotification[] {
  if (typeof window === 'undefined') return INITIAL_NOTIFICATIONS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NOTIFS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback
  }
  return INITIAL_NOTIFICATIONS;
}

export function saveStoredNotifications(notifs: SpiritualNotification[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_NOTIFS, JSON.stringify(notifs));
  } catch {
    // Fallback
  }
}

export function markNotificationAsRead(id: string): SpiritualNotification[] {
  const current = getStoredNotifications();
  const updated = current.map((n) => (n.id === id ? { ...n, read: true } : n));
  saveStoredNotifications(updated);
  return updated;
}

export function markAllNotificationsAsRead(): SpiritualNotification[] {
  const current = getStoredNotifications();
  const updated = current.map((n) => ({ ...n, read: true }));
  saveStoredNotifications(updated);
  return updated;
}

export function clearAllNotifications(): void {
  saveStoredNotifications([]);
}

export function getNotificationPreferences(): NotificationPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFS);
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    // Fallback
  }
  return DEFAULT_PREFS;
}

export function saveNotificationPreferences(prefs: NotificationPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(prefs));
  } catch {
    // Fallback
  }
}

/**
 * Requests native web notification permission if supported
 */
export async function requestWebNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'denied';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}
