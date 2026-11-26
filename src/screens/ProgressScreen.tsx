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
      color: 'text-[var(--icon-fg)]',
      bg: 'bg-[var(--icon-tile-bg)]',
      action: () => navigateTo('onboarding'),
    },
    {
      icon: CheckCircle,
      label: t('completedTasksCount'),
      value: String(completedTasksCount),
      color: 'text-[var(--icon-fg)]',
      bg: 'bg-[var(--icon-tile-bg)]',
      action: () => navigateTo('today'),
    },
    {
      icon: Flame,
      label: t('streakDays'),
      value: `${streaks.currentStreak} ${t('days')}`,
      color: 'text-[var(--accent-fg)]',
      bg: 'bg-[var(--accent-soft)]',
    },
    {
      icon: Trophy,
      label: t('bestStreak'),
      value: `${streaks.bestStreak} ${t('days')}`,
      color: 'text-[var(--accent-fg)]',
      bg: 'bg-[var(--accent-soft)]',
    },
    {
      icon: Calendar,
      label: t('totalActive'),
      value: `${streaks.totalActiveDays} ${t('days')}`,
      color: 'text-[var(--icon-fg)]',
      bg: 'bg-[var(--icon-tile-bg)]',
    },
    {
      icon: Award,
      label: t('completedChallengesCount'),
      value: String(completedChallengesCount),
      color: 'text-[var(--danger-soft-text)]',
      bg: 'bg-[var(--danger-soft)]',
      action: () => navigateTo('challenges'),
    },
  ];

  return (
    <div className="space-y-6 pb-6" dir={isRTL ? 'rtl' : 'ltr'}>
      
      {/* Hero Streak Banner */}
      <div
        className="rounded-3xl p-6 sm:p-8 shadow-md relative overflow-hidden border border-[var(--hero-border)]"
        style={{ background: 'var(--hero-bg)', color: 'var(--on-hero)' }}
      >
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-center sm:text-start space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--hero-pill-bg)] border border-[var(--hero-pill-border)] text-[var(--hero-pill-text)] font-tajawal">
              <Flame className="w-4 h-4" />
              <span>{t('streakDays')}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-mono text-[var(--on-hero)]">
              {streaks.currentStreak} {t('days')}
            </h2>
            <p className="text-sm text-[var(--on-hero-muted)] max-w-md font-tajawal leading-relaxed">
              {streaks.currentStreak > 0
                ? t('streakMessagePositive')
                : t('streakMessageZero')}
            </p>
          </div>

          <div className="w-24 h-24 rounded-full bg-[var(--hero-pill-bg)] border border-[var(--hero-pill-border)] flex flex-col items-center justify-center shadow-inner shrink-0 text-[var(--hero-pill-text)]">
            <Trophy className="w-8 h-8 mb-0.5" />
            <span className="text-xs font-bold font-mono">{streaks.bestStreak}d best</span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              onClick={stat.action}
              className={`bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-xs transition-all hover:shadow-md ${
                stat.action ? 'cursor-pointer hover:border-[var(--border-strong)]' : ''
              }`}
            >
              <div className={`w-10 h-10 rounded-xl ${stat.bg} border border-[var(--border-subtle)] flex items-center justify-center mb-3 shadow-2xs`}>
                <Icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-[var(--text)] font-tajawal tracking-tight truncate">
                {stat.value}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-1 font-medium font-tajawal truncate">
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
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border-subtle)] flex items-center justify-center font-bold">
              <CalendarDays className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="font-bold text-[var(--text)] text-base font-tajawal">
                {lang === 'ar' ? 'تقويم الثبات والخريطة الحرارية' : 'Streak Calendar & Heat Map'}
              </h3>
              <p className="text-xs text-[var(--text-muted)] font-tajawal">
                {lang === 'ar'
                  ? 'سجل الـ 70 يوماً الماضية لإتمام الطاعات والأوراد'
                  : 'Activity over the past 70 days'}
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold px-3 py-1 bg-[var(--accent-soft)] border border-[var(--border-subtle)] text-[var(--accent-soft-text)] rounded-xl font-tajawal">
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
                    const heatBg =
                      cell.level === 3
                        ? 'var(--heat-3)'
                        : cell.level === 2
                          ? 'var(--heat-2)'
                          : cell.level === 1
                            ? 'var(--heat-1)'
                            : 'var(--heat-0)';

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() => setSelectedHeatmapDay(cell)}
                        style={{ backgroundColor: heatBg, borderColor: cell.level === 3 ? 'var(--border-strong)' : 'var(--heat-border)' }}
                        className={`h-7 w-full rounded-lg border transition-transform hover:scale-110 active:scale-95 cursor-pointer relative ${
                          cell.level > 0 ? 'shadow-2xs' : ''
                        } ${cell.isToday ? 'ring-2 ring-[var(--focus-ring)]' : ''}`}
                        title={`${cell.displayDate}: ${cell.completed} مهام`}
                        aria-label={`${cell.displayDate}: ${cell.completed} مهام`}
                      >
                        {cell.level > 0 && (
                          <span className="text-[10px] font-bold text-white/95 font-mono">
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
            <div className="flex items-center justify-between pt-4 mt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)] font-tajawal flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <span>{lang === 'ar' ? 'أقل إنجازاً' : 'Less'}</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 rounded-sm border" style={{ backgroundColor: 'var(--heat-0)', borderColor: 'var(--heat-border)' }} title="0" />
                  <div className="w-3.5 h-3.5 rounded-sm border" style={{ backgroundColor: 'var(--heat-1)', borderColor: 'var(--heat-border)' }} title="1-2" />
                  <div className="w-3.5 h-3.5 rounded-sm border" style={{ backgroundColor: 'var(--heat-2)', borderColor: 'var(--heat-border)' }} title="3-4" />
                  <div className="w-3.5 h-3.5 rounded-sm border" style={{ backgroundColor: 'var(--heat-3)', borderColor: 'var(--border-strong)' }} title="5+" />
                </div>
                <span>{lang === 'ar' ? 'أكثر ثباتاً' : 'More'}</span>
              </div>

              {selectedHeatmapDay ? (
                <div className="text-xs font-bold text-[var(--accent-soft-text)] bg-[var(--accent-soft)] px-3 py-1 rounded-xl border border-[var(--border)]">
                  {selectedHeatmapDay.displayDate}: {selectedHeatmapDay.completed} {lang === 'ar' ? 'مهام منجزة' : 'habits completed'}
                </div>
              ) : (
                <div className="text-xs text-[var(--text-muted)]">
                  {lang === 'ar' ? 'اضغط على أي يوم لعرض تفاصيل الإنجاز' : 'Tap any day to see details'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Visual Progress Bars */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[var(--icon-fg)]" />
            <h3 className="font-bold text-[var(--text)] text-base font-tajawal">
              {t('weeklyProgress')}
            </h3>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-[var(--accent-soft)] border border-[var(--border-subtle)] text-[var(--accent-soft-text)] rounded-lg font-tajawal">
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
                  <div className="w-full max-w-[28px] bg-[var(--surface-2)] border border-[var(--border-subtle)] rounded-lg h-28 relative flex items-end overflow-hidden">
                    <div
                      style={{ height: dayItem.barHeight }}
                      className={`w-full rounded-lg transition-all duration-500 ${
                        isDone
                          ? isToday
                            ? 'bg-[var(--primary)] shadow-xs'
                            : 'bg-[var(--primary)]/80'
                          : 'bg-[var(--border-subtle)]'
                      }`}
                      title={`${dayItem.label} (${dayItem.dateKey}): ${dayItem.completed} ${lang === 'ar' ? 'مهام منجزة' : 'habits completed'}`}
                    />
                  </div>
                  <span
                    className={`text-xs font-semibold font-tajawal ${
                      isToday
                        ? 'text-[var(--accent-fg)] font-bold'
                        : 'text-[var(--text-muted)]'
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
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 flex items-start gap-4">
        <div className="p-2.5 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border-subtle)]">
          <Sparkles className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h4 className="font-bold text-[var(--text)] text-sm mb-1 font-tajawal">
            {lang === 'ar' ? 'وصية إيمانية للاستمرار' : 'Spiritual Wisdom for Consistency'}
          </h4>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed font-amiri">
            {lang === 'ar'
              ? '«يا عبد الله، لا تكن مثل فلان؛ كان يقوم الليل فترك قيام الليل». احرص على القليل الدائم فإنه يثمر البركة والثبات.'
              : '"The most beloved deed to Allah is the most regular and constant, even if it were little." Keep going step by step.'}
          </p>
        </div>
      </div>

    </div>
  );
};

export default ProgressScreen;
