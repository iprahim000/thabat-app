import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Plus,
  Flame,
  BookOpen,
  Sparkles,
  Heart,
  Moon,
  ShieldCheck,
  PlusCircle,
  Trash2,
  Check,
  Share2,
  Pencil,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DAILY_INSPIRATIONS, GOALS, getDailyInspiration } from '../data/initialData';
import { DailyTask } from '../types';
import { StreakCalendar } from '../components/StreakCalendar';
import { PrayerTimesCard } from '../components/PrayerTimesCard';

export const TodayScreen: React.FC = () => {
  const {
    tasks,
    toggleTask,
    incrementTaskCount,
    addNewTask,
    updateTask,
    deleteTask,
    streaks,
    profile,
    t,
    lang,
    isRTL,
    navigateTo,
  } = useApp();

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTask, setEditingTask] = useState<DailyTask | null>(null);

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

  // Deterministic date-based daily inspiration
  const inspiration = getDailyInspiration();
  const completedCount = tasks.filter((t) => t.completed).length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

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

  const currentGoal = GOALS.find((g) => g.id === profile.selectedGoal) || GOALS[0];

  return (
    <div className="space-y-6 pb-6" dir={isRTL ? 'rtl' : 'ltr'}>
      
      {/* Daily Spiritual Inspiration Card */}
      <div className="bg-gradient-to-br from-[#123F35] via-[#164E41] to-[#0D3028] text-white rounded-3xl p-6 sm:p-7 shadow-md relative overflow-hidden border border-[#D8BD7B]/30 font-tajawal">
        <div className="relative z-10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#1D5B4D]/70 text-[#FAF4EB] border border-[#D8BD7B]/30 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-[#D8BD7B]" />
              <span>{lang === 'ar' ? 'آية وتذكرة اليوم' : 'Daily Contemplation'}</span>
            </span>

            <div className="flex items-center gap-1.5 bg-black/25 px-3.5 py-1.5 rounded-full text-xs text-[#D8BD7B] font-bold border border-[#D8BD7B]/30 font-mono">
              <Flame className="w-3.5 h-3.5" />
              <span>{streaks.currentStreak} {t('days')}</span>
            </div>
          </div>

          <p className="text-base sm:text-lg font-amiri font-bold leading-relaxed pt-2 text-[#FAF4EB]">
            «{lang === 'ar' ? inspiration.textAr : inspiration.textEn}»
          </p>
          <p className="text-xs text-emerald-100 font-medium font-tajawal">
            {lang === 'ar' ? inspiration.referenceAr : inspiration.referenceEn}
          </p>
        </div>
      </div>

      {/* Visual Streak Calendar & Milestone Celebrations */}
      <StreakCalendar />

      {/* Prayer Times & Reminder Notifications */}
      <PrayerTimesCard />

      {/* Today's Completion Summary Card */}
      <div className="spiritual-card rounded-2xl p-5 shadow-xs font-tajawal">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-bold text-[#123F35] dark:text-[#F1F5F9] text-base">
              {t('todayTasks')}
            </h3>
            <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8] mt-0.5 font-tajawal">
              {completedCount} / {tasks.length} {t('tasksSummary')} ({progressPercent}%)
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="min-h-[44px] flex items-center gap-1.5 px-3.5 py-2 bg-[#123F35] hover:bg-[#195447] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#FAF4EB] rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{t('addCustomTask')}</span>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-[#EADBCC]/50 dark:bg-[#1E2D4A] h-2.5 rounded-full overflow-hidden">
          <div
            style={{ width: `${progressPercent}%` }}
            className="h-full bg-gradient-to-r from-[#123F35] to-[#2D836E] dark:from-emerald-500 dark:to-teal-400 rounded-full transition-all duration-500"
          />
        </div>

        {progressPercent === 100 && (
          <div className="mt-3 p-3 bg-[#FAF6EE] dark:bg-emerald-950/40 border border-[#D8BD7B] dark:border-emerald-800 rounded-xl flex items-center gap-2 text-xs text-[#123F35] dark:text-emerald-200 font-medium">
            <CheckCircle2 className="w-4 h-4 text-[#D8BD7B]" />
            <span>{t('allDoneToday')}</span>
          </div>
        )}
      </div>

      {/* Tasks List */}
      <div className="space-y-3 font-tajawal">
        {tasks.map((task) => {
          const isDone = task.completed;
          return (
            <div
              key={task.id}
              className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                isDone
                  ? 'bg-[#F4EBDD]/50 dark:bg-[#111D35]/70 border-[#D8BD7B]/40 dark:border-emerald-800/40 text-[#5A6D65] dark:text-[#94A3B8]'
                  : 'bg-white dark:bg-[#111D35] border-[#E8DECF] dark:border-[#1E2D4A] text-[#123F35] dark:text-[#F1F5F9] hover:border-[#D8BD7B]/50 shadow-2xs'
              }`}
            >
              {/* Checkbox & Title */}
              <div
                onClick={() => toggleTask(task.id)}
                className="flex items-center gap-3.5 flex-1 cursor-pointer select-none min-h-[44px]"
              >
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all shrink-0 ${
                    isDone
                      ? 'bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs scale-105'
                      : 'border-2 border-[#D8BD7B]/70 dark:border-slate-500 hover:border-[#123F35] bg-white/70 dark:bg-slate-800/70'
                  }`}
                >
                  {isDone && <Check className="w-4 h-4 stroke-[3]" />}
                </div>

                <div className="flex-1">
                  <span
                    className={`text-sm sm:text-base font-bold block ${
                      isDone ? 'line-through text-[#5A6D65] dark:text-slate-400 decoration-[#D8BD7B]/70' : 'text-[#123F35] dark:text-[#F1F5F9]'
                    }`}
                  >
                    {lang === 'ar' ? task.titleAr : task.title}
                  </span>

                  {task.targetCount && (
                    <span className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-mono mt-0.5 inline-block">
                      <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                        {task.currentCount || 0} / {task.targetCount}
                      </span>{' '}
                      {lang === 'ar' ? task.unitAr : task.unit}
                    </span>
                  )}

                  {task.category === 'quran' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigateTo('quran');
                      }}
                      className="ms-2 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#123F35] dark:text-[#D8BD7B] bg-[#F4EBDD] dark:bg-[#15223E] border border-[#D8BD7B]/40 rounded-lg hover:bg-[#EADBCC] cursor-pointer"
                      title="فتح المصحف الشريف"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#123F35] dark:text-[#D8BD7B]" />
                      <span>{lang === 'ar' ? 'فتح المصحف' : 'Open Mushaf'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Task Counter buttons if it has counter */}
              {task.targetCount && !isDone && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => incrementTaskCount(task.id, 1)}
                    className="min-h-[44px] min-w-[44px] px-3 py-1.5 text-xs font-bold rounded-xl bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-300 hover:bg-[#D8BD7B]/30 border border-[#D8BD7B]/30 cursor-pointer flex items-center justify-center font-mono"
                  >
                    +1
                  </button>
                  {task.targetCount >= 50 && (
                    <button
                      type="button"
                      onClick={() => incrementTaskCount(task.id, 10)}
                      className="min-h-[44px] min-w-[44px] px-3 py-1.5 text-xs font-bold rounded-xl bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-300 hover:bg-[#D8BD7B]/30 border border-[#D8BD7B]/30 cursor-pointer flex items-center justify-center font-mono"
                    >
                      +10
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center gap-1">
                {/* Edit Habit button */}
                <button
                  type="button"
                  onClick={() => handleStartEdit(task)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-emerald-600 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer transition-colors"
                  title={lang === 'ar' ? 'تعديل المهمة أو الورد' : 'Edit Habit'}
                  aria-label={lang === 'ar' ? 'تعديل الورد' : 'Edit Habit'}
                >
                  <Pencil className="w-4 h-4" />
                </button>

                {/* Delete Task button */}
                <button
                  type="button"
                  onClick={() => deleteTask(task.id)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer transition-colors"
                  title={lang === 'ar' ? 'حذف المهمة' : 'Delete Task'}
                  aria-label={lang === 'ar' ? 'حذف المهمة' : 'Delete Task'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {t('addCustomTask')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick suggested deeds */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#5A6D65] dark:text-slate-400 block">
                {lang === 'ar' ? 'طاعات مقترحة:' : 'Suggested Deeds:'}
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

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === 'ar' ? 'عنوان الطاعة / العادة' : 'Habit Title'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('taskTitlePlaceholder')}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('taskCategoryPlaceholder')}
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-tajawal"
                >
                  <option value="salah">{lang === 'ar' ? 'صلاة ونوافل' : 'Salah & Sunnah'}</option>
                  <option value="quran">{lang === 'ar' ? 'قرآن كريم' : 'Holy Quran'}</option>
                  <option value="dhikr">{lang === 'ar' ? 'أذكار ودعاء' : 'Dhikr & Dua'}</option>
                  <option value="charity">{lang === 'ar' ? 'صدقة وإحسان' : 'Charity & Good Deeds'}</option>
                  <option value="knowledge">{lang === 'ar' ? 'طلب علم نافع' : 'Seeking Knowledge'}</option>
                  <option value="habit">{lang === 'ar' ? 'عادة صالحة' : 'Good Habit'}</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="hasTargetCheck"
                  checked={hasTarget}
                  onChange={(e) => setHasTarget(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <label htmlFor="hasTargetCheck" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {lang === 'ar' ? 'تحديد هدف عددي (مثل صفحات أو مرات)' : 'Set numeric target (e.g. pages or repetitions)'}
                </label>
              </div>

              {hasTarget && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">
                      {lang === 'ar' ? 'الهدف' : 'Target'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={targetNum}
                      onChange={(e) => setTargetNum(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">
                      {lang === 'ar' ? 'الوحدة (مثال: صفحة)' : 'Unit (e.g. times)'}
                    </label>
                    <input
                      type="text"
                      placeholder="مرات / pages"
                      value={unitStr}
                      onChange={(e) => setUnitStr(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm shadow-xs cursor-pointer"
                >
                  {t('add')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[44px] py-2.5 px-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm cursor-pointer"
                >
                  {t('cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {lang === 'ar' ? 'تعديل المهمة أو العادة' : 'Edit Habit'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === 'ar' ? 'عنوان الطاعة / العادة' : 'Habit Title'}
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('taskCategoryPlaceholder')}
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-tajawal"
                >
                  <option value="salah">{lang === 'ar' ? 'صلاة ونوافل' : 'Salah & Sunnah'}</option>
                  <option value="quran">{lang === 'ar' ? 'قرآن كريم' : 'Holy Quran'}</option>
                  <option value="dhikr">{lang === 'ar' ? 'أذكار ودعاء' : 'Dhikr & Dua'}</option>
                  <option value="charity">{lang === 'ar' ? 'صدقة وإحسان' : 'Charity & Good Deeds'}</option>
                  <option value="knowledge">{lang === 'ar' ? 'طلب علم نافع' : 'Seeking Knowledge'}</option>
                  <option value="habit">{lang === 'ar' ? 'عادة صالحة' : 'Good Habit'}</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="editHasTargetCheckToday"
                  checked={editHasTarget}
                  onChange={(e) => setEditHasTarget(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <label htmlFor="editHasTargetCheckToday" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {lang === 'ar' ? 'تحديد هدف عددي' : 'Set numeric target'}
                </label>
              </div>

              {editHasTarget && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">
                      {lang === 'ar' ? 'الهدف' : 'Target'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={editTargetNum}
                      onChange={(e) => setEditTargetNum(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">
                      {lang === 'ar' ? 'الوحدة' : 'Unit'}
                    </label>
                    <input
                      type="text"
                      placeholder="مرات / pages"
                      value={editUnitStr}
                      onChange={(e) => setEditUnitStr(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm shadow-xs cursor-pointer"
                >
                  {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="min-h-[44px] py-2.5 px-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm cursor-pointer"
                >
                  {t('cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
