import React, { useState, useMemo } from 'react';
import {
  Flame,
  Trophy,
  Calendar,
  Sparkles,
  Check,
  ChevronLeft,
  ChevronRight,
  Award,
  Star,
  X,
  Share2,
  Heart,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DailyActivity } from '../types';
import { ModalShell } from './ui/ModalShell';

export interface MilestoneTier {
  days: number;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  iconName: string;
  badgeLevel: string;
}

export const MILESTONES: MilestoneTier[] = [
  {
    days: 3,
    titleAr: 'غرس البداية',
    titleEn: 'Seed of Steadfastness',
    descAr: 'ثلاثة أيام متتالية في طاعة الله، بداية مباركة لرسوخ العبادة.',
    descEn: 'Three consecutive days in worship, a blessed foundation.',
    iconName: '🌱',
    badgeLevel: 'المستوى الأول',
  },
  {
    days: 7,
    titleAr: 'أسبوع الاستقامة',
    titleEn: 'Week of Perseverance',
    descAr: 'أتممت أسبوعاً كاملاً من المداومة، أحب الأعمال إلى الله أدومها وإن قل.',
    descEn: 'A full week of devotion. The most beloved deeds are the consistent ones.',
    iconName: '🌟',
    badgeLevel: 'المستوى الفضي',
  },
  {
    days: 14,
    titleAr: 'ثبات العابدين',
    titleEn: 'Fortnight of Devotion',
    descAr: 'أسبوعان من نور الطاعة والمجاهدة، هنيئاً لك هذا الثبات.',
    descEn: 'Two weeks of spiritual light and discipline, steadfastness in heart.',
    iconName: '🛡️',
    badgeLevel: 'المستوى الذهبي',
  },
  {
    days: 21,
    titleAr: 'رسوخ العادة',
    titleEn: 'Habit Mastery',
    descAr: 'واحد وعشرون يوماً، العادة قد استقرت في روحك وأصبحت جزءاً من يومك.',
    descEn: '21 days: the habit has settled into your daily life by Allah’s grace.',
    iconName: '💫',
    badgeLevel: 'مستوى التميز',
  },
  {
    days: 30,
    titleAr: 'شهر اليقين والثبات',
    titleEn: 'Month of Certainty',
    descAr: 'شهر كامل من الاتصال والوفاء بالعهد، ما شاء الله تبارك الرحمن.',
    descEn: 'A complete month of connection and fulfilled covenant.',
    iconName: '👑',
    badgeLevel: 'تاج الثبات',
  },
  {
    days: 40,
    titleAr: 'أربعون الإخلاص',
    titleEn: 'Forty Days of Sincerity',
    descAr: 'من أخلص لله أربعين يوماً ظهرت ينابيع الحكمة من قلبه على لسانه.',
    descEn: 'Forty continuous days of sincere devotion and pure dedication.',
    iconName: '💎',
    badgeLevel: 'مقام الصدق',
  },
  {
    days: 100,
    titleAr: 'مائة يوم من النور',
    titleEn: 'Century of Light',
    descAr: 'مائة يوم من الاستقامة والثبات المستمر على الصراط المستقيم.',
    descEn: '100 days of perseverance and continuous steadfastness.',
    iconName: '☀️',
    badgeLevel: 'وسام الخلود',
  },
];

interface StreakCalendarProps {
  compact?: boolean;
}

export const StreakCalendar: React.FC<StreakCalendarProps> = ({ compact = false }) => {
  const { streaks, activityHistory, tasks, lang, isRTL, t } = useApp();

  const [viewMode, setViewMode] = useState<'7days' | '14days' | 'month'>('7days');
  const [selectedDay, setSelectedDay] = useState<{
    dateKey: string;
    dayLabel: string;
    dayNum: string;
    active: boolean;
    completedTasks: number;
    totalTasks: number;
    isToday: boolean;
  } | null>(null);

  const [showCelebrationModal, setShowCelebrationModal] = useState<boolean>(false);
  const [celebrationMilestone, setCelebrationMilestone] = useState<MilestoneTier | null>(null);

  // Today stats
  const completedTodayCount = tasks.filter((t) => t.completed).length;
  const totalTodayTasks = tasks.length;
  const isAllDoneToday = totalTodayTasks > 0 && completedTodayCount === totalTodayTasks;

  // Determine current and next milestone
  const currentStreak = streaks.currentStreak || 0;
  
  const achievedMilestones = useMemo(() => {
    return MILESTONES.filter((m) => currentStreak >= m.days);
  }, [currentStreak]);

  const nextMilestone = useMemo(() => {
    return MILESTONES.find((m) => currentStreak < m.days) || MILESTONES[MILESTONES.length - 1];
  }, [currentStreak]);

  const daysToNextMilestone = Math.max(0, nextMilestone.days - currentStreak);

  // Calculate progress toward next milestone
  const prevMilestoneDays = useMemo(() => {
    const prev = [...achievedMilestones].pop();
    return prev ? prev.days : 0;
  }, [achievedMilestones]);

  const milestoneSpan = nextMilestone.days - prevMilestoneDays;
  const progressInSpan = Math.max(0, currentStreak - prevMilestoneDays);
  const milestoneProgressPercent = milestoneSpan > 0
    ? Math.min(100, Math.round((progressInSpan / milestoneSpan) * 100))
    : 100;

  // Build calendar days based on current viewMode
  const daysCount = viewMode === '7days' ? 7 : viewMode === '14days' ? 14 : 28;

  const calendarDays = useMemo(() => {
    return Array.from({ length: daysCount }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (daysCount - 1 - i));
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;

      const dayOfWeek = d.getDay();
      const arDaysShort = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
      const enDaysShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayLabel = lang === 'ar' ? arDaysShort[dayOfWeek] : enDaysShort[dayOfWeek];

      const isToday = i === daysCount - 1;
      
      const activity = activityHistory.find((item) => item.date === dateKey);
      
      let active = false;
      let completedTasks = 0;
      let totalTasks = 0;

      if (isToday) {
        completedTasks = completedTodayCount;
        totalTasks = totalTodayTasks;
        active = completedTodayCount > 0;
      } else if (activity) {
        active = activity.active;
        completedTasks = activity.completedTasks;
        totalTasks = activity.totalTasks;
      }

      return {
        dateKey,
        dayLabel,
        dayNum: day,
        active,
        completedTasks,
        totalTasks,
        isToday,
      };
    });
  }, [daysCount, activityHistory, completedTodayCount, totalTodayTasks, lang]);

  // Trigger celebration modal for milestone
  const handleOpenCelebration = (milestone?: MilestoneTier) => {
    const target = milestone || (achievedMilestones.length > 0 ? achievedMilestones[achievedMilestones.length - 1] : MILESTONES[0]);
    setCelebrationMilestone(target);
    setShowCelebrationModal(true);
  };

  return (
    <div
      role="region"
      aria-label={lang === 'ar' ? 'تقويم الثبات وسلسلة الأيام' : 'Steadfastness Streak Calendar'}
      className="space-y-4 font-tajawal"
    >
      {/* =====================================================================
          STREAK CALENDAR HEADER CARD
          Shows streak counter, milestone progress, and celebration trigger
          ===================================================================== */}
      <div className="spiritual-card rounded-3xl p-5 sm:p-6 shadow-xs border border-[var(--border)] relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none milestone-shimmer-bg opacity-30" />

        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[var(--icon-tile-primary-bg)] text-[var(--icon-tile-primary-fg)] flex items-center justify-center shadow-xs">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[var(--text)]">
                  {lang === 'ar' ? 'تقويم الثبات والاستمرارية' : 'Habit Streak Calendar'}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {lang === 'ar'
                    ? 'رصد التزامك اليومي بالأوراد والطاعات'
                    : 'Track your daily consistency in good deeds'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenCelebration()}
                className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-[var(--surface-2)] hover:border-[var(--border-strong)] border border-[var(--border)] text-[var(--text)] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95"
                title={lang === 'ar' ? 'احتفل بالثبات والوسام' : 'Celebrate Milestone'}
                aria-label={lang === 'ar' ? 'احتفل بالثبات والوسام' : 'Celebrate Milestone'}
              >
                <Sparkles className="w-4 h-4 text-[var(--accent-fg)]" />
                <span className="hidden sm:inline">
                  {lang === 'ar' ? 'أوسمة الثبات' : 'Milestones'}
                </span>
              </button>

              <div className="flex items-center gap-1.5 bg-[var(--primary)] text-[var(--on-primary)] px-3.5 py-2 rounded-xl text-xs font-bold border border-[var(--border-strong)] shadow-xs">
                <Flame className="w-4 h-4 fill-current" />
                <span className="font-mono text-sm">{currentStreak}</span>
                <span className="text-[11px] opacity-90">{t('days')}</span>
              </div>
            </div>
          </div>

          {/* =====================================================================
              CALENDAR RANGE SWITCHER BUTTONS (7 / 14 / 28 Days)
              Accessible 44px buttons for effortless touch interaction
              ===================================================================== */}
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              {lang === 'ar' ? 'الفترة المعروضة:' : 'View range:'}
            </span>

            <div className="inline-flex items-center p-1 bg-[var(--surface-2)] rounded-xl border border-[var(--border)]">
              <button
                type="button"
                onClick={() => setViewMode('7days')}
                className={`min-h-[44px] min-w-[44px] px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === '7days'
                    ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {lang === 'ar' ? '7 أيام' : '7 Days'}
              </button>

              <button
                type="button"
                onClick={() => setViewMode('14days')}
                className={`min-h-[44px] min-w-[44px] px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === '14days'
                    ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {lang === 'ar' ? '14 يوماً' : '14 Days'}
              </button>

              <button
                type="button"
                onClick={() => setViewMode('month')}
                className={`min-h-[44px] min-w-[44px] px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === 'month'
                    ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {lang === 'ar' ? 'شهر' : 'Month'}
              </button>
            </div>
          </div>

          {/* =====================================================================
              INTERACTIVE CALENDAR DAYS GRID / STRIP
              Accessible buttons (>=44px touch target) with responsive styling
              ===================================================================== */}
          <div
            className={`grid gap-2 text-center ${
              viewMode === '7days'
                ? 'grid-cols-7'
                : viewMode === '14days'
                ? 'grid-cols-7 sm:grid-cols-14'
                : 'grid-cols-7'
            }`}
          >
            {calendarDays.map((item) => {
              const isSelected = selectedDay?.dateKey === item.dateKey;
              return (
                <button
                  key={item.dateKey}
                  type="button"
                  onClick={() => setSelectedDay(item)}
                  aria-label={`${item.dayLabel} ${item.dateKey} - ${
                    item.active ? 'منجز' : 'غير مكتمل'
                  }`}
                  className={`min-h-[48px] min-w-[44px] flex flex-col items-center justify-between p-1.5 rounded-2xl border transition-all cursor-pointer relative select-none group ${
                    isSelected
                      ? 'ring-2 ring-[var(--focus-ring)] border-[var(--border-strong)] scale-102'
                      : ''
                  } ${
                    item.isToday
                      ? 'bg-[var(--surface-2)] border-[var(--border-strong)] shadow-xs'
                      : item.active
                      ? 'bg-[var(--surface-soft)] border-[var(--border)]'
                      : 'bg-[var(--surface)] border-[var(--border-subtle)] opacity-80 hover:opacity-100'
                  }`}
                >
                  <span className="text-[10px] font-bold text-[var(--text-muted)] truncate w-full">
                    {item.dayLabel}
                  </span>

                  <div
                    className={`w-7 h-7 my-1 rounded-xl flex items-center justify-center font-mono text-xs font-bold transition-transform ${
                      item.active
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                        : item.isToday
                        ? 'bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-dashed border-[var(--border-strong)]'
                        : 'bg-[var(--heat-0)] text-[var(--text-muted)]'
                    }`}
                  >
                    {item.active ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : item.dayNum}
                  </div>

                  <div className="flex items-center gap-0.5">
                    {item.isToday && (
                      <span className="text-[9px] font-bold text-[var(--accent-fg)]">
                        {lang === 'ar' ? 'اليوم' : 'Today'}
                      </span>
                    )}
                    {!item.isToday && item.active && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* =====================================================================
              SELECTED DAY INSPECTION CARD
              Displays details when user clicks any day in the streak calendar
              ===================================================================== */}
          {selectedDay && (
            <div className="p-3.5 sm:p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                      selectedDay.active
                        ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                        : 'bg-[var(--surface)] text-[var(--text-muted)] border border-[var(--border)]'
                    }`}
                  >
                    {selectedDay.active ? '✓' : '•'}
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-[var(--text)]">
                      {lang === 'ar'
                        ? `يوم ${selectedDay.dayLabel} (${selectedDay.dateKey})`
                        : `${selectedDay.dayLabel} (${selectedDay.dateKey})`}
                    </h4>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {selectedDay.active
                        ? lang === 'ar'
                          ? `ما شاء الله! أتممت ${selectedDay.completedTasks} من المهام في هذا اليوم المبارك.`
                          : `Completed ${selectedDay.completedTasks} tasks on this blessed day.`
                        : lang === 'ar'
                        ? 'يوم استراحة وتجديد نية. استعن بالله واصل مسيرتك.'
                        : 'A day of rest and renewed intention. Seek Allah’s help and continue.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                  aria-label={lang === 'ar' ? 'إغلاق التفاصيل' : 'Close Details'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* =====================================================================
              MILESTONE PROGRESS INDICATOR
              Visual bar showing progression toward next steadfastness milestone
              ===================================================================== */}
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between text-xs font-tajawal">
              <div className="flex items-center gap-1.5 font-bold text-[var(--text)]">
                <Award className="w-4 h-4 text-[var(--accent-fg)]" />
                <span>
                  {lang === 'ar' ? 'الوسام القادم:' : 'Next Milestone:'}{' '}
                  <span className="text-[var(--accent-fg)]">
                    {lang === 'ar' ? nextMilestone.titleAr : nextMilestone.titleEn}
                  </span>
                </span>
                <span className="text-sm">{nextMilestone.iconName}</span>
              </div>

              <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
                {daysToNextMilestone === 0
                  ? lang === 'ar'
                    ? 'مكتمل!'
                    : 'Achieved!'
                  : lang === 'ar'
                  ? `باقي ${daysToNextMilestone} ${t('days')}`
                  : `${daysToNextMilestone} ${t('days')} left`}
              </span>
            </div>

            <div className="w-full bg-[var(--surface-2)] h-2.5 rounded-full overflow-hidden p-0.5 border border-[var(--border-subtle)]">
              <div
                style={{ width: `${milestoneProgressPercent}%` }}
                className="h-full bg-[var(--primary)] rounded-full transition-all duration-500 shadow-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          DAILY 100% COMPLETION CELEBRATION BANNER
          ===================================================================== */}
      {isAllDoneToday && (
        <div className="animate-spiritual-glow rounded-3xl p-5 sm:p-6 bg-[image:var(--hero-bg)] text-[var(--on-hero)] border-2 border-[var(--hero-border)] shadow-md relative overflow-hidden font-tajawal">
          <div className="absolute top-2 start-6 text-[var(--on-hero-muted)] animate-sparkle-float-1 pointer-events-none select-none text-base">
            ✦
          </div>
          <div className="absolute bottom-3 end-8 text-[var(--on-hero-muted)] animate-sparkle-float-2 pointer-events-none select-none text-base">
            ✨
          </div>
          <div className="absolute top-4 end-1/3 text-[var(--on-hero-muted)] animate-sparkle-float-3 pointer-events-none select-none text-sm">
            ✦
          </div>

          <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[var(--hero-pill-bg)] border border-[var(--hero-pill-border)] flex items-center justify-center text-xl shrink-0">
                🌿
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--hero-pill-bg)] text-[var(--hero-pill-text)] text-[11px] font-bold border border-[var(--hero-pill-border)] mb-1">
                  <Star className="w-3 h-3 fill-current" />
                  <span>
                    {lang === 'ar' ? 'إنجاز اليوم مكتمل بحمد الله' : '100% Habits Completed Today'}
                  </span>
                </div>
                <h4 className="text-base sm:text-lg font-bold font-amiri leading-snug text-[var(--on-hero)]">
                  {lang === 'ar'
                    ? '«أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ»'
                    : '"The most beloved deed to Allah is the most regular and constant."'}
                </h4>
                <p className="text-xs text-[var(--on-hero-muted)] pt-0.5">
                  {lang === 'ar'
                    ? 'هنيئاً لك إتمام أورادك اليوم، ثباتك مفتاح توفيقك ورضا ربك.'
                    : 'Congratulations on completing your daily habits with steadfast sincerity.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleOpenCelebration()}
              className="min-h-[44px] px-4 py-2 bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] font-bold rounded-xl text-xs shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-[var(--accent-fg)]" />
              <span>{lang === 'ar' ? 'استعراض الأوسمة' : 'View Badges'}</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          SPIRITUAL MILESTONE MODAL / DIALOG
          ===================================================================== */}
      <ModalShell
        open={Boolean(showCelebrationModal && celebrationMilestone)}
        onClose={() => setShowCelebrationModal(false)}
        variant="sheet"
        maxWidthClass="max-w-md"
        dir={isRTL ? 'rtl' : 'ltr'}
        title={
          <div className="flex items-center gap-2">
            <span className="text-xl">{celebrationMilestone?.iconName}</span>
            <span className="font-bold text-sm sm:text-base text-[var(--text)]">
              {lang === 'ar' ? celebrationMilestone?.titleAr : celebrationMilestone?.titleEn}
            </span>
          </div>
        }
        bodyClassName="p-5 sm:p-6 space-y-4 text-center"
        footer={
          <button
            type="button"
            onClick={() => setShowCelebrationModal(false)}
            className="w-full min-h-[44px] py-2.5 px-4 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold rounded-xl text-xs shadow-xs cursor-pointer transition-all active:scale-95"
          >
            {lang === 'ar' ? 'الحمد لله • متابعة الثبات' : 'Alhamdulillah • Continue'}
          </button>
        }
      >
        {celebrationMilestone && (
          <>
            <div className="relative mx-auto w-20 h-20 rounded-3xl bg-[var(--surface-2)] border-2 border-[var(--border-strong)] flex items-center justify-center text-4xl shadow-md animate-milestone-pop">
              <span className="animate-bounce select-none">{celebrationMilestone.iconName}</span>
            </div>

            <div className="space-y-1">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)]">
                {celebrationMilestone.badgeLevel}
              </span>
              <p className="text-xs font-mono font-bold text-[var(--accent-fg)]">
                {celebrationMilestone.days} {t('streakDays')}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
              <p className="text-xs text-[var(--text)] leading-relaxed">
                {lang === 'ar' ? celebrationMilestone.descAr : celebrationMilestone.descEn}
              </p>
              <p className="text-xs font-amiri font-bold text-[var(--accent-fg)] pt-1 border-t border-[var(--border-subtle)]">
                «وَإِنَّ أَحَبَّ الأَعْمَالِ إِلَى اللَّهِ مَا دَامَ عَلَيْهِ صَاحِبُهُ»
              </p>
            </div>
          </>
        )}
      </ModalShell>
    </div>
  );
};
