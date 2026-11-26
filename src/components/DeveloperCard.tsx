import React, { useState } from 'react';
import { MessageCircle, Copy, Check, ShieldCheck } from 'lucide-react';
import {
  DEVELOPER_NAME_AR,
  DEVELOPER_NAME_EN,
  DEVELOPER_WHATSAPP_NUMBER,
  DEVELOPER_WHATSAPP_CLEAN,
} from '../data/initialData';

interface DeveloperCardProps {
  className?: string;
}

export const DeveloperCard: React.FC<DeveloperCardProps> = ({ className = '' }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(DEVELOPER_WHATSAPP_NUMBER).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const whatsappDirectUrl = `https://wa.me/${DEVELOPER_WHATSAPP_CLEAN}`;

  return (
    <section
      data-testid="developer-card"
      dir="rtl"
      className={`rounded-[28px] sm:rounded-[32px] p-5 sm:p-6 md:p-7 shadow-md relative overflow-hidden select-none border border-[var(--hero-border)] text-[var(--on-hero)] ${className}`}
      style={{ background: 'var(--hero-bg)' }}
    >
      {/* Top Badges Row */}
      <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
        {/* Right badge: Developer & Direct Contact Service with shield */}
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--hero-pill-bg)] text-[var(--hero-pill-text)] border border-[var(--hero-pill-border)] font-tajawal">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--hero-pill-text)] shrink-0" />
          <span>المطور وخدمة التواصل المباشر</span>
        </span>

        {/* Left badge: App Developer */}
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[var(--hero-pill-bg)] text-[var(--hero-pill-text)] border border-[var(--hero-pill-border)] font-tajawal">
          مطوّر التطبيق
        </span>
      </div>

      {/* Developer Information: Title ABOVE Name, strictly right-aligned */}
      <div className="relative z-10 text-right space-y-0.5 mt-4">
        <span className="block text-xs sm:text-sm text-[var(--on-hero-muted)] font-tajawal font-medium">
          المهندس
        </span>
        <h3 className="text-xl sm:text-2xl font-black text-[var(--on-hero)] font-tajawal tracking-tight">
          {DEVELOPER_NAME_AR}{' '}
          <span className="text-base sm:text-lg font-bold text-[var(--on-hero-muted)] font-sans">
            ({DEVELOPER_NAME_EN})
          </span>
        </h3>
      </div>

      {/* Description */}
      <p className="relative z-10 text-xs sm:text-sm text-[var(--on-hero-muted)] leading-relaxed font-tajawal mt-2 text-right">
        لأي استفسارات أو مقترحات أو دعم تقني، يمكنك التواصل مباشرة عبر واتساب مع إبراهيم الخليل.
      </p>

      {/* WhatsApp Contact Inner Panel */}
      <div className="relative z-10 bg-[var(--hero-pill-bg)] border border-[var(--hero-pill-border)] rounded-2xl sm:rounded-3xl p-4 sm:p-5 mt-4 space-y-3.5">
        {/* Number row with rounded square icon and copy button */}
        <div className="flex flex-col min-[420px]:flex-row min-[420px]:items-center justify-between gap-3">
          {/* WhatsApp icon in rounded square + label & phone */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[var(--surface)] text-[var(--accent-fg)] border border-[var(--border)] flex items-center justify-center shrink-0 shadow-xs">
              <MessageCircle className="w-5 h-5 fill-current" />
            </div>
            <div>
              <span className="text-[11px] text-[var(--on-hero-muted)] font-tajawal block">
                رقم الواتساب الرسمي
              </span>
              <span
                dir="ltr"
                style={{ unicodeBidi: 'isolate' }}
                className="font-mono font-bold text-sm sm:text-base text-[var(--on-hero)] tracking-wide block"
              >
                {DEVELOPER_WHATSAPP_NUMBER}
              </span>
            </div>
          </div>

          {/* Copy Number Button */}
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-2)] active:scale-95 border border-[var(--border)] text-[var(--text)] text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal"
            title="نسخ رقم الواتساب"
            aria-label="نسخ رقم الواتساب"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[var(--success)]" />
                <span>تم النسخ بنجاح!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[var(--accent-fg)]" />
                <span>نسخ رقم الواتساب</span>
              </>
            )}
          </button>
        </div>

        {/* Direct WhatsApp Action Button */}
        <a
          href={whatsappDirectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[48px] px-5 py-3 rounded-xl sm:rounded-2xl bg-[var(--surface)] hover:bg-[var(--surface-2)] active:scale-[0.99] text-[var(--text)] border border-[var(--border)] font-black text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-sm transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal"
        >
          <MessageCircle className="w-5 h-5 text-[var(--accent-fg)] fill-current shrink-0" />
          <span>مراسلة عبر الواتساب مباشرة</span>
        </a>
      </div>

      {/* Bottom Message */}
      <p className="relative z-10 text-center text-xs text-[var(--on-hero-muted)] font-tajawal mt-3.5 sm:mt-4">
        مرحباً بكم في أي وقت عبر الواتساب للاستفسارات والاقتراحات
      </p>
    </section>
  );
};

export default DeveloperCard;
