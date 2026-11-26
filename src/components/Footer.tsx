import React, { useState } from 'react';
import { MessageCircle, Phone, Copy, Check, Heart, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEVELOPER_WHATSAPP_NUMBER, getDeveloperWhatsAppUrl } from '../data/initialData';

export const Footer: React.FC = () => {
  const { t, lang } = useApp();
  const [copied, setCopied] = useState(false);

  const creatorName = "Ibrahim Al‑Khalil";
  const whatsappNumber = DEVELOPER_WHATSAPP_NUMBER;
  const whatsappUrl = getDeveloperWhatsAppUrl(lang);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(whatsappNumber).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <footer className="mt-auto border-t border-[var(--border)] bg-[var(--nav-bg)] pt-8 pb-24 md:pb-12 text-[var(--text-muted)]">
      <div className="max-w-4xl mx-auto px-4">
        
        {/* Creator & Contact Highlight Card */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 sm:p-6 mb-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--primary)] text-[var(--on-primary)] shadow-xs">
                  <ShieldCheck className="w-3 h-3" />
                  {lang === 'ar' ? 'تطوير وإشراف' : 'Developed By'}
                </span>
                <span className="text-xs text-[var(--accent-fg)] font-medium">
                  {lang === 'ar' ? 'للتواصل المباشر والاستفسارات' : 'Direct Support & Contact'}
                </span>
              </div>

              <h3 className="text-lg font-bold text-[var(--text)] flex items-center gap-2">
                <span>{creatorName}</span>
                {lang === 'ar' && (
                  <span className="text-xs font-normal text-[var(--text-muted)]">
                    (إبراهيم الخليل)
                  </span>
                )}
              </h3>

              <p className="text-xs text-[var(--text-muted)]">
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
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-[var(--on-primary)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] rounded-xl transition-all shadow-xs hover:shadow-md cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 fill-current" />
                <span>{t('chatOnWhatsapp')}</span>
              </a>

              {/* Copy Phone / WhatsApp Number button */}
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium text-[var(--text)] bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] border border-[var(--border)] rounded-xl transition-colors cursor-pointer"
                title="Copy number"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--success)]" />
                    <span className="text-xs font-semibold text-[var(--success)]">
                      {t('copiedSuccess')}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[var(--accent-fg)]" />
                    <span className="text-xs font-mono font-bold direction-ltr">{whatsappNumber}</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>

        {/* Footer bottom notes */}
        <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--text-muted)] gap-3 pt-2">
          <p className="flex items-center gap-1.5 text-center sm:text-start">
            <span>© {new Date().getFullYear()} {t('appName')}</span>
            <span>•</span>
            <span className="font-semibold text-[var(--accent-fg)]">{creatorName}</span>
          </p>
          <div className="flex items-center gap-1 text-[var(--text-muted)]">
            <span>WhatsApp:</span>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent-fg)] font-mono font-bold hover:underline"
            >
              {whatsappNumber}
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
};
