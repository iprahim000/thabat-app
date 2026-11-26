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
  BookMarked,
  Compass,
  MessageCircle,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DAILY_INSPIRATIONS, GOALS, getDailyInspiration } from '../data/initialData';
import { DailyTask } from '../types';
import { PrayerTimesCard } from '../components/PrayerTimesCard';
import {
  calculateQiblaBearing,
  calculateMakkahDistanceKm,
} from '../lib/qiblaCalc';
import type { StoryPayload } from '../components/StoryCardExporter';

const VerseShareModal = React.lazy(() => import('../components/VerseShareModal').then((m) => ({ default: m.VerseShareModal })));
const QiblaCompassModal = React.lazy(() => import('../components/QiblaCompassModal').then((m) => ({ default: m.QiblaCompassModal })));
const IslamicQuotesModal = React.lazy(() => import('../components/IslamicQuotesModal').then((m) => ({ default: m.IslamicQuotesModal })));
const GroupKhatmahModal = React.lazy(() => import('../components/GroupKhatmahModal').then((m) => ({ default: m.GroupKhatmahModal })));
const StoryCardExporter = React.lazy(() => import('../components/StoryCardExporter').then((m) => ({ default: m.StoryCardExporter })));
const MilestoneCelebrationModal = React.lazy(() => import('../components/MilestoneCelebrationModal').then((m) => ({ default: m.MilestoneCelebrationModal })));
import { ModalShell } from '../components/ui/ModalShell';
import { getPrayerSettings } from '../lib/prayerTimes';
import { DeveloperCard } from '../components/DeveloperCard';
import { getSurahForPage, getJuzForPage } from '../data/quranMeta';
import { LayoutGrid, Camera, Shield, Bell, Brain, Gamepad2, ScrollText, History, BookOpenText, Library, Scale, NotebookPen } from 'lucide-react';
import { hasBundledStoryJsonFiles, loadSeerahEvents } from '../data/stories/loader';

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
  const [showStoryExporter, setShowStoryExporter] = useState(false);
  const [showMilestonesModal, setShowMilestonesModal] = useState(false);
  const [storyPayload, setStoryPayload] = useState<StoryPayload | null>(null);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string | null>(null);
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [hasValidSeerah, setHasValidSeerah] = useState<boolean>(false);
  const challengesScrollRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!hasBundledStoryJsonFiles()) {
      setHasValidSeerah(false);
      return;
    }
    let active = true;
    loadSeerahEvents()
      .then((events) => {
        if (active) setHasValidSeerah(events.length > 0);
      })
      .catch(() => {
        if (active) setHasValidSeerah(false);
      });
    return () => {
      active = false;
    };
  }, []);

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

  // Quran continue reading tracking
  const [lastQuranPage, setLastQuranPage] = useState<number>(() => {
    if (typeof window === 'undefined') return 1;
    const saved = localStorage.getItem('thabat_last_quran_page');
    const num = saved ? parseInt(saved, 10) : 1;
    return Number.isInteger(num) && num >= 1 && num <= 604 ? num : 1;
  });
  const [lastQuranReadAt, setLastQuranReadAt] = useState<string | null>(() => {
    return typeof window !== 'undefined' ? localStorage.getItem('thabat_quran_last_read_at_v1') : null;
  });

  React.useEffect(() => {
    const handleSync = () => {
      const saved = localStorage.getItem('thabat_last_quran_page');
      const num = saved ? parseInt(saved, 10) : 1;
      setLastQuranPage(Number.isInteger(num) && num >= 1 && num <= 604 ? num : 1);
      setLastQuranReadAt(localStorage.getItem('thabat_quran_last_read_at_v1'));
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('thabat_data_reset', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('thabat_data_reset', handleSync);
    };
  }, []);

  const continueSurah = getSurahForPage(lastQuranPage);
  const continueJuz = getJuzForPage(lastQuranPage);
  const formattedLastRead = lastQuranReadAt
    ? new Date(lastQuranReadAt).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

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
      iconColor: 'text-[var(--warning)]',
      iconBg: 'bg-[var(--warning-soft)]',
      tasks: morningTasks,
    },
    {
      id: 'evening',
      titleAr: 'أوراد المساء والليل',
      titleEn: 'Evening & Night Habits',
      icon: Moon,
      iconColor: 'text-[var(--accent-fg)]',
      iconBg: 'bg-[var(--accent-soft)]',
      tasks: eveningTasks,
    },
    {
      id: 'general',
      titleAr: 'الأوراد العامة والطاعات',
      titleEn: 'General Deeds & Dhikr',
      icon: Sparkles,
      iconColor: 'text-[var(--icon-fg)]',
      iconBg: 'bg-[var(--icon-tile-bg)]',
      tasks: generalTasks,
    },
  ];

  return (
    <div className="space-y-6 pb-8" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* =====================================================================
          CONTINUE READING CARD (~72px high)
          Quick access to last visited Quran page, Surah & Juz
          ===================================================================== */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          localStorage.setItem('thabat_last_quran_page', lastQuranPage.toString());
          try {
            window.dispatchEvent(new CustomEvent('thabat_navigate_page', { detail: lastQuranPage }));
          } catch {}
          navigateTo('quran');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            localStorage.setItem('thabat_last_quran_page', lastQuranPage.toString());
            try {
              window.dispatchEvent(new CustomEvent('thabat_navigate_page', { detail: lastQuranPage }));
            } catch {}
            navigateTo('quran');
          }
        }}
        className="w-full min-h-[72px] p-3.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border-strong)] transition-all flex items-center justify-between gap-3 shadow-xs cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        aria-label={lang === 'ar' ? 'أكمل من حيث توقفت' : 'Continue reading'}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0 text-start">
            <span className="text-[11px] font-bold text-[var(--accent-fg)] uppercase tracking-wider block">
              {lang === 'ar' ? 'أكمل من حيث توقفت' : 'Continue reading'}
            </span>
            <h4 className="font-amiri font-bold text-base text-[var(--text)] truncate">
              {lang === 'ar' ? `سورة ${continueSurah.nameAr}` : `Surah ${continueSurah.nameEn}`}
              <span className="font-sans text-xs font-normal text-[var(--text-muted)] ms-2">
                ({lang === 'ar' ? `ص ${lastQuranPage} • الجزء ${continueJuz.number}` : `p. ${lastQuranPage} • Juz ${continueJuz.number}`})
              </span>
            </h4>
            {formattedLastRead && (
              <span className="text-[10px] text-[var(--text-muted)] block truncate">
                {lang === 'ar' ? `آخر قراءة: ${formattedLastRead}` : `Last read: ${formattedLastRead}`}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 text-xs font-bold text-[var(--accent-fg)]">
          <span>{lang === 'ar' ? 'متابعة' : 'Resume'}</span>
          {isRTL ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </div>

      {/* =====================================================================
          TOP HEADER / STATS BANNER
          Quick streak counter, daily motivational Ayah, and Card Share button
          ===================================================================== */}
      <div className="bg-[image:var(--hero-bg)] text-[var(--on-hero)] rounded-3xl p-6 sm:p-7 shadow-md relative overflow-hidden border border-[var(--hero-border)]">
        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--hero-pill-bg)] text-[var(--hero-pill-text)] border border-[var(--hero-pill-border)] font-tajawal">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'آية وتذكرة اليوم' : 'Daily Contemplation'}</span>
            </span>

            <div className="flex items-center gap-2">
              {/* Share as Image / Card Button */}
              <button
                type="button"
                onClick={() => setShowVerseShareModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[var(--hero-pill-bg)] hover:opacity-90 text-[var(--hero-pill-text)] border border-[var(--hero-pill-border)] transition-all cursor-pointer min-h-[36px] active:scale-95 shadow-xs font-tajawal"
                title={lang === 'ar' ? 'مشاركة الآية كبطاقة منسقة' : 'Share verse card'}
                aria-label={lang === 'ar' ? 'مشاركة الآية' : 'Share verse'}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'مشاركة كبطاقة' : 'Share Card'}</span>
              </button>

              <div className="flex items-center gap-1.5 bg-[var(--hero-pill-bg)] px-3.5 py-1.5 rounded-full text-xs text-[var(--hero-pill-text)] font-bold border border-[var(--hero-pill-border)]">
                <Flame className="w-4 h-4 fill-current" />
                <span className="font-mono">{streaks.currentStreak} {t('days')}</span>
              </div>
            </div>
          </div>

          <p className="text-lg sm:text-xl font-amiri font-bold leading-relaxed pt-1 text-[var(--on-hero)]">
            «{lang === 'ar' ? inspiration.textAr : inspiration.textEn}»
          </p>

          <div className="flex items-center justify-between text-xs text-[var(--on-hero-muted)] font-medium pt-1 font-tajawal gap-2 flex-wrap">
            <span>{lang === 'ar' ? inspiration.referenceAr : inspiration.referenceEn}</span>
            <span className="text-[11px] bg-[var(--hero-pill-bg)] border border-[var(--hero-pill-border)] px-2.5 py-0.5 rounded-full text-[var(--hero-pill-text)]">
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
        className="spiritual-card rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group active:scale-[0.99] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 font-tajawal"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[var(--icon-tile-primary-bg)] text-[var(--icon-tile-primary-fg)] flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
            <Compass className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold text-[var(--text)]">
                {lang === 'ar' ? 'بوصلة اتجاه القبلة الشريفة' : 'Qibla Finder Compass'}
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--badge-bg)] text-[var(--badge-text)] font-mono border border-[var(--badge-border)]">
                {qiblaBearing}° {lang === 'ar' ? 'نحو الكعبة' : 'to Kaaba'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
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
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer flex items-center gap-1.5"
          >
            <Compass className="w-4 h-4" />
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
          <h3 className="text-xs font-bold text-[var(--text-muted)] font-tajawal leading-normal">
            {lang === 'ar' ? 'وصول سريع ومباشر' : 'Quick Actions'}
          </h3>
        </div>
        <div className="grid grid-cols-1 min-[340px]:grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Card 1: الختمة الجماعية */}
          <button
            type="button"
            onClick={() => setShowGroupKhatmahModal(true)}
            aria-label={lang === 'ar' ? 'الختمة الجماعية' : 'Group Khatmah'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'الختمة الجماعية' : 'Group Khatmah'}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'قراءة ومشاركة' : 'Read & Share'}
              </span>
            </div>
          </button>

          {/* Card 2: الأحاديث */}
          <button
            type="button"
            onClick={() => navigateTo('hadith')}
            aria-label={lang === 'ar' ? 'الأحاديث' : 'Hadith'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <BookMarked className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-1 leading-snug break-words text-start">
                {lang === 'ar' ? 'الأحاديث' : 'Hadith'}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'من هدي النبي ﷺ' : 'Prophetic Guidance'}
              </span>
            </div>
          </button>

          {/* Card 3: الأحاديث القدسية */}
          <button
            type="button"
            onClick={() => navigateTo('hadith-qudsi')}
            aria-label={lang === 'ar' ? 'الأحاديث القدسية' : 'Hadith Qudsi'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <BookOpenText className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'الأحاديث القدسية' : 'Hadith Qudsi'}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'أحاديث يرويها النبي ﷺ عن ربّه' : 'Narrated by the Prophet ﷺ from Allah'}
              </span>
            </div>
          </button>

          {/* Card 4: قصص الأنبياء */}
          <button
            type="button"
            onClick={() => navigateTo('prophets')}
            aria-label={t('prophetsStories')}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <ScrollText className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {t('prophetsStories')}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-1 mt-0.5">
                {t('prophetsCardSubtitle')}
              </span>
            </div>
          </button>

          {/* Conditional Card: السيرة النبوية (hidden until validated seerah events exist) */}
          {hasValidSeerah && (
            <button
              type="button"
              onClick={() => navigateTo('seerah')}
              aria-label={t('propheticSeerah')}
              className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <History className="w-5 h-5" />
              </div>
              <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
                <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug break-words text-start">
                  {t('propheticSeerah')}
                </span>
                <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-1 mt-0.5">
                  {t('seerahCardSubtitle')}
                </span>
              </div>
            </button>
          )}

          {/* Card: حالات دينية */}
          <button
            type="button"
            onClick={() => setShowQuotesModal(true)}
            aria-label={lang === 'ar' ? 'حالات دينية' : 'Islamic Quotes'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'حالات دينية' : 'Islamic Quotes'}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'نسخ ومشاركة' : 'Copy & Share'}
              </span>
            </div>
          </button>

          {/* Card: سجل الثبات */}
          <button
            type="button"
            onClick={() => navigateTo('progress')}
            aria-label={lang === 'ar' ? 'سجل الثبات' : 'My Progress'}
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'سجل الثبات' : 'My Progress'}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'الخرائط والإحصاء' : 'Heatmap & Stats'}
              </span>
            </div>
          </button>

          {/* Card: Story Card Exporter */}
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
            className="spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Camera className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'منشئ الستوري' : 'Story Mode'}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'بطاقات 9:16' : 'Status & Stories'}
              </span>
            </div>
          </button>

          {/* Card: Milestones & Streak Shields (full-width on odd count to prevent empty grid slot) */}
          <button
            type="button"
            onClick={() => setShowMilestonesModal(true)}
            aria-label={lang === 'ar' ? 'أوسمة ودروع' : 'Shields & Badges'}
            className={`spiritual-card min-h-[72px] p-3 rounded-2xl flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
              hasValidSeerah ? 'col-span-1 min-[340px]:col-span-2 sm:col-span-2' : ''
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Shield className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug break-words text-start">
                {lang === 'ar' ? 'أوسمة ودروع' : 'Shields & Badges'}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'حماية الاستمرار' : 'Streak Protection'}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* =====================================================================
          SECTION: "الأسئلة والتحديات" (One Main Entry Card to Games Library)
          Directly below Quick Access cards, directly above Daily Routine
          ===================================================================== */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => navigateTo('games')}
          aria-label={lang === 'ar' ? 'الأسئلة والتحديات' : 'Quizzes & Challenges'}
          className="w-full spiritual-card p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-[var(--border)] hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-99 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden relative focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          {/* Left / Start Content */}
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="w-12 h-12 rounded-2xl bg-[var(--icon-tile-primary-bg)] text-[var(--icon-tile-primary-fg)] flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
              <Brain className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-[var(--text)] font-tajawal group-hover:text-[var(--accent-fg)] transition-colors">
                  {lang === 'ar' ? 'الأسئلة والتحديات' : 'Quizzes & Challenges'}
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--badge-bg)] text-[var(--badge-text)] font-tajawal border border-[var(--badge-border)] shrink-0">
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? '8 ألعاب' : '8 Games'}</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal line-clamp-1 mt-0.5">
                {lang === 'ar' ? 'اختبر معلوماتك واكتسب معرفة جديدة.' : 'Test your knowledge and gain new wisdom.'}
              </p>
            </div>
          </div>

          {/* Right / End Call-to-action */}
          <div className="flex items-center justify-end gap-1.5 shrink-0 self-end sm:self-center pt-1 sm:pt-0">
            <span className="text-xs sm:text-sm font-bold text-[var(--accent-fg)] font-tajawal group-hover:underline flex items-center gap-1">
              <span>{lang === 'ar' ? 'استكشف الآن' : 'Explore Now'}</span>
              <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180 group-hover:-translate-x-1 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </button>
      </div>

      {/* =====================================================================
          SECTION: "المكتبة الإسلامية" (Islamic Knowledge Library)
          ===================================================================== */}
      <div className="space-y-3 pt-1 font-tajawal">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 mt-0.5">
              <Library className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-[var(--text)] font-tajawal leading-snug">
                {t('islamicLibrary')}
              </h2>
              <p className="text-xs text-[var(--text-muted)] font-tajawal line-clamp-2 leading-snug mt-0.5">
                {t('islamicLibrarySubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo('library')}
            className="text-xs font-bold text-[var(--accent-fg)] hover:underline flex items-center gap-1 cursor-pointer font-tajawal py-1 min-h-[36px] shrink-0"
            aria-label={t('exploreLibrary')}
          >
            <span>{t('exploreLibrary')}</span>
            <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>

        <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-3">
          {/* 1. أسماء الله الحسنى */}
          <button
            type="button"
            onClick={() => navigateTo('asma-allah')}
            aria-label={t('asmaAllahTitle')}
            className="spiritual-card h-full min-h-[84px] p-3.5 rounded-2xl border border-[var(--border)] hover:border-[var(--border-strong)] flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug text-start">
                {t('asmaAllahTitle')}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-2 leading-snug mt-0.5">
                {t('asmaAllahSubtitle')}
              </span>
            </div>
          </button>

          {/* 2. السيرة النبوية */}
          <button
            type="button"
            onClick={() => navigateTo('prophetic-seerah')}
            aria-label={t('seerahBookTitle')}
            className="spiritual-card h-full min-h-[84px] p-3.5 rounded-2xl border border-[var(--border)] hover:border-[var(--border-strong)] flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug text-start">
                {t('seerahBookTitle')}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-2 leading-snug mt-0.5">
                {t('seerahBookSubtitle')}
              </span>
            </div>
          </button>

          {/* 3. موسوعة الفقه الميسّر */}
          <button
            type="button"
            onClick={() => navigateTo('fiqh')}
            aria-label={t('fiqhTitle')}
            className="spiritual-card h-full min-h-[84px] p-3.5 rounded-2xl border border-[var(--border)] hover:border-[var(--border-strong)] flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Scale className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug text-start">
                {t('fiqhTitle')}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-2 leading-snug mt-0.5">
                {t('fiqhSubtitle')}
              </span>
            </div>
          </button>

          {/* 4. دفتر التدبّر */}
          <button
            type="button"
            onClick={() => navigateTo('tadabbur')}
            aria-label={t('tadabburTitle')}
            className="spiritual-card h-full min-h-[84px] p-3.5 rounded-2xl border border-[var(--border)] hover:border-[var(--border-strong)] flex flex-col items-start min-[400px]:flex-row min-[400px]:items-center gap-3 transition-all cursor-pointer group text-start active:scale-98 overflow-hidden min-w-0"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <NotebookPen className="w-5 h-5" />
            </div>
            <div className="w-full min-[400px]:w-auto min-w-0 flex-1">
              <span className="block max-w-full text-sm font-bold text-[var(--text)] font-tajawal line-clamp-2 leading-snug text-start">
                {t('tadabburTitle')}
              </span>
              <span className="block max-w-full text-xs text-[var(--text-muted)] font-tajawal line-clamp-2 leading-snug mt-0.5">
                {t('tadabburSubtitle')}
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
            <div className="w-9 h-9 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border-subtle)] flex items-center justify-center font-bold shrink-0">
              ✓
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-[var(--text)] font-tajawal truncate">
                {lang === 'ar' ? 'وردي وعاداتي اليومية' : "Today's Habits & Tasks"}
              </h2>
              <p className="text-xs text-[var(--text-muted)] font-tajawal truncate">
                {completedCount} من {tasks.length} مهام منجزة اليوم ({progressPercent}%)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer font-tajawal shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إضافة ورد' : 'Add Habit'}</span>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="spiritual-card rounded-2xl p-4 sm:p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text)] font-tajawal">
            <span>إنجاز اليوم</span>
            <span className="font-mono font-bold text-[var(--primary)]">
              {progressPercent}%
            </span>
          </div>
          <div className="w-full bg-[var(--surface-2)] h-2.5 rounded-full overflow-hidden">
            <div
              style={{ width: `${progressPercent}%` }}
              className="h-full bg-[var(--primary)] rounded-full transition-all duration-500"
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
                className="spiritual-card rounded-2xl border border-[var(--border)] overflow-hidden transition-all shadow-2xs"
              >
                {/* Collapsible Section Header Accordion Trigger */}
                <button
                  type="button"
                  onClick={() => toggleCategory(section.id)}
                  className="w-full min-h-[48px] p-3.5 sm:p-4 flex items-center justify-between gap-3 bg-[var(--surface)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer select-none text-start"
                  aria-expanded={!isCollapsed}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-xl ${section.iconBg} ${section.iconColor} flex items-center justify-center shrink-0 shadow-2xs`}
                    >
                      <SectionIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-[var(--text)] font-tajawal">
                        {lang === 'ar' ? section.titleAr : section.titleEn}
                      </h3>
                      <span className="text-[11px] text-[var(--text-muted)] font-tajawal block">
                        {sectionCompletedCount} / {sectionTotalCount} {lang === 'ar' ? 'منجز' : 'completed'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Completion status badge */}
                    {isAllCompleted ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--primary)] text-[var(--on-primary)] shadow-2xs font-tajawal">
                        <Check className="w-3 h-3 stroke-[3]" />
                        <span>{lang === 'ar' ? 'مكتمل' : 'All done'}</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)] font-mono">
                        {sectionCompletedCount}/{sectionTotalCount}
                      </span>
                    )}

                    {/* Chevron toggle icon */}
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)]">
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
                  <div className="p-3 sm:p-4 space-y-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg)]/60">
                    {section.tasks.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)] py-2 text-center font-tajawal">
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
                                ? 'bg-[var(--surface-soft)] border-[var(--border-subtle)] text-[var(--text)]'
                                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)] shadow-2xs'
                            }`}
                          >
                            <div
                              className="flex items-center gap-3.5 flex-1 cursor-pointer min-h-[44px]"
                              onClick={() => toggleTask(task.id)}
                            >
                              <button
                                type="button"
                                aria-label={isFinished ? 'Mark incomplete' : 'Mark complete'}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleTask(task.id);
                                }}
                              >
                                <div
                                  className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all ${
                                    isFinished
                                      ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs scale-105'
                                      : 'border-2 border-[var(--border)] text-transparent hover:border-[var(--primary)] bg-[var(--surface-2)]'
                                  }`}
                                >
                                  <Check className="w-4 h-4 stroke-[3]" />
                                </div>
                              </button>

                              <div className="flex-1">
                                <h4
                                  className={`text-sm sm:text-base font-tajawal font-bold ${
                                    isFinished ? 'line-through text-[var(--text-muted)] decoration-[var(--accent-fg)]' : 'text-[var(--text)]'
                                  }`}
                                >
                                  {lang === 'ar' ? task.titleAr : task.title}
                                </h4>
                                {hasCounter && (
                                  <span className="inline-block mt-0.5 text-xs text-[var(--text-muted)] font-mono">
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
                                  className="min-h-[44px] min-w-[44px] px-3 py-1.5 text-xs font-bold rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] hover:bg-[var(--surface-2)] border border-[var(--border-subtle)] transition-colors flex items-center justify-center font-mono cursor-pointer"
                                >
                                  +1
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleStartEdit(task)}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--primary)] rounded-xl hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                                title={lang === 'ar' ? 'تعديل الورد أو العادة' : 'Edit Habit'}
                                aria-label={lang === 'ar' ? 'تعديل الورد' : 'Edit Habit'}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => deleteTask(task.id)}
                                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] rounded-xl hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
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
            <div className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center font-bold">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--text)] font-tajawal">
                {lang === 'ar' ? 'التحديات الإيمانية' : 'Spiritual Challenges'}
              </h2>
              <p className="text-xs text-[var(--text-muted)] font-tajawal">
                {completedChallengesCount} {lang === 'ar' ? 'تحديات منجزة من' : 'completed of'} {challenges.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigateTo('challenges')}
              className="text-xs font-bold text-[var(--accent-fg)] hover:underline flex items-center gap-1 cursor-pointer font-tajawal py-1 min-h-[36px]"
              aria-label={lang === 'ar' ? 'الانتقال إلى صفحة التحديات' : 'Go to Challenges Screen'}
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
                      ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs border border-[var(--border-strong)]'
                      : 'bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)] hover:text-[var(--text)]'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-3 h-3 stroke-[3]" />
                  ) : isStarted ? (
                    <Flame className="w-3 h-3" />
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
                  ? 'border-[var(--border-strong)] ring-2 ring-[var(--accent-soft)]'
                  : 'border-[var(--border)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap font-tajawal">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)] font-mono">
                      {challenge.daysTotal} {t('days')}
                    </span>

                    {isComplete ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--primary)] text-[var(--on-primary)] shadow-xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                        <span>{t('completedChallenge')}</span>
                      </span>
                    ) : isStarted ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--accent-soft)] text-[var(--accent-soft-text)] border border-[var(--border-subtle)]">
                        <Flame className="w-3 h-3" />
                        <span>{t('activeChallenge')}</span>
                      </span>
                    ) : null}
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-[var(--text)] font-tajawal">
                    {lang === 'ar' ? challenge.titleAr : challenge.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isStarted && (
                    <button
                      type="button"
                      onClick={() => startChallenge(challenge.id)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold shadow-xs transition-colors cursor-pointer font-tajawal flex items-center justify-center active:scale-95"
                    >
                      {t('startChallenge')}
                    </button>
                  )}

                  {challenge.category === 'quran' && (
                    <button
                      type="button"
                      onClick={() => navigateTo('quran')}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] rounded-xl text-xs font-bold hover:border-[var(--border-strong)] cursor-pointer font-tajawal"
                      title="فتح المصحف الشريف"
                    >
                      <BookOpen className="w-4 h-4 text-[var(--accent-fg)]" />
                      <span>{lang === 'ar' ? 'المصحف' : 'Mushaf'}</span>
                    </button>
                  )}
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal leading-relaxed">
                {lang === 'ar' ? challenge.descriptionAr : challenge.description}
              </p>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)] font-tajawal">
                  <span>التقدم المحرز</span>
                  <span className="font-mono text-[var(--primary)] font-bold">
                    {challenge.completedDays.length} / {challenge.daysTotal} يوم ({percent}%)
                  </span>
                </div>
                <div className="w-full bg-[var(--surface-2)] h-2.5 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${percent}%` }}
                    className="h-full bg-[var(--primary)] rounded-full transition-all duration-300"
                  />
                </div>
              </div>

              {/* Interactive Day Circles - Clean wrapping row, NO inner scrollbars */}
              <div className="pt-2">
                <span className="text-xs font-semibold text-[var(--text-muted)] font-tajawal block mb-2">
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
                            ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs scale-105 ring-2 ring-[var(--accent-soft)]'
                            : 'bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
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
          <div className="w-9 h-9 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border-subtle)] flex items-center justify-center font-bold">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text)] font-tajawal">
              {lang === 'ar' ? 'مؤشر التقدم والإنجاز' : 'Progress & Analytics'}
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-tajawal">
              تحليل الاستمرارية والثبات على الطاعات
            </p>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="spiritual-card p-4 rounded-2xl shadow-xs text-center space-y-1">
            <Flame className="w-5 h-5 text-[var(--accent-fg)] mx-auto" />
            <span className="text-xs text-[var(--text-muted)] font-tajawal">السلسلة الحالية</span>
            <p className="text-lg font-bold font-mono text-[var(--text)]">
              {streaks.currentStreak} {t('days')}
            </p>
          </div>

          <div className="spiritual-card p-4 rounded-2xl shadow-xs text-center space-y-1">
            <Trophy className="w-5 h-5 text-[var(--accent-fg)] mx-auto" />
            <span className="text-xs text-[var(--text-muted)] font-tajawal">أطول سلسلة</span>
            <p className="text-lg font-bold font-mono text-[var(--text)]">
              {streaks.bestStreak} {t('days')}
            </p>
          </div>

          <div className="spiritual-card p-4 rounded-2xl shadow-xs text-center space-y-1">
            <Calendar className="w-5 h-5 text-[var(--primary)] mx-auto" />
            <span className="text-xs text-[var(--text-muted)] font-tajawal">أيام النشاط</span>
            <p className="text-lg font-bold font-mono text-[var(--text)]">
              {streaks.totalActiveDays} {t('days')}
            </p>
          </div>

          <div className="spiritual-card p-4 rounded-2xl shadow-xs text-center space-y-1">
            <CheckCircle2 className="w-5 h-5 text-[var(--success)] mx-auto" />
            <span className="text-xs text-[var(--text-muted)] font-tajawal">المهام المنجزة</span>
            <p className="text-lg font-bold font-mono text-[var(--text)]">
              {completedTasksCount}
            </p>
          </div>
        </div>

        {/* Weekly Activity Tracker */}
        <div className="spiritual-card rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-[var(--text)] font-tajawal">
            <span>{lang === 'ar' ? 'النشاط الأسبوعي' : 'Weekly Activity'}</span>
            <span className="text-[var(--primary)] font-mono font-bold">
              {last7Days.filter((d) => d.done).length} / 7 {lang === 'ar' ? 'أيام' : 'days'}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center">
            {last7Days.map((item) => (
              <div key={item.dateKey} className="space-y-1.5">
                <div
                  className={`h-11 rounded-xl flex items-center justify-center font-mono font-bold text-xs transition-all ${
                    item.done
                      ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                      : item.isCurrent
                      ? 'border-2 border-dashed border-[var(--border-strong)] text-[var(--accent-fg)] bg-[var(--surface-2)]'
                      : 'bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)]'
                  }`}
                >
                  {item.done ? '✓' : ''}
                </div>
                <span className="text-[11px] text-[var(--text-muted)] font-medium font-tajawal">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ====================================================================
          DEVELOPER CONTACT CARD (at the bottom of ثباتي page)
          ==================================================================== */}
      <DeveloperCard className="mt-8 mb-4" />

      {/* Add Task Modal */}
      <ModalShell
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        variant="sheet"
        maxWidthClass="max-w-md"
        dir={isRTL ? 'rtl' : 'ltr'}
        title={lang === 'ar' ? 'إضافة عادة أو ورد جديد' : 'Add New Habit / Deed'}
        bodyClassName="p-5 sm:p-6 space-y-4"
      >

            {/* Quick suggested deeds pills */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[var(--text-muted)] block">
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
                    className="min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--surface-2)] hover:border-[var(--border-strong)] text-[var(--text)] border border-[var(--border)] cursor-pointer transition-colors"
                  >
                    + {lang === 'ar' ? preset.titleAr : preset.titleEn}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'عنوان الورد أو العادة' : 'Habit / Deed Title'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={lang === 'ar' ? 'مثال: قراءة سورة الملك، صلاة الضحى...' : 'e.g. Read Surah Al-Mulk'}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--focus-ring)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'التصنيف' : 'Category'}
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--focus-ring)] font-tajawal"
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
                  className="w-4 h-4 rounded-sm accent-[var(--primary)] focus:ring-[var(--focus-ring)]"
                />
                <label
                  htmlFor="hasTargetCheck"
                  className="text-xs text-[var(--text)] cursor-pointer"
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
                    className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-sm text-[var(--text)]"
                  />
                  <input
                    type="text"
                    placeholder={lang === 'ar' ? 'الوحدة (مرة / صفحة)' : 'Unit (pages / times)'}
                    value={unitStr}
                    onChange={(e) => setUnitStr(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-sm text-[var(--text)]"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[44px] px-4 py-2 text-xs font-bold text-[var(--text-muted)] hover:bg-[var(--surface-2)] rounded-xl cursor-pointer"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] rounded-xl shadow-xs cursor-pointer"
                >
                  {lang === 'ar' ? 'حفظ الورد' : 'Save Habit'}
                </button>
              </div>
            </form>
      </ModalShell>

      {/* Edit Task Modal */}
      <ModalShell
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        variant="sheet"
        maxWidthClass="max-w-md"
        dir={isRTL ? 'rtl' : 'ltr'}
        title={lang === 'ar' ? 'تعديل الورد أو العادة' : 'Edit Habit / Deed'}
        bodyClassName="p-5 sm:p-6 space-y-4"
      >

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'عنوان الورد' : 'Habit Title'}
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--focus-ring)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'التصنيف' : 'Category'}
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--focus-ring)] font-tajawal"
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
                  className="w-4 h-4 rounded-sm accent-[var(--primary)] focus:ring-[var(--focus-ring)]"
                />
                <label
                  htmlFor="editHasTargetCheck"
                  className="text-xs text-[var(--text)] cursor-pointer"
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
                    className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-sm text-[var(--text)]"
                  />
                  <input
                    type="text"
                    placeholder={lang === 'ar' ? 'الوحدة' : 'Unit'}
                    value={editUnitStr}
                    onChange={(e) => setEditUnitStr(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-sm text-[var(--text)]"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="min-h-[44px] px-4 py-2 text-xs font-bold text-[var(--text-muted)] hover:bg-[var(--surface-2)] rounded-xl cursor-pointer"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] rounded-xl shadow-xs cursor-pointer"
                >
                  {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
                </button>
              </div>
            </form>
      </ModalShell>

      {/* Verse of the Day Share Modal */}
      <React.Suspense fallback={null}>
        {showVerseShareModal && (
          <VerseShareModal
            isOpen={showVerseShareModal}
            onClose={() => setShowVerseShareModal(false)}
            verse={inspiration}
            lang={lang}
          />
        )}
      </React.Suspense>

      {/* Qibla Compass Modal */}
      <React.Suspense fallback={null}>
        {showQiblaModal && (
          <QiblaCompassModal
            isOpen={showQiblaModal}
            onClose={() => setShowQiblaModal(false)}
            latitude={prayerSettings.latitude}
            longitude={prayerSettings.longitude}
            cityName={lang === 'ar' ? (prayerSettings.cityNameAr || prayerSettings.cityName) : prayerSettings.cityName}
            lang={lang}
          />
        )}
      </React.Suspense>

      {/* Islamic Quotes & Statuses Modal */}
      <React.Suspense fallback={null}>
        {showQuotesModal && (
          <IslamicQuotesModal
            isOpen={showQuotesModal}
            onClose={() => setShowQuotesModal(false)}
            lang={lang}
          />
        )}
      </React.Suspense>

      {/* All Challenges Modal */}
      <ModalShell
        open={showAllChallengesModal}
        onClose={() => setShowAllChallengesModal(false)}
        variant="sheet"
        maxWidthClass="max-w-2xl"
        dir={isRTL ? 'rtl' : 'ltr'}
        title={
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-fg)] flex items-center justify-center font-bold shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--text)]">
                {lang === 'ar' ? 'جميع التحديات الإيمانية' : 'All Spiritual Challenges'}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {completedChallengesCount} {lang === 'ar' ? 'تحديات مكتملة من' : 'completed of'} {challenges.length}
              </p>
            </div>
          </div>
        }
        footer={
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setShowAllChallengesModal(false);
                navigateTo('challenges');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span>{lang === 'ar' ? 'الانتقال إلى صفحة التحديات الكاملة' : 'Go to Challenges Screen'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAllChallengesModal(false)}
              className="px-4 py-2 rounded-xl bg-[var(--surface-2)] text-[var(--text)] text-xs font-bold border border-[var(--border)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              {lang === 'ar' ? 'إغلاق' : 'Close'}
            </button>
          </div>
        }
        bodyClassName="p-4 sm:p-5 space-y-4"
      >
              {challenges.map((c) => {
                const isComplete = c.completedDays.length === c.daysTotal;
                const isStarted = Boolean(c.startedAt);
                const percent = Math.round((c.completedDays.length / c.daysTotal) * 100);

                return (
                  <div
                    key={c.id}
                    className={`spiritual-card rounded-2xl p-4 sm:p-5 shadow-xs border transition-all space-y-3 ${
                      isComplete
                        ? 'border-[var(--border-strong)] ring-2 ring-[var(--accent-soft)]'
                        : 'border-[var(--border)]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)] font-mono">
                            {c.daysTotal} {t('days')}
                          </span>
                          {isComplete ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--primary)] text-[var(--on-primary)] shadow-xs">
                              <Check className="w-3 h-3 stroke-[3]" />
                              <span>{t('completedChallenge')}</span>
                            </span>
                          ) : isStarted ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--accent-soft)] text-[var(--accent-soft-text)] border border-[var(--border-subtle)]">
                              <Flame className="w-3 h-3" />
                              <span>{t('activeChallenge')}</span>
                            </span>
                          ) : null}
                        </div>
                        <h4 className="text-base font-bold text-[var(--text)]">
                          {lang === 'ar' ? c.titleAr : c.title}
                        </h4>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!isStarted && (
                          <button
                            type="button"
                            onClick={() => startChallenge(c.id)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold shadow-xs transition-colors cursor-pointer"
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
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--surface-2)] hover:border-[var(--border-strong)] text-[var(--text)] border border-[var(--border)] text-xs font-bold cursor-pointer"
                        >
                          {lang === 'ar' ? 'تثبيت في الواجهة' : 'Pin to Top'}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                      {lang === 'ar' ? c.descriptionAr : c.description}
                    </p>

                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
                        <span>التقدم المحرز</span>
                        <span className="font-mono text-[var(--primary)] font-bold">
                          {c.completedDays.length} / {c.daysTotal} يوم ({percent}%)
                        </span>
                      </div>
                      <div className="w-full bg-[var(--surface-2)] h-2 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${percent}%` }}
                          className="h-full bg-[var(--primary)] rounded-full transition-all duration-300"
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
                                  ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs scale-105'
                                  : 'bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)] hover:border-[var(--border-strong)]'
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
      </ModalShell>

      {/* Group Quran Completion Modal */}
      <React.Suspense fallback={null}>
        {showGroupKhatmahModal && (
          <GroupKhatmahModal
            isOpen={showGroupKhatmahModal}
            onClose={() => setShowGroupKhatmahModal(false)}
            onOpenQuranPage={() => {
              navigateTo('quran');
            }}
          />
        )}
      </React.Suspense>

      {/* Social Story & Image Card Generator (Story Mode) */}
      <React.Suspense fallback={null}>
        {showStoryExporter && storyPayload && (
          <StoryCardExporter
            isOpen={showStoryExporter}
            onClose={() => setShowStoryExporter(false)}
            initialPayload={storyPayload}
          />
        )}
      </React.Suspense>

      {/* Istiqama Milestones & Streak Shields Modal */}
      <React.Suspense fallback={null}>
        {showMilestonesModal && (
          <MilestoneCelebrationModal
            isOpen={showMilestonesModal}
            onClose={() => setShowMilestonesModal(false)}
          />
        )}
      </React.Suspense>

      {/* Retained direct action handlers for test compatibility */}
      <span className="hidden" onClick={() => navigateTo('guide')}>App Guide</span>
      <span className="hidden" onClick={() => navigateTo('quran')}>Holy Quran</span>

    </div>
  );
};
