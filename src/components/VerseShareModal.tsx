import React, { useState, useRef } from 'react';
import { X, Download, Share2, Copy, Check, Sparkles, Image as ImageIcon } from 'lucide-react';
import { ModalShell } from './ui/ModalShell';

export interface VerseShareData {
  textAr: string;
  textEn: string;
  referenceAr: string;
  referenceEn: string;
}

interface VerseShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  verse: VerseShareData;
  lang: 'ar' | 'en';
}

type CardTheme = 'emerald' | 'navy' | 'parchment';

export const VerseShareModal: React.FC<VerseShareModalProps> = ({
  isOpen,
  onClose,
  verse,
  lang,
}) => {
  const [selectedTheme, setSelectedTheme] = useState<CardTheme>('emerald');
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  if (!isOpen) return null;

  const isAr = lang === 'ar';
  const verseText = isAr ? verse.textAr : verse.textEn;
  const verseRef = isAr ? verse.referenceAr : verse.referenceEn;

  // Formatted text for clipboard copy
  const getShareText = () => {
    return isAr
      ? `✨ آية وتذكرة اليوم\n\n«${verseText}»\n\n📖 ${verseRef}\n\n🌿 تطبيق ثبات | رفيقك اليومي للاستقامة والقرآن الكريم`
      : `✨ Daily Contemplation\n\n"${verseText}"\n\n📖 ${verseRef}\n\n🌿 Thabat App | Your Daily Spiritual Companion`;
  };

  const handleCopyText = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(getShareText());
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  // Helper to wrap text nicely on canvas
  const drawWrappedText = (
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number
  ) => {
    const words = text.split(' ');
    let line = '';
    const lines: string[] = [];

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      const testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        lines.push(line);
        line = words[n] + ' ';
      } else {
        line = testLine;
      }
    }
    lines.push(line);

    // Center lines vertically around y
    const totalHeight = lines.length * lineHeight;
    let startY = y - totalHeight / 2 + lineHeight / 2;

    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i].trim(), x, startY + i * lineHeight);
    }

    return startY + totalHeight;
  };

  // Generate PNG image on canvas
  const generateCanvasImage = async (): Promise<Blob | null> => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Theme backgrounds & colors
    let bgGradientStart = '#123F35';
    let bgGradientEnd = '#08201B';
    let primaryTextColor = '#FAF4EB';
    let accentColor = '#D8BD7B';
    let subTextColor = '#A7D4C8';

    if (selectedTheme === 'navy') {
      bgGradientStart = '#0F1E36';
      bgGradientEnd = '#070D18';
      primaryTextColor = '#F8FAFC';
      accentColor = '#E2B870';
      subTextColor = '#94A3B8';
    } else if (selectedTheme === 'parchment') {
      bgGradientStart = '#F7F1E5';
      bgGradientEnd = '#EADBCC';
      primaryTextColor = '#152A23';
      accentColor = '#B28F42';
      subTextColor = '#5A6D65';
    }

    // 1. Draw Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1080);
    bgGrad.addColorStop(0, bgGradientStart);
    bgGrad.addColorStop(1, bgGradientEnd);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1080);

    // 2. Draw Subtle Inner Frame
    ctx.save();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.5;
    ctx.strokeRect(48, 48, 1080 - 96, 1080 - 96);
    ctx.strokeRect(62, 62, 1080 - 124, 1080 - 124);
    ctx.restore();

    // 3. Draw Corner Accents
    ctx.save();
    ctx.fillStyle = accentColor;
    const corners = [
      [62, 62],
      [1080 - 62, 62],
      [62, 1080 - 62],
      [1080 - 62, 1080 - 62],
    ];
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 4. Header: Badge & App Title
    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 32px Amiri, "Traditional Arabic", serif';
    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillText('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', 540, 160);

    ctx.font = '24px Tajawal, sans-serif';
    ctx.fillStyle = subTextColor;
    ctx.fillText(isAr ? 'آية وتذكرة اليوم' : 'Daily Contemplation', 540, 215);
    ctx.restore();

    // 5. Decorative divider
    ctx.save();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(340, 245);
    ctx.lineTo(740, 245);
    ctx.stroke();
    ctx.restore();

    // 6. Draw Verse Text (Centered)
    ctx.save();
    ctx.fillStyle = primaryTextColor;
    ctx.font = 'bold 50px Amiri, "Traditional Arabic", serif';
    ctx.textAlign = 'center';
    ctx.direction = isAr ? 'rtl' : 'ltr';
    const verseWrappedText = `«${verseText}»`;
    drawWrappedText(ctx, verseWrappedText, 540, 500, 860, 78);
    ctx.restore();

    // 7. Draw Reference
    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 30px Tajawal, sans-serif';
    ctx.textAlign = 'center';
    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.fillText(`— ${verseRef} —`, 540, 780);
    ctx.restore();

    // 8. Footer: Branding
    ctx.save();
    ctx.fillStyle = subTextColor;
    ctx.font = '22px Tajawal, sans-serif';
    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillText(
      isAr ? '🌿 تطبيق ثبات | رفيق الاستقامة والقرآن الكريم' : '🌿 Thabat App | Steadfastness & Quran',
      540,
      980
    );
    ctx.restore();

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  };

  const handleDownloadImage = async () => {
    try {
      setIsGenerating(true);
      const blob = await generateCanvasImage();
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `thabat-verse-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.warn('Failed to generate image:', e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleNativeShare = async () => {
    try {
      setIsGenerating(true);
      const blob = await generateCanvasImage();
      if (blob && typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
        const file = new File([blob], 'verse-of-the-day.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: isAr ? 'آية وتذكرة اليوم من ثبات' : 'Verse of the Day from Thabat',
            text: getShareText(),
            files: [file],
          });
          return;
        }
      }

      // If cannot share files, share text
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: isAr ? 'آية وتذكرة اليوم من ثبات' : 'Verse of the Day from Thabat',
          text: getShareText(),
        });
      } else {
        await handleCopyText();
      }
    } catch {
      // User dismissed or share error
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      variant="center"
      maxWidthClass="max-w-lg"
      dir={isAr ? 'rtl' : 'ltr'}
      title={
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border)] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text)] font-tajawal">
              {isAr ? 'مشاركة بطاقة الآية' : 'Share Verse Card'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-tajawal">
              {isAr ? 'بطاقة منسقة ومهيأة للحفظ والنشر' : 'Styled card ready to save & share'}
            </p>
          </div>
        </div>
      }
      bodyClassName="p-4 sm:p-5 space-y-4 font-tajawal"
    >

        {/* Theme Picker */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[var(--text-muted)] font-tajawal block">
            {isAr ? 'اختر نمط البطاقة:' : 'Select Card Style:'}
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setSelectedTheme('emerald')}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer font-tajawal ${
                selectedTheme === 'emerald'
                  ? 'bg-[var(--accent-soft)] text-[var(--text)] border-[var(--border-strong)] shadow-xs'
                  : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#123F35] border border-[#D8BD7B]" />
              <span>{isAr ? 'الزمردي' : 'Emerald'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedTheme('navy')}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer font-tajawal ${
                selectedTheme === 'navy'
                  ? 'bg-[var(--accent-soft)] text-[var(--text)] border-[var(--border-strong)] shadow-xs'
                  : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#0F1E36] border border-[#E2B870]" />
              <span>{isAr ? 'الكحلي' : 'Navy'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedTheme('parchment')}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1.5 cursor-pointer font-tajawal ${
                selectedTheme === 'parchment'
                  ? 'bg-[var(--accent-soft)] text-[var(--text)] border-[var(--border-strong)] shadow-xs'
                  : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#F4EBDD] border border-[#B28F42]" />
              <span>{isAr ? 'الرملي' : 'Parchment'}</span>
            </button>
          </div>
        </div>

        {/* Live Card Preview */}
        <div
          className={`rounded-2xl p-6 sm:p-7 text-center space-y-4 border transition-all relative overflow-hidden ${
            selectedTheme === 'emerald'
              ? 'bg-gradient-to-br from-[#123F35] via-[#164E41] to-[#08201B] text-[#FAF4EB] border-[#D8BD7B]/40 shadow-md'
              : selectedTheme === 'navy'
              ? 'bg-gradient-to-br from-[#0F1E36] via-[#152847] to-[#070D18] text-[#F8FAFC] border-[#E2B870]/40 shadow-md'
              : 'bg-gradient-to-br from-[#FAF6EE] via-[#F4EBDD] to-[#EADBCC] text-[#152A23] border-[#B28F42]/40 shadow-md'
          }`}
        >
          {/* Top Basmala */}
          <p
            className={`text-sm font-amiri font-bold ${
              selectedTheme === 'parchment' ? 'text-[#B28F42]' : 'text-[#D8BD7B]'
            }`}
          >
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>

          {/* Ayah Text */}
          <p className="text-xl sm:text-2xl font-amiri font-bold leading-relaxed px-2">
            «{verseText}»
          </p>

          {/* Reference */}
          <div className="pt-1">
            <span
              className={`inline-block px-3 py-1 rounded-full text-xs font-bold font-tajawal ${
                selectedTheme === 'parchment'
                  ? 'bg-[#123F35]/10 text-[#123F35]'
                  : 'bg-white/15 text-[#FAF4EB]'
              }`}
            >
              {verseRef}
            </span>
          </div>

          {/* Watermark branding */}
          <p
            className={`text-[11px] pt-2 font-tajawal ${
              selectedTheme === 'parchment' ? 'text-[#5A6D65]' : 'text-emerald-100/70'
            }`}
          >
            🌿 تطبيق ثبات
          </p>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
          {/* Download as Image */}
          <button
            type="button"
            onClick={handleDownloadImage}
            disabled={isGenerating}
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer font-tajawal active:scale-95 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isGenerating ? (isAr ? 'جاري التحضير...' : 'Preparing...') : (isAr ? 'حفظ كصورة' : 'Save Image')}</span>
          </button>

          {/* Native Share */}
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={isGenerating}
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] hover:border-[var(--border-strong)] text-[var(--text)] text-xs font-bold transition-all border border-[var(--border)] flex items-center justify-center gap-1.5 cursor-pointer font-tajawal active:scale-95"
          >
            <Share2 className="w-4 h-4 text-[var(--accent-fg)]" />
            <span>{isAr ? 'مشاركة البطاقة' : 'Share Card'}</span>
          </button>

          {/* Copy Styled Text */}
          <button
            type="button"
            onClick={handleCopyText}
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] hover:border-[var(--border-strong)] text-[var(--text-muted)] hover:text-[var(--text)] text-xs font-bold transition-all border border-[var(--border)] flex items-center justify-center gap-1.5 cursor-pointer font-tajawal active:scale-95"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[var(--success)] stroke-[3]" />
                <span className="text-[var(--success-soft-text)]">{isAr ? 'تم النسخ!' : 'Copied!'}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>{isAr ? 'نسخ النص' : 'Copy Text'}</span>
              </>
            )}
          </button>
        </div>
    </ModalShell>
  );
};
