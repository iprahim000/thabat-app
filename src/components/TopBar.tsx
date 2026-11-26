import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  X,
  CheckCircle,
  HelpCircle,
  Settings,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { GUIDE_NAME_AR, GUIDE_NAME_EN } from '../lib/guideIdentity';

interface TopBarProps {
  title?: string;
  subtitle?: string;
}

export const TopBar: React.FC<TopBarProps> = ({ title, subtitle }) => {
  const {
    currentScreen,
    navigateTo,
    goBack,
    canGoBack,
    t,
    lang,
    isRTL,
    quranFocusMode,
    notificationToast,
    dismissNotification,
  } = useApp();

  // Determine screen title if not explicitly passed
  let displayTitle = title;
  if (!displayTitle) {
    switch (currentScreen) {
      case 'thabati':
        displayTitle = lang === 'ar' ? 'ثباتي' : 'Thabati';
        break;
      case 'today':
        displayTitle = t('home');
        break;
      case 'progress':
        displayTitle = t('progress');
        break;
      case 'challenges':
        displayTitle = t('challenges');
        break;
      case 'games':
        displayTitle = lang === 'ar' ? 'الأسئلة والتحديات' : 'Quizzes & Challenges';
        break;
      case 'guide':
        displayTitle = lang === 'ar' ? GUIDE_NAME_AR : GUIDE_NAME_EN;
        break;
      case 'quran':
        displayTitle = t('quranMushaf');
        break;
      case 'hadith':
        displayTitle = lang === 'ar' ? 'الأحاديث النبوية' : 'Prophetic Hadiths';
        break;
      case 'hadith-qudsi':
        displayTitle = lang === 'ar' ? 'الأحاديث القدسية' : 'Hadith Qudsi';
        break;
      case 'prophets':
        displayTitle = t('prophetsStories');
        break;
      case 'seerah':
        displayTitle = t('propheticSeerah');
        break;
      case 'library':
        displayTitle = t('islamicLibrary');
        break;
      case 'asma-allah':
        displayTitle = t('asmaAllahTitle');
        break;
      case 'prophetic-seerah':
        displayTitle = t('seerahBookTitle');
        break;
      case 'fiqh':
        displayTitle = t('fiqhTitle');
        break;
      case 'tadabbur':
        displayTitle = t('tadabburTitle');
        break;
      case 'dhikr':
        displayTitle = t('dhikr');
        break;
      case 'account':
        displayTitle = t('settings');
        break;
      case 'onboarding':
        displayTitle = t('currentGoal');
        break;
      case 'challenge-detail':
        displayTitle = t('challenges');
        break;
      default:
        displayTitle = t('appName');
    }
  }

  const isHiddenByFocus = currentScreen === 'quran' && quranFocusMode;

  return (
    <>
      {notificationToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] w-[92%] sm:w-auto px-4 py-3 rounded-2xl shadow-md border transition-all flex items-center justify-between gap-3 bg-[var(--surface)] border-[var(--border)] text-[var(--text)] animate-in fade-in slide-in-from-top duration-300"
          dir={isRTL ? 'rtl' : 'ltr'}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle className="w-5 h-5 text-[var(--primary)] shrink-0" />
            <p className="text-xs sm:text-sm font-semibold leading-relaxed">
              {notificationToast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={dismissNotification}
            className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-muted)] cursor-pointer shrink-0 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <header
        className={`sticky top-0 z-[var(--z-header,40)] w-full bg-[var(--nav-bg)] border-b border-[var(--nav-border)] shadow-xs transition-all duration-300 transform pt-[env(safe-area-inset-top,0px)] ${
          isHiddenByFocus
            ? '-translate-y-full opacity-0 pointer-events-none h-0 max-h-0 border-b-0 overflow-hidden'
            : 'translate-y-0 opacity-100'
        }`}
        style={{ height: isHiddenByFocus ? 0 : 'calc(var(--app-header-h, 4rem) + env(safe-area-inset-top, 0px))' }}
      >
        <div className="max-w-4xl mx-auto px-3 sm:px-4 h-[var(--app-header-h,4rem)] flex items-center justify-between gap-2" dir="ltr">
          
          {/* TOP LEFT CORNER: Back Button (shrink-0 without rigid min-w) */}
          <div className="flex items-center justify-start shrink-0 min-w-[44px]">
            {canGoBack && (
              <button
                type="button"
                onClick={goBack}
                data-testid="top-left-back-button"
                className="group flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 sm:px-3.5 py-2 text-sm font-semibold text-[var(--nav-active-fg)] bg-[var(--icon-tile-bg)] hover:bg-[var(--surface-2)] active:scale-95 border border-[var(--border)] rounded-xl transition-all shadow-xs cursor-pointer focus:outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                title={t('back')}
                aria-label={t('back')}
              >
                {isRTL ? (
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5 text-[var(--nav-active-fg)] shrink-0"
                  />
                ) : (
                  <ArrowLeft
                    className="w-4 h-4 transition-transform group-hover:-translate-x-0.5 text-[var(--nav-active-fg)] shrink-0"
                  />
                )}
                <span className="hidden min-[400px]:inline font-medium tracking-wide font-tajawal">
                  {t('back')}
                </span>
              </button>
            )}
          </div>

          {/* Center: Title / Brand (flex-1 min-w-0 with truncate to prevent overflow) */}
          <div className="flex-1 min-w-0 text-center px-1 sm:px-2 flex flex-col items-center justify-center overflow-hidden">
            {currentScreen === 'thabati' && !title ? (
              <div className="flex items-center justify-center max-w-full">
                <BrandLogo size="sm" variant="full" />
              </div>
            ) : (
              <>
                <h1 className="text-sm sm:text-lg font-bold text-[var(--text)] font-tajawal tracking-tight truncate max-w-full">
                  {displayTitle}
                </h1>
                {subtitle && (
                  <p className="text-[11px] sm:text-xs text-[var(--text-muted)] font-tajawal truncate max-w-full">{subtitle}</p>
                )}
              </>
            )}
          </div>

          {/* End Zone: [Settings button (44x44)] then [? Guide button (44x44)] */}
          <div className="flex items-center justify-end shrink-0 gap-1 min-w-[92px]">
            {/* Settings Button (hidden on Settings screen, keeping 44px placeholder) */}
            {currentScreen !== 'account' ? (
              <button
                type="button"
                onClick={() => navigateTo('account')}
                data-testid="top-bar-settings-button"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl text-[var(--icon-fg)] bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] transition-colors cursor-pointer focus:outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                title={t('settings')}
                aria-label={t('settings')}
              >
                <Settings className="w-5 h-5 text-[var(--icon-fg)] shrink-0" />
              </button>
            ) : (
              <div className="w-11 h-11 pointer-events-none invisible" aria-hidden="true" />
            )}

            {/* Guide '?' Button (hidden on Guide screen, keeping 44px placeholder) */}
            {currentScreen !== 'guide' ? (
              <button
                type="button"
                onClick={() => navigateTo('guide')}
                data-testid="top-bar-guide-button"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl text-[var(--icon-fg)] bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] transition-colors cursor-pointer focus:outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                title={lang === 'ar' ? GUIDE_NAME_AR : GUIDE_NAME_EN}
                aria-label={lang === 'ar' ? GUIDE_NAME_AR : GUIDE_NAME_EN}
              >
                <HelpCircle className="w-5 h-5 text-[var(--icon-fg)] shrink-0" />
              </button>
            ) : (
              <div className="w-11 h-11 pointer-events-none invisible" aria-hidden="true" />
            )}
          </div>

        </div>
      </header>
    </>
  );
};
