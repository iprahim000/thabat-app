import React, { useState } from 'react';
import {
  User,
  Moon,
  Sun,
  Sparkles,
  Bell,
  Trash2,
  CheckCircle,
  MessageCircle,
  Copy,
  Check,
  ShieldCheck,
  ChevronRight,
  Target,
  Award,
  Flame,
  Trophy,
  Activity,
  CheckCircle2,
  Info,
  Flag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GOALS } from '../data/initialData';
import { BrandLogo } from '../components/BrandLogo';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const MyAccountScreen: React.FC = () => {
  const {
    profile,
    updateProfile,
    lang,
    setLang,
    theme,
    setTheme,
    streaks,
    completedTasksCount,
    challenges,
    t,
    navigateTo,
    resetAllData,
  } = useApp();

  const [copied, setCopied] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name || '');
  const [nameSavedFeedback, setNameSavedFeedback] = useState(false);

  React.useEffect(() => {
    setNameInput(profile.name || '');
  }, [profile.name]);

  const handleSaveName = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      // Revert if empty to avoid accidental erasure of valid saved name
      setNameInput(profile.name || '');
      return;
    }
    if (trimmed !== profile.name) {
      updateProfile({ name: trimmed });
      setNameSavedFeedback(true);
      setTimeout(() => setNameSavedFeedback(false), 2000);
    }
  };

  // Ibrahim Al-Khalil Details
  const creatorName = "Ibrahim Al‑Khalil";
  const creatorNameAr = "إبراهيم الخليل";
  const whatsappNumber = "+20 1554412168";
  const cleanNumber = "201554412168";
  const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
    lang === 'ar'
      ? 'السلام عليكم ورحمة الله وبركاته يا أخ إبراهيم، أتواصل معك بخصوص تطبيق استقامة...'
      : 'Salam alaykum Ibrahim, I am contacting you regarding Istiqama app...'
  )}`;

  const currentGoalObj = GOALS.find((g) => g.id === profile.selectedGoal) || GOALS[0];

  const handleCopyWhatsApp = () => {
    navigator.clipboard.writeText(whatsappNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const completedChallengesCount = challenges.filter(
    (c) => c.completedDays.length === c.daysTotal
  ).length;

  return (
    <div className="space-y-6 pb-6 select-none" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      
      {/* User Header Profile Card */}
      <div className="bg-gradient-to-br from-[#123F35] via-[#164E41] to-[#0D3028] text-white rounded-3xl p-6 sm:p-8 shadow-md relative overflow-hidden border border-[#D8BD7B]/30 font-tajawal">
        <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 rounded-full bg-[#1D5B4D]/30 blur-2xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-5 text-center md:text-start">
          
          <div className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-md border border-[#D8BD7B]/30 flex items-center justify-center shadow-inner shrink-0">
            <User className="w-10 h-10 text-[#FAF4EB]" />
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-semibold bg-[#1D5B4D]/70 text-[#FAF4EB] border border-[#D8BD7B]/30">
                <ShieldCheck className="w-3.5 h-3.5 text-[#D8BD7B]" />
                <span>{lang === 'ar' ? 'الملف الشخصي' : 'Active Profile'}</span>
              </span>
            </div>

            {/* Spiritual Profile Motto & Display Name */}
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#FAF4EB] font-amiri">
              {profile.name?.trim() ? profile.name.trim() : (lang === 'ar' ? 'عبدٌ لله ومقبلٌ على طاعته' : 'Servant of Allah')}
            </h2>
            <p className="text-xs text-emerald-100/90 font-medium">
              {profile.name?.trim()
                ? (lang === 'ar' ? '«مُقبِلٌ على طاعة الله وملازمٌ للذكر والتثبيت»' : '«Striving in devotion and constant remembrance»')
                : '«وَاصْبِرْ نَفْسَكَ مَعَ الَّذِينَ يَدْعُونَ رَبَّهُمْ بِالْغَدَاةِ وَالْعَشِيِّ»'}
            </p>
          </div>

          {/* Quick Header Stats */}
          <div className="flex items-center gap-3 bg-black/25 rounded-2xl p-3.5 border border-[#D8BD7B]/30 shrink-0">
            <div className="text-center px-2">
              <span className="block text-2xl font-extrabold text-[#D8BD7B] font-mono">
                {streaks.currentStreak}
              </span>
              <span className="text-[11px] text-emerald-100">{t('streakDays')}</span>
            </div>
            <div className="w-px h-9 bg-white/15" />
            <div className="text-center px-2">
              <span className="block text-2xl font-extrabold text-[#FAF4EB] font-mono">
                {streaks.totalActiveDays}
              </span>
              <span className="text-[11px] text-emerald-100">{t('totalActive')}</span>
            </div>
          </div>

        </div>
      </div>

      {/* قسم الإحصائيات الشاملة */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">
              {lang === 'ar' ? 'إحصائيات إنجازاتي الإيمانية' : 'My Spiritual Statistics'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('progress')}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer flex items-center gap-1"
          >
            <span>{t('progress')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/40 text-center">
            <Flame className="w-5 h-5 text-amber-500 mx-auto mb-1" />
            <div className="text-xl font-bold font-mono text-slate-800 dark:text-slate-100">
              {streaks.currentStreak} {t('days')}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {t('streakDays')}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-800/40 text-center">
            <Trophy className="w-5 h-5 text-amber-600 mx-auto mb-1" />
            <div className="text-xl font-bold font-mono text-slate-800 dark:text-slate-100">
              {streaks.bestStreak} {t('days')}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {t('bestStreak')}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-800/40 text-center">
            <CheckCircle2 className="w-5 h-5 text-teal-600 mx-auto mb-1" />
            <div className="text-xl font-bold font-mono text-slate-800 dark:text-slate-100">
              {completedTasksCount}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {t('completedTasksCount')}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/40 text-center">
            <Award className="w-5 h-5 text-indigo-600 mx-auto mb-1" />
            <div className="text-xl font-bold font-mono text-slate-800 dark:text-slate-100">
              {completedChallengesCount}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {t('completedChallengesCount')}
            </div>
          </div>
        </div>
      </div>

      {/* Current Spiritual Goal Focus Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-bold text-slate-800 dark:text-slate-100">
              {t('currentGoal')}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('onboarding')}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            {t('changeGoal')} →
          </button>
        </div>

        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800/40 rounded-xl p-4 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-emerald-900 dark:text-emerald-200 text-base">
              {lang === 'ar' ? currentGoalObj.nameAr : currentGoalObj.nameEn}
            </h4>
            <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80 mt-1">
              {lang === 'ar' ? currentGoalObj.descriptionAr : currentGoalObj.descriptionEn}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('onboarding')}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer"
          >
            {t('changeGoal')}
          </button>
        </div>
      </div>

      {/* Account Settings form */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
        <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base border-b border-slate-100 dark:border-slate-800 pb-3">
          {t('accountSettings')}
        </h3>

        {/* Display Name Input */}
        <div className="space-y-2">
          <label
            htmlFor="account-display-name-input"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            {lang === 'ar' ? 'الاسم المعروض' : 'Display Name'}
          </label>
          <form onSubmit={handleSaveName} className="flex gap-2">
            <input
              id="account-display-name-input"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onBlur={handleSaveName}
              placeholder={lang === 'ar' ? 'أدخل اسمك المعروض...' : 'Enter your display name...'}
              maxLength={40}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
              dir={lang === 'ar' ? 'rtl' : 'ltr'}
            />
            <button
              type="submit"
              disabled={!nameInput.trim() || nameInput.trim() === profile.name}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              {nameSavedFeedback ? (
                <>
                  <Check className="w-4 h-4 text-emerald-100" />
                  <span>{lang === 'ar' ? 'تم الحفظ' : 'Saved'}</span>
                </>
              ) : (
                <span>{lang === 'ar' ? 'حفظ' : 'Save'}</span>
              )}
            </button>
          </form>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {lang === 'ar'
              ? 'يظهر هذا الاسم في رسائل التشجيع وبطاقة ملفك الشخصي'
              : 'This name appears in your profile card and personal reflections'}
          </p>
        </div>

        {/* Language selector */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {t('language')}
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setLang('ar')}
              className={`p-3 rounded-xl border text-sm font-semibold flex items-center justify-between cursor-pointer transition-all ${
                lang === 'ar'
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span>العربية (Arabic)</span>
              {lang === 'ar' && <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            </button>

            <button
              type="button"
              onClick={() => setLang('en')}
              className={`p-3 rounded-xl border text-sm font-semibold flex items-center justify-between cursor-pointer transition-all ${
                lang === 'en'
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span>English</span>
              {lang === 'en' && <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            </button>
          </div>
        </div>

        {/* Theme mode selector */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {t('theme')}
          </label>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setTheme('emerald')}
              className={`p-3 rounded-xl border text-xs sm:text-sm font-medium flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                theme === 'emerald'
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20 font-bold'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Sparkles className="w-5 h-5 text-emerald-500" />
              <span>{t('emerald')}</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`p-3 rounded-xl border text-xs sm:text-sm font-medium flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                theme === 'dark'
                  ? 'border-emerald-600 bg-slate-800 text-emerald-300 ring-2 ring-emerald-500/20 font-bold'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Moon className="w-5 h-5 text-amber-400" />
              <span>{t('dark')}</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`p-3 rounded-xl border text-xs sm:text-sm font-medium flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                theme === 'light'
                  ? 'border-[#D8BD7B] bg-[#D8BD7B]/15 text-[#8A6520] dark:text-[#D8BD7B] ring-2 ring-[#D8BD7B]/30 font-bold'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-[#D8BD7B]/5 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Sun className="w-5 h-5 text-[#D8BD7B]" />
              <span>{t('light')}</span>
            </button>
          </div>
        </div>

        {/* Reminders Toggle */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#D8BD7B]" />
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {t('notifications')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {profile.notificationsEnabled ? t('enabled') : t('disabled')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => updateProfile({ notificationsEnabled: !profile.notificationsEnabled })}
            className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
              profile.notificationsEnabled ? 'bg-[#D8BD7B]' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                profile.notificationsEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

      </div>

      {/* PWA Offline Installation Card */}
      <PWAInstallButton variant="card" />

      {/* Reset Data Section */}
      <div className="bg-white dark:bg-slate-900 border border-red-200/50 dark:border-red-900/40 rounded-2xl p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-red-700 dark:text-red-400">
              {t('dangerZone')}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t('resetData')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl cursor-pointer transition-colors flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('reset')}</span>
          </button>
        </div>

        {showResetConfirm && (
          <div className="mt-4 p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 space-y-3">
            <p className="text-xs text-red-800 dark:text-red-200 font-medium">
              {t('resetConfirm')}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setShowResetConfirm(false);
                }}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                {lang === 'ar' ? 'نعم، أعد التعيين' : 'Yes, Reset Data'}
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
              >
                {t('cancel')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Brand Identity & Version Card */}
      <div className="bg-white dark:bg-slate-900 border border-[var(--color-surface-border)] rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-start">
        <BrandLogo size="md" variant="full" showTagline={true} />
        <div className="flex items-center gap-2">
          <span className="text-xs px-3 py-1 rounded-full font-mono font-bold bg-[var(--color-brand-emerald)]/10 text-[var(--color-brand-primary)] dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-500/20">
            v1.2.0 • 2026
          </span>
        </div>
      </div>

      {/* Legal & Feedback Actions (Privacy Policy & Content Error Report) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-[var(--color-surface-border)] hover:bg-[#FAF6EE] dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-[var(--color-surface-text-primary)] transition-all shadow-xs"
        >
          <ShieldCheck className="w-4 h-4 text-[var(--color-brand-primary)] shrink-0" />
          <span>{lang === 'ar' ? 'سياسة الخصوصية والأمان' : 'Privacy & Security Policy'}</span>
        </a>

        <a
          href="mailto:enghima000@gmail.com?subject=%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%20%D8%AB%D8%A8%D8%A7%D8%AA%20-%20%D8%A5%D8%A8%D9%84%D8%A7%D8%BA%20%D8%B9%D9%86%20%D8%AE%D8%B7%D8%A3%20%D8%A3%D9%88%20%D9%85%D9%84%D8%A7%D8%AD%D8%B8%D8%A9&body=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%0A%D8%A3%D9%88%D8%AF%20%D8%A7%D9%84%D8%A5%D8%A8%D9%84%D8%A7%D8%BA%20%D8%B9%D9%86%20%D9%85%D9%84%D8%A7%D8%AD%D8%B8%D8%A9%20%D8%A3%D9%88%20%D8%AE%D8%B7%D8%A3%20%D9%81%D9%8A%20%D8%AA%D8%B7%D8%A8%D9%8A%D9%82%20%D8%AB%D8%A8%D8%A7%D8%AA%20(v1.2)%3A%0A%0A%D9%85%D9%88%D8%B6%D8%B9%20%D8%A7%D9%84%D8%AE%D8%B7%D8%A3%20(%D8%A2%D9%8A%D8%A9%20%2F%20%D8%B0%D9%83%D8%B1%20%2F%20%D8%B9%D8%A7%D8%AF%D8%A9)%3A%20%0A%D8%AA%D9%81%D8%A7%D8%B5%D9%8A%D9%84%20%D8%A7%D9%84%D9%85%D9%84%D8%A7%D8%AD%D8%B8%D8%A9%3A%20"
          className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-[var(--color-surface-border)] hover:bg-[#FAF6EE] dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-[var(--color-surface-text-primary)] transition-all shadow-xs"
          data-testid="report-error-button"
        >
          <Flag className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>{lang === 'ar' ? 'الإبلاغ عن خطأ أو ملاحظة' : 'Report an Issue / Typo'}</span>
        </a>
      </div>

      {/* 
        ========================================================================
        Ibrahim Al-Khalil Contact Section
        ========================================================================
      */}
      <div
        id="developer-contact-section"
        className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 text-white rounded-3xl p-6 sm:p-7 shadow-lg relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-300/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-200" />
              <span>{t('creatorSectionTitle')}</span>
            </div>
            <span className="text-xs text-emerald-100 font-medium bg-black/20 px-2.5 py-0.5 rounded-full">
              {lang === 'ar' ? 'مطور التطبيق' : 'Creator & Developer'}
            </span>
          </div>

          <div>
            <div className="text-xs uppercase tracking-wider text-emerald-200 font-semibold mb-0.5">
              {lang === 'ar' ? 'المهندس' : 'Name'}
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2 flex-wrap">
              <span>{creatorName}</span>
              <span className="text-lg font-normal text-emerald-200 font-amiri">
                ({creatorNameAr})
              </span>
            </h3>
            <p className="text-xs sm:text-sm text-emerald-100 mt-1">
              {t('creatorDesc')}
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/25 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-md">
                  <MessageCircle className="w-5 h-5 fill-white" />
                </div>
                <div>
                  <div className="text-xs text-emerald-200 font-medium">
                    {t('whatsappLabel')}
                  </div>
                  <div className="text-lg sm:text-xl font-bold font-mono tracking-wider text-white direction-ltr">
                    {whatsappNumber}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/15 hover:bg-white/25 active:scale-95 border border-white/30 text-white transition-all cursor-pointer shadow-xs"
                title="Copy WhatsApp Number"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>{t('copiedSuccess')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-emerald-200" />
                    <span>{t('copyNumber')}</span>
                  </>
                )}
              </button>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 py-3 px-5 bg-white text-emerald-900 hover:bg-emerald-50 active:scale-[0.99] font-bold text-sm rounded-xl transition-all shadow-md hover:shadow-lg cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-emerald-700 fill-emerald-700" />
              <span>{t('chatOnWhatsapp')}</span>
            </a>
          </div>

          <p className="text-center text-[11px] text-emerald-200/90 pt-1">
            {lang === 'ar'
              ? 'مرحبا بكم في أي وقت عبر الواتساب للاستفسارات والاقتراحات'
              : 'Direct communication channel with Ibrahim Al-Khalil'}
          </p>

        </div>
      </div>

    </div>
  );
};
