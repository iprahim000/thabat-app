// Istiqama Retention Engine: Streak Shield & Milestone Badges
// Preserves habits, encourages consistency, and celebrates spiritual milestones

export interface MilestoneBadge {
  id: string;
  days: number;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  icon: string;
  rewardShield?: boolean;
}

export const MILESTONES_LIST: MilestoneBadge[] = [
  {
    id: 'first_step',
    days: 1,
    titleAr: 'البداية المباركة',
    titleEn: 'First Blessed Step',
    descAr: 'أول يوم استقامة وتوثيق للأوراد والصلوات',
    descEn: 'Your first day of mindful Islamic habits',
    icon: '🌱',
  },
  {
    id: 'week_devotion',
    days: 7,
    titleAr: 'ثبات أسبوع',
    titleEn: 'Week of Devotion',
    descAr: 'سبعة أيام متواصلة من الاستقامة والمحافظة',
    descEn: '7 continuous days of devotional consistency',
    icon: '🌿',
    rewardShield: true,
  },
  {
    id: 'crescent_consistency',
    days: 14,
    titleAr: 'بدر الاستقامة',
    titleEn: 'Crescent of Consistency',
    descAr: 'أسبوعان كاملان من النور والمواظبة',
    descEn: 'Two solid weeks of spiritual dedication',
    icon: '🌙',
  },
  {
    id: 'month_thabat',
    days: 30,
    titleAr: 'ثبات شهر كامل',
    titleEn: 'Month of Istiqama',
    descAr: 'ثلاثون يوماً رسخت فيها العادات الصالحة',
    descEn: '30 consecutive days anchoring righteous deeds',
    icon: '📖',
    rewardShield: true,
  },
  {
    id: 'pillar_thabat',
    days: 50,
    titleAr: 'عماد الثبات',
    titleEn: 'Pillar of Thabat',
    descAr: 'خمسون يوماً من الرسوخ والإيمان',
    descEn: '50 days standing firm as a pillar of devotion',
    icon: '🕌',
  },
  {
    id: 'century_thabat',
    days: 100,
    titleAr: 'مئة الثبات الكبرى',
    titleEn: 'Century of Istiqama',
    descAr: 'مائة يوم مبارك — نورٌ على نور',
    descEn: '100 days of devotion — Light upon Light',
    icon: '👑',
  },
];

export interface StreakShieldData {
  available: number; // max 2
  usedCount: number;
  history: Array<{ date: string; reason: string }>;
}

const STORAGE_KEY_SHIELD = 'thabat_streak_shields_v1';

export function getStreakShields(): StreakShieldData {
  if (typeof window === 'undefined') {
    return { available: 1, usedCount: 0, history: [] };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SHIELD);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Fallback
  }
  return { available: 1, usedCount: 0, history: [] };
}

export function saveStreakShields(data: StreakShieldData): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_SHIELD, JSON.stringify(data));
  } catch {
    // Ignore
  }
}

/**
 * Awards a new streak shield (capped at 2 active)
 */
export function awardStreakShield(): boolean {
  const data = getStreakShields();
  if (data.available < 2) {
    data.available += 1;
    saveStreakShields(data);
    return true;
  }
  return false;
}

/**
 * Uses a streak shield to protect streak on a missed day
 */
export function useStreakShield(reason: string = 'عذر طارئ'): boolean {
  const data = getStreakShields();
  if (data.available > 0) {
    data.available -= 1;
    data.usedCount += 1;
    data.history.push({
      date: new Date().toISOString().split('T')[0],
      reason,
    });
    saveStreakShields(data);
    return true;
  }
  return false;
}

export interface MilestoneProgressInfo {
  unlocked: MilestoneBadge[];
  next: MilestoneBadge | null;
  daysRemaining: number;
  currentStreak: number;
}

export function calculateMilestonesStatus(currentStreak: number): MilestoneProgressInfo {
  const unlocked = MILESTONES_LIST.filter((m) => currentStreak >= m.days);
  const next = MILESTONES_LIST.find((m) => currentStreak < m.days) || null;
  const daysRemaining = next ? next.days - currentStreak : 0;

  return {
    unlocked,
    next,
    daysRemaining,
    currentStreak,
  };
}
