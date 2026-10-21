import React, { useState } from 'react';
import { MessageCircle, Phone, Copy, Check, Heart, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const { t, lang } = useApp();
  const [copied, setCopied] = useState(false);

  const creatorName = "Ibrahim Al‑Khalil";
  const whatsappNumber = "+20 1554412168";
  const cleanNumber = "201554412168";
  const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
    lang === 'ar'
      ? 'السلام عليكم ورحمة الله وبركاته يا أخي إبراهيم، بخصوص تطبيق استقامة...'
      : 'Salam alaykum Ibrahim, regarding Istiqama app...'
  )}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(whatsappNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <footer className="mt-auto border-t border-emerald-900/10 dark:border-emerald-500/10 bg-white/70 dark:bg-slate-900/80 backdrop-blur-md pt-8 pb-24 md:pb-12 text-slate-600 dark:text-slate-400">
      <div className="max-w-4xl mx-auto px-4">
        
        {/* Creator & Contact Highlight Card */}
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-slate-800/60 border border-emerald-200/80 dark:border-emerald-700/40 rounded-2xl p-5 sm:p-6 mb-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-600 text-white shadow-xs">
                  <ShieldCheck className="w-3 h-3" />
                  {lang === 'ar' ? 'تطوير وإشراف' : 'Developed By'}
                </span>
                <span className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                  {lang === 'ar' ? 'للتواصل المباشر والاستفسارات' : 'Direct Support & Contact'}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{creatorName}</span>
                {lang === 'ar' && (
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                    (إبراهيم الخليل)
                  </span>
                )}
              </h3>

              <p className="text-xs text-slate-600 dark:text-slate-300">
                {lang === 'ar'
                  ? 'نسعد بتواصلكم عبر الواتساب للاقتراحات والدعم والتطوير'
                  : 'For suggestions, questions, or direct inquiries, reach out on WhatsApp.'}
              </p>
            </div>

            {/* WhatsApp Actions */}
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {/* WhatsApp direct chat link */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-xl transition-all shadow-xs hover:shadow-md cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 fill-white" />
                <span>{t('chatOnWhatsapp')}</span>
              </a>

              {/* Copy Phone / WhatsApp Number button */}
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium text-emerald-900 dark:text-emerald-200 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 border border-emerald-200 dark:border-emerald-800 rounded-xl transition-colors cursor-pointer"
                title="Copy number"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      {t('copiedSuccess')}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span className="text-xs font-mono font-bold direction-ltr">{whatsappNumber}</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>

        {/* Footer bottom notes */}
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-3 pt-2">
          <p className="flex items-center gap-1.5 text-center sm:text-start">
            <span>© {new Date().getFullYear()} {t('appName')}</span>
            <span>•</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">{creatorName}</span>
          </p>
          <div className="flex items-center gap-1 text-slate-500">
            <span>WhatsApp:</span>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 dark:text-emerald-400 font-mono font-bold hover:underline"
            >
              {whatsappNumber}
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
};
