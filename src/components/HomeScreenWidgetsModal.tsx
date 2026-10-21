import React, { useState, useEffect } from 'react';
import {
  X,
  LayoutGrid,
  Sparkles,
  Flame,
  Clock,
  Copy,
  Check,
  Smartphone,
  Share2,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getCachedWidgetData,
  syncWidgetData,
  CompleteWidgetData,
} from '../lib/widgetService';

interface HomeScreenWidgetsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type WidgetTab = 'verse' | 'progress' | 'prayer';

export const HomeScreenWidgetsModal: React.FC<HomeScreenWidgetsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { lang, isRTL, streaks, tasks } = useApp();
  const [activeTab, setActiveTab] = useState<WidgetTab>('verse');
  const [copiedJson, setCopiedJson] = useState(false);
  const [widgetData, setWidgetData] = useState<CompleteWidgetData>(() => getCachedWidgetData());

  const completedCount = tasks.filter((t) => t.completed).length;
  const isAr = lang === 'ar';

  useEffect(() => {
    if (isOpen) {
      const synced = syncWidgetData(streaks.currentStreak, completedCount, tasks.length);
      setWidgetData(synced);
    }
  }, [isOpen, streaks.currentStreak, completedCount, tasks.length]);

  if (!isOpen) return null;

  const handleCopyJson = async () => {
    try {
      const dataToCopy =
        activeTab === 'verse'
          ? widgetData.dailyVerse
          : activeTab === 'progress'
          ? widgetData.thabatProgress
          : widgetData.nextPrayerCountdown;

      await navigator.clipboard.writeText(JSON.stringify(dataToCopy, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2500);
    } catch {
      // Fallback
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      dir={isRTL ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FAF6EE] dark:bg-[#0B1528] border border-[#D8BD7B]/40 dark:border-[#1E2D4A] rounded-3xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8DECF] dark:border-[#1E2D4A] flex items-center justify-between bg-[#F4EBDD]/60 dark:bg-[#111C33]/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#123F35] text-[#D8BD7B] flex items-center justify-center shadow-xs">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal">
                {isAr ? 'ودجات الشاشة الرئيسية' : 'Home Screen Widgets'}
              </h2>
              <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal">
                {isAr ? 'عناصر تفاعلية واختصارات سريعة لشاشتك' : 'Interactive widgets & shortcuts for your device'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#5A6D65] dark:text-slate-400 hover:bg-[#EADBCC] dark:hover:bg-[#1E2D4A] cursor-pointer transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="p-3 bg-[#FAF6EE] dark:bg-[#0B1528] border-b border-[#E8DECF] dark:border-[#1E2D4A] flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('verse')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'verse'
                ? 'bg-[#123F35] text-white shadow-xs'
                : 'text-[#5A6D65] dark:text-slate-400 hover:bg-[#F4EBDD] dark:hover:bg-[#15223E]'
            }`}
          >
            <Sparkles className="w-4 h-4 text-[#D8BD7B]" />
            <span>{isAr ? 'آية اليوم' : 'Daily Verse'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('progress')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'progress'
                ? 'bg-[#123F35] text-white shadow-xs'
                : 'text-[#5A6D65] dark:text-slate-400 hover:bg-[#F4EBDD] dark:hover:bg-[#15223E]'
            }`}
          >
            <Flame className="w-4 h-4 text-amber-400" />
            <span>{isAr ? 'تقدم ثبات' : 'Thabat Progress'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('prayer')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'prayer'
                ? 'bg-[#123F35] text-white shadow-xs'
                : 'text-[#5A6D65] dark:text-slate-400 hover:bg-[#F4EBDD] dark:hover:bg-[#15223E]'
            }`}
          >
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>{isAr ? 'عدّاد الصلاة' : 'Prayer Time'}</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Live Widget Simulation Box */}
          <div className="text-center">
            <span className="text-[11px] uppercase tracking-wider text-[#7A8C84] dark:text-slate-400 font-semibold">
              {isAr ? 'معاينة مباشرة للودجت' : 'Live Widget Preview'}
            </span>
          </div>

          {activeTab === 'verse' && (
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#123F35] via-[#0E342B] to-[#08221B] text-white p-5 shadow-lg border border-[#D8BD7B]/40">
              <div className="flex items-center justify-between mb-3 text-xs text-[#D8BD7B]">
                <div className="flex items-center gap-1.5 font-bold">
                  <Sparkles className="w-4 h-4" />
                  <span>ثبات • آية اليوم</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px]">
                  {widgetData.dailyVerse.surahNameAr} {widgetData.dailyVerse.ayahNumber}
                </span>
              </div>
              <p className="font-amiri text-base sm:text-lg leading-loose text-center my-3 text-emerald-50">
                «{widgetData.dailyVerse.textAr}»
              </p>
              <p className="text-xs text-emerald-200/80 text-center italic line-clamp-2">
                "{widgetData.dailyVerse.textEn}"
              </p>
              <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-emerald-300">
                <span>{widgetData.dailyVerse.theme}</span>
                <span className="opacity-75">{isAr ? 'تحديث تلقائي يومي' : 'Daily Auto-Refresh'}</span>
              </div>
            </div>
          )}

          {activeTab === 'progress' && (
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#020617] text-white p-5 shadow-lg border border-amber-500/30">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Flame className="w-4 h-4 fill-amber-400" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">{isAr ? 'استقامة ثبات' : 'Thabat Streak'}</h4>
                    <p className="text-[11px] text-amber-400 font-bold">
                      {widgetData.thabatProgress.streakDays} {isAr ? 'أيام متتالية' : 'Days Streak'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-white font-mono">{widgetData.thabatProgress.percent}%</span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden mb-3 border border-slate-700">
                <div
                  className="bg-gradient-to-r from-amber-400 to-emerald-400 h-2.5 rounded-full transition-all duration-500"
                  style={{ width: `${widgetData.thabatProgress.percent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>{isAr ? widgetData.thabatProgress.ratioStringAr : widgetData.thabatProgress.ratioStringEn}</span>
                <span className="text-emerald-400 text-[11px] font-medium">
                  {isAr ? widgetData.thabatProgress.statusAr : widgetData.thabatProgress.statusEn}
                </span>
              </div>
            </div>
          )}

          {activeTab === 'prayer' && (
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B2A22] via-[#123F35] to-[#1C4D42] text-white p-5 shadow-lg border border-emerald-400/30">
              <div className="flex items-center justify-between mb-3 text-xs text-emerald-200">
                <div className="flex items-center gap-1.5 font-bold">
                  <Clock className="w-4 h-4 text-[#D8BD7B]" />
                  <span>{isAr ? 'الصلاة القادمة' : 'Upcoming Prayer'}</span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[#D8BD7B]/20 text-[#D8BD7B] font-mono text-[11px]">
                  {widgetData.nextPrayerCountdown.nextPrayerTime}
                </span>
              </div>

              <div className="text-center py-2">
                <h3 className="text-2xl font-bold font-tajawal text-white">
                  {isAr
                    ? widgetData.nextPrayerCountdown.nextPrayerNameAr
                    : widgetData.nextPrayerCountdown.nextPrayerNameEn}
                </h3>
                <p className="text-xs text-emerald-200 mt-1 font-medium">
                  {isAr
                    ? widgetData.nextPrayerCountdown.remainingFormattedAr
                    : widgetData.nextPrayerCountdown.remainingFormattedEn}
                </p>
              </div>

              <div className="grid grid-cols-5 gap-1 pt-3 border-t border-white/10 text-center text-[10px]">
                <div className="bg-white/5 rounded-lg py-1">
                  <p className="text-emerald-300">{isAr ? 'فجر' : 'Fajr'}</p>
                  <p className="font-mono text-white mt-0.5">{widgetData.nextPrayerCountdown.fajr}</p>
                </div>
                <div className="bg-white/5 rounded-lg py-1">
                  <p className="text-emerald-300">{isAr ? 'ظهر' : 'Dhuhr'}</p>
                  <p className="font-mono text-white mt-0.5">{widgetData.nextPrayerCountdown.dhuhr}</p>
                </div>
                <div className="bg-white/5 rounded-lg py-1">
                  <p className="text-emerald-300">{isAr ? 'عصر' : 'Asr'}</p>
                  <p className="font-mono text-white mt-0.5">{widgetData.nextPrayerCountdown.asr}</p>
                </div>
                <div className="bg-white/5 rounded-lg py-1">
                  <p className="text-emerald-300">{isAr ? 'مغرب' : 'Maghrib'}</p>
                  <p className="font-mono text-white mt-0.5">{widgetData.nextPrayerCountdown.maghrib}</p>
                </div>
                <div className="bg-white/5 rounded-lg py-1">
                  <p className="text-emerald-300">{isAr ? 'عشاء' : 'Isha'}</p>
                  <p className="font-mono text-white mt-0.5">{widgetData.nextPrayerCountdown.isha}</p>
                </div>
              </div>
            </div>
          )}

          {/* Integration / How to Use Guide */}
          <div className="bg-[#F4EBDD]/80 dark:bg-[#132038] rounded-2xl p-4 border border-[#E8DECF] dark:border-[#1E2D4A] space-y-2 text-xs text-[#26312D] dark:text-slate-300">
            <h4 className="font-bold text-sm text-[#123F35] dark:text-emerald-300 flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#D8BD7B]" />
              <span>{isAr ? 'طريقة تثبيت الودجت على جهازك:' : 'How to Add to Home Screen:'}</span>
            </h4>
            <ul className="space-y-1.5 list-disc list-inside text-xs leading-relaxed">
              {isAr ? (
                <>
                  <li>
                    <strong>أندرويد:</strong> ثبّت التطبيق عبر زر "تثبيت التطبيق"، ثم اضغط مطولاً على الشاشة واختر
                    "عناصر واجهة المستخدم (Widgets)".
                  </li>
                  <li>
                    <strong>آيفون (iOS):</strong> أضف التطبيق للشاشة الرئيسية عبر متصفح سفاري (زر مشاركة ثم "إضافة إلى
                    الصفحة الرئيسية").
                  </li>
                  <li>
                    <strong>تطبيقات Widgy / Scriptable:</strong> يمكنك نسخ كود JSON بالأسفل واستخدامه مباشرة في أي
                    تطبيق ودجات مخصص!
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <strong>Android:</strong> Install Thabat PWA, then long-press on home screen and select Widgets.
                  </li>
                  <li>
                    <strong>iOS:</strong> In Safari, tap Share → "Add to Home Screen" to enable quick shortcuts.
                  </li>
                  <li>
                    <strong>Custom Widget Apps:</strong> Copy the JSON payload below to integrate with Scriptable or Widgy!
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[#E8DECF] dark:border-[#1E2D4A] bg-[#F4EBDD]/60 dark:bg-[#111C33]/60 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyJson}
            className="flex-1 py-2.5 px-4 rounded-xl bg-white dark:bg-[#1E2D4A] hover:bg-stone-50 dark:hover:bg-[#25375A] border border-[#D8BD7B]/50 dark:border-slate-700 text-[#123F35] dark:text-slate-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {copiedJson ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span>{isAr ? 'تم نسخ الـ JSON!' : 'Copied JSON!'}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#D8BD7B]" />
                <span>{isAr ? 'نسخ بيانات الودجت (JSON)' : 'Copy Widget JSON'}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-5 rounded-xl bg-[#123F35] hover:bg-[#195447] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
          >
            {isAr ? 'إغلاق' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
};
