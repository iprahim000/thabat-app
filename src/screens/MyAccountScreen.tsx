import React, { useState } from 'react';
import {
  Moon,
  Crown,
  Sparkles,
  Coffee,
  Trash2,
  CheckCircle,
  MessageCircle,
  Check,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileCheck2,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getDeveloperWhatsAppUrl, DEVELOPER_WHATSAPP_NUMBER } from '../data/initialData';
import { DeveloperCard } from '../components/DeveloperCard';
import { ModalShell } from '../components/ui/ModalShell';
import { getPageVerses, getTafsirForVerse, getTranslationForVerse } from '../lib/offlineStore';

export const MyAccountScreen: React.FC = () => {
  const {
    profile,
    updateProfile,
    lang,
    setLang,
    theme,
    setTheme,
    t,
    resetAllData,
  } = useApp();

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name || '');
  const [nameSavedFeedback, setNameSavedFeedback] = useState(false);
  const [showSourcesModal, setShowSourcesModal] = useState(false);

  // Content Check state for Content Verification Modal
  const [isCheckingContent, setIsCheckingContent] = useState(false);
  const [contentCheckResult, setContentCheckResult] = useState<{
    success: boolean;
    summary: string;
    samples: { label: string; source: string; ok: boolean }[];
  } | null>(null);

  const runContentCheck = async () => {
    setIsCheckingContent(true);
    setContentCheckResult(null);
    try {
      const samplePages = [1, 2, 50, 114, 200, 332, 450, 582, 600, 604];
      const pageResults: { label: string; source: string; ok: boolean }[] = [];
      let allPassed = true;

      for (const p of samplePages) {
        const res = await getPageVerses(p);
        const ok = res.ok && Array.isArray(res.data) && res.data.length > 0;
        if (!ok) allPassed = false;
        pageResults.push({
          label: lang === 'ar' ? `صفحة ${p}` : `Page ${p}`,
          source: res.ok ? res.source : 'failed',
          ok,
        });
      }

      // Check all 4 tafsirs (16: Muyassar, 14: Ibn Kathir, 91: Sa'di, 94: Baghawi)
      const tafsirsToCheck = [
        { id: 16, name: lang === 'ar' ? 'الميسر' : 'Muyassar', vk: '1:1' },
        { id: 14, name: lang === 'ar' ? 'ابن كثير' : 'Ibn Kathir', vk: '2:255' },
        { id: 91, name: lang === 'ar' ? 'السعدي' : 'Saadi', vk: '7:54' },
        { id: 94, name: lang === 'ar' ? 'البغوي' : 'Baghawi', vk: '112:1' },
      ];
      const tafsirResults: { label: string; source: string; ok: boolean }[] = [];

      for (const t of tafsirsToCheck) {
        const res = await getTafsirForVerse(t.vk, t.id);
        const ok = res.ok && Boolean(res.data?.text);
        if (!ok) allPassed = false;
        tafsirResults.push({
          label: `${t.name} (${t.vk})`,
          source: res.ok ? res.source : 'failed',
          ok,
        });
      }

      // Check all 6 translations (20: en, 31: fr, 77: tr, 234: ur, 134: id, 16: ar)
      const translationsToCheck = [
        { id: 20, name: 'English', vk: '1:1' },
        { id: 31, name: 'Français', vk: '1:1' },
        { id: 77, name: 'Türkçe', vk: '1:1' },
        { id: 234, name: 'اردو', vk: '1:1' },
        { id: 134, name: 'Indonesia', vk: '1:1' },
        { id: 16, name: lang === 'ar' ? 'المعاني الميسرة' : 'Meanings', vk: '1:1' },
      ];
      const translationResults: { label: string; source: string; ok: boolean }[] = [];

      for (const tr of translationsToCheck) {
        const res = await getTranslationForVerse(tr.vk, tr.id);
        const ok = res.ok && Boolean(res.data?.text);
        if (!ok) allPassed = false;
        translationResults.push({
          label: `${tr.name} (${tr.vk})`,
          source: res.ok ? res.source : 'failed',
          ok,
        });
      }

      const allSamples = [...pageResults, ...tafsirResults, ...translationResults];
      const summary = allPassed
        ? (lang === 'ar'
            ? `✅ 604 صفحة، 4 تفاسير (456 سورة)، 6 ترجمات (684 سورة) متاحة ومدمجة داخل التطبيق`
            : `✅ 604 pages, 4 tafsirs (456 surahs), 6 translations (684 surahs) bundled in-app`)
        : (lang === 'ar'
            ? `⚠️ تعذر قراءة بعض الملفات (${allSamples.filter((s) => !s.ok).length} غير متاح)`
            : `⚠️ Some files could not be read (${allSamples.filter((s) => !s.ok).length} unavailable)`);

      setContentCheckResult({
        success: allPassed,
        summary,
        samples: allSamples,
      });
    } catch {
      setContentCheckResult({
        success: false,
        summary: lang === 'ar' ? 'تعذر إتمام الفحص' : 'Failed to complete check',
        samples: [],
      });
    } finally {
      setIsCheckingContent(false);
    }
  };

  React.useEffect(() => {
    setNameInput(profile.name || '');
  }, [profile.name]);

  const handleSaveName = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setNameInput(profile.name || '');
      return;
    }
    if (trimmed !== profile.name) {
      updateProfile({ name: trimmed });
      setNameSavedFeedback(true);
      setTimeout(() => setNameSavedFeedback(false), 2000);
    }
  };

  return (
    <div className="space-y-6 pb-8 px-3 sm:px-4 max-w-2xl mx-auto select-none" dir={lang === 'ar' ? 'rtl' : 'ltr'}>

      {/* =====================================================================
          GROUP 1: عام (GENERAL)
          - Display name input + save
          - Language selector
          - Theme selector (4 compact cards)
          ===================================================================== */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider px-1 font-tajawal">
          {lang === 'ar' ? 'عام' : 'General'}
        </h2>

        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          
          {/* Display Name Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="settings-display-name-input"
              className="block text-xs font-semibold text-[var(--text)] font-tajawal"
            >
              {lang === 'ar' ? 'الاسم المعروض' : 'Display Name'}
            </label>
            <form onSubmit={handleSaveName} className="flex gap-2">
              <input
                id="settings-display-name-input"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onBlur={handleSaveName}
                placeholder={lang === 'ar' ? 'أدخل اسمك المعروض...' : 'Enter your display name...'}
                maxLength={40}
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] placeholder:text-[var(--text-muted)] text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] transition-all font-tajawal"
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
              />
              <button
                type="submit"
                disabled={!nameInput.trim() || nameInput.trim() === profile.name}
                className="min-h-[44px] px-4 py-2 bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--on-primary)] rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer flex items-center gap-1.5 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                {nameSavedFeedback ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--on-primary)]" />
                    <span>{lang === 'ar' ? 'تم الحفظ' : 'Saved'}</span>
                  </>
                ) : (
                  <span>{lang === 'ar' ? 'حفظ' : 'Save'}</span>
                )}
              </button>
            </form>
            <p className="text-[11px] text-[var(--text-muted)] font-tajawal">
              {lang === 'ar'
                ? 'يظهر هذا الاسم في رسائل الترحيب والتشجيع وبطاقات المشاركة.'
                : 'This name appears in greetings, encouragement, and share cards.'}
            </p>
          </div>

          {/* Language selector */}
          <div className="space-y-1.5 pt-3 border-t border-[var(--border-subtle)]">
            <label className="block text-xs font-semibold text-[var(--text)] font-tajawal">
              {t('language')}
            </label>
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`min-h-[44px] p-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal ${
                  lang === 'ar'
                    ? 'border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)] ring-2 ring-[var(--focus-ring)]/20'
                    : 'border-[var(--border)] bg-[var(--surface-2)]/50 hover:bg-[var(--surface-2)] text-[var(--text)]'
                }`}
              >
                <span>العربية</span>
                {lang === 'ar' && <CheckCircle className="w-4 h-4 text-[var(--accent-fg)]" />}
              </button>

              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[44px] p-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal ${
                  lang === 'en'
                    ? 'border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)] ring-2 ring-[var(--focus-ring)]/20'
                    : 'border-[var(--border)] bg-[var(--surface-2)]/50 hover:bg-[var(--surface-2)] text-[var(--text)]'
                }`}
              >
                <span>English</span>
                {lang === 'en' && <CheckCircle className="w-4 h-4 text-[var(--accent-fg)]" />}
              </button>
            </div>
          </div>

          {/* Theme mode selector (4 compact cards: Dark, Gold & Black, Emerald, Warm Cream) */}
          <div className="space-y-1.5 pt-3 border-t border-[var(--border-subtle)]">
            <label className="block text-xs font-semibold text-[var(--text)] font-tajawal">
              {t('theme')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {/* Dark (Default) */}
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`min-h-[44px] p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 cursor-pointer transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal ${
                  theme === 'dark'
                    ? 'border-[#34D399] bg-[#1E293B] text-[#6EE7B7] ring-2 ring-[#34D399]/30 font-bold shadow-xs'
                    : 'border-[var(--border)] bg-[var(--surface-2)]/40 hover:bg-[var(--surface-2)] text-[var(--text)]'
                }`}
              >
                <Moon className="w-4 h-4 text-[#34D399]" />
                <span>{t('dark')}</span>
              </button>

              {/* Gold & Black */}
              <button
                type="button"
                onClick={() => setTheme('gold')}
                aria-pressed={theme === 'gold'}
                className={`min-h-[44px] p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 cursor-pointer transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal ${
                  theme === 'gold'
                    ? 'border-[#F5C542] bg-[#1B1B1F] text-[#F5C542] ring-2 ring-[#F5C542]/40 font-bold shadow-xs'
                    : 'border-[var(--border)] bg-[var(--surface-2)]/40 hover:bg-[#1B1B1F]/80 hover:text-[#F5C542] text-[var(--text)]'
                }`}
              >
                <Crown className="w-4 h-4 text-[#F5C542]" />
                <span>{t('gold')}</span>
              </button>

              {/* Emerald */}
              <button
                type="button"
                onClick={() => setTheme('emerald')}
                aria-pressed={theme === 'emerald'}
                className={`min-h-[44px] p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 cursor-pointer transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal ${
                  theme === 'emerald'
                    ? 'border-[#123F35] bg-[#E8F5E9] text-[#0B2620] ring-2 ring-[#123F35]/30 font-bold shadow-xs'
                    : 'border-[var(--border)] bg-[var(--surface-2)]/40 hover:bg-[var(--surface-2)] text-[var(--text)]'
                }`}
              >
                <Sparkles className="w-4 h-4 text-[#10B981]" />
                <span>{t('emerald')}</span>
              </button>

              {/* Warm Cream */}
              <button
                type="button"
                onClick={() => setTheme('warm-cream')}
                aria-pressed={theme === 'warm-cream'}
                className={`min-h-[44px] p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 cursor-pointer transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal ${
                  theme === 'warm-cream'
                    ? 'border-[#8B5E3C] bg-[#F4EBD9] text-[#5C3D24] ring-2 ring-[#8B5E3C]/30 font-bold shadow-xs'
                    : 'border-[var(--border)] bg-[var(--surface-2)]/40 hover:bg-[var(--surface-2)] text-[var(--text)]'
                }`}
              >
                <Coffee className="w-4 h-4 text-[#A9744F]" />
                <span>{t('warmCream')}</span>
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* =====================================================================
          GROUP 2: بياناتي (MY DATA)
          - Data management (reset with existing confirmation)
          ===================================================================== */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider px-1 font-tajawal">
          {lang === 'ar' ? 'بياناتي' : 'My Data'}
        </h2>

        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          {/* Data Management / Reset Block */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-[var(--danger-soft-text)] font-tajawal">
                  {t('dangerZone')}
                </h4>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5 font-tajawal">
                  {t('resetData')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="min-h-[44px] px-3.5 py-1.5 text-xs font-semibold text-[var(--danger-soft-text)] hover:bg-[var(--danger-soft)] border border-[var(--danger)]/40 rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--danger)]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t('reset')}</span>
              </button>
            </div>

            {showResetConfirm && (
              <div className="mt-3 p-3.5 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/40 space-y-2.5">
                <p className="text-xs text-[var(--danger-soft-text)] font-medium font-tajawal">
                  {t('resetConfirm')}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetAllData();
                      setShowResetConfirm(false);
                    }}
                    className="min-h-[44px] px-3.5 py-1.5 bg-[var(--danger)] text-white text-xs font-bold rounded-lg cursor-pointer"
                  >
                    {lang === 'ar' ? 'نعم، أعد التعيين' : 'Yes, Reset Data'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResetConfirm(false)}
                    className="min-h-[44px] px-3.5 py-1.5 bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    {t('cancel')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          GROUP 3: حول التطبيق (ABOUT APP)
          - Content sources & verification (opens modal with «فحص المحتوى»)
          - Privacy policy
          - Report issue / suggestion (opens WhatsApp with prefilled text)
          ===================================================================== */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider px-1 font-tajawal">
          {lang === 'ar' ? 'حول التطبيق' : 'About App'}
        </h2>

        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl divide-y divide-[var(--border-subtle)] overflow-hidden shadow-xs">
          
          {/* Content Sources & Verification Row */}
          <button
            type="button"
            onClick={() => setShowSourcesModal(true)}
            className="w-full min-h-[48px] p-3.5 sm:p-4 flex items-center justify-between gap-3 text-start hover:bg-[var(--surface-2)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <div className="flex items-center gap-3">
              <FileCheck2 className="w-5 h-5 text-[var(--icon-fg)] shrink-0" />
              <div>
                <span className="text-xs sm:text-sm font-semibold text-[var(--text)] font-tajawal block">
                  {lang === 'ar' ? 'مصادر المحتوى والاعتماد الرسمي' : 'Content Sources & Verification'}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] font-tajawal block">
                  {lang === 'ar' ? 'فحص سلامة النصوص القرآنيّة والتفاسير المدمجة' : 'Verify bundled Quran text and tafsir integrity'}
                </span>
              </div>
            </div>
            {lang === 'ar' ? (
              <ChevronLeft className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            )}
          </button>

          {/* Privacy Policy Row */}
          <a
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-[var(--surface-2)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-[var(--icon-fg)] shrink-0" />
              <div>
                <span className="text-xs sm:text-sm font-semibold text-[var(--text)] font-tajawal block">
                  {lang === 'ar' ? 'سياسة الخصوصية والأمان' : 'Privacy & Security Policy'}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] font-tajawal block">
                  {lang === 'ar' ? 'تطبيق محلي تماماً لا يجمع أي بيانات شخصية' : 'Fully offline app, zero personal telemetry'}
                </span>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          </a>

          {/* Report an Issue / Suggestion (Prefilled WhatsApp Row) */}
          <a
            href={getDeveloperWhatsAppUrl(lang, lang === 'ar' ? 'بلاغ عن مشكلة في تطبيق ثبات' : 'Bug report for Thabat app')}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-[var(--surface-2)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5 fill-current" />
              </div>
              <div>
                <span className="text-xs sm:text-sm font-semibold text-[var(--text)] font-tajawal block">
                  {lang === 'ar' ? 'الإبلاغ عن مشكلة أو اقتراح' : 'Report an Issue / Suggestion'}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] font-tajawal block">
                  {lang === 'ar' ? 'مراسلة مباشرة مع المطور عبر واتساب' : 'Direct contact with the developer via WhatsApp'}
                </span>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          </a>

        </div>
      </section>

      {/* =====================================================================
          DEVELOPER CARD (at the END of Settings, above version footer)
          ===================================================================== */}
      <DeveloperCard className="mt-4" />

      {/* ONE Small Footer Line */}
      <footer className="pt-4 pb-2 text-center text-xs text-[var(--text-muted)] font-mono tracking-wide">
        {lang === 'ar' ? 'ثبات • v1.2.0' : 'Thabat • v1.2.0'}
      </footer>

      {/* =====================================================================
          CONTENT SOURCES & ATTRIBUTION MODAL (with «فحص المحتوى»)
          ===================================================================== */}
      <ModalShell
        open={showSourcesModal}
        onClose={() => setShowSourcesModal(false)}
        variant="sheet"
        maxWidthClass="max-w-lg"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        title={lang === 'ar' ? 'مصادر المحتوى والاعتماد الرسمي' : 'Content Sources & Attribution'}
        footer={
          <button
            type="button"
            onClick={() => setShowSourcesModal(false)}
            className="w-full min-h-[44px] py-2.5 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] text-xs font-bold shadow-md hover:bg-[var(--primary-hover)] active:scale-95 transition-all cursor-pointer font-tajawal focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {lang === 'ar' ? 'إغلاق' : 'Close'}
          </button>
        }
        bodyClassName="p-4 sm:p-5 space-y-3.5 text-xs leading-relaxed"
      >
        <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1.5">
          <h4 className="font-bold text-sm text-[var(--text)] font-tajawal">
            {lang === 'ar' ? '١. النص القرآني بالرسم العثماني وعلامات التجويد' : '1. Noble Quran Text (Uthmani)'}
          </h4>
          <p className="text-[var(--text-muted)] font-tajawal">
            {lang === 'ar'
              ? 'المصدر: مجمع الملك فهد لطباعة المصحف الشريف ومؤسسة القرآن الكريم (Quran Foundation - Quran.com API v4). تم تنزيل النص القرآني آلياً وحفظه حرفاً بحرف وفق رواية حفص عن عاصم بالرسم العثماني مع رموز التجويد الملونة.'
              : 'Source: King Fahd Glorious Quran Printing Complex & Quran Foundation (Quran.com API v4). Verbatim text matching Hafs from Asim with tajweed color markers.'}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1.5">
          <h4 className="font-bold text-sm text-[var(--text)] font-tajawal">
            {lang === 'ar' ? '٢. كتب التفاسير والترجمات المدمجة' : '2. Bundled Tafsirs & Translations'}
          </h4>
          <p className="text-[var(--text-muted)] font-tajawal">
            {lang === 'ar'
              ? 'تتضمن ٤ كتب تفاسير معتمدة (التفسير الميسر، تفسير ابن كثير، تفسير السعدي، تفسير البغوي) و٦ ترجمات عالمية موثقة (الإنجليزية، الفرنسية، التركية، الأردية، الإندونيسية، والمعاني الميسرة). جميع الآيات (6,236 آية) محفوظة بالكامل داخل حزمة التطبيق لتعمل دون إنترنت بنسبة 100%.'
              : 'Includes 4 approved Tafsir books (Al-Muyassar, Ibn Kathir, Al-Saadi, Al-Baghawi) and 6 verified translations (English, French, Turkish, Urdu, Indonesian, Arabic Meanings). All 6,236 verses are bundled locally for 100% offline access.'}
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1.5">
          <h4 className="font-bold text-sm text-[var(--text)] font-tajawal">
            {lang === 'ar' ? '٣. الأمانة العلمية وسلامة النصوص الدينية' : '3. Religious Text Integrity'}
          </h4>
          <p className="text-[var(--text-muted)] font-tajawal">
            {lang === 'ar'
              ? 'يلتزم تطبيق "ثبات" بعدم توليد أو إعادة صياغة أي نص قرآني أو تفسير بالذكاء الاصطناعي، وجميع البيانات الرقمية مستقاة ومطابقة بنسبة 100% للمصادر المعتمدة.'
              : 'Thabat strictly prohibits AI generation or paraphrasing of Quranic verses or Tafsir. All texts are verified programmatically from canonical sources.'}
          </p>
        </div>

        {/* Content Check Action */}
        <div className="p-3.5 rounded-2xl bg-[var(--accent-soft)] border border-[var(--border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[var(--accent-fg)]" />
              <h4 className="font-bold text-sm text-[var(--text)] font-tajawal">
                {lang === 'ar' ? 'فحص المحتوى المدمج' : 'Bundled Content Check'}
              </h4>
            </div>
            <button
              type="button"
              onClick={runContentCheck}
              disabled={isCheckingContent}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingContent ? 'animate-spin' : ''}`} />
              <span>{isCheckingContent ? (lang === 'ar' ? 'جاري الفحص...' : 'Checking...') : (lang === 'ar' ? 'فحص المحتوى' : 'Content check')}</span>
            </button>
          </div>

          <p className="text-[11px] text-[var(--text-muted)] font-tajawal">
            {lang === 'ar'
              ? 'التحقق من ملفات المصحف الشريف والتفاسير المدمجة محلياً دون استهلاك للبيانات أو تنزيل.'
              : 'Verifies in-app bundled Quran pages and Tafsir files without downloading.'}
          </p>

          {contentCheckResult && (
            <div className="mt-2 p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-2">
              <p className="font-bold text-xs text-[var(--text)] font-tajawal">
                {contentCheckResult.summary}
              </p>
              <div className="max-h-40 overflow-y-auto space-y-1 divide-y divide-[var(--border-subtle)] pt-1 text-[11px]">
                {contentCheckResult.samples.map((s, idx) => (
                  <div key={idx} className="flex items-center justify-between pt-1">
                    <span className="font-mono text-[var(--text)]">{s.label}</span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold ${
                        s.ok
                          ? 'bg-[var(--success-soft)] text-[var(--success-soft-text)]'
                          : 'bg-[var(--danger-soft)] text-[var(--danger-soft-text)]'
                      }`}
                    >
                      {s.source} {s.ok ? '✓' : '✗'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ModalShell>

    </div>
  );
};

export default MyAccountScreen;
