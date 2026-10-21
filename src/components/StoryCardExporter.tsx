import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Download,
  Share2,
  Copy,
  Check,
  Sparkles,
  Flame,
  Palette,
  Eye,
  Camera,
  Layers,
  ChevronDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export type StoryType = 'ayah' | 'streak' | 'khatmah' | 'dhikr';
export type StoryTheme = 'emerald' | 'night' | 'ivory' | 'gold';

export interface StoryPayload {
  type: StoryType;
  titleAr?: string;
  titleEn?: string;
  textAr: string;
  textEn: string;
  referenceAr: string;
  referenceEn: string;
  stats?: {
    streakDays?: number;
    completedHabits?: number;
    totalHabits?: number;
    khatmahTitle?: string;
    participantsCount?: number;
  };
}

interface StoryCardExporterProps {
  isOpen: boolean;
  onClose: () => void;
  initialPayload: StoryPayload;
}

export const StoryCardExporter: React.FC<StoryCardExporterProps> = ({
  isOpen,
  onClose,
  initialPayload,
}) => {
  const { lang, isRTL, streaks } = useApp();
  const [selectedTheme, setSelectedTheme] = useState<StoryTheme>('emerald');
  const [includeBilingual, setIncludeBilingual] = useState<boolean>(true);
  const [includeBorder, setIncludeBorder] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isAr = lang === 'ar';

  // Canvas drawing routine at 1080x1920 (9:16)
  const drawStoryCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = 1080;
    const height = 1920;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Theme palette setup
    let bgGradStart = '#123F35';
    let bgGradEnd = '#08221B';
    let primaryColor = '#F4EBDD';
    let accentColor = '#D8BD7B';
    let secondaryColor = '#C2B199';
    let frameColor = 'rgba(216, 189, 123, 0.4)';

    if (selectedTheme === 'night') {
      bgGradStart = '#0B1325';
      bgGradEnd = '#040813';
      primaryColor = '#F8FAFC';
      accentColor = '#E2E8F0';
      secondaryColor = '#94A3B8';
      frameColor = 'rgba(226, 232, 240, 0.3)';
    } else if (selectedTheme === 'ivory') {
      bgGradStart = '#FAF6EE';
      bgGradEnd = '#EFE6D5';
      primaryColor = '#123F35';
      accentColor = '#8A6F33';
      secondaryColor = '#3E544A';
      frameColor = 'rgba(18, 63, 53, 0.25)';
    } else if (selectedTheme === 'gold') {
      bgGradStart = '#261806';
      bgGradEnd = '#120A02';
      primaryColor = '#FDF6E2';
      accentColor = '#E5C07B';
      secondaryColor = '#C9A96E';
      frameColor = 'rgba(229, 192, 123, 0.5)';
    }

    // 1. Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, bgGradStart);
    bgGrad.addColorStop(1, bgGradEnd);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Subtle Radial Light Spotlight at Center
    const spotGrad = ctx.createRadialGradient(width / 2, height / 2, 80, width / 2, height / 2, 700);
    spotGrad.addColorStop(0, `${accentColor}18`);
    spotGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = spotGrad;
    ctx.fillRect(0, 0, width, height);

    // Helper: 8-Point Islamic Star
    const drawIslamicStar = (cx: number, cy: number, size: number, strokeCol: string, fillCol?: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 3;
      if (fillCol) ctx.fillStyle = fillCol;

      for (let s = 0; s < 2; s++) {
        ctx.beginPath();
        ctx.rect(-size / 2, -size / 2, size, size);
        if (fillCol) ctx.fill();
        ctx.stroke();
        ctx.rotate(Math.PI / 4);
      }
      ctx.restore();
    };

    // 3. Decorative Outer Islamic Frame & Corner Ornaments
    if (includeBorder) {
      const margin = 70;
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);

      // Inner thin border
      const innerMargin = 85;
      ctx.strokeStyle = `${accentColor}25`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(innerMargin, innerMargin, width - innerMargin * 2, height - innerMargin * 2);

      // Corner stars
      drawIslamicStar(margin, margin, 24, accentColor);
      drawIslamicStar(width - margin, margin, 24, accentColor);
      drawIslamicStar(margin, height - margin, 24, accentColor);
      drawIslamicStar(width - margin, height - margin, 24, accentColor);
    }

    // 4. Header: Top Emblem & Brand Wordmark
    const topY = 220;
    drawIslamicStar(width / 2, topY, 44, accentColor, `${accentColor}22`);

    // Brand Name: ثَـبَـات
    ctx.font = 'bold 46px "Amiri", "Traditional Arabic", serif';
    ctx.fillStyle = accentColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ثَـبَـات', width / 2, topY + 75);

    ctx.font = '600 20px "Tajawal", "Inter", sans-serif';
    ctx.fillStyle = secondaryColor;
    ctx.letterSpacing = '6px';
    ctx.fillText('THABAT • رَفِيقُ الاسْتِقَامَة', width / 2, topY + 120);

    // Decorative Separator
    ctx.strokeStyle = `${accentColor}40`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 160, topY + 160);
    ctx.lineTo(width / 2 + 160, topY + 160);
    ctx.stroke();

    // 5. Card Category Pill
    let badgeText = 'آيَةٌ وَتَذْكِرَة • DAILY CONTEMPLATION';
    if (initialPayload.type === 'streak') {
      badgeText = 'إِنْجَازُ الاِسْتِقَامَة • THABAT STREAK';
    } else if (initialPayload.type === 'khatmah') {
      badgeText = 'خَتْمَةٌ جَمَاعِيَّة • KHATMAH CIRCLE';
    } else if (initialPayload.type === 'dhikr') {
      badgeText = 'أَذْكَارُ الْمُسْلِم • DAILY DHIKR';
    }

    ctx.font = 'bold 22px "Tajawal", "Inter", sans-serif';
    ctx.fillStyle = accentColor;
    ctx.fillText(badgeText, width / 2, topY + 230);

    // Helper: Wrap text on canvas
    const wrapText = (
      text: string,
      x: number,
      startY: number,
      maxWidth: number,
      lineHeight: number,
      font: string,
      color: string
    ): number => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const words = text.split(' ');
      let line = '';
      const lines: string[] = [];

      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
          lines.push(line.trim());
          line = words[n] + ' ';
        } else {
          line = testLine;
        }
      }
      lines.push(line.trim());

      const blockHeight = lines.length * lineHeight;
      const firstLineY = startY - blockHeight / 2 + lineHeight / 2;

      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], x, firstLineY + i * lineHeight);
      }

      return startY + blockHeight / 2;
    };

    // 6. Main Story Content Block
    const centerY = height / 2 + 20;

    if (initialPayload.type === 'streak') {
      // Streak Flame & Badge rendering
      const streakCount = initialPayload.stats?.streakDays || streaks.currentStreak || 7;
      drawIslamicStar(width / 2, centerY - 180, 90, accentColor, `${accentColor}30`);

      ctx.font = 'bold 90px "Tajawal", "Inter", sans-serif';
      ctx.fillStyle = accentColor;
      ctx.fillText(String(streakCount), width / 2, centerY - 180);

      ctx.font = 'bold 36px "Tajawal", serif';
      ctx.fillStyle = primaryColor;
      ctx.fillText('أَيَّامٌ مِنَ الثَّبَاتِ وَالاسْتِقَامَةِ', width / 2, centerY - 70);

      ctx.font = '500 24px "Inter", sans-serif';
      ctx.fillStyle = secondaryColor;
      ctx.fillText(`${streakCount} Consecutive Days of Istiqama`, width / 2, centerY - 25);

      // Quote / Subtext
      wrapText(
        `«${initialPayload.textAr}»`,
        width / 2,
        centerY + 100,
        860,
        56,
        'italic 34px "Amiri", serif',
        primaryColor
      );

      if (includeBilingual && initialPayload.textEn) {
        wrapText(
          `"${initialPayload.textEn}"`,
          width / 2,
          centerY + 230,
          820,
          38,
          'italic 24px "Inter", sans-serif',
          secondaryColor
        );
      }
    } else {
      // Verse or Khatmah or Dhikr Text
      // Large Quotation Marks
      ctx.font = 'bold 110px "Amiri", serif';
      ctx.fillStyle = `${accentColor}35`;
      ctx.fillText('«', width / 2 - 380, centerY - 160);
      ctx.fillText('»', width / 2 + 380, centerY + 160);

      // Arabic Main Text
      wrapText(
        initialPayload.textAr,
        width / 2,
        centerY - 40,
        860,
        64,
        '40px "Amiri", "Traditional Arabic", serif',
        primaryColor
      );

      // English Translation if enabled
      if (includeBilingual && initialPayload.textEn) {
        wrapText(
          `"${initialPayload.textEn}"`,
          width / 2,
          centerY + 160,
          820,
          40,
          '24px "Georgia", serif',
          secondaryColor
        );
      }

      // Reference Box / Pill
      const refY = centerY + 300;
      ctx.fillStyle = `${accentColor}18`;
      const refBoxWidth = 520;
      const refBoxHeight = 56;
      ctx.beginPath();
      ctx.roundRect(width / 2 - refBoxWidth / 2, refY - refBoxHeight / 2, refBoxWidth, refBoxHeight, 28);
      ctx.fill();
      ctx.strokeStyle = `${accentColor}40`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = 'bold 24px "Tajawal", "Inter", sans-serif';
      ctx.fillStyle = accentColor;
      ctx.fillText(`📖  ${initialPayload.referenceAr} • ${initialPayload.referenceEn}`, width / 2, refY);
    }

    // 7. Footer: App QR Call to Action & Watermark
    const footerY = height - 230;

    // Divider
    ctx.strokeStyle = `${accentColor}30`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 200, footerY);
    ctx.lineTo(width / 2 + 200, footerY);
    ctx.stroke();

    ctx.font = 'bold 26px "Tajawal", "Inter", sans-serif';
    ctx.fillStyle = primaryColor;
    ctx.fillText('انْضَمَّ إِلَيْنَا فِي رِحْلَةِ الاسْتِقَامَةِ', width / 2, footerY + 55);

    ctx.font = '500 20px "Inter", "Tajawal", sans-serif';
    ctx.fillStyle = secondaryColor;
    ctx.fillText('thabat.app • Daily Islamic Habit & Quran Companion', width / 2, footerY + 95);

    // Bottom Decorative dot
    drawIslamicStar(width / 2, footerY + 140, 16, accentColor, accentColor);
  }, [selectedTheme, includeBilingual, includeBorder, initialPayload, streaks.currentStreak]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(drawStoryCanvas, 50);
    }
  }, [isOpen, drawStoryCanvas]);

  if (!isOpen) return null;

  // Download Story PNG
  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsExporting(true);
    try {
      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      link.download = `thabat-story-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setIsExporting(false);
    }
  };

  // Direct Web Share
  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsExporting(true);
    try {
      canvas.toBlob(async (blob) => {
        if (!blob) return;

        const file = new File([blob], `thabat-story-${Date.now()}.png`, { type: 'image/png' });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: isAr ? 'بطاقة استقامة من تطبيق ثبات' : 'Thabat Story Card',
            text: `${initialPayload.textAr}\n\nتطبيق ثبات | رفيق الاستقامة والقرآن`,
          });
        } else {
          // Fallback to download
          handleDownload();
        }
      }, 'image/png');
    } catch {
      // User cancelled share
    } finally {
      setIsExporting(false);
    }
  };

  // Copy to clipboard
  const handleCopy = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          // Clipboard Item PNG copy where supported
          const item = new ClipboardItem({ 'image/png': blob });
          await navigator.clipboard.write([item]);
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        } catch {
          // If direct image copy fails, copy text
          await navigator.clipboard.writeText(`${initialPayload.textAr}\n\n${initialPayload.referenceAr}\n\nتطبيق ثبات`);
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        }
      });
    } catch {
      // Fallback
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      dir={isRTL ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FAF6EE] dark:bg-[#0B1528] border border-[#D8BD7B]/40 dark:border-[#1E2D4A] rounded-3xl max-w-4xl w-full max-h-[96vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8DECF] dark:border-[#1E2D4A] flex items-center justify-between bg-[#F4EBDD]/60 dark:bg-[#111C33]/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#123F35] text-[#D8BD7B] flex items-center justify-center shadow-xs">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal">
                {isAr ? 'مُنشئ بطاقات القصة (Story Mode)' : 'Social Story Card Generator'}
              </h2>
              <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal">
                {isAr
                  ? 'تصميم عالي الدقة (9:16) مخصص لحالات واتساب وستوري إنستغرام'
                  : 'High-res 9:16 cards ready for WhatsApp Status & Instagram Stories'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#5A6D65] dark:text-slate-400 hover:bg-[#EADBCC] dark:hover:bg-[#1E2D4A] cursor-pointer transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Left Canvas Preview, Right Controls */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Canvas Preview Container (9:16 Aspect Ratio) */}
          <div className="md:col-span-5 flex flex-col items-center justify-center">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border-2 border-[#D8BD7B]/40 max-w-[270px] w-full aspect-[9/16] bg-black">
              {/* Actual HTML5 Canvas */}
              <canvas
                ref={canvasRef}
                className="w-full h-full object-contain block"
              />
              <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-black/60 text-[#D8BD7B] text-[10px] font-mono backdrop-blur-xs">
                1080 × 1920
              </div>
            </div>
            <p className="text-[11px] text-[#7A8C84] dark:text-slate-400 mt-2 font-medium">
              {isAr ? 'دقة فائقة الوضوح (Full HD Story)' : 'Crisp 9:16 Story Resolution'}
            </p>
          </div>

          {/* Controls & Options */}
          <div className="md:col-span-7 space-y-5">
            {/* Theme Selector */}
            <div>
              <label className="block text-xs font-bold text-[#123F35] dark:text-slate-200 mb-2 font-tajawal">
                {isAr ? 'اختر النمط والسمة (Theme):' : 'Select Theme:'}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTheme('emerald')}
                  className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                    selectedTheme === 'emerald'
                      ? 'border-[#123F35] bg-[#123F35] text-white shadow-md'
                      : 'border-[#E8DECF] dark:border-slate-700 bg-white dark:bg-[#15223E] text-stone-700 dark:text-slate-300'
                  }`}
                >
                  <div className="w-5 h-5 rounded-full bg-[#123F35] border border-[#D8BD7B] mx-auto mb-1.5" />
                  <span className="text-xs font-semibold block">{isAr ? 'الزمردي' : 'Emerald'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTheme('night')}
                  className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                    selectedTheme === 'night'
                      ? 'border-indigo-500 bg-[#0B1325] text-white shadow-md'
                      : 'border-[#E8DECF] dark:border-slate-700 bg-white dark:bg-[#15223E] text-stone-700 dark:text-slate-300'
                  }`}
                >
                  <div className="w-5 h-5 rounded-full bg-[#0B1325] border border-slate-400 mx-auto mb-1.5" />
                  <span className="text-xs font-semibold block">{isAr ? 'التهجد' : 'Night'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTheme('ivory')}
                  className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                    selectedTheme === 'ivory'
                      ? 'border-[#8A6F33] bg-[#FAF6EE] text-[#123F35] shadow-md ring-2 ring-[#8A6F33]'
                      : 'border-[#E8DECF] dark:border-slate-700 bg-white dark:bg-[#15223E] text-stone-700 dark:text-slate-300'
                  }`}
                >
                  <div className="w-5 h-5 rounded-full bg-[#FAF6EE] border border-stone-400 mx-auto mb-1.5" />
                  <span className="text-xs font-semibold block">{isAr ? 'العاجي' : 'Ivory'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTheme('gold')}
                  className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                    selectedTheme === 'gold'
                      ? 'border-[#E5C07B] bg-[#261806] text-[#E5C07B] shadow-md'
                      : 'border-[#E8DECF] dark:border-slate-700 bg-white dark:bg-[#15223E] text-stone-700 dark:text-slate-300'
                  }`}
                >
                  <div className="w-5 h-5 rounded-full bg-[#261806] border border-[#E5C07B] mx-auto mb-1.5" />
                  <span className="text-xs font-semibold block">{isAr ? 'الذهبي' : 'Royal Gold'}</span>
                </button>
              </div>
            </div>

            {/* Customization Switches */}
            <div className="bg-[#F4EBDD]/60 dark:bg-[#132038] rounded-2xl p-4 border border-[#E8DECF] dark:border-[#1E2D4A] space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs sm:text-sm font-semibold text-[#123F35] dark:text-slate-200">
                  {isAr ? 'إدراج الترجمة الإنجليزية' : 'Include English Translation'}
                </span>
                <input
                  type="checkbox"
                  checked={includeBilingual}
                  onChange={(e) => setIncludeBilingual(e.target.checked)}
                  className="w-4 h-4 rounded text-[#123F35] focus:ring-[#123F35] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs sm:text-sm font-semibold text-[#123F35] dark:text-slate-200">
                  {isAr ? 'الإطار والزخارف الهندسية الإسلامية' : 'Islamic Geometric Frame & Borders'}
                </span>
                <input
                  type="checkbox"
                  checked={includeBorder}
                  onChange={(e) => setIncludeBorder(e.target.checked)}
                  className="w-4 h-4 rounded text-[#123F35] focus:ring-[#123F35] cursor-pointer"
                />
              </label>
            </div>

            {/* Card Content Snippet */}
            <div className="p-3 rounded-xl bg-white dark:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] text-xs">
              <p className="font-amiri text-sm sm:text-base text-stone-800 dark:text-slate-100 line-clamp-2">
                «{initialPayload.textAr}»
              </p>
              <p className="text-[11px] text-[#7A8C84] dark:text-slate-400 mt-1 font-semibold">
                📖 {initialPayload.referenceAr}
              </p>
            </div>

            {/* Export Action Buttons */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={handleShare}
                disabled={isExporting}
                className="w-full py-3.5 px-5 rounded-2xl bg-[#123F35] hover:bg-[#195447] text-white text-sm font-bold flex items-center justify-center gap-2.5 shadow-md active:scale-[0.99] cursor-pointer transition-all"
              >
                <Share2 className="w-5 h-5 text-[#D8BD7B]" />
                <span>{isAr ? 'مشاركة مباشرة إلى القصة / الواتساب' : 'Share Directly to Story / Social'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={isExporting}
                  className="py-2.5 px-4 rounded-xl bg-white dark:bg-[#1E2D4A] hover:bg-stone-50 dark:hover:bg-[#25375A] border border-[#D8BD7B]/60 text-[#123F35] dark:text-slate-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4 text-[#D8BD7B]" />
                  <span>{isAr ? 'تحميل صورة PNG' : 'Download PNG'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="py-2.5 px-4 rounded-xl bg-white dark:bg-[#1E2D4A] hover:bg-stone-50 dark:hover:bg-[#25375A] border border-[#D8BD7B]/60 text-[#123F35] dark:text-slate-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>{isAr ? 'تم النسخ!' : 'Copied!'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[#D8BD7B]" />
                      <span>{isAr ? 'نسخ الحافظة' : 'Copy'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
