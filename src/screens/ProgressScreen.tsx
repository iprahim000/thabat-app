import React, { useState } from 'react';
import {
  Flame,
  Trophy,
  Calendar,
  Target,
  TrendingUp,
  CheckCircle,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Award,
  Info,
  CalendarDays,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GOALS } from '../data/initialData';

export const ProgressScreen: React.FC = () => {
  const { streaks, completedTasksCount, activityHistory, challenges, profile, t, lang, isRTL, navigateTo } = useApp();

  const [selectedHeatmapDay, setSelectedHeatmapDay] = useState<{
    dateKey: string;
    completed: number;
    active: boolean;
    displayDate: string;
  } | null>(null);

  const currentGoal = GOALS.find((g) => g.id === profile.selectedGoal) || GOALS[0];
  const goalLabel = lang === 'ar' ? currentGoal.nameAr : currentGoal.nameEn;

  const completedChallengesCount = challenges.filter(
    (c) => c.completedDays.length === c.daysTotal
  ).length;

  // Day labels matching user's snippet (Saturday to Friday)
  const dayLabels = lang === 'ar'
    ? ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة']
    : ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

  // Current week's days (Saturday to Friday) derived exclusively from real activityHistory
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0 is Sunday, 6 is Saturday
  // Saturday index in our array: 6->0, 0->1, 1->2, 2->3, 3->4, 4->5, 5->6
  const currentDayIndex = dayOfWeek === 6 ? 0 : dayOfWeek + 1;

  // Real weekly days data derived from activityHistory without invented records
  const weeklyDays = dayLabels.map((label, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (currentDayIndex - idx));
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateKey = `${year}-${month}-${day}`;

    // Handle missing records as no recorded activity (0 completed, inactive)
    const activity = activityHistory.find((a) => a.date === dateKey);
    const completed = activity ? activity.completedTasks : 0;
    const active = activity ? activity.active : false;
    const isDone = Boolean(active || completed > 0);
    const isToday = idx === currentDayIndex;
    const isFuture = idx > currentDayIndex;

    // Bar height based purely on actual activity
    let barHeight = '20%';
    if (isDone) {
      if (completed >= 5) {
        barHeight = '90%';
      } else if (completed >= 3) {
        barHeight = isToday ? '80%' : '70%';
      } else {
        barHeight = isToday ? '65%' : '50%';
      }
    }

    return {
      index: idx,
      label,
      dateKey,
      completed,
      active,
      isDone,
      isToday,
      isFuture,
      barHeight,
    };
  });

  const weeklyCompletion = weeklyDays.map((d) => d.isDone);

  // ---------------------------------------------------------------------------
  // Streak Heat Map Data: 10 Weeks (70 Days) ending with today
  // ---------------------------------------------------------------------------
  const totalHeatmapDays = 70; // 10 weeks
  const heatmapDays = Array.from({ length: totalHeatmapDays }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (totalHeatmapDays - 1 - i));
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateKey = `${year}-${month}-${day}`;

    const activity = activityHistory.find((a) => a.date === dateKey);
    const completed = activity ? activity.completedTasks : 0;
    const active = activity ? activity.active : false;

    // Intensity level: 0 = none, 1 = 1-2, 2 = 3-4, 3 = 5+
    let level = 0;
    if (active || completed > 0) {
      if (completed >= 5) level = 3;
      else if (completed >= 3) level = 2;
      else level = 1;
    }

    const displayDate = d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });

    return {
      dateKey,
      level,
      completed,
      active,
      displayDate,
      isToday: i === totalHeatmapDays - 1,
      dayOfWeek: d.getDay(),
    };
  });

  // Group into 10 columns (weeks of 7 days each)
  const heatmapWeeks: typeof heatmapDays[] = [];
  for (let i = 0; i < totalHeatmapDays; i += 7) {
    heatmapWeeks.push(heatmapDays.slice(i, i + 7));
  }

  const stats = [
    {
      icon: Target,
      label: t('currentGoal'),
      value: goalLabel,
      color: 'text-[#123F35] dark:text-emerald-400',
      bg: 'bg-[#EADBCC] dark:bg-[#15223E]',
      action: () => navigateTo('onboarding'),
    },
    {
      icon: CheckCircle,
      label: t('completedTasksCount'),
      value: String(completedTasksCount),
      color: 'text-[#1D5B4D] dark:text-teal-400',
      bg: 'bg-[#EADBCC] dark:bg-[#15223E]',
      action: () => navigateTo('today'),
    },
    {
      icon: Flame,
      label: t('streakDays'),
      value: `${streaks.currentStreak} ${t('days')}`,
      color: 'text-[#D8BD7B] dark:text-amber-400',
      bg: 'bg-[#FAF6EE] dark:bg-[#15223E]',
    },
    {
      icon: Trophy,
      label: t('bestStreak'),
      value: `${streaks.bestStreak} ${t('days')}`,
      color: 'text-[#B28F42] dark:text-[#D8BD7B]',
      bg: 'bg-[#FAF6EE] dark:bg-[#15223E]',
    },
    {
      icon: Calendar,
      label: t('totalActive'),
      value: `${streaks.totalActiveDays} ${t('days')}`,
      color: 'text-[#123F35] dark:text-indigo-400',
      bg: 'bg-[#EADBCC] dark:bg-[#15223E]',
    },
    {
      icon: Award,
      label: t('completedChallengesCount'),
      value: String(completedChallengesCount),
      color: 'text-rose-600 dark:text-rose-400',
      bg: 'bg-rose-50 dark:bg-rose-950/40',
      action: () => navigateTo('challenges'),
    },
  ];

  return (
    <div className="space-y-6 pb-6" dir={isRTL ? 'rtl' : 'ltr'}>
      
      {/* Hero Streak Banner */}
      <div className="bg-gradient-to-br from-[#123F35] via-[#164E41] to-[#0D3028] text-white rounded-3xl p-6 sm:p-8 shadow-md relative overflow-hidden border border-[#D8BD7B]/30">
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-center sm:text-start space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#1D5B4D]/70 border border-[#D8BD7B]/30 backdrop-blur-md text-[#FAF4EB] font-tajawal">
              <Flame className="w-4 h-4 text-[#D8BD7B]" />
              <span>{t('streakDays')}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-mono text-[#FAF4EB]">
              {streaks.currentStreak} {t('days')}
            </h2>
            <p className="text-sm text-emerald-100/90 max-w-md font-tajawal leading-relaxed">
              {streaks.currentStreak > 0
                ? t('streakMessagePositive')
                : t('streakMessageZero')}
            </p>
          </div>

          <div className="w-24 h-24 rounded-full bg-black/25 backdrop-blur-md border border-[#D8BD7B]/40 flex flex-col items-center justify-center shadow-inner shrink-0">
            <Trophy className="w-8 h-8 text-[#D8BD7B] mb-0.5" />
            <span className="text-xs font-bold text-[#FAF4EB] font-mono">{streaks.bestStreak}d best</span>
          </div>
        </div>
      </div>

      {/* Stats Grid matching user snippet */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              onClick={stat.action}
              className={`spiritual-card rounded-2xl p-4 sm:p-5 shadow-xs transition-all hover:shadow-md ${
                stat.action ? 'cursor-pointer hover:border-[#D8BD7B]' : ''
              }`}
            >
              <div className={`w-10 h-10 rounded-xl ${stat.bg} border border-[#D8BD7B]/20 flex items-center justify-center mb-3 shadow-2xs`}>
                <Icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-[#123F35] dark:text-[#F1F5F9] font-tajawal tracking-tight truncate">
                {stat.value}
              </div>
              <div className="text-xs text-[#5A6D65] dark:text-[#94A3B8] mt-1 font-medium font-tajawal truncate">
                {stat.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* =====================================================================
          STREAK CALENDAR & ACTIVITY HEAT MAP
          Visual calendar grid representing consistency across past 10 weeks
          ===================================================================== */}
      <div className="spiritual-card rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-400 border border-[#D8BD7B]/30 flex items-center justify-center font-bold">
              <CalendarDays className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="font-bold text-[#123F35] dark:text-[#F1F5F9] text-base font-tajawal">
                {lang === 'ar' ? 'تقويم الثبات والخريطة الحرارية' : 'Streak Calendar & Heat Map'}
              </h3>
              <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal">
                {lang === 'ar'
                  ? 'سجل الـ 70 يوماً الماضية لإتمام الطاعات والأوراد'
                  : 'Activity over the past 70 days'}
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold px-3 py-1 bg-[#FAF6EE] dark:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] text-[#123F35] dark:text-emerald-300 rounded-xl font-tajawal">
            {lang === 'ar' ? '10 أسابيع متتالية' : '10 Weeks Track'}
          </span>
        </div>

        {/* The Grid Chart */}
        <div className="pt-2 overflow-x-auto pb-2 scrollbar-none">
          <div className="min-w-[480px]">
            {/* Days Grid Columns */}
            <div className="flex gap-2 justify-between">
              {heatmapWeeks.map((week, weekIdx) => (
                <div key={weekIdx} className="flex flex-col gap-2 flex-1">
                  {week.map((cell) => {
                    // Level styling
                    let bgClass = 'bg-[#FAF6EE] dark:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A]';
                    if (cell.level === 1) {
                      bgClass = 'bg-[#86C2B0] dark:bg-[#065F46] border border-[#86C2B0]/80 shadow-2xs';
                    } else if (cell.level === 2) {
                      bgClass = 'bg-[#2D836E] dark:bg-[#059669] border border-[#2D836E]/80 shadow-2xs';
                    } else if (cell.level === 3) {
                      bgClass = 'bg-[#123F35] dark:bg-[#10B981] border border-[#D8BD7B] shadow-xs';
                    }

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() => setSelectedHeatmapDay(cell)}
                        className={`h-7 w-full rounded-lg transition-transform hover:scale-110 active:scale-95 cursor-pointer relative ${bgClass} ${
                          cell.isToday ? 'ring-2 ring-[#D8BD7B]' : ''
                        }`}
                        title={`${cell.displayDate}: ${cell.completed} مهام`}
                        aria-label={`${cell.displayDate}: ${cell.completed} مهام`}
                      >
                        {cell.level > 0 && (
                          <span className="text-[10px] font-bold text-white/90 font-mono">
                            {cell.completed > 0 ? cell.completed : '✓'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Heat Map Legend & Inspect Details */}
            <div className="flex items-center justify-between pt-4 mt-2 border-t border-[#E8DECF] dark:border-[#1E2D4A] text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <span>{lang === 'ar' ? 'أقل إنجازاً' : 'Less'}</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 rounded-sm bg-[#FAF6EE] dark:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A]" title="0" />
                  <div className="w-3.5 h-3.5 rounded-sm bg-[#86C2B0] dark:bg-[#065F46]" title="1-2" />
                  <div className="w-3.5 h-3.5 rounded-sm bg-[#2D836E] dark:bg-[#059669]" title="3-4" />
                  <div className="w-3.5 h-3.5 rounded-sm bg-[#123F35] dark:bg-[#10B981] border border-[#D8BD7B]" title="5+" />
                </div>
                <span>{lang === 'ar' ? 'أكثر ثباتاً' : 'More'}</span>
              </div>

              {selectedHeatmapDay ? (
                <div className="text-xs font-bold text-[#123F35] dark:text-[#FAF4EB] bg-[#FAF6EE] dark:bg-[#15223E] px-3 py-1 rounded-xl border border-[#D8BD7B]/40">
                  {selectedHeatmapDay.displayDate}: {selectedHeatmapDay.completed} {lang === 'ar' ? 'مهام منجزة' : 'habits completed'}
                </div>
              ) : (
                <div className="text-xs text-[#5A6D65] dark:text-[#94A3B8]">
                  {lang === 'ar' ? 'اضغط على أي يوم لعرض تفاصيل الإنجاز' : 'Tap any day to see details'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Visual Progress Bars */}
      <div className="spiritual-card rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#123F35] dark:text-emerald-400" />
            <h3 className="font-bold text-[#123F35] dark:text-[#F1F5F9] text-base font-tajawal">
              {t('weeklyProgress')}
            </h3>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[#FAF6EE] dark:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] text-[#123F35] dark:text-emerald-300 rounded-lg font-tajawal">
            {lang === 'ar' ? 'هذا الأسبوع' : 'This Week'}
          </span>
        </div>

        <div className="pt-4 pb-2">
          <div className="flex items-end justify-between gap-2 sm:gap-4 h-36 px-2">
            {weeklyDays.map((dayItem) => {
              const isToday = dayItem.isToday;
              const isDone = dayItem.isDone;
              return (
                <div key={dayItem.index} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <div className="w-full max-w-[28px] bg-[#FAF6EE] dark:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] rounded-lg h-28 relative flex items-end overflow-hidden">
                    <div
                      style={{ height: dayItem.barHeight }}
                      className={`w-full rounded-lg transition-all duration-500 ${
                        isDone
                          ? isToday
                            ? 'bg-gradient-to-t from-[#123F35] to-[#2D836E] dark:from-emerald-600 dark:to-teal-400 shadow-xs'
                            : 'bg-[#123F35]/80 dark:bg-emerald-500/80'
                          : 'bg-[#EADBCC]/60 dark:bg-slate-700'
                      }`}
                      title={`${dayItem.label} (${dayItem.dateKey}): ${dayItem.completed} ${lang === 'ar' ? 'مهام منجزة' : 'habits completed'}`}
                    />
                  </div>
                  <span
                    className={`text-xs font-semibold font-tajawal ${
                      isToday
                        ? 'text-[#123F35] dark:text-emerald-400 font-bold'
                        : 'text-[#5A6D65] dark:text-[#94A3B8]'
                    }`}
                  >
                    {dayItem.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Supportive Message Card */}
      <div className="spiritual-card rounded-2xl p-5 flex items-start gap-4">
        <div className="p-2.5 rounded-xl bg-[#FAF6EE] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-400 border border-[#D8BD7B]/30">
          <Sparkles className="w-6 h-6 text-[#D8BD7B]" />
        </div>
        <div className="flex-1">
          <h4 className="font-bold text-[#123F35] dark:text-[#F1F5F9] text-sm mb-1 font-tajawal">
            {lang === 'ar' ? 'وصية إيمانية للاستمرار' : 'Spiritual Wisdom for Consistency'}
          </h4>
          <p className="text-xs sm:text-sm text-[#5A6D65] dark:text-slate-300 leading-relaxed font-amiri">
            {lang === 'ar'
              ? '«يا عبد الله، لا تكن مثل فلان؛ كان يقوم الليل فترك قيام الليل». احرص على القليل الدائم فإنه يثمر البركة والثبات.'
              : '"The most beloved deed to Allah is the most regular and constant, even if it were little." Keep going step by step.'}
          </p>
        </div>
      </div>

    </div>
  );
};
