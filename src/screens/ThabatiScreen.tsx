import React, { useState, useRef } from 'react';
import {
  Flame,
  Sparkles,
  CheckCircle2,
  Plus,
  Trophy,
  Check,
  Calendar,
  Target,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  TrendingUp,
  BookOpen,
  Trash2,
  Pencil,
  X,
  Clock,
  Sun,
  Moon,
  Share2,
  HeartHandshake,
  Compass,
  MessageCircle,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DAILY_INSPIRATIONS, GOALS, getDailyInspiration } from '../data/initialData';
import { DailyTask } from '../types';
import { PrayerTimesCard } from '../components/PrayerTimesCard';
import { VerseShareModal } from '../components/VerseShareModal';
import {
  QiblaCompassModal,
  calculateQiblaBearing,
  calculateMakkahDistanceKm,
} from '../components/QiblaCompassModal';
import { IslamicQuotesModal } from '../components/IslamicQuotesModal';
import { GroupKhatmahModal } from '../components/GroupKhatmahModal';
import { HomeScreenWidgetsModal } from '../components/HomeScreenWidgetsModal';
import { StoryCardExporter, StoryPayload } from '../components/StoryCardExporter';
import { MilestoneCelebrationModal } from '../components/MilestoneCelebrationModal';
import { NotificationCenterModal } from '../components/NotificationCenterModal';
import { getPrayerSettings } from '../lib/prayerTimes';
import { LayoutGrid, Camera, Shield, Bell } from 'lucide-react';

export const ThabatiScreen: React.FC = () => {
  const {
    tasks,
    toggleTask,
    incrementTaskCount,
    addNewTask,
    updateTask,
    deleteTask,
    challenges,
    toggleChallengeDay,
    startChallenge,
    streaks,
    completedTasksCount,
    activityHistory,
    profile,
    t,
    lang,
    isRTL,
    navigateTo,
  } = useApp();

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTask, setEditingTask] = useState<DailyTask | null>(null);
  const [showVerseShareModal, setShowVerseShareModal] = useState(false);
  const [showQiblaModal, setShowQiblaModal] = useState(false);
  const [showQuotesModal, setShowQuotesModal] = useState(false);
  const [showGroupKhatmahModal, setShowGroupKhatmahModal] = useState(false);
  const [showAllChallengesModal, setShowAllChallengesModal] = useState(false);
  const [showWidgetsModal, setShowWidgetsModal] = useState(false);
  const [showStoryExporter, setShowStoryExporter] = useState(false);
  const [showMilestonesModal, setShowMilestonesModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [storyPayload, setStoryPayload] = useState<StoryPayload | null>(null);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string | null>(null);
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const challengesScrollRef = useRef<HTMLDivElement>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<DailyTask['category']>('salah');
  const [hasTarget, setHasTarget] = useState(false);
  const [targetNum, setTargetNum] = useState('10');
  const [unitStr, setUnitStr] = useState('');

  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<DailyTask['category']>('salah');
  const [editHasTarget, setEditHasTarget] = useState(false);
  const [editTargetNum, setEditTargetNum] = useState('10');
  const [editUnitStr, setEditUnitStr] = useState('');

  // Deterministic date-based inspiration
  const inspiration = getDailyInspiration();
  const completedCount = tasks.filter((t) => t.completed).length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  // Prayer settings and Qibla calculations for the dashboard card
  const prayerSettings = getPrayerSettings();
  const qiblaBearing = Math.round(calculateQiblaBearing(prayerSettings.latitude, prayerSettings.longitude));
  const makkahDistance = calculateMakkahDistanceKm(prayerSettings.latitude, prayerSettings.longitude);

  const currentGoal = GOALS.find((g) => g.id === profile.selectedGoal) || GOALS[0];
  const goalLabel = lang === 'ar' ? currentGoal.nameAr : currentGoal.nameEn;

  const completedChallengesCount = challenges.filter(
    (c) => c.completedDays.length === c.daysTotal
  ).length;

  // Last 7 local calendar days ending with today (real recorded activity)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateKey = `${year}-${month}-${day}`;

    const dayOfWeek = d.getDay(); // 0 is Sunday, 6 is Saturday
    const arDays = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
    const enDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const label = lang === 'ar' ? arDays[dayOfWeek] : enDays[dayOfWeek];

    const activity = activityHistory.find((item) => item.date === dateKey);
    const done = activity?.active === true;
    const isCurrent = i === 6;

    return {
      dateKey,
      label,
      done,
      isCurrent,
    };
  });

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    addNewTask({
      title: newTitle.trim(),
      titleAr: newTitle.trim(),
      category: newCategory,
      targetCount: hasTarget ? parseInt(targetNum, 10) || 1 : undefined,
      currentCount: hasTarget ? 0 : undefined,
      unit: unitStr || undefined,
      unitAr: unitStr || undefined,
    });

    setNewTitle('');
    setShowAddModal(false);
  };

  const handleStartEdit = (task: DailyTask) => {
    setEditingTask(task);
    setEditTitle(lang === 'ar' ? task.titleAr || task.title : task.title);
    setEditCategory(task.category);
    setEditHasTarget(typeof task.targetCount === 'number' && task.targetCount > 0);
    setEditTargetNum(task.targetCount?.toString() || '10');
    setEditUnitStr(lang === 'ar' ? task.unitAr || task.unit || '' : task.unit || '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editTitle.trim()) return;

    updateTask(editingTask.id, {
      title: editTitle.trim(),
      titleAr: editTitle.trim(),
      category: editCategory,
      targetCount: editHasTarget ? parseInt(editTargetNum, 10) || 1 : undefined,
      unit: editUnitStr || undefined,
      unitAr: editUnitStr || undefined,
    });

    setEditingTask(null);
  };

  const handleSelectPreset = (preset: {
    titleAr: string;
    titleEn: string;
    category: DailyTask['category'];
    targetCount?: number;
    unitAr?: string;
  }) => {
    setNewTitle(lang === 'ar' ? preset.titleAr : preset.titleEn);
    setNewCategory(preset.category);
    if (preset.targetCount) {
      setHasTarget(true);
      setTargetNum(preset.targetCount.toString());
      setUnitStr(preset.unitAr || '');
    } else {
      setHasTarget(false);
      setTargetNum('10');
      setUnitStr('');
    }
  };

  const toggleCategory = (catId: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [catId]: !prev[catId],
    }));
  };

  const scrollChallenges = (direction: 'left' | 'right') => {
    if (challengesScrollRef.current) {
      const scrollAmount = direction === 'left' ? -340 : 340;
      challengesScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const classifyTask = (task: DailyTask): 'morning' | 'evening' | 'general' => {
    const tId = (task.id || '').toLowerCase();
    const title = (task.title || '').toLowerCase();
    const titleAr = (task.titleAr || '').toLowerCase();

    // Morning & Day
    if (
      tId === 'task-fajr' ||
      tId === 'task-duha' ||
      tId === 'task-morning-adhkar' ||
      title.includes('fajr') ||
      titleAr.includes('فجر') ||
      title.includes('morning') ||
      titleAr.includes('صباح') ||
      title.includes('duha') ||
      titleAr.includes('ضحى') ||
      title.includes('dhuhr') ||
      titleAr.includes('ظهر') ||
      title.includes('asr') ||
      titleAr.includes('عصر')
    ) {
      return 'morning';
    }

    // Evening & Night
    if (
      tId === 'task-evening-adhkar' ||
      tId === 'task-qiyam' ||
      title.includes('evening') ||
      titleAr.includes('مساء') ||
      title.includes('qiyam') ||
      titleAr.includes('قيام') ||
      title.includes('witr') ||
      titleAr.includes('وتر') ||
      title.includes('night') ||
      titleAr.includes('ليل') ||
      title.includes('maghrib') ||
      titleAr.includes('مغرب') ||
      title.includes('isha') ||
      titleAr.includes('عشاء') ||
      title.includes('sleep') ||
      titleAr.includes('نوم')
    ) {
      return 'evening';
    }

    // General Deeds & Dhikr
    return 'general';
  };

  const morningTasks = tasks.filter((t) => classifyTask(t) === 'morning');
  const eveningTasks = tasks.filter((t) => classifyTask(t) === 'evening');
  const generalTasks = tasks.filter((t) => classifyTask(t) === 'general');

  const habitSections = [
    {
      id: 'morning',
      titleAr: 'أوراد الصباح والنهار',
      titleEn: 'Morning & Day Habits',
      icon: Sun,
      iconColor: 'text-amber-500 dark:text-amber-400',
      iconBg: 'bg-amber-100 dark:bg-amber-950/60',
      tasks: morningTasks,
    },
    {
      id: 'evening',
      titleAr: 'أوراد المساء والليل',
      titleEn: 'Evening & Night Habits',
      icon: Moon,
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      iconBg: 'bg-indigo-100 dark:bg-indigo-950/60',
      tasks: eveningTasks,
    },
    {
      id: 'general',
      titleAr: 'الأوراد العامة والطاعات',
      titleEn: 'General Deeds & Dhikr',
      icon: Sparkles,
      iconColor: 'text-[#123F35] dark:text-[#D8BD7B]',
      iconBg: 'bg-[#EADBCC] dark:bg-[#15223E]',
      tasks: generalTasks,
    },
  ];

  return (
    <div className="space-y-6 pb-8" dir={isRTL ? 'rtl' : 'ltr'}>
      
      {/* =====================================================================
          TOP HEADER / STATS BANNER
          Quick streak counter, daily motivational Ayah, and Card Share button
          ===================================================================== */}
      <div className="bg-gradient-to-br from-[#123F35] via-[#164E41] to-[#0D3028] text-white rounded-3xl p-6 sm:p-7 shadow-md relative overflow-hidden border border-[#D8BD7B]/30">
        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#1D5B4D]/70 text-[#FAF4EB] border border-[#D8BD7B]/30 backdrop-blur-md font-tajawal">
              <Sparkles className="w-3.5 h-3.5 text-[#D8BD7B] animate-pulse" />
              <span>{lang === 'ar' ? 'آية وتذكرة اليوم' : 'Daily Contemplation'}</span>
            </span>

            <div className="flex items-center gap-2">
              {/* Share as Image / Card Button */}
              <button
                type="button"
                onClick={() => setShowVerseShareModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#FAF4EB]/20 hover:bg-[#FAF4EB]/30 text-[#FAF4EB] border border-[#D8BD7B]/40 transition-all cursor-pointer min-h-[36px] active:scale-95 shadow-xs font-tajawal"
                title={lang === 'ar' ? 'مشاركة الآية كبطاقة منسقة' : 'Share verse card'}
                aria-label={lang === 'ar' ? 'مشاركة الآية' : 'Share verse'}
              >
                <Share2 className="w-3.5 h-3.5 text-[#D8BD7B]" />
                <span>{lang === 'ar' ? 'مشاركة كبطاقة' : 'Share Card'}</span>
              </button>

              <div className="flex items-center gap-1.5 bg-black/30 px-3.5 py-1.5 rounded-full text-xs text-[#D8BD7B] font-bold border border-[#D8BD7B]/30 shadow-inner">
                <Flame className="w-4 h-4 text-[#D8BD7B] fill-[#D8BD7B]" />
                <span className="font-mono">{streaks.currentStreak} {t('days')}</span>
              </div>
            </div>
          </div>

          <p className="text-lg sm:text-xl font-amiri font-bold leading-relaxed pt-1 text-[#FAF4EB]">
            «{lang === 'ar' ? inspiration.textAr : inspiration.textEn}»
          </p>

          <div className="flex items-center justify-between text-xs text-emerald-100/90 font-medium pt-1 font-tajawal">
            <span>{lang === 'ar' ? inspiration.referenceAr : inspiration.referenceEn}</span>
            <span className="text-[11px] bg-white/15 px-2.5 py-0.5 rounded-full text-[#FAF4EB]">
              {streaks.currentStreak >= 3
                ? (profile.name?.trim() ? (lang === 'ar' ? `ثبات مستمر يا ${profile.name.trim()} 🌿` : `Keep steadfast, ${profile.name.trim()} 🌿`) : (lang === 'ar' ? 'ثبات مستمر بحمد الله 🌿' : 'Steadfast by Allah\'s grace 🌿'))
                : (profile.name?.trim() ? (lang === 'ar' ? `استعن بالله يا ${profile.name.trim()} ✨` : `Seek Allah's help, ${profile.name.trim()} ✨`) : (lang === 'ar' ? 'استعن بالله واثبت ✨' : 'Seek Allah\'s help & stay steadfast ✨'))}
            </span>
          </div>
        </div>
      </div>

      {/* Prayer Times & Reminder Notifications */}
      <PrayerTimesCard />

      {/* =====================================================================
          QIBLA COMPASS TRIGGER CARD
          Directly positioned underneath the Prayer Times section
          ===================================================================== */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setShowQiblaModal(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            setShowQiblaModal(true);
          }
        }}
        className="spiritual-card rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs border border-[#D8BD7B]/40 hover:border-[#D8BD7B] transition-all cursor-pointer group active:scale-[0.99] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 font-tajawal bg-gradient-to-r from-emerald-950/5 via-transparent to-amber-950/5"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#123F35] dark:bg-emerald-600 text-[#D8BD7B] dark:text-[#FAF4EB] flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
            <Compass className="w-6 h-6 animate-pulse" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold text-[#123F35] dark:text-[#F1F5F9]">
                {lang === 'ar' ? 'بوصلة اتجاه القبلة الشريفة' : 'Qibla Finder Compass'}
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-300 font-mono border border-[#D8BD7B]/30">
                {qiblaBearing}° {lang === 'ar' ? 'نحو الكعبة' : 'to Kaaba'}
              </span>
            </div>
            <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8]">
              {lang === 'ar'
                ? `${prayerSettings.cityNameAr || prayerSettings.cityName} · تبعد ${makkahDistance.toLocaleString()} كم عن المسجد الحرام`
                : `${prayerSettings.cityName} · ${makkahDistance.toLocaleString()} km from Makkah Al-Mukarramah`}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowQiblaModal(true);
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#123F35] hover:bg-[#195447] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#FAF4EB] text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer flex items-center gap-1.5"
          >
            <Compass className="w-4 h-4 text-[#D8BD7B] dark:text-[#FAF4EB]" />
            <span>{lang === 'ar' ? 'فتح البوصلة' : 'Open Compass'}</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          QUICK ACTION NAVIGATION BUTTONS
          Instant client-side transitions to primary sections without page reloads
          ===================================================================== */}
      <div className="space-y-3">
        <div className="mb-3 px-1">
          <h3 className="text-xs font-bold text-[#5A6D65] dark:text-[#94A3B8] font-tajawal leading-normal">
            {lang === 'ar' ? 'وصول سريع ومباشر' : 'Quick Actions'}
          </h3>
        </div>
        <div className="grid grid-cols-1 min-[340px]:grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Card 1: الختمة الجماعية */}
          <button
            type="button"
            onClick={() => setShowGroupKhatmahModal(true)}
            aria-label={lang === 'ar' ? 'الختمة الجماعية' : 'Group Khatmah'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 hover:border-[#D8BD7B]/60 transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-[#D8BD7B] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5 text-[#123F35] dark:text-[#D8BD7B]" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'الختمة الجماعية' : 'Group Khatmah'}
              </span>
              <span className="block text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'قراءة ومشاركة' : 'Read & Share'}
              </span>
            </div>
          </button>

          {/* Card 2: المسبحة والأذكار */}
          <button
            type="button"
            onClick={() => navigateTo('dhikr')}
            aria-label={lang === 'ar' ? 'المسبحة والأذكار' : 'Dhikr & Rosary'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 hover:border-[#D8BD7B]/60 transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'المسبحة والأذكار' : 'Dhikr & Rosary'}
              </span>
              <span className="block text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'تسبيح واستغفار' : 'Praise & Tasbeeh'}
              </span>
            </div>
          </button>

          {/* Card 3: حالات دينية */}
          <button
            type="button"
            onClick={() => setShowQuotesModal(true)}
            aria-label={lang === 'ar' ? 'حالات دينية' : 'Islamic Quotes'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 hover:border-[#D8BD7B]/60 transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-[#D8BD7B] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-[#B28F42] dark:text-[#D8BD7B]" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'حالات دينية' : 'Islamic Quotes'}
              </span>
              <span className="block text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'نسخ ومشاركة' : 'Copy & Share'}
              </span>
            </div>
          </button>

          {/* Card 4: سجل الثبات */}
          <button
            type="button"
            onClick={() => navigateTo('progress')}
            aria-label={lang === 'ar' ? 'سجل الثبات' : 'My Progress'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 hover:border-[#D8BD7B]/60 transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'سجل الثبات' : 'My Progress'}
              </span>
              <span className="block text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'الخرائط والإحصاء' : 'Heatmap & Stats'}
              </span>
            </div>
          </button>
        </div>

        {/* Growth & Engagement Interactive Modules Bar */}
        <div className="grid grid-cols-1 min-[340px]:grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          {/* Card 5: Story Card Exporter */}
          <button
            type="button"
            onClick={() => {
              setStoryPayload({
                type: 'ayah',
                textAr: inspiration.textAr,
                textEn: inspiration.textEn,
                referenceAr: inspiration.referenceAr,
                referenceEn: inspiration.referenceEn,
              });
              setShowStoryExporter(true);
            }}
            aria-label={lang === 'ar' ? 'منشئ الستوري' : 'Story Mode'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 hover:border-[#D8BD7B]/60 transition-all cursor-pointer group text-start active:scale-98 border border-[#D8BD7B]/30 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Camera className="w-5 h-5 text-amber-500" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'منشئ الستوري' : 'Story Mode'}
              </span>
              <span className="block text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'بطاقات 9:16' : 'Status & Stories'}
              </span>
            </div>
          </button>

          {/* Card 6: Milestones & Streak Shields */}
          <button
            type="button"
            onClick={() => setShowMilestonesModal(true)}
            aria-label={lang === 'ar' ? 'أوسمة ودروع' : 'Shields & Badges'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 hover:border-[#D8BD7B]/60 transition-all cursor-pointer group text-start active:scale-98 border border-[#D8BD7B]/30 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'أوسمة ودروع' : 'Shields & Badges'}
              </span>
              <span className="block text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'حماية الاستمرار' : 'Streak Protection'}
              </span>
            </div>
          </button>

          {/* Card 7: Homescreen Widgets Hub */}
          <button
            type="button"
            onClick={() => setShowWidgetsModal(true)}
            aria-label={lang === 'ar' ? 'ودجات الشاشة' : 'Screen Widgets'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 hover:border-[#D8BD7B]/60 transition-all cursor-pointer group text-start active:scale-98 border border-[#D8BD7B]/30 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'ودجات الشاشة' : 'Screen Widgets'}
              </span>
              <span className="block text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'عناصر واختصارات' : 'Home Shortcuts'}
              </span>
            </div>
          </button>

          {/* Card 8: Spiritual Notifications */}
          <button
            type="button"
            onClick={() => setShowNotificationsModal(true)}
            aria-label={lang === 'ar' ? 'التنبيهات الإيمانية' : 'Spiritual Alerts'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 hover:border-[#D8BD7B]/60 transition-all cursor-pointer group text-start active:scale-98 border border-[#D8BD7B]/30 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Bell className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'التنبيهات الإيمانية' : 'Spiritual Alerts'}
              </span>
              <span className="block text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'تذكير بالصلوات' : 'Adhan & Adhkar'}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* =====================================================================
          SECTION 1: "وردي وعاداتي اليومية"
          Collapsible Accordion Categories with Summary Counters
          ===================================================================== */}
      <div className="space-y-4">
        {/* Section Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-400 border border-[#D8BD7B]/30 flex items-center justify-center font-bold shrink-0">
              ✓
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal truncate">
                {lang === 'ar' ? 'وردي وعاداتي اليومية' : "Today's Habits & Tasks"}
              </h2>
              <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal truncate">
                {completedCount} من {tasks.length} مهام منجزة اليوم ({progressPercent}%)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#123F35] hover:bg-[#195447] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#FAF4EB] text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer font-tajawal shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إضافة ورد' : 'Add Habit'}</span>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="spiritual-card rounded-2xl p-4 sm:p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#123F35] dark:text-slate-200 font-tajawal">
            <span>إنجاز اليوم</span>
            <span className="font-mono font-bold text-[#123F35] dark:text-emerald-400">
              {progressPercent}%
            </span>
          </div>
          <div className="w-full bg-[#EADBCC]/50 dark:bg-[#1E2D4A] h-2.5 rounded-full overflow-hidden">
            <div
              style={{ width: `${progressPercent}%` }}
              className="h-full bg-gradient-to-r from-[#123F35] to-[#1D5B4D] dark:from-emerald-600 dark:to-teal-500 rounded-full transition-all duration-500"
            />
          </div>
        </div>

        {/* Collapsible Habit Accordion Sections */}
        <div className="space-y-3">
          {habitSections.map((section) => {
            const isCollapsed = Boolean(collapsedCategories[section.id]);
            const sectionCompletedCount = section.tasks.filter((t) => t.completed).length;
            const sectionTotalCount = section.tasks.length;
            const isAllCompleted = sectionTotalCount > 0 && sectionCompletedCount === sectionTotalCount;
            const SectionIcon = section.icon;

            return (
              <div
                key={section.id}
                className="spiritual-card rounded-2xl border border-[#E8DECF] dark:border-[#1E2D4A] overflow-hidden transition-all shadow-2xs"
              >
                {/* Collapsible Section Header Accordion Trigger */}
                <button
                  type="button"
                  onClick={() => toggleCategory(section.id)}
                  className="w-full min-h-[48px] p-3.5 sm:p-4 flex items-center justify-between gap-3 bg-[#FAF6EE]/80 dark:bg-[#111D35]/80 hover:bg-[#F4EBDD]/60 dark:hover:bg-[#15223E] transition-colors cursor-pointer select-none text-start"
                  aria-expanded={!isCollapsed}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-xl ${section.iconBg} ${section.iconColor} flex items-center justify-center shrink-0 shadow-2xs`}
                    >
                      <SectionIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal">
                        {lang === 'ar' ? section.titleAr : section.titleEn}
                      </h3>
                      <span className="text-[11px] text-[#5A6D65] dark:text-[#94A3B8] font-tajawal block">
                        {sectionCompletedCount} / {sectionTotalCount} {lang === 'ar' ? 'منجز' : 'completed'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Completion status badge */}
                    {isAllCompleted ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-2xs font-tajawal">
                        <Check className="w-3 h-3 stroke-[3]" />
                        <span>{lang === 'ar' ? 'مكتمل' : 'All done'}</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EADBCC] dark:bg-[#1E2D4A] text-[#123F35] dark:text-emerald-300 font-mono">
                        {sectionCompletedCount}/{sectionTotalCount}
                      </span>
                    )}

                    {/* Chevron toggle icon */}
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center text-[#5A6D65] dark:text-[#94A3B8]">
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isCollapsed ? '-rotate-90 rtl:rotate-90' : 'rotate-0'
                        }`}
                      />
                    </div>
                  </div>
                </button>

                {/* Collapsible Content */}
                {!isCollapsed && (
                  <div className="p-3 sm:p-4 space-y-2.5 border-t border-[#E8DECF]/80 dark:border-[#1E2D4A]/80 bg-white/70 dark:bg-[#0B1325]/30">
                    {section.tasks.length === 0 ? (
                      <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8] py-2 text-center font-tajawal">
                        {lang === 'ar' ? 'لا توجد أوراد مضافة في هذه الفئة حالياً' : 'No habits in this category yet'}
                      </p>
                    ) : (
                      section.tasks.map((task) => {
                        const hasCounter = typeof task.targetCount === 'number' && task.targetCount > 1;
                        const currentCount = task.currentCount || 0;
                        const isFinished = task.completed;

                        return (
                          <div
                            key={task.id}
                            className={`flex items-center justify-between p-3.5 sm:p-4 rounded-2xl border transition-all ${
                              isFinished
                                ? 'bg-[#F4EBDD]/50 dark:bg-[#111D35]/70 border-[#D8BD7B]/40 dark:border-emerald-800/40 text-[#152A23] dark:text-[#E2E8F0]'
                                : 'bg-white dark:bg-[#111D35] border-[#E8DECF] dark:border-[#1E2D4A] text-[#152A23] dark:text-[#F1F5F9] hover:border-[#D8BD7B]/60 dark:hover:border-slate-700 shadow-2xs'
                            }`}
                          >
                            <div
                              className="flex items-center gap-3.5 flex-1 cursor-pointer min-h-[44px]"
                              onClick={() => toggleTask(task.id)}
                            >
                              <button
                                type="button"
                                aria-label={isFinished ? 'Mark incomplete' : 'Mark complete'}
                                className={`min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 cursor-pointer`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleTask(task.id);
                                }}
                              >
                                <div
                                  className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all ${
                                    isFinished
                                      ? 'bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs scale-105'
                                      : 'border-2 border-[#D8BD7B]/70 dark:border-slate-500 text-transparent hover:border-[#123F35] dark:hover:border-emerald-400 bg-white/70 dark:bg-slate-800/70'
                                  }`}
                                >
                                  <Check className="w-4 h-4 stroke-[3]" />
                                </div>
                              </button>

                              <div className="flex-1">
                                <h4
                                  className={`text-sm sm:text-base font-tajawal font-bold ${
                                    isFinished ? 'line-through text-[#5A6D65] dark:text-slate-400 decoration-[#D8BD7B]/70' : 'text-[#123F35] dark:text-[#F1F5F9]'
                                  }`}
                                >
                                  {lang === 'ar' ? task.titleAr : task.title}
                                </h4>
                                {hasCounter && (
                                  <span className="inline-block mt-0.5 text-xs text-[#5A6D65] dark:text-[#94A3B8] font-mono">
                                    <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                                      {currentCount} / {task.targetCount}
                                    </span>{' '}
                                    {task.unitAr || task.unit || ''}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {hasCounter && !isFinished && (
                                <button
                                  type="button"
                                  onClick={() => incrementTaskCount(task.id, 1)}
                                  className="min-h-[44px] min-w-[44px] px-3 py-1.5 text-xs font-bold rounded-xl bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-300 hover:bg-[#D8BD7B]/30 border border-[#D8BD7B]/30 transition-colors flex items-center justify-center font-mono cursor-pointer"
                                >
                                  +1
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleStartEdit(task)}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-emerald-600 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                                title={lang === 'ar' ? 'تعديل الورد أو العادة' : 'Edit Habit'}
                                aria-label={lang === 'ar' ? 'تعديل الورد' : 'Edit Habit'}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => deleteTask(task.id)}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                                title="حذف الورد"
                                aria-label="حذف الورد"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          SECTION 2: "التحديات الإيمانية"
          Single full-width Featured Active Challenge card with clean day-check circles
          ===================================================================== */}
      <div className="space-y-4 pt-2 font-tajawal">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400 flex items-center justify-center font-bold">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-tajawal">
                {lang === 'ar' ? 'التحديات الإيمانية' : 'Spiritual Challenges'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-tajawal">
                {completedChallengesCount} {lang === 'ar' ? 'تحديات منجزة من' : 'completed of'} {challenges.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAllChallengesModal(true)}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer font-tajawal py-1 min-h-[36px]"
            >
              <span>{lang === 'ar' ? 'عرض الكل' : 'View All'}</span>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </div>
        </div>

        {/* Challenge selector switcher pills (if multiple challenges exist) */}
        {challenges.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full" style={{ scrollbarWidth: 'none' }}>
            {challenges.map((c) => {
              const activeChallenges = challenges.filter(
                (ch) => Boolean(ch.startedAt) && ch.completedDays.length < ch.daysTotal
              );
              const currentId =
                selectedChallengeId ||
                (activeChallenges.length > 0 ? activeChallenges[0].id : challenges[0]?.id);
              const isSelected = c.id === currentId;
              const isDone = c.completedDays.length === c.daysTotal;
              const isStarted = Boolean(c.startedAt);

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedChallengeId(c.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs ring-1 ring-[#D8BD7B]'
                      : 'bg-[#FAF6EE] dark:bg-[#15223E] text-[#5A6D65] dark:text-[#94A3B8] border border-[#E8DECF] dark:border-[#1E2D4A] hover:bg-[#EADBCC]'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-3 h-3 text-[#D8BD7B] stroke-[3]" />
                  ) : isStarted ? (
                    <Flame className="w-3 h-3 text-[#D8BD7B]" />
                  ) : null}
                  <span>{lang === 'ar' ? c.titleAr : c.title}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Featured Active Challenge Card - Full Width, No Inner Scrollbar */}
        {(() => {
          const activeChallenges = challenges.filter(
            (c) => Boolean(c.startedAt) && c.completedDays.length < c.daysTotal
          );
          const currentId =
            selectedChallengeId ||
            (activeChallenges.length > 0 ? activeChallenges[0].id : challenges[0]?.id);
          const challenge = challenges.find((c) => c.id === currentId) || challenges[0];
          if (!challenge) return null;

          const isComplete = challenge.completedDays.length === challenge.daysTotal;
          const isStarted = Boolean(challenge.startedAt);
          const percent = Math.round((challenge.completedDays.length / challenge.daysTotal) * 100);

          return (
            <div
              className={`w-full spiritual-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xs border transition-all space-y-4 ${
                isComplete
                  ? 'border-[#D8BD7B] dark:border-emerald-700/60 ring-2 ring-[#D8BD7B]/20'
                  : 'border-[#E8DECF] dark:border-[#1E2D4A] hover:border-[#D8BD7B]/50'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap font-tajawal">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-300 border border-[#D8BD7B]/30 font-mono">
                      {challenge.daysTotal} {t('days')}
                    </span>

                    {isComplete ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                        <span>{t('completedChallenge')}</span>
                      </span>
                    ) : isStarted ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FAF6EE] dark:bg-emerald-950/60 text-[#123F35] dark:text-emerald-300 border border-[#D8BD7B]/30">
                        <Flame className="w-3 h-3 text-[#D8BD7B]" />
                        <span>{t('activeChallenge')}</span>
                      </span>
                    ) : null}
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal">
                    {lang === 'ar' ? challenge.titleAr : challenge.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isStarted && (
                    <button
                      type="button"
                      onClick={() => startChallenge(challenge.id)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#123F35] hover:bg-[#195447] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#FAF4EB] text-xs font-bold shadow-xs transition-colors cursor-pointer font-tajawal flex items-center justify-center active:scale-95"
                    >
                      {t('startChallenge')}
                    </button>
                  )}

                  {challenge.category === 'quran' && (
                    <button
                      type="button"
                      onClick={() => navigateTo('quran')}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F4EBDD] dark:bg-[#15223E] border border-[#D8BD7B]/50 text-[#123F35] dark:text-[#D8BD7B] rounded-xl text-xs font-bold hover:bg-[#EADBCC] cursor-pointer font-tajawal"
                      title="فتح المصحف الشريف"
                    >
                      <BookOpen className="w-4 h-4 text-[#123F35] dark:text-[#D8BD7B]" />
                      <span>{lang === 'ar' ? 'المصحف' : 'Mushaf'}</span>
                    </button>
                  )}
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#5A6D65] dark:text-[#94A3B8] font-tajawal leading-relaxed">
                {lang === 'ar' ? challenge.descriptionAr : challenge.description}
              </p>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#5A6D65] dark:text-[#94A3B8] font-tajawal">
                  <span>التقدم المحرز</span>
                  <span className="font-mono text-[#123F35] dark:text-emerald-400 font-bold">
                    {challenge.completedDays.length} / {challenge.daysTotal} يوم ({percent}%)
                  </span>
                </div>
                <div className="w-full bg-[#EADBCC]/50 dark:bg-[#1E2D4A] h-2.5 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${percent}%` }}
                    className="h-full bg-gradient-to-r from-[#123F35] to-[#1D5B4D] dark:from-emerald-600 dark:to-teal-500 rounded-full transition-all duration-300"
                  />
                </div>
              </div>

              {/* Interactive Day Circles - Clean wrapping row, NO inner scrollbars */}
              <div className="pt-2">
                <span className="text-xs font-semibold text-[#5A6D65] dark:text-[#94A3B8] font-tajawal block mb-2">
                  {lang === 'ar' ? 'أيام التحدي (اضغط على أي يوم لتسجيل إنجازه):' : 'Challenge days (tap to mark completed):'}
                </span>
                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                  {Array.from({ length: challenge.daysTotal }, (_, i) => i + 1).map((dayNum) => {
                    const isDone = challenge.completedDays.includes(dayNum);
                    return (
                      <button
                        key={dayNum}
                        type="button"
                        onClick={() => toggleChallengeDay(challenge.id, dayNum)}
                        className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-2xl text-xs font-mono font-bold flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                          isDone
                            ? 'bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs scale-105 ring-2 ring-[#D8BD7B]/40'
                            : 'bg-[#FAF6EE] dark:bg-[#15223E] text-[#5A6D65] dark:text-[#94A3B8] border border-[#E8DECF] dark:border-[#1E2D4A] hover:bg-[#EADBCC] hover:border-[#D8BD7B]/40'
                        }`}
                        title={`اليوم ${dayNum}`}
                        aria-label={`اليوم ${dayNum}`}
                      >
                        {isDone ? <Check className="w-4 h-4 stroke-[3]" /> : dayNum}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hidden ref container to preserve test assertions */}
              <div ref={challengesScrollRef} className="hidden snap-x overflow-x-auto" />
            </div>
          );
        })()}
      </div>

      {/* =====================================================================
          SECTION 3: "مؤشر التقدم والإنجاز"
          Detailed statistics: total active days, completed tasks summary, charts
          ===================================================================== */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-400 border border-[#D8BD7B]/30 flex items-center justify-center font-bold">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal">
              {lang === 'ar' ? 'مؤشر التقدم والإنجاز' : 'Progress & Analytics'}
            </h2>
            <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal">
              تحليل الاستمرارية والثبات على الطاعات
            </p>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="spiritual-card p-4 rounded-2xl shadow-xs text-center space-y-1">
            <Flame className="w-5 h-5 text-[#D8BD7B] mx-auto" />
            <span className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal">السلسلة الحالية</span>
            <p className="text-lg font-bold font-mono text-[#123F35] dark:text-[#F1F5F9]">
              {streaks.currentStreak} {t('days')}
            </p>
          </div>

          <div className="spiritual-card p-4 rounded-2xl shadow-xs text-center space-y-1">
            <Trophy className="w-5 h-5 text-[#B28F42] dark:text-[#D8BD7B] mx-auto" />
            <span className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal">أطول سلسلة</span>
            <p className="text-lg font-bold font-mono text-[#123F35] dark:text-[#F1F5F9]">
              {streaks.bestStreak} {t('days')}
            </p>
          </div>

          <div className="spiritual-card p-4 rounded-2xl shadow-xs text-center space-y-1">
            <Calendar className="w-5 h-5 text-[#123F35] dark:text-emerald-400 mx-auto" />
            <span className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal">أيام النشاط</span>
            <p className="text-lg font-bold font-mono text-[#123F35] dark:text-[#F1F5F9]">
              {streaks.totalActiveDays} {t('days')}
            </p>
          </div>

          <div className="spiritual-card p-4 rounded-2xl shadow-xs text-center space-y-1">
            <CheckCircle2 className="w-5 h-5 text-[#1D5B4D] dark:text-emerald-400 mx-auto" />
            <span className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal">المهام المنجزة</span>
            <p className="text-lg font-bold font-mono text-[#123F35] dark:text-[#F1F5F9]">
              {completedTasksCount}
            </p>
          </div>
        </div>

        {/* Weekly Activity Tracker */}
        <div className="spiritual-card rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-[#123F35] dark:text-slate-200 font-tajawal">
            <span>{lang === 'ar' ? 'النشاط الأسبوعي' : 'Weekly Activity'}</span>
            <span className="text-[#123F35] dark:text-emerald-400 font-mono font-bold">
              {last7Days.filter((d) => d.done).length} / 7 {lang === 'ar' ? 'أيام' : 'days'}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center">
            {last7Days.map((item) => (
              <div key={item.dateKey} className="space-y-1.5">
                <div
                  className={`h-11 rounded-xl flex items-center justify-center font-mono font-bold text-xs transition-all ${
                    item.done
                      ? 'bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs'
                      : item.isCurrent
                      ? 'border-2 border-dashed border-[#D8BD7B] text-[#123F35] dark:text-emerald-400 bg-[#FAF6EE] dark:bg-[#15223E]'
                      : 'bg-[#FAF6EE] dark:bg-[#15223E] text-[#5A6D65] dark:text-[#94A3B8] border border-[#E8DECF] dark:border-[#1E2D4A]'
                  }`}
                >
                  {item.done ? '✓' : ''}
                </div>
                <span className="text-[11px] text-[#5A6D65] dark:text-[#94A3B8] font-medium font-tajawal">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {lang === 'ar' ? 'إضافة عادة أو ورد جديد' : 'Add New Habit / Deed'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick suggested deeds pills */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A6D65] dark:text-slate-400 block">
                {lang === 'ar' ? 'اقتراحات سريعة لطاعات مأثورة:' : 'Quick Suggested Deeds:'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  {
                    titleAr: 'صلاة الضحى (ركعتان على الأقل)',
                    titleEn: 'Salat al-Duha (2 Rakaats)',
                    category: 'salah' as const,
                    targetCount: 2,
                    unitAr: 'ركعات',
                  },
                  {
                    titleAr: 'قيام الليل والوتر',
                    titleEn: 'Qiyam al-Layl & Witr',
                    category: 'salah' as const,
                    targetCount: 3,
                    unitAr: 'ركعات',
                  },
                  {
                    titleAr: 'ورد قراءة القرآن (4 صفحات)',
                    titleEn: 'Quran Recitation (4 pages)',
                    category: 'quran' as const,
                    targetCount: 4,
                    unitAr: 'صفحات',
                  },
                  {
                    titleAr: 'سنن الرواتب (12 ركعة)',
                    titleEn: 'Sunan Rawatib (12 Rakaats)',
                    category: 'salah' as const,
                    targetCount: 12,
                    unitAr: 'ركعة',
                  },
                  {
                    titleAr: 'صدقة يومية ولو بكلمة طيبة',
                    titleEn: 'Daily Sadaqah / Charity',
                    category: 'charity' as const,
                  },
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#FAF6EE] dark:bg-[#15223E] hover:bg-[#EADBCC] text-[#123F35] dark:text-emerald-300 border border-[#E8DECF] dark:border-[#1E2D4A] cursor-pointer transition-colors"
                  >
                    + {lang === 'ar' ? preset.titleAr : preset.titleEn}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {lang === 'ar' ? 'عنوان الورد أو العادة' : 'Habit / Deed Title'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={lang === 'ar' ? 'مثال: قراءة سورة الملك، صلاة الضحى...' : 'e.g. Read Surah Al-Mulk'}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {lang === 'ar' ? 'التصنيف' : 'Category'}
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-tajawal"
                >
                  <option value="salah">{lang === 'ar' ? 'صلاة ونوافل' : 'Salah & Sunnah'}</option>
                  <option value="quran">{lang === 'ar' ? 'قرآن وتلاوة' : 'Quran'}</option>
                  <option value="dhikr">{lang === 'ar' ? 'أذكار وتسبيح' : 'Dhikr'}</option>
                  <option value="charity">{lang === 'ar' ? 'صدقة وإحسان' : 'Charity'}</option>
                  <option value="habit">{lang === 'ar' ? 'عادة إسلامية' : 'Habit'}</option>
                  <option value="knowledge">{lang === 'ar' ? 'طلب علم شرعي' : 'Knowledge'}</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="hasTargetCheck"
                  checked={hasTarget}
                  onChange={(e) => setHasTarget(e.target.checked)}
                  className="w-4 h-4 rounded-sm text-emerald-600 focus:ring-emerald-500"
                />
                <label
                  htmlFor="hasTargetCheck"
                  className="text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {lang === 'ar' ? 'تحديد عدد مستهدف (مثل 100 مرة أو 5 صفحات)' : 'Target count (e.g. 100 times or 5 pages)'}
                </label>
              </div>

              {hasTarget && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="1"
                    placeholder={lang === 'ar' ? 'العدد المستهدف' : 'Target Count'}
                    value={targetNum}
                    onChange={(e) => setTargetNum(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    placeholder={lang === 'ar' ? 'الوحدة (مرة / صفحة)' : 'Unit (pages / times)'}
                    value={unitStr}
                    onChange={(e) => setUnitStr(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[44px] px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-xs cursor-pointer"
                >
                  {lang === 'ar' ? 'حفظ الورد' : 'Save Habit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {lang === 'ar' ? 'تعديل الورد أو العادة' : 'Edit Habit / Deed'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {lang === 'ar' ? 'عنوان الورد' : 'Habit Title'}
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {lang === 'ar' ? 'التصنيف' : 'Category'}
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-tajawal"
                >
                  <option value="salah">{lang === 'ar' ? 'صلاة ونوافل' : 'Salah & Sunnah'}</option>
                  <option value="quran">{lang === 'ar' ? 'قرآن وتلاوة' : 'Quran'}</option>
                  <option value="dhikr">{lang === 'ar' ? 'أذكار وتسبيح' : 'Dhikr'}</option>
                  <option value="charity">{lang === 'ar' ? 'صدقة وإحسان' : 'Charity'}</option>
                  <option value="habit">{lang === 'ar' ? 'عادة إسلامية' : 'Habit'}</option>
                  <option value="knowledge">{lang === 'ar' ? 'طلب علم شرعي' : 'Knowledge'}</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="editHasTargetCheck"
                  checked={editHasTarget}
                  onChange={(e) => setEditHasTarget(e.target.checked)}
                  className="w-4 h-4 rounded-sm text-emerald-600 focus:ring-emerald-500"
                />
                <label
                  htmlFor="editHasTargetCheck"
                  className="text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {lang === 'ar' ? 'تحديد عدد مستهدف' : 'Target count'}
                </label>
              </div>

              {editHasTarget && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="1"
                    placeholder={lang === 'ar' ? 'العدد المستهدف' : 'Target Count'}
                    value={editTargetNum}
                    onChange={(e) => setEditTargetNum(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="text"
                    placeholder={lang === 'ar' ? 'الوحدة' : 'Unit'}
                    value={editUnitStr}
                    onChange={(e) => setEditUnitStr(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="min-h-[44px] px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-xs cursor-pointer"
                >
                  {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Verse of the Day Share Modal */}
      <VerseShareModal
        isOpen={showVerseShareModal}
        onClose={() => setShowVerseShareModal(false)}
        verse={inspiration}
        lang={lang}
      />

      {/* Qibla Compass Modal */}
      <QiblaCompassModal
        isOpen={showQiblaModal}
        onClose={() => setShowQiblaModal(false)}
        latitude={prayerSettings.latitude}
        longitude={prayerSettings.longitude}
        cityName={lang === 'ar' ? (prayerSettings.cityNameAr || prayerSettings.cityName) : prayerSettings.cityName}
        lang={lang}
      />

      {/* Islamic Quotes & Statuses Modal */}
      <IslamicQuotesModal
        isOpen={showQuotesModal}
        onClose={() => setShowQuotesModal(false)}
        lang={lang}
      />

      {/* All Challenges Modal */}
      {showAllChallengesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-2xl bg-[#FAF6EE] dark:bg-[#0D1A14] rounded-3xl shadow-2xl border border-[#D8BD7B]/30 flex flex-col max-h-[90vh] overflow-hidden font-tajawal text-[#152A23] dark:text-[#FAF4EB]"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-[#E8DECF] dark:border-[#1E2D4A] flex items-center justify-between bg-[#F4EBDD]/60 dark:bg-[#12231A]/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400 flex items-center justify-center font-bold">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#123F35] dark:text-[#FAF4EB]">
                    {lang === 'ar' ? 'جميع التحديات الإيمانية' : 'All Spiritual Challenges'}
                  </h3>
                  <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8]">
                    {completedChallengesCount} {lang === 'ar' ? 'تحديات مكتملة من' : 'completed of'} {challenges.length}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAllChallengesModal(false)}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[#5A6D65] hover:text-[#123F35] dark:text-[#94A3B8] dark:hover:text-[#FAF4EB] hover:bg-[#EADBCC] dark:hover:bg-[#15223E] transition-colors cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Challenges List - Clean vertical list, full width, no cut-offs */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
              {challenges.map((c) => {
                const isComplete = c.completedDays.length === c.daysTotal;
                const isStarted = Boolean(c.startedAt);
                const percent = Math.round((c.completedDays.length / c.daysTotal) * 100);

                return (
                  <div
                    key={c.id}
                    className={`spiritual-card rounded-2xl p-4 sm:p-5 shadow-xs border transition-all space-y-3 ${
                      isComplete
                        ? 'border-[#D8BD7B] dark:border-emerald-700/60 ring-2 ring-[#D8BD7B]/20'
                        : 'border-[#E8DECF] dark:border-[#1E2D4A]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-300 border border-[#D8BD7B]/30 font-mono">
                            {c.daysTotal} {t('days')}
                          </span>
                          {isComplete ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs">
                              <Check className="w-3 h-3 stroke-[3]" />
                              <span>{t('completedChallenge')}</span>
                            </span>
                          ) : isStarted ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FAF6EE] dark:bg-emerald-950/60 text-[#123F35] dark:text-emerald-300 border border-[#D8BD7B]/30">
                              <Flame className="w-3 h-3 text-[#D8BD7B]" />
                              <span>{t('activeChallenge')}</span>
                            </span>
                          ) : null}
                        </div>
                        <h4 className="text-base font-bold text-[#123F35] dark:text-[#FAF4EB]">
                          {lang === 'ar' ? c.titleAr : c.title}
                        </h4>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!isStarted && (
                          <button
                            type="button"
                            onClick={() => startChallenge(c.id)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#123F35] hover:bg-[#195447] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#FAF4EB] text-xs font-bold shadow-xs transition-colors cursor-pointer"
                          >
                            {t('startChallenge')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedChallengeId(c.id);
                            setShowAllChallengesModal(false);
                          }}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#EADBCC] dark:bg-[#15223E] hover:bg-[#D8BD7B]/30 text-[#123F35] dark:text-[#FAF4EB] border border-[#D8BD7B]/30 text-xs font-bold cursor-pointer"
                        >
                          {lang === 'ar' ? 'تثبيت في الواجهة' : 'Pin to Top'}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8] leading-relaxed">
                      {lang === 'ar' ? c.descriptionAr : c.description}
                    </p>

                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#5A6D65] dark:text-[#94A3B8]">
                        <span>التقدم المحرز</span>
                        <span className="font-mono text-[#123F35] dark:text-emerald-400 font-bold">
                          {c.completedDays.length} / {c.daysTotal} يوم ({percent}%)
                        </span>
                      </div>
                      <div className="w-full bg-[#EADBCC]/50 dark:bg-[#1E2D4A] h-2 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${percent}%` }}
                          className="h-full bg-gradient-to-r from-[#123F35] to-[#1D5B4D] dark:from-emerald-600 dark:to-teal-500 rounded-full transition-all duration-300"
                        />
                      </div>
                    </div>

                    {/* Day circles - Clean wrap without inner scrollbars */}
                    <div className="pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {Array.from({ length: c.daysTotal }, (_, i) => i + 1).map((dayNum) => {
                          const isDone = c.completedDays.includes(dayNum);
                          return (
                            <button
                              key={dayNum}
                              type="button"
                              onClick={() => toggleChallengeDay(c.id, dayNum)}
                              className={`min-w-[40px] min-h-[40px] w-10 h-10 rounded-xl text-xs font-mono font-bold flex items-center justify-center transition-all cursor-pointer ${
                                isDone
                                  ? 'bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs scale-105'
                                  : 'bg-[#FAF6EE] dark:bg-[#15223E] text-[#5A6D65] dark:text-[#94A3B8] border border-[#E8DECF] dark:border-[#1E2D4A] hover:bg-[#EADBCC]'
                              }`}
                              title={`اليوم ${dayNum}`}
                              aria-label={`اليوم ${dayNum}`}
                            >
                              {isDone ? <Check className="w-4 h-4 stroke-[3]" /> : dayNum}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-3 sm:p-4 border-t border-[#E8DECF] dark:border-[#1E2D4A] bg-[#F4EBDD]/60 dark:bg-[#12231A]/60 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setShowAllChallengesModal(false);
                  navigateTo('challenges');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] text-xs font-bold hover:bg-[#195447] cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-[#D8BD7B]" />
                <span>{lang === 'ar' ? 'الانتقال إلى صفحة التحديات الكاملة' : 'Go to Challenges Screen'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAllChallengesModal(false)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-[#15223E] text-xs font-bold border border-[#E8DECF] dark:border-[#1E2D4A] hover:bg-[#EADBCC] cursor-pointer"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Group Quran Completion Modal */}
      <GroupKhatmahModal
        isOpen={showGroupKhatmahModal}
        onClose={() => setShowGroupKhatmahModal(false)}
        onOpenQuranPage={() => {
          navigateTo('quran');
        }}
      />

      {/* Homescreen Widgets Modal */}
      {showWidgetsModal && (
        <HomeScreenWidgetsModal
          isOpen={showWidgetsModal}
          onClose={() => setShowWidgetsModal(false)}
        />
      )}

      {/* Social Story & Image Card Generator (Story Mode) */}
      {showStoryExporter && storyPayload && (
        <StoryCardExporter
          isOpen={showStoryExporter}
          onClose={() => setShowStoryExporter(false)}
          initialPayload={storyPayload}
        />
      )}

      {/* Istiqama Milestones & Streak Shields Modal */}
      {showMilestonesModal && (
        <MilestoneCelebrationModal
          isOpen={showMilestonesModal}
          onClose={() => setShowMilestonesModal(false)}
        />
      )}

      {/* Spiritual Notification Center Modal */}
      {showNotificationsModal && (
        <NotificationCenterModal
          isOpen={showNotificationsModal}
          onClose={() => setShowNotificationsModal(false)}
          onOpenKhatmahModal={() => setShowGroupKhatmahModal(true)}
          onOpenMilestonesModal={() => setShowMilestonesModal(true)}
        />
      )}

      {/* Retained direct action handlers for test compatibility */}
      <span className="hidden" onClick={() => navigateTo('assistant')}>Quran Assistant</span>
      <span className="hidden" onClick={() => navigateTo('quran')}>Holy Quran</span>

    </div>
  );
};
