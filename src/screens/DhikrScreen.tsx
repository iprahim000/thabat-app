import React, { useState, useMemo } from 'react';
import {
  RotateCcw,
  CheckCircle2,
  Award,
  Sliders,
  X,
  Check,
  Vibrate,
  Sparkles,
  BookOpen,
  ChevronRight,
  ChevronLeft,
  Sun,
  Sunset,
  Moon,
  Heart,
  ListFilter,
  Search,
  Bookmark,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ModalShell } from '../components/ui/ModalShell';
import { DHIKR_ITEMS } from '../data/initialData';
import {
  triggerHapticTap,
  triggerHapticMilestone,
  getHapticEnabled,
  setHapticEnabled,
  isHapticSupported,
} from '../lib/haptics';
import {
  ENCYCLOPEDIA_SECTIONS,
  searchEncyclopedia,
  EncItem,
} from '../data/encyclopedia';
import { EncItemCard } from '../components/encyclopedia/EncItemCard';
import { toArabicNumeral } from '../lib/quranApi';

type DhikrCategoryKey = 'all' | 'morning' | 'evening' | 'post_prayer' | 'sleep' | 'tasbeeh';
type ViewMode = 'misbaha' | 'collection';
type EncyclopediaSubTab = 'encyclopedia' | 'checklist';
type EncGroupKey = 'all' | 'adhkar' | 'duas' | 'hadith' | 'saved';

export const DhikrScreen: React.FC = () => {
  const {
    activeDhikr,
    dhikrCount,
    incrementDhikr,
    resetDhikr,
    selectDhikr,
    getDhikrTodayTotal,
    getDhikrTarget,
    setDhikrTarget,
    showNotification,
    t,
    lang,
    isRTL,
  } = useApp();

  const isAr = lang === 'ar';

  const [viewMode, setViewMode] = useState<ViewMode>('misbaha');
  const [collectionSubTab, setCollectionSubTab] = useState<EncyclopediaSubTab>('encyclopedia');
  const [selectedCategory, setSelectedCategory] = useState<DhikrCategoryKey>('all');
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [hapticsOn, setHapticsOn] = useState(() => getHapticEnabled());

  // Encyclopedia states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEncGroup, setSelectedEncGroup] = useState<EncGroupKey>('all');
  const [selectedEncSection, setSelectedEncSection] = useState<string>('all');
  const [isReadingMode, setIsReadingMode] = useState(false);
  const [readingIndex, setReadingIndex] = useState(0);
  const [readingCountdown, setReadingCountdown] = useState<number>(1);

  // Saved items state
  const [savedEncIds, setSavedEncIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('thabat_saved_enc_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const effectiveTarget = getDhikrTarget(activeDhikr.id);
  const todayTotal = getDhikrTodayTotal(activeDhikr.id);
  const [customInput, setCustomInput] = useState(effectiveTarget.toString());
  const [inputError, setInputError] = useState('');

  const isTargetCompleted = todayTotal >= effectiveTarget || dhikrCount >= effectiveTarget;

  const handleToggleHaptics = () => {
    const next = !hapticsOn;
    setHapticsOn(next);
    setHapticEnabled(next);
    if (next) {
      triggerHapticTap();
      showNotification(
        isAr ? 'تم تفعيل الاهتزاز اللمسي الذكي' : 'Haptic feedback enabled',
        'info'
      );
    } else {
      showNotification(
        isAr ? 'تم تعطيل الاهتزاز اللمسي' : 'Haptic feedback disabled',
        'info'
      );
    }
  };

  const handleTapCount = () => {
    const nextCount = dhikrCount + 1;
    const isTargetHit = nextCount >= effectiveTarget;
    const isMilestone =
      nextCount === 33 || nextCount === 100 || (nextCount > 0 && nextCount % 100 === 0);

    if (isTargetHit || isMilestone) {
      triggerHapticMilestone(isTargetHit);
    } else {
      triggerHapticTap();
    }

    incrementDhikr();
  };

  const handleOpenEdit = () => {
    setCustomInput(effectiveTarget.toString());
    setInputError('');
    setIsEditingTarget(true);
  };

  const handleSaveTarget = () => {
    const parsed = parseInt(customInput.trim(), 10);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100000) {
      setInputError(t('targetMustBeValid'));
      return;
    }
    setDhikrTarget(activeDhikr.id, parsed);
    setIsEditingTarget(false);
    setInputError('');
  };

  const handleQuickPreset = (val: number) => {
    setCustomInput(val.toString());
    setDhikrTarget(activeDhikr.id, val);
    setIsEditingTarget(false);
    setInputError('');
  };

  // Filtered Adhkar items for checklist view (Case 46l compliance)
  const filteredItems = DHIKR_ITEMS.filter((item) => {
    if (selectedCategory === 'all') return true;
    return item.category === selectedCategory;
  });

  // Calculate category progress
  const categoryTotalItems = filteredItems.length;
  const categoryCompletedItems = filteredItems.filter((item) => {
    const target = getDhikrTarget(item.id);
    const completed = getDhikrTodayTotal(item.id);
    return completed >= target;
  }).length;
  const categoryProgressPercent =
    categoryTotalItems > 0
      ? Math.round((categoryCompletedItems / categoryTotalItems) * 100)
      : 0;

  const categoriesList: {
    id: DhikrCategoryKey;
    labelAr: string;
    labelEn: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'all', labelAr: 'الكل', labelEn: 'All', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'morning', labelAr: 'أذكار الصباح', labelEn: 'Morning', icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'evening', labelAr: 'أذكار المساء', labelEn: 'Evening', icon: <Sunset className="w-3.5 h-3.5" /> },
    {
      id: 'post_prayer',
      labelAr: 'بعد الصلاة',
      labelEn: 'Post-Prayer',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    { id: 'sleep', labelAr: 'أذكار النوم', labelEn: 'Sleep', icon: <Moon className="w-3.5 h-3.5" /> },
    { id: 'tasbeeh', labelAr: 'تسبيح عام', labelEn: 'Tasbeeh', icon: <Heart className="w-3.5 h-3.5" /> },
  ];

  // Encyclopedia filtered sections
  const visibleSections = useMemo(() => {
    if (selectedEncGroup === 'all' || selectedEncGroup === 'saved') return ENCYCLOPEDIA_SECTIONS;
    return ENCYCLOPEDIA_SECTIONS.filter((s) => s.group === selectedEncGroup);
  }, [selectedEncGroup]);

  // Encyclopedia filtered items
  const filteredEncItems = useMemo(() => {
    let items = searchEncyclopedia(
      searchQuery,
      selectedEncGroup === 'all' || selectedEncGroup === 'saved' ? undefined : selectedEncGroup
    );

    if (selectedEncGroup === 'saved') {
      const savedSet = new Set(savedEncIds);
      items = items.filter((it) => savedSet.has(it.id));
    }

    if (selectedEncSection !== 'all') {
      items = items.filter((it) => it.sectionId === selectedEncSection);
    }
    return items;
  }, [searchQuery, selectedEncGroup, selectedEncSection, savedEncIds]);

  const handleToggleSave = (item: EncItem) => {
    setSavedEncIds((prev) => {
      const exists = prev.includes(item.id);
      const updated = exists ? prev.filter((id) => id !== item.id) : [...prev, item.id];
      try {
        localStorage.setItem('thabat_saved_enc_v1', JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      showNotification(
        exists
          ? isAr
            ? 'تمت الإزالة من المحفوظات'
            : 'Removed from saved'
          : isAr
          ? 'تم الحفظ في المفضلة'
          : 'Saved to favorites',
        'info'
      );
      return updated;
    });
  };

  const handleStartCounting = (item: EncItem) => {
    const matched = DHIKR_ITEMS.find(
      (d) =>
        item.textAr.includes(d.textAr.slice(0, 15)) ||
        d.textAr.includes(item.textAr.slice(0, 15))
    );
    if (matched) {
      selectDhikr(matched);
    }
    setViewMode('misbaha');
  };

  const handleShareEncItem = async (item: EncItem) => {
    const title = isAr ? item.titleAr : item.titleEn;
    const fullText = `${title}\n\n${item.textAr}\n\n${isAr ? 'المصدر: ' : 'Source: '}${item.source}\n\n— عبر تطبيق ثبات`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: fullText,
        });
        return;
      } catch {
        // Fallback
      }
    }
    if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(fullText);
      showNotification(isAr ? 'تم نسخ النص للمشاركة' : 'Copied text for sharing', 'info');
    }
  };

  // Reading mode navigation
  const currentReadingItem = filteredEncItems[readingIndex] || filteredEncItems[0];
  const currentReadingSec = currentReadingItem
    ? ENCYCLOPEDIA_SECTIONS.find((s) => s.id === currentReadingItem.sectionId)
    : undefined;

  const handleNextReadingItem = () => {
    if (readingIndex < filteredEncItems.length - 1) {
      const nextIdx = readingIndex + 1;
      setReadingIndex(nextIdx);
      setReadingCountdown(filteredEncItems[nextIdx]?.repeat || 1);
      triggerHapticTap();
    }
  };

  const handlePrevReadingItem = () => {
    if (readingIndex > 0) {
      const prevIdx = readingIndex - 1;
      setReadingIndex(prevIdx);
      setReadingCountdown(filteredEncItems[prevIdx]?.repeat || 1);
      triggerHapticTap();
    }
  };

  const handleReadingCountdownTap = () => {
    if (readingCountdown > 1) {
      setReadingCountdown((prev) => prev - 1);
      triggerHapticTap();
    } else {
      triggerHapticMilestone(true);
      if (readingIndex < filteredEncItems.length - 1) {
        handleNextReadingItem();
      }
    }
  };

  return (
    <div className="space-y-6 pb-6 select-none" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Top Navigation Mode Tabs (Smart Misbaha vs Adhkar Encyclopedia) */}
      <div className="flex items-center justify-between gap-2 p-1.5 bg-[var(--surface)] rounded-2xl border border-[var(--border)] font-tajawal">
        <button
          type="button"
          onClick={() => setViewMode('misbaha')}
          className={`flex-1 min-h-[44px] px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
            viewMode === 'misbaha'
              ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{isAr ? 'السبحة الذكية' : 'Smart Misbaha'}</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('collection')}
          className={`flex-1 min-h-[44px] px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
            viewMode === 'collection'
              ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          <ListFilter className="w-4 h-4" />
          <span>{isAr ? 'موسوعة الأذكار والأوراد' : 'Adhkar Encyclopedia'}</span>
        </button>
      </div>

      {/* =====================================================================
          VIEW 1: SMART MISBAHA
          ===================================================================== */}
      {viewMode === 'misbaha' && (
        <div className="space-y-6">
          {/* Header Selector Card */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 font-tajawal">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-[var(--text-muted)]">
                {t('changeDhikr')}
              </label>

              {/* Haptic feedback toggle switch */}
              {isHapticSupported() && (
                <button
                  type="button"
                  onClick={handleToggleHaptics}
                  className={`min-h-[44px] px-3 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-colors ${
                    hapticsOn
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)] border-[var(--border-strong)]'
                      : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)]'
                  }`}
                  title={isAr ? 'تفعيل / تعطيل الاهتزاز اللمسي' : 'Toggle Haptic Feedback'}
                >
                  <Vibrate className="w-3.5 h-3.5" />
                  <span>
                    {hapticsOn
                      ? isAr
                        ? 'الاهتزاز مفعل'
                        : 'Haptics ON'
                      : isAr
                      ? 'الاهتزاز معطل'
                      : 'Haptics OFF'}
                  </span>
                </button>
              )}
            </div>

            {/* Horizontal scroll of Dhikr options */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
              {DHIKR_ITEMS.map((item) => {
                const isSelected = activeDhikr.id === item.id;
                const itemTarget = getDhikrTarget(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectDhikr(item)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer font-tajawal ${
                      isSelected
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs scale-105 border border-[var(--border-strong)]'
                        : 'bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--accent-soft)] border border-[var(--border)]'
                    }`}
                  >
                    {isAr ? item.textAr : item.textEn} <span className="font-mono">({itemTarget})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Tasbeeh Counter Interaction Area */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 shadow-sm text-center space-y-6 relative font-tajawal">
            {/* Active Dhikr Display */}
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-amiri font-bold text-[var(--text)] leading-relaxed">
                {activeDhikr.textAr}
              </h2>

              <p className="text-sm font-medium text-[var(--text-muted)] font-mono">
                {activeDhikr.transliteration}
              </p>
              <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                {activeDhikr.meaning}
              </p>
            </div>

            {/* Stats Summary Bar */}
            <div className="flex items-center justify-center gap-3 text-xs font-semibold text-[var(--text)] flex-wrap">
              <div className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center gap-1.5">
                <span className="text-[var(--text-muted)]">{t('todayTotal')}:</span>
                <span className="font-mono text-[var(--accent-fg)] font-bold">{todayTotal}</span>
              </div>

              <button
                type="button"
                onClick={handleOpenEdit}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--accent-soft)] border border-[var(--border)] flex items-center gap-1.5 cursor-pointer transition-colors"
                title={t('editTarget')}
              >
                <Sliders className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span className="text-[var(--text-muted)]">{t('customTarget')}:</span>
                <span className="font-mono font-bold text-[var(--text)]">{effectiveTarget}</span>
              </button>
            </div>

            {/* Big Tap Button Circle with Haptic Feedback */}
            <div className="flex justify-center py-2">
              <button
                type="button"
                onClick={handleTapCount}
                style={{ background: 'var(--hero-bg)', color: 'var(--on-hero)' }}
                className="w-56 h-56 sm:w-64 sm:h-64 rounded-full hover:scale-[1.02] active:scale-95 shadow-md flex flex-col items-center justify-center p-6 border-4 border-[var(--hero-border)] ring-8 ring-[var(--focus-ring)]/15 select-none cursor-pointer group transition-all"
              >
                <span className="text-5xl sm:text-6xl font-extrabold font-mono tracking-wider group-active:scale-105 transition-transform text-[var(--on-hero)]">
                  {dhikrCount}
                </span>
                <span className="text-xs text-[var(--on-hero)] mt-2 font-bold font-tajawal flex items-center gap-1">
                  {hapticsOn && <Vibrate className="w-3 h-3" />}
                  <span>{t('tapToCount')}</span>
                </span>
                <span className="text-xs font-mono text-[var(--on-hero-muted)] mt-1">
                  {t('customTarget')}:{' '}
                  <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                    {dhikrCount} / {effectiveTarget}
                  </span>
                </span>
              </button>
            </div>

            {/* Target Reached Status */}
            {isTargetCompleted && (
              <div className="p-3 bg-[var(--success-soft)] border border-[var(--success)]/40 rounded-xl flex items-center justify-center gap-2 text-xs font-bold text-[var(--success-soft-text)]">
                <CheckCircle2 className="w-4 h-4 text-[var(--success)]" />
                <span>{t('targetReached')}</span>
              </div>
            )}

            {/* Reset Action */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={resetDhikr}
                className="min-h-[44px] min-w-[44px] flex items-center gap-1.5 px-4 py-2 bg-[var(--surface-2)] hover:bg-[var(--accent-soft)] text-[var(--text)] border border-[var(--border)] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('reset')}</span>
              </button>
            </div>
          </div>

          {/* Fadl / Reward Box */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 shadow-xs flex items-start gap-3.5">
            <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-fg)] shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-fg)] mb-0.5">
                {isAr ? 'فضل هذا الذكر وثوابه' : 'Virtue & Spiritual Reward'}
              </h4>
              <p className="text-sm font-medium text-[var(--text)]">
                {isAr ? activeDhikr.rewardAr : activeDhikr.rewardEn}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 2: ADHKAR & HADITH ENCYCLOPEDIA + DAILY TRACKING
          ===================================================================== */}
      {viewMode === 'collection' && (
        <div className="space-y-5 font-tajawal">
          {/* Sub-Tabs: Full Encyclopedia vs Daily Habits Checklist */}
          <div className="flex items-center gap-2 p-1 bg-[var(--surface-2)] rounded-xl border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setCollectionSubTab('encyclopedia')}
              className={`flex-1 min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                collectionSubTab === 'encyclopedia'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{isAr ? 'الموسوعة الكبرى (حصن المسلم والحديث)' : 'Encyclopedia'}</span>
            </button>

            <button
              type="button"
              onClick={() => setCollectionSubTab('checklist')}
              className={`flex-1 min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                collectionSubTab === 'checklist'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'متابعة أوراد اليوم' : 'Daily Checklist'}</span>
            </button>
          </div>

          {/* SUB-VIEW A: FULL AUTHENTIC ENCYCLOPEDIA */}
          {collectionSubTab === 'encyclopedia' && (
            <div className="space-y-4">
              {/* Search Bar */}
              <div className="relative w-full">
                <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 text-[var(--text-muted)] pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isAr
                      ? 'ابحث في الأذكار والأدعية والأحاديث والمصادر...'
                      : 'Search adhkar, duas, hadiths, or sources...'
                  }
                  className="w-full min-h-[44px] ps-10 pe-10 py-2.5 rounded-2xl bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] placeholder:text-[var(--text-muted)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute top-1/2 -translate-y-1/2 end-1.5 w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                    aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Group filter pills */}
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {[
                  { id: 'all' as EncGroupKey, ar: 'جميع الأبواب', en: 'All Groups', icon: <Sparkles className="w-3.5 h-3.5" /> },
                  { id: 'adhkar' as EncGroupKey, ar: 'الأذكار اليومية', en: 'Adhkar', icon: <Sun className="w-3.5 h-3.5" /> },
                  { id: 'duas' as EncGroupKey, ar: 'الأدعية المأثورة', en: 'Prophetic Duas', icon: <Heart className="w-3.5 h-3.5" /> },
                  { id: 'hadith' as EncGroupKey, ar: 'الأحاديث النبوية', en: 'Hadiths', icon: <BookOpen className="w-3.5 h-3.5" /> },
                  { id: 'saved' as EncGroupKey, ar: `المحفوظات (${savedEncIds.length})`, en: `Saved (${savedEncIds.length})`, icon: <Bookmark className="w-3.5 h-3.5" /> },
                ].map((grp) => {
                  const isSel = selectedEncGroup === grp.id;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => {
                        setSelectedEncGroup(grp.id);
                        setSelectedEncSection('all');
                        setReadingIndex(0);
                      }}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                        isSel
                          ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs scale-102 border border-[var(--border-strong)]'
                          : 'bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] border border-[var(--border)]'
                      }`}
                    >
                      {grp.icon}
                      <span>{isAr ? grp.ar : grp.en}</span>
                    </button>
                  );
                })}
              </div>

              {/* Section Pills Carousel */}
              {selectedEncGroup !== 'saved' && (
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEncSection('all');
                      setReadingIndex(0);
                    }}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                      selectedEncSection === 'all'
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)] border-2 border-[var(--border-strong)] font-extrabold shadow-2xs'
                        : 'bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] border border-[var(--border)]'
                    }`}
                  >
                    {isAr ? 'كافة الفصول' : 'All Chapters'}
                  </button>

                  {visibleSections.map((sec) => {
                    const isSecSel = selectedEncSection === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => {
                          setSelectedEncSection(sec.id);
                          setReadingIndex(0);
                        }}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                          isSecSel
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)] border-2 border-[var(--border-strong)] font-extrabold shadow-2xs'
                            : 'bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] border border-[var(--border)]'
                        }`}
                      >
                        <span>{isAr ? sec.titleAr : sec.titleEn}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* View Mode Toggle (List View vs Reading Mode) + Result Counter */}
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)] px-1 gap-2 flex-wrap">
                <span>
                  {isAr
                    ? `يعرض ${filteredEncItems.length} نصاً شرعياً موثقاً`
                    : `Showing ${filteredEncItems.length} authenticated items`}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsReadingMode(false)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-colors ${
                      !isReadingMode
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--border-strong)]'
                        : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]'
                    }`}
                    title={isAr ? 'عرض القائمة' : 'List View'}
                  >
                    <ListFilter className="w-3.5 h-3.5" />
                    <span>{isAr ? 'القائمة' : 'List'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={filteredEncItems.length === 0}
                    onClick={() => {
                      setIsReadingMode(true);
                      setReadingIndex(0);
                      setReadingCountdown(filteredEncItems[0]?.repeat || 1);
                    }}
                    className={`min-h-[44px] px-3 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                      isReadingMode
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--border-strong)]'
                        : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]'
                    }`}
                    title={isAr ? 'وضع القراءة المسترسلة' : 'Reading Mode'}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{isAr ? 'وضع القراءة' : 'Reading'}</span>
                  </button>
                </div>
              </div>

              {/* Empty state */}
              {filteredEncItems.length === 0 && (
                <div className="p-8 text-center bg-[var(--surface)] rounded-2xl border border-[var(--border)] space-y-2">
                  <p className="text-sm font-bold text-[var(--text)]">
                    {selectedEncGroup === 'saved'
                      ? isAr
                        ? 'لا توجد عناصر محفوظة في المفضلة بعد'
                        : 'No saved items in favorites yet'
                      : isAr
                      ? 'لم يتم العثور على نتائج مطابقة'
                      : 'No matching results found'}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {selectedEncGroup === 'saved'
                      ? isAr
                        ? 'اضغط على أيقونة الإشارة المرجعية في أي بطاقة لحفظها هنا'
                        : 'Tap the bookmark icon on any card to save it here'
                      : isAr
                      ? 'جرّب البحث بكلمات أخرى أو اختر فصلاً آخر من القائمة أعلاه'
                      : 'Try different search keywords or choose another chapter'}
                  </p>
                </div>
              )}

              {/* READING MODE: Single card at a time with Navigation & Countdown */}
              {isReadingMode && currentReadingItem && (
                <div className="flex flex-col gap-3">
                  {/* Reading Navigation Header */}
                  <div className="flex items-center justify-between gap-2 p-3 bg-[var(--surface)] rounded-2xl border border-[var(--border)]">
                    <button
                      type="button"
                      disabled={readingIndex === 0}
                      onClick={handlePrevReadingItem}
                      className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-[var(--border)] text-xs font-bold flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--accent-fg)] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                      aria-label={isAr ? 'الذكر السابق' : 'Previous dhikr'}
                    >
                      {isRTL ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                      <span>{isAr ? 'السابق' : 'Prev'}</span>
                    </button>

                    <div className="flex flex-col items-center text-center">
                      <span className="text-xs font-bold text-[var(--text)]">
                        {isAr
                          ? `الذكر ${toArabicNumeral(readingIndex + 1)} من ${toArabicNumeral(filteredEncItems.length)}`
                          : `Item ${readingIndex + 1} of ${filteredEncItems.length}`}
                      </span>

                      {currentReadingItem.repeat && currentReadingItem.repeat > 1 && (
                        <button
                          type="button"
                          onClick={handleReadingCountdownTap}
                          className="mt-1 h-7 px-3 rounded-full text-xs font-bold bg-[var(--accent-soft)] text-[var(--accent-soft-text)] hover:opacity-90 active:scale-95 transition-all flex items-center gap-1 cursor-pointer select-none"
                          title={isAr ? 'اضغط للعد التنازلي' : 'Tap to decrement count'}
                          aria-label={isAr ? 'اضغط للعد التنازلي' : 'Tap to decrement count'}
                        >
                          <span>{isAr ? 'المتبقي:' : 'Left:'}</span>
                          <span className="font-mono text-sm">{toArabicNumeral(readingCountdown)}</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={readingIndex >= filteredEncItems.length - 1}
                      onClick={handleNextReadingItem}
                      className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-[var(--border)] text-xs font-bold flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--accent-fg)] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                      aria-label={isAr ? 'الذكر التالي' : 'Next dhikr'}
                    >
                      <span>{isAr ? 'التالي' : 'Next'}</span>
                      {isRTL ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Active Card */}
                  <EncItemCard
                    item={currentReadingItem}
                    index={readingIndex}
                    sectionTitle={isAr ? currentReadingSec?.titleAr : currentReadingSec?.titleEn}
                    showSectionName={selectedEncSection === 'all' || !!searchQuery || selectedEncGroup === 'saved'}
                    isActive={true}
                    isSaved={savedEncIds.includes(currentReadingItem.id)}
                    onStartCounting={handleStartCounting}
                    onToggleSave={handleToggleSave}
                    onShare={handleShareEncItem}
                  />
                </div>
              )}

              {/* LIST VIEW: Vertical gap-3 between cards */}
              {!isReadingMode && filteredEncItems.length > 0 && (
                <div className="flex flex-col gap-3">
                  {filteredEncItems.map((item, idx) => {
                    const sec = ENCYCLOPEDIA_SECTIONS.find((s) => s.id === item.sectionId);
                    return (
                      <EncItemCard
                        key={item.id}
                        item={item}
                        index={idx}
                        sectionTitle={isAr ? sec?.titleAr : sec?.titleEn}
                        showSectionName={selectedEncSection === 'all' || !!searchQuery || selectedEncGroup === 'saved'}
                        isActive={false}
                        isSaved={savedEncIds.includes(item.id)}
                        onStartCounting={handleStartCounting}
                        onToggleSave={handleToggleSave}
                        onShare={handleShareEncItem}
                      />
                    );
                  })}
                </div>
              )}

              {/* Bottom Notice for Religious Text Integrity */}
              <footer className="mt-6 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-center text-xs text-[var(--text-muted)] space-y-1">
                <p className="font-tajawal font-medium text-[var(--text)]">
                  {isAr
                    ? 'النصوص منقولة من حصن المسلم ومصادر الحديث المعتمدة، وللتأكد راجع الكتب الأصلية.'
                    : 'Texts are sourced from Hisn al-Muslim and authenticated Hadith collections. Please refer to original references for verification.'}
                </p>
                <p className="text-[11px]">
                  {isAr
                    ? 'تحت إشراف علمي وتحقيق دقيق للأسانيد والأحاديث الصحيحة والحسنة.'
                    : 'Carefully curated from verified open Islamic collections.'}
                </p>
              </footer>
            </div>
          )}

          {/* SUB-VIEW B: DAILY CHECKLIST & CATEGORIZED TRACKING */}
          {collectionSubTab === 'checklist' && (
            <div className="space-y-4">
              {/* Category Filter Pills */}
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                {categoriesList.map((cat) => {
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs scale-102 border border-[var(--border-strong)]'
                          : 'bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] border border-[var(--border)]'
                      }`}
                    >
                      {cat.icon}
                      <span>{isAr ? cat.labelAr : cat.labelEn}</span>
                    </button>
                  );
                })}
              </div>

              {/* Category Progress Summary Card */}
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-[var(--text)]">
                  <span>
                    {isAr
                      ? `أكملت ${categoryCompletedItems} من ${categoryTotalItems} أذكار اليوم`
                      : `Completed ${categoryCompletedItems} of ${categoryTotalItems} adhkar today`}
                  </span>
                  <span className="font-mono text-[var(--accent-fg)]">
                    {categoryProgressPercent}%
                  </span>
                </div>

                <div className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] h-2.5 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${categoryProgressPercent}%` }}
                    className="h-full bg-[var(--primary)] rounded-full transition-all duration-500"
                  />
                </div>
              </div>

              {/* Cards List for Selected Category (filteredItems) */}
              <div className="flex flex-col gap-3">
                {filteredItems.map((item) => {
                  const target = getDhikrTarget(item.id);
                  const count = getDhikrTodayTotal(item.id);
                  const isDone = count >= target;

                  return (
                    <div
                      key={item.id}
                      className={`p-4 sm:p-5 rounded-2xl border transition-all space-y-3 ${
                        isDone
                          ? 'bg-[var(--success-soft)]/30 border-[var(--success)]/40'
                          : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            {item.categoryAr && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)]">
                                {isAr ? item.categoryAr : item.categoryEn}
                              </span>
                            )}
                            {isDone && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-[var(--success-soft)] text-[var(--success-soft-text)]">
                                <Check className="w-3 h-3 stroke-[3]" />
                                <span>{isAr ? 'مكتمل' : 'Completed'}</span>
                              </span>
                            )}
                          </div>

                          <p className="text-base sm:text-lg font-amiri font-bold text-[var(--text)] leading-relaxed pt-1">
                            {item.textAr}
                          </p>

                          <p className="text-xs text-[var(--text-muted)]">
                            {item.meaning}
                          </p>
                        </div>
                      </div>

                      {/* Reward note */}
                      <div className="text-xs text-[var(--accent-soft-text)] bg-[var(--accent-soft)] p-2.5 rounded-xl border border-[var(--border-subtle)]">
                        <span className="font-bold">{isAr ? 'الفضل: ' : 'Reward: '}</span>
                        <span>{isAr ? item.rewardAr : item.rewardEn}</span>
                      </div>

                      {/* Bottom Counter Bar & Actions */}
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)] flex-wrap">
                        <div className="flex items-center gap-2 text-xs font-mono font-bold text-[var(--text)]">
                          <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                            {count} / {target}
                          </span>
                          <span className="text-[11px] font-tajawal text-[var(--text-muted)] font-normal">
                            ({Math.min(100, Math.round((count / target) * 100))}%)
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              selectDhikr(item);
                              const nextCount = count + 1;
                              const hit = nextCount >= target;
                              if (hit || nextCount === 33 || nextCount === 100) {
                                triggerHapticMilestone(hit);
                              } else {
                                triggerHapticTap();
                              }
                              incrementDhikr();
                            }}
                            className="min-h-[44px] min-w-[44px] px-3.5 py-1.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>+1</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              selectDhikr(item);
                              setViewMode('misbaha');
                            }}
                            className="min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--accent-soft)] text-[var(--text)] border border-[var(--border)] text-xs font-semibold cursor-pointer transition-colors"
                          >
                            {isAr ? 'السبحة' : 'Misbaha'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Target Customization Modal / Dialog */}
      <ModalShell
        open={isEditingTarget}
        onClose={() => setIsEditingTarget(false)}
        variant="sheet"
        maxWidthClass="max-w-sm"
        dir={isAr ? 'rtl' : 'ltr'}
        title={`${t('editTarget')} - ${isAr ? activeDhikr.textAr : activeDhikr.textEn}`}
        bodyClassName="p-5 space-y-4"
      >
        {/* Quick preset buttons */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            {isAr ? 'خيارات سريعة:' : 'Quick Presets:'}
          </span>
          <div className="flex gap-2">
            {[33, 100, 500, 1000].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => handleQuickPreset(val)}
                className="flex-1 min-h-[44px] py-1.5 text-xs font-bold rounded-lg bg-[var(--surface-2)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-soft-text)] text-[var(--text)] transition-colors cursor-pointer border border-[var(--border)]"
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        {/* Manual input */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[var(--text-muted)]">
            {t('customTarget')} (1 - 100,000):
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              max="100000"
              value={customInput}
              onChange={(e) => {
                setCustomInput(e.target.value);
                setInputError('');
              }}
              className="flex-1 min-h-[44px] px-3 py-2 text-sm rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] font-mono focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
              dir="ltr"
            />
            <button
              type="button"
              onClick={handleSaveTarget}
              className="min-h-[44px] px-4 py-2 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
            >
              <Check className="w-4 h-4" />
              <span>{t('save')}</span>
            </button>
          </div>
          {inputError && (
            <p className="text-xs text-[var(--danger-soft-text)] font-medium">{inputError}</p>
          )}
        </div>
      </ModalShell>
    </div>
  );
};
