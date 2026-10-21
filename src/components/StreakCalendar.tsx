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
      <div className="spiritual-card rounded-3xl p-5 sm:p-6 shadow-xs border border-[#E8DECF] dark:border-[#1E2D4A] relative overflow-hidden">
        {/* Subtle decorative background gradient */}
        <div className="absolute inset-0 pointer-events-none milestone-shimmer-bg opacity-40 dark:opacity-20" />

        <div className="relative z-10 space-y-4">
          {/* Header Row: Title & Action Controls */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] flex items-center justify-center shadow-xs">
                <Calendar className="w-5 h-5 text-[#D8BD7B]" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#123F35] dark:text-[#F1F5F9]">
                  {lang === 'ar' ? 'تقويم الثبات والاستمرارية' : 'Habit Streak Calendar'}
                </h3>
                <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8]">
                  {lang === 'ar'
                    ? 'رصد التزامك اليومي بالأوراد والطاعات'
                    : 'Track your daily consistency in good deeds'}
                </p>
              </div>
            </div>

            {/* Streak & Celebration Pill Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenCelebration()}
                className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-[#FAF6EE] dark:bg-[#15223E] hover:bg-[#EADBCC] dark:hover:bg-[#1E2D4A] border border-[#D8BD7B]/40 text-[#123F35] dark:text-[#D8BD7B] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95"
                title={lang === 'ar' ? 'احتفل بالثبات والوسام' : 'Celebrate Milestone'}
                aria-label={lang === 'ar' ? 'احتفل بالثبات والوسام' : 'Celebrate Milestone'}
              >
                <Sparkles className="w-4 h-4 text-[#D8BD7B] animate-pulse" />
                <span className="hidden sm:inline">
                  {lang === 'ar' ? 'أوسمة الثبات' : 'Milestones'}
                </span>
              </button>

              <div className="flex items-center gap-1.5 bg-[#123F35] dark:bg-emerald-950/80 text-[#FAF4EB] px-3.5 py-2 rounded-xl text-xs font-bold border border-[#D8BD7B]/40 shadow-xs">
                <Flame className="w-4 h-4 text-[#D8BD7B] fill-[#D8BD7B]" />
                <span className="font-mono text-sm">{currentStreak}</span>
                <span className="text-[11px] text-emerald-100/90">{t('days')}</span>
              </div>
            </div>
          </div>

          {/* =====================================================================
              CALENDAR RANGE SWITCHER BUTTONS (7 / 14 / 28 Days)
              Accessible 44px buttons for effortless touch interaction
              ===================================================================== */}
          <div className="flex items-center justify-between border-b border-[#E8DECF]/70 dark:border-[#1E2D4A] pb-3">
            <span className="text-xs font-semibold text-[#5A6D65] dark:text-[#94A3B8]">
              {lang === 'ar' ? 'الفترة المعروضة:' : 'View range:'}
            </span>

            <div className="inline-flex items-center p-1 bg-[#F4EBDD]/60 dark:bg-[#0B1325] rounded-xl border border-[#E8DECF] dark:border-[#1E2D4A]">
              <button
                type="button"
                onClick={() => setViewMode('7days')}
                className={`min-h-[44px] min-w-[44px] px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === '7days'
                    ? 'bg-[#123F35] text-[#FAF4EB] shadow-2xs'
                    : 'text-[#5A6D65] dark:text-[#94A3B8] hover:text-[#123F35] dark:hover:text-[#FAF4EB]'
                }`}
              >
                {lang === 'ar' ? '7 أيام' : '7 Days'}
              </button>

              <button
                type="button"
                onClick={() => setViewMode('14days')}
                className={`min-h-[44px] min-w-[44px] px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === '14days'
                    ? 'bg-[#123F35] text-[#FAF4EB] shadow-2xs'
                    : 'text-[#5A6D65] dark:text-[#94A3B8] hover:text-[#123F35] dark:hover:text-[#FAF4EB]'
                }`}
              >
                {lang === 'ar' ? '14 يوماً' : '14 Days'}
              </button>

              <button
                type="button"
                onClick={() => setViewMode('month')}
                className={`min-h-[44px] min-w-[44px] px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  viewMode === 'month'
                    ? 'bg-[#123F35] text-[#FAF4EB] shadow-2xs'
                    : 'text-[#5A6D65] dark:text-[#94A3B8] hover:text-[#123F35] dark:hover:text-[#FAF4EB]'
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
                      ? 'ring-2 ring-[#D8BD7B] border-[#123F35] dark:border-emerald-500 scale-102'
                      : ''
                  } ${
                    item.isToday
                      ? 'bg-[#FAF6EE] dark:bg-[#15223E] border-[#D8BD7B] dark:border-emerald-500/70 shadow-xs'
                      : item.active
                      ? 'bg-[#F4EBDD]/50 dark:bg-[#111D35] border-[#D8BD7B]/40 dark:border-emerald-800/40'
                      : 'bg-white/70 dark:bg-[#0F1A30]/50 border-[#E8DECF] dark:border-[#1E2D4A] opacity-75 hover:opacity-100'
                  }`}
                >
                  {/* Today Ring Glow Animation */}
                  {item.isToday && (
                    <span className="absolute -inset-0.5 rounded-2xl border border-[#D8BD7B]/50 pointer-events-none animate-pulse-ring" />
                  )}

                  {/* Day Label (e.g. أثن / Mon) */}
                  <span className="text-[10px] font-bold text-[#5A6D65] dark:text-[#94A3B8] truncate w-full">
                    {item.dayLabel}
                  </span>

                  {/* Visual Status Indicator Disc */}
                  <div
                    className={`w-7 h-7 my-1 rounded-xl flex items-center justify-center font-mono text-xs font-bold transition-transform ${
                      item.active
                        ? 'bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs'
                        : item.isToday
                        ? 'bg-[#EADBCC] dark:bg-[#1E2D4A] text-[#123F35] dark:text-emerald-300 border border-dashed border-[#D8BD7B]'
                        : 'bg-[#FAF6EE] dark:bg-[#15223E] text-[#5A6D65] dark:text-[#94A3B8]'
                    }`}
                  >
                    {item.active ? (
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    ) : item.isToday ? (
                      item.dayNum
                    ) : (
                      item.dayNum
                    )}
                  </div>

                  {/* Bottom Indicator Dot */}
                  <div className="flex items-center gap-0.5">
                    {item.isToday && (
                      <span className="text-[9px] font-bold text-[#123F35] dark:text-[#D8BD7B]">
                        {lang === 'ar' ? 'اليوم' : 'Today'}
                      </span>
                    )}
                    {!item.isToday && item.active && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#123F35] dark:bg-emerald-400" />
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
            <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FAF6EE] dark:bg-[#15223E] border border-[#D8BD7B]/50 dark:border-[#1E2D4A] space-y-2 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                      selectedDay.active
                        ? 'bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB]'
                        : 'bg-[#EADBCC] dark:bg-[#1E2D4A] text-[#5A6D65]'
                    }`}
                  >
                    {selectedDay.active ? '✓' : '•'}
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-[#123F35] dark:text-[#F1F5F9]">
                      {lang === 'ar'
                        ? `يوم ${selectedDay.dayLabel} (${selectedDay.dateKey})`
                        : `${selectedDay.dayLabel} (${selectedDay.dateKey})`}
                    </h4>
                    <p className="text-[11px] text-[#5A6D65] dark:text-[#94A3B8]">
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
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5A6D65] hover:text-[#123F35] dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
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
          <div className="pt-2 border-t border-[#E8DECF]/70 dark:border-[#1E2D4A] space-y-2">
            <div className="flex items-center justify-between text-xs font-tajawal">
              <div className="flex items-center gap-1.5 font-bold text-[#123F35] dark:text-[#F1F5F9]">
                <Award className="w-4 h-4 text-[#D8BD7B]" />
                <span>
                  {lang === 'ar' ? 'الوسام القادم:' : 'Next Milestone:'}{' '}
                  <span className="text-[#123F35] dark:text-[#D8BD7B]">
                    {lang === 'ar' ? nextMilestone.titleAr : nextMilestone.titleEn}
                  </span>
                </span>
                <span className="text-sm">{nextMilestone.iconName}</span>
              </div>

              <span className="font-mono text-xs font-bold text-[#5A6D65] dark:text-[#94A3B8]">
                {daysToNextMilestone === 0
                  ? lang === 'ar'
                    ? 'مكتمل!'
                    : 'Achieved!'
                  : lang === 'ar'
                  ? `باقي ${daysToNextMilestone} ${t('days')}`
                  : `${daysToNextMilestone} ${t('days')} left`}
              </span>
            </div>

            {/* Restrained Gold & Emerald Progress Bar */}
            <div className="w-full bg-[#EADBCC]/50 dark:bg-[#1E2D4A] h-2.5 rounded-full overflow-hidden p-0.5 border border-[#E8DECF] dark:border-[#1E2D4A]">
              <div
                style={{ width: `${milestoneProgressPercent}%` }}
                className="h-full bg-gradient-to-r from-[#123F35] via-[#246B5A] to-[#D8BD7B] dark:from-emerald-600 dark:via-teal-400 dark:to-[#D8BD7B] rounded-full transition-all duration-500 shadow-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          DAILY 100% COMPLETION CELEBRATION BANNER
          Spiritual congratulatory card with custom CSS animations
          ===================================================================== */}
      {isAllDoneToday && (
        <div className="animate-spiritual-glow rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-[#123F35] via-[#164E41] to-[#0E352B] text-[#FAF4EB] border-2 border-[#D8BD7B] shadow-lg relative overflow-hidden font-tajawal">
          {/* Subtle floating particle shimmer */}
          <div className="absolute top-2 start-6 text-[#D8BD7B] animate-sparkle-float-1 pointer-events-none select-none text-base">
            ✦
          </div>
          <div className="absolute bottom-3 end-8 text-[#D8BD7B] animate-sparkle-float-2 pointer-events-none select-none text-base">
            ✨
          </div>
          <div className="absolute top-4 end-1/3 text-[#D8BD7B] animate-sparkle-float-3 pointer-events-none select-none text-sm">
            ✦
          </div>

          <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#D8BD7B]/20 border border-[#D8BD7B] flex items-center justify-center text-xl shrink-0 shadow-inner">
                🌿
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D8BD7B]/30 text-[#FAF4EB] text-[11px] font-bold border border-[#D8BD7B]/40 mb-1">
                  <Star className="w-3 h-3 fill-[#D8BD7B] text-[#D8BD7B]" />
                  <span>
                    {lang === 'ar' ? 'إنجاز اليوم مكتمل بحمد الله' : '100% Habits Completed Today'}
                  </span>
                </div>
                <h4 className="text-base sm:text-lg font-bold font-amiri leading-snug text-[#FAF4EB]">
                  {lang === 'ar'
                    ? '«أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ»'
                    : '"The most beloved deed to Allah is the most regular and constant."'}
                </h4>
                <p className="text-xs text-emerald-100/90 pt-0.5">
                  {lang === 'ar'
                    ? 'هنيئاً لك إتمام أورادك اليوم، ثباتك مفتاح توفيقك ورضا ربك.'
                    : 'Congratulations on completing your daily habits with steadfast sincerity.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleOpenCelebration()}
              className="min-h-[44px] px-4 py-2 bg-[#D8BD7B] hover:bg-[#B28F42] text-[#123F35] font-bold rounded-xl text-xs shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>{lang === 'ar' ? 'استعراض الأوسمة' : 'View Badges'}</span>
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          SPIRITUAL MILESTONE MODAL / DIALOG
          Celebrates milestone achievements with gentle, respectful animations
          ===================================================================== */}
      {showCelebrationModal && celebrationMilestone && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="milestone-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          dir={isRTL ? 'rtl' : 'ltr'}
        >
          <div className="animate-milestone-pop animate-spiritual-glow bg-white dark:bg-[#111D35] rounded-3xl p-6 sm:p-7 w-full max-w-md border-2 border-[#D8BD7B] shadow-2xl relative overflow-hidden space-y-5 text-center">
            {/* Shimmer background banner */}
            <div className="absolute inset-0 milestone-shimmer-bg opacity-30 pointer-events-none" />

            {/* Close button */}
            <button
              type="button"
              onClick={() => setShowCelebrationModal(false)}
              className="absolute top-4 end-4 min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5A6D65] hover:text-[#123F35] dark:text-slate-400 dark:hover:text-slate-100 rounded-xl cursor-pointer transition-colors"
              aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
            >
              <X className="w-5 h-5" />
            </button>

            {/* Milestone Badge Symbol */}
            <div className="relative mx-auto w-20 h-20 rounded-3xl bg-[#FAF6EE] dark:bg-[#15223E] border-2 border-[#D8BD7B] flex items-center justify-center text-4xl shadow-md">
              <span className="animate-bounce select-none">{celebrationMilestone.iconName}</span>
              <span className="absolute -inset-1 rounded-3xl border border-[#D8BD7B]/60 animate-pulse-ring pointer-events-none" />
            </div>

            {/* Badge Tier & Title */}
            <div className="space-y-1">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-[#EADBCC] dark:bg-[#1E2D4A] text-[#123F35] dark:text-[#D8BD7B] border border-[#D8BD7B]/40">
                {celebrationMilestone.badgeLevel}
              </span>
              <h3
                id="milestone-title"
                className="text-xl sm:text-2xl font-bold text-[#123F35] dark:text-[#F1F5F9] font-amiri"
              >
                {lang === 'ar' ? celebrationMilestone.titleAr : celebrationMilestone.titleEn}
              </h3>
              <p className="text-xs font-mono font-bold text-[#D8BD7B] dark:text-[#D8BD7B]">
                {celebrationMilestone.days} {t('streakDays')}
              </p>
            </div>

            {/* Description & Prophetic Reflection */}
            <div className="p-4 rounded-2xl bg-[#FAF6EE] dark:bg-[#0B1325] border border-[#E8DECF] dark:border-[#1E2D4A] space-y-2">
              <p className="text-xs text-[#152A23] dark:text-[#E2E8F0] leading-relaxed">
                {lang === 'ar' ? celebrationMilestone.descAr : celebrationMilestone.descEn}
              </p>
              <p className="text-xs font-amiri font-bold text-[#123F35] dark:text-[#D8BD7B] pt-1 border-t border-[#E8DECF]/60 dark:border-[#1E2D4A]">
                «وَإِنَّ أَحَبَّ الأَعْمَالِ إِلَى اللَّهِ مَا دَامَ عَلَيْهِ صَاحِبُهُ»
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowCelebrationModal(false)}
                className="flex-1 min-h-[44px] py-2.5 px-4 bg-[#123F35] hover:bg-[#195447] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#FAF4EB] font-bold rounded-xl text-xs shadow-xs cursor-pointer transition-all active:scale-95"
              >
                {lang === 'ar' ? 'الحمد لله • متابعة الثبات' : 'Alhamdulillah • Continue'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
