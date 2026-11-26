import React, { useEffect, useState } from 'react';
import { WifiOff, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const OfflineIndicator: React.FC = () => {
  const { lang, t, currentScreen, quranFocusMode } = useApp();
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleOnline = () => {
      setIsOffline(false);
      setIsDismissed(false);
    };

    const handleOffline = () => {
      setIsOffline(true);
      setIsDismissed(false);
    };

    // Use window event listeners exclusively
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const isHiddenByFocus = currentScreen === 'quran' && quranFocusMode;
  if (!isOffline || isDismissed || isHiddenByFocus) {
    return null;
  }

  const isAr = lang === 'ar';

  return (
    <aside
      role="status"
      aria-live="polite"
      dir={isAr ? 'rtl' : 'ltr'}
      className="w-full bg-[var(--warning-soft)] text-[var(--warning-soft-text)] border-b border-[var(--border)] px-3 py-1 animate-fade-in"
    >
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-2 text-xs font-medium">
        <div className="flex items-center gap-2 min-w-0 py-1">
          <span className="w-2 h-2 rounded-full bg-[var(--warning)] shrink-0" />
          <WifiOff className="w-4 h-4 text-[var(--warning)] shrink-0" />
          <span className="leading-snug">
            {t('offlineNotice')}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsDismissed(true)}
          className="min-w-[44px] min-h-[44px] -my-1 -me-1 flex items-center justify-center rounded-lg hover:bg-[var(--surface-2)] active:scale-95 text-[var(--warning-soft-text)] transition-colors cursor-pointer shrink-0"
          aria-label={isAr ? 'إغلاق التنبيه' : 'Dismiss notice'}
          title={isAr ? 'إغلاق التنبيه' : 'Dismiss notice'}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
