import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Moon,
  Sun,
  Sparkles,
  X,
  CheckCircle,
  Bell,
  LayoutGrid,
  MoreVertical,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { NotificationCenterModal } from './NotificationCenterModal';
import { HomeScreenWidgetsModal } from './HomeScreenWidgetsModal';
import { getStoredNotifications } from '../lib/notificationService';
import { ASSISTANT_NAME_AR, ASSISTANT_NAME_EN } from '../lib/assistantIdentity';

interface TopBarProps {
  title?: string;
  subtitle?: string;
}

export const TopBar: React.FC<TopBarProps> = ({ title, subtitle }) => {
  const {
    currentScreen,
    goBack,
    canGoBack,
    t,
    lang,
    theme,
    setTheme,
    isRTL,
    quranFocusMode,
    notificationToast,
    dismissNotification,
  } = useApp();

  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showWidgetsModal, setShowWidgetsModal] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const notifications = getStoredNotifications();
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleCycleTheme = () => {
    if (theme === 'emerald') setTheme('dark');
    else if (theme === 'dark') setTheme('light');
    else setTheme('emerald');
  };

  // Close mobile more dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!isMoreMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setIsMoreMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMoreMenuOpen]);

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
      case 'assistant':
        displayTitle = lang === 'ar' ? ASSISTANT_NAME_AR : ASSISTANT_NAME_EN;
        break;
      case 'quran':
        displayTitle = t('quranMushaf');
        break;
      case 'dhikr':
        displayTitle = t('dhikr');
        break;
      case 'account':
        displayTitle = t('myAccount');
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
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] w-[92%] sm:w-auto px-4 py-3 rounded-2xl shadow-xl border backdrop-blur-md transition-all flex items-center justify-between gap-3 bg-[#FAF6EE]/98 dark:bg-[#0F1A30]/98 border-[#D8BD7B]/60 dark:border-emerald-500/40 text-[#123F35] dark:text-[#F1F5F9] animate-in fade-in slide-in-from-top duration-300"
          dir={isRTL ? 'rtl' : 'ltr'}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle className="w-5 h-5 text-[#123F35] dark:text-emerald-400 shrink-0" />
            <p className="text-xs sm:text-sm font-semibold leading-relaxed">
              {notificationToast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={dismissNotification}
            className="p-1.5 rounded-lg hover:bg-[#EADBCC] dark:hover:bg-[#1E2D4A] text-[#5A6D65] dark:text-slate-300 cursor-pointer shrink-0 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <header
        className={`sticky top-0 z-40 w-full backdrop-blur-md bg-[#FAF6EE]/95 dark:bg-[#0B1325]/95 border-b border-[#E8DECF] dark:border-[#1E2D4A] shadow-xs transition-all duration-300 transform pt-[env(safe-area-inset-top,0px)] ${
          isHiddenByFocus
            ? '-translate-y-full opacity-0 pointer-events-none h-0 max-h-0 border-b-0 overflow-hidden'
            : 'translate-y-0 opacity-100'
        }`}
        style={{ height: isHiddenByFocus ? 0 : 'calc(var(--app-header-h, 4rem) + env(safe-area-inset-top, 0px))' }}
      >
        <div className="max-w-4xl mx-auto px-3 sm:px-4 h-[var(--app-header-h,4rem)] flex items-center justify-between gap-2" dir="ltr">
          
          {/* TOP LEFT CORNER: Back Button (shrink-0 without rigid min-w) */}
          <div className="flex items-center justify-start shrink-0">
            {canGoBack && (
              <button
                type="button"
                onClick={goBack}
                data-testid="top-left-back-button"
                className="group flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 sm:px-3.5 py-2 text-sm font-semibold text-[#123F35] dark:text-emerald-300 bg-[#F4EBDD]/90 dark:bg-[#15223E] hover:bg-[#EADBCC] dark:hover:bg-[#1C2C4E] active:scale-95 border border-[#D8BD7B]/50 dark:border-[#1E2D4A] rounded-xl transition-all shadow-xs cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-[#123F35]"
                title={t('back')}
                aria-label={t('back')}
              >
                {isRTL ? (
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5 text-[#123F35] dark:text-emerald-400 shrink-0"
                  />
                ) : (
                  <ArrowLeft
                    className="w-4 h-4 transition-transform group-hover:-translate-x-0.5 text-[#123F35] dark:text-emerald-400 shrink-0"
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
                <h1 className="text-sm sm:text-lg font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal tracking-tight truncate max-w-full">
                  {displayTitle}
                </h1>
                {subtitle && (
                  <p className="text-[11px] sm:text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal truncate max-w-full">{subtitle}</p>
                )}
              </>
            )}
          </div>

          {/* Right side controls: Responsive controls (shrink-0 without rigid min-w) */}
          <div className="relative flex items-center gap-1.5 sm:gap-2 justify-end shrink-0">
            {/* MOBILE ONLY (< 640px): At most 2 buttons -> Notification Bell + More (⋯) */}
            <div className="flex sm:hidden items-center gap-1.5">
              {/* Notification Bell Button */}
              <button
                type="button"
                onClick={() => setShowNotificationsModal(true)}
                className="relative min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl text-[#5A6D65] dark:text-slate-300 hover:bg-[#EADBCC] dark:hover:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] transition-colors cursor-pointer"
                title={lang === 'ar' ? 'التنبيهات الإيمانية' : 'Notifications'}
                aria-label={lang === 'ar' ? 'التنبيهات الإيمانية' : 'Notifications'}
              >
                <Bell className="w-4 h-4 text-[#123F35] dark:text-emerald-400 shrink-0" />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                )}
              </button>

              {/* Mobile More Options Button (⋯) */}
              <button
                type="button"
                onClick={() => setIsMoreMenuOpen((prev) => !prev)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl text-[#5A6D65] dark:text-slate-300 hover:bg-[#EADBCC] dark:hover:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] transition-colors cursor-pointer"
                title={lang === 'ar' ? 'المزيد من الخيارات' : 'More options'}
                aria-label={lang === 'ar' ? 'المزيد من الخيارات' : 'More options'}
                aria-expanded={isMoreMenuOpen}
              >
                <MoreVertical className="w-4 h-4 text-[#123F35] dark:text-emerald-400 shrink-0" />
              </button>

              {/* Mobile More Options Dropdown Menu */}
              {isMoreMenuOpen && (
                <div
                  ref={moreMenuRef}
                  className="absolute top-full mt-2 z-50 min-w-[210px] p-2 rounded-2xl shadow-xl border backdrop-blur-md transition-all end-0 bg-[#FAF6EE]/98 dark:bg-[#0F1A30]/98 border-[#D8BD7B]/60 dark:border-emerald-500/40 text-[#123F35] dark:text-[#F1F5F9] animate-in fade-in zoom-in-95 duration-150"
                  dir={isRTL ? 'rtl' : 'ltr'}
                  role="menu"
                >
                  {/* Theme Cycle */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      handleCycleTheme();
                      setIsMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-bold rounded-xl hover:bg-[#EADBCC] dark:hover:bg-[#1E2D4A] transition-colors cursor-pointer min-h-[44px]"
                  >
                    {theme === 'dark' ? (
                      <Moon className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : theme === 'emerald' ? (
                      <Sparkles className="w-4 h-4 text-[#123F35] dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    <span>
                      {lang === 'ar'
                        ? `المظهر: ${theme === 'dark' ? 'داكن' : theme === 'emerald' ? 'زمردي' : 'فاتح'}`
                        : `Theme: ${theme}`}
                    </span>
                  </button>

                  {/* Homescreen Widgets */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowWidgetsModal(true);
                      setIsMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-bold rounded-xl hover:bg-[#EADBCC] dark:hover:bg-[#1E2D4A] transition-colors cursor-pointer min-h-[44px]"
                  >
                    <LayoutGrid className="w-4 h-4 text-[#123F35] dark:text-emerald-400 shrink-0" />
                    <span>{lang === 'ar' ? 'ودجات الشاشة الرئيسية' : 'Homescreen Widgets'}</span>
                  </button>

                  {/* Install App (PWA) */}
                  <div className="pt-1.5 mt-1 border-t border-[#E8DECF] dark:border-slate-800">
                    <PWAInstallButton
                      variant="compact"
                      className="w-full justify-start text-xs font-bold min-h-[44px]"
                      onAfterAction={() => setIsMoreMenuOpen(false)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* DESKTOP ONLY (>= 640px / sm:): Full side-by-side buttons */}
            <div className="hidden sm:flex items-center gap-2">
              {/* Homescreen Widgets Hub Button */}
              <button
                type="button"
                onClick={() => setShowWidgetsModal(true)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl text-[#5A6D65] dark:text-slate-300 hover:bg-[#EADBCC] dark:hover:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] transition-colors cursor-pointer"
                title={lang === 'ar' ? 'ودجات الشاشة الرئيسية' : 'Widgets'}
                aria-label="Widgets"
              >
                <LayoutGrid className="w-4 h-4 text-[#123F35] dark:text-emerald-400" />
              </button>

              {/* Spiritual Notifications Bell Button */}
              <button
                type="button"
                onClick={() => setShowNotificationsModal(true)}
                className="relative min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl text-[#5A6D65] dark:text-slate-300 hover:bg-[#EADBCC] dark:hover:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] transition-colors cursor-pointer"
                title={lang === 'ar' ? 'التنبيهات الإيمانية' : 'Notifications'}
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4 text-[#123F35] dark:text-emerald-400" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                )}
              </button>

              <PWAInstallButton variant="compact" />

              <button
                type="button"
                onClick={handleCycleTheme}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl text-[#5A6D65] dark:text-slate-300 hover:bg-[#EADBCC] dark:hover:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] transition-colors cursor-pointer"
                title={`Current: ${theme}`}
                aria-label="Toggle Theme"
              >
                {theme === 'dark' ? (
                  <Moon className="w-4 h-4 text-amber-400" />
                ) : theme === 'emerald' ? (
                  <Sparkles className="w-4 h-4 text-[#123F35]" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500" />
                )}
              </button>
            </div>
          </div>

        </div>
      </header>

      {/* Render Modals */}
      {showWidgetsModal && (
        <HomeScreenWidgetsModal
          isOpen={showWidgetsModal}
          onClose={() => setShowWidgetsModal(false)}
        />
      )}

      {showNotificationsModal && (
        <NotificationCenterModal
          isOpen={showNotificationsModal}
          onClose={() => setShowNotificationsModal(false)}
        />
      )}
    </>
  );
};
