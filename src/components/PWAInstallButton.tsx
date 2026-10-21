import React, { useState } from 'react';
import { Download, Share2, PlusSquare, X, Check, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../lib/usePWAInstall';
import { useApp } from '../context/AppContext';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'prominent' | 'card';
  className?: string;
  onAfterAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  className = '',
  onAfterAction,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { lang } = useApp();
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [installedSuccess, setInstalledSuccess] = useState(false);

  // If already installed in standalone mode, hide
  if (isInstalled) {
    return null;
  }

  const isAr = lang === 'ar';

  const handleInstallClick = async () => {
    onAfterAction?.();
    if (isInstallable) {
      const success = await install();
      if (success) {
        setInstalledSuccess(true);
        setTimeout(() => setInstalledSuccess(false), 4000);
      }
    } else if (isIOS) {
      setShowIOSModal(true);
    } else {
      // Ambient fallback instructions for desktop / other browsers
      setShowIOSModal(true);
    }
  };

  if (installedSuccess) {
    return (
      <div className="inline-flex items-center justify-center min-h-[44px] gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 text-xs font-semibold border border-emerald-500/30">
        <Check className="w-4 h-4" />
        <span className="hidden sm:inline">{isAr ? 'تم التثبيت بنجاح!' : 'Installed!'}</span>
      </div>
    );
  }

  return (
    <>
      {variant === 'compact' && (
        <button
          type="button"
          onClick={handleInstallClick}
          title={isAr ? 'تثبيت تطبيق ثبات على جهازك' : 'Install Thabat PWA'}
          aria-label={isAr ? 'تثبيت تطبيق ثبات على جهازك' : 'Install Thabat PWA'}
          className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 shadow-xs active:scale-95 ${className}`}
        >
          <Download className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="hidden sm:inline">{isAr ? 'تثبيت التطبيق' : 'Install App'}</span>
        </button>
      )}

      {variant === 'prominent' && (
        <button
          type="button"
          onClick={handleInstallClick}
          className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 cursor-pointer bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md active:scale-98 ${className}`}
        >
          <Download className="w-4 h-4" />
          <span>{isAr ? 'تثبيت تطبيق ثبات للعمل دون إنترنت' : 'Install Thabat for Full Offline Access'}</span>
        </button>
      )}

      {variant === 'card' && (
        <div className={`p-4 rounded-2xl bg-gradient-to-br from-emerald-950/60 to-slate-900/90 border border-emerald-500/30 shadow-lg text-slate-100 ${className}`}>
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
              <Smartphone className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-emerald-300">
                {isAr ? 'تثبيت ثبات (يعمل 100% دون إنترنت)' : 'Install Thabat (100% Offline)'}
              </h4>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {isAr
                  ? 'ثبّت التطبيق على شاشتك الرئيسية للوصول السريع للمصحف والأذكار والأوراد في أي وقت دون الحاجة لشبكة الإنترنت.'
                  : 'Install to your home screen for instant access to the Quran, Adhkar, and habits without internet connection.'}
              </p>
              <button
                type="button"
                onClick={handleInstallClick}
                className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow cursor-pointer active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isAr ? 'تثبيت الآن' : 'Install Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guided Installation Modal (for iOS Safari and Desktop/Android manual steps) */}
      {showIOSModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowIOSModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-slate-900 border border-emerald-500/40 p-5 shadow-2xl text-slate-100"
            dir={isAr ? 'rtl' : 'ltr'}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-emerald-300">
                  {isAr ? 'تثبيت التطبيق على جهازك' : 'Install Thabat on Device'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-3.5 text-xs text-slate-200">
              <p className="leading-relaxed text-slate-300">
                {isAr
                  ? 'لتثبيت تطبيق ثبات والاستفادة من العمل الكامل دون إنترنت:'
                  : 'To install Thabat and enjoy full offline access:'}
              </p>

              {isIOS ? (
                <ol className="space-y-3 list-none">
                  <li className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-800/60 border border-slate-700/50">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/30 text-emerald-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      {isAr ? (
                        <>
                          اضغط على زر <strong>المشاركة (Share)</strong> <Share2 className="w-3.5 h-3.5 inline mx-1 text-emerald-400" /> في شريط متصفح Safari.
                        </>
                      ) : (
                        <>
                          Tap the <strong>Share</strong> button <Share2 className="w-3.5 h-3.5 inline mx-1 text-emerald-400" /> in Safari’s toolbar.
                        </>
                      )}
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-800/60 border border-slate-700/50">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/30 text-emerald-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      {isAr ? (
                        <>
                          مرر لأسفل واختر <strong>إضافة إلى الصفحة الرئيسية</strong> <PlusSquare className="w-3.5 h-3.5 inline mx-1 text-emerald-400" />.
                        </>
                      ) : (
                        <>
                          Scroll down and tap <strong>Add to Home Screen</strong> <PlusSquare className="w-3.5 h-3.5 inline mx-1 text-emerald-400" />.
                        </>
                      )}
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-800/60 border border-slate-700/50">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/30 text-emerald-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      {isAr
                        ? 'اضغط على "إضافة" (Add) في الزاوية العلوية.'
                        : 'Tap "Add" in the top corner.'}
                    </span>
                  </li>
                </ol>
              ) : (
                <ol className="space-y-3 list-none">
                  <li className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-800/60 border border-slate-700/50">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/30 text-emerald-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      {isAr
                        ? 'انقر على أيقونة التثبيت في شريط عنوان المتصفح أو قائمة الخيارات (⋮).'
                        : 'Click the install icon in the browser address bar or menu (⋮).'}
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-800/60 border border-slate-700/50">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/30 text-emerald-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      {isAr
                        ? 'اختر "تثبيت تطبيق ثبات" للاستمتاع بالقراءة السريعة دون اتصال.'
                        : 'Select "Install Thabat" for instant offline Quran and habit tracking.'}
                    </span>
                  </li>
                </ol>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="mt-2 w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition cursor-pointer"
            >
              {isAr ? 'حسناً، فهمت' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
