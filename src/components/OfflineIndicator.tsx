import React, { useEffect, useState } from 'react';
import { WifiOff, Wifi, CheckCircle2 } from 'lucide-react';
import { useOnlineStatus } from '../lib/useOnlineStatus';
import { useApp } from '../context/AppContext';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { lang } = useApp();
  const [showReconnected, setShowReconnected] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true);
      setShowReconnected(false);
    } else if (wasOffline && isOnline) {
      setShowReconnected(true);
      const timer = setTimeout(() => {
        setShowReconnected(false);
        setWasOffline(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  const isAr = lang === 'ar';

  if (showReconnected) {
    return (
      <aside
        aria-label={isAr ? 'حالة الاتصال' : 'Connection status'}
        className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-600/95 text-white text-xs font-semibold shadow-lg backdrop-blur-md animate-fade-in border border-emerald-400/40"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-200" />
        <span>
          {isAr
            ? 'تمت استعادة الاتصال بالإنترنت • تم المزامنة بنجاح'
            : 'Back Online • Data synced successfully'}
        </span>
      </aside>
    );
  }

  if (isOnline) return null;

  return (
    <aside
      aria-label={isAr ? 'تنبيه عدم الاتصال' : 'Offline notification'}
      className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-600/95 text-white text-xs font-medium shadow-lg backdrop-blur-md border border-amber-400/40 animate-pulse"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <span className="w-2 h-2 rounded-full bg-amber-200 animate-ping inline-block" />
      <WifiOff className="w-3.5 h-3.5 text-amber-100" />
      <span>
        {isAr
          ? 'يعمل دون اتصال • وضع عدم الاتصال (البيانات محفوظة)'
          : 'Offline Mode — Cached data active'}
      </span>
    </aside>
  );
};
