import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  Users,
  BookOpen,
  Sparkles,
  Trophy,
  Calendar,
  Edit2,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  UserCheck,
  Download,
  Flame,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  GroupKhatmah,
  GroupKhatmahJuz,
  GroupKhatmahJuzStatus,
} from '../types';
import {
  JUZ_DETAILS,
  DUA_KHATM_AL_QURAN_PARAGRAPHS,
  FULL_DUA_KHATM_TEXT,
  loadAllKhatmahs,
  saveAllKhatmahs,
  getActiveKhatmah,
  saveActiveKhatmah,
  createDefaultKhatmah,
  updateJuzReservation,
  markJuzCompleted,
  resetJuzStatus,
  computeKhatmahStats,
  generateKhatmahShareText,
  openWhatsAppShare,
  encodeKhatmahForSharing,
  decodeKhatmahFromSharePayload,
} from '../lib/groupKhatmahService';
import { triggerSuccessHaptic, triggerSelectionHaptic } from '../lib/haptics';
import { generatePureSvgQrCode, generateWhatsAppKhatmahInvite } from '../lib/khatmahShare';
import { StoryCardExporter, StoryPayload } from './StoryCardExporter';
import { QrCode, Camera } from 'lucide-react';

interface GroupKhatmahModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenQuranPage?: (page: number) => void;
}

type FilterStatus = 'all' | 'available' | 'reserved' | 'completed';

export const GroupKhatmahModal: React.FC<GroupKhatmahModalProps> = ({
  isOpen,
  onClose,
  onOpenQuranPage,
}) => {
  const { profile, lang, navigateTo } = useApp();
  const [khatmah, setKhatmah] = useState<GroupKhatmah>(() => getActiveKhatmah());
  const [allKhatmahs, setAllKhatmahs] = useState<GroupKhatmah[]>(() => loadAllKhatmahs());
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedDua, setCopiedDua] = useState(false);

  // Sub-modals & Dialogs
  const [selectedJuz, setSelectedJuz] = useState<GroupKhatmahJuz | null>(null);
  const [reservationName, setReservationName] = useState('');
  const [showDuaModal, setShowDuaModal] = useState(false);
  const [showEditKhatmahModal, setShowEditKhatmahModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editTargetDate, setEditTargetDate] = useState('');
  const [isExportingCertificate, setIsExportingCertificate] = useState(false);
  const [showCelebrationBanner, setShowCelebrationBanner] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [storyPayload, setStoryPayload] = useState<StoryPayload | null>(null);

  // Load and refresh state when modal opens
  useEffect(() => {
    if (isOpen) {
      const active = getActiveKhatmah();
      setKhatmah(active);
      setAllKhatmahs(loadAllKhatmahs());

      // Check if URL contains shared khatmah payload or deep link parameters
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const sharedPayload = urlParams.get('khatmah');
        if (sharedPayload) {
          const imported = decodeKhatmahFromSharePayload(sharedPayload);
          if (imported) {
            setKhatmah(imported);
            saveActiveKhatmah(imported);
            setAllKhatmahs(loadAllKhatmahs());
          }
        }

        // Deep linking for target Juz reservation
        const reserveJuzParam = urlParams.get('reserveJuz');
        if (reserveJuzParam) {
          const juzNum = parseInt(reserveJuzParam, 10);
          if (juzNum >= 1 && juzNum <= 30) {
            const targetPart = active.parts.find((p) => p.juzNumber === juzNum);
            if (targetPart) {
              setSelectedJuz(targetPart);
              setReservationName(profile?.name || '');
            }
          }
        }
      }
    }
  }, [isOpen, profile?.name]);

  const stats = useMemo(() => computeKhatmahStats(khatmah), [khatmah]);

  // Trigger celebration banner when 100% completed
  useEffect(() => {
    if (stats.isAllCompleted) {
      setShowCelebrationBanner(true);
      triggerSuccessHaptic();
    }
  }, [stats.isAllCompleted]);

  // Filtered parts
  const filteredParts = useMemo(() => {
    return khatmah.parts.filter((part) => {
      if (filter === 'available' && part.status !== 'available') return false;
      if (filter === 'reserved' && part.status !== 'reserved') return false;
      if (filter === 'completed' && part.status !== 'completed') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const meta = JUZ_DETAILS[part.juzNumber - 1];
        const matchNumber = part.juzNumber.toString().includes(q);
        const matchName = meta?.nameAr.toLowerCase().includes(q);
        const matchPopular = meta?.popularNameAr.toLowerCase().includes(q);
        const matchReader = part.reservedBy.toLowerCase().includes(q);
        const matchSurah = meta?.surahRangeAr.toLowerCase().includes(q);
        return matchNumber || matchName || matchPopular || matchReader || matchSurah;
      }
      return true;
    });
  }, [khatmah.parts, filter, searchQuery]);

  if (!isOpen) return null;

  // Actions
  const handleOpenJuzAction = (part: GroupKhatmahJuz) => {
    triggerSelectionHaptic();
    setSelectedJuz(part);
    setReservationName(part.reservedBy || profile?.name || '');
  };

  const handleConfirmReservation = () => {
    if (!selectedJuz) return;
    const name = reservationName.trim() || profile?.name || 'فاعل خير';
    const updated = updateJuzReservation(khatmah, selectedJuz.juzNumber, name);
    setKhatmah(updated);
    setSelectedJuz(null);
    triggerSuccessHaptic();
  };

  const handleMarkCompleted = (juzNumber: number) => {
    const updated = markJuzCompleted(khatmah, juzNumber);
    setKhatmah(updated);
    setSelectedJuz(null);
    triggerSuccessHaptic();
  };

  const handleResetJuz = (juzNumber: number) => {
    const updated = resetJuzStatus(khatmah, juzNumber);
    setKhatmah(updated);
    setSelectedJuz(null);
    triggerSelectionHaptic();
  };

  const handleShareWhatsApp = () => {
    triggerSelectionHaptic();
    const text = generateKhatmahShareText(khatmah);
    openWhatsAppShare(text);
  };

  const handleCopyShareLink = async () => {
    try {
      triggerSelectionHaptic();
      const text = generateKhatmahShareText(khatmah);
      await navigator.clipboard.writeText(text);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
      triggerSuccessHaptic();
    } catch {
      // fallback
    }
  };

  const handleCopyDua = async () => {
    try {
      triggerSelectionHaptic();
      await navigator.clipboard.writeText(FULL_DUA_KHATM_TEXT);
      setCopiedDua(true);
      setTimeout(() => setCopiedDua(false), 2500);
      triggerSuccessHaptic();
    } catch {
      // fallback
    }
  };

  const handleStartNewKhatmah = () => {
    const newKhatmah = createDefaultKhatmah(
      `ختمة قرآن جديدة #${allKhatmahs.length + 1}`
    );
    saveActiveKhatmah(newKhatmah);
    setKhatmah(newKhatmah);
    setAllKhatmahs(loadAllKhatmahs());
    triggerSuccessHaptic();
  };

  const handleSaveKhatmahMeta = () => {
    if (!editTitle.trim()) return;
    const updated: GroupKhatmah = {
      ...khatmah,
      title: editTitle.trim(),
      targetDate: editTargetDate,
      updatedAt: Date.now(),
    };
    saveActiveKhatmah(updated);
    setKhatmah(updated);
    setShowEditKhatmahModal(false);
    triggerSuccessHaptic();
  };

  const handleJumpToQuran = (juzNumber: number) => {
    const meta = JUZ_DETAILS[juzNumber - 1];
    if (meta) {
      if (onOpenQuranPage) {
        onOpenQuranPage(meta.startPage);
      } else {
        navigateTo('quran');
      }
      onClose();
    }
  };

  // Canvas Image Exporter for Dua Khatm / Certificate
  const handleExportCertificatePng = async () => {
    setIsExportingCertificate(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Background Gradient
      const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
      grad.addColorStop(0, '#0F3129');
      grad.addColorStop(0.5, '#123F35');
      grad.addColorStop(1, '#081C17');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 1350);

      // 2. Ornate Border
      ctx.strokeStyle = '#D8BD7B';
      ctx.lineWidth = 6;
      ctx.strokeRect(40, 40, 1000, 1270);
      ctx.lineWidth = 2;
      ctx.strokeRect(52, 52, 976, 1246);

      // Corner Accents
      const drawCorner = (x: number, y: number) => {
        ctx.fillStyle = '#D8BD7B';
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCorner(52, 52);
      drawCorner(1028, 52);
      drawCorner(52, 1298);
      drawCorner(1028, 1298);

      // 3. Header
      ctx.textAlign = 'center';
      ctx.fillStyle = '#D8BD7B';
      ctx.font = 'bold 36px "Tajawal", "Amiri", serif';
      ctx.fillText('﷽', 540, 110);

      ctx.fillStyle = '#FAF4EB';
      ctx.font = 'bold 50px "Tajawal", sans-serif';
      ctx.fillText('بِشَارَةُ خَتْمِ القُرْآنِ الكَرِيمِ', 540, 185);

      ctx.fillStyle = '#EADBCC';
      ctx.font = 'bold 32px "Tajawal", sans-serif';
      ctx.fillText(`« ${khatmah.title} »`, 540, 240);

      // Golden Divider Line
      ctx.strokeStyle = 'rgba(216, 189, 123, 0.4)';
      ctx.beginPath();
      ctx.moveTo(250, 275);
      ctx.lineTo(830, 275);
      ctx.stroke();

      // Stats Banner
      ctx.fillStyle = '#0B251F';
      ctx.fillRect(160, 305, 760, 90);
      ctx.strokeStyle = '#D8BD7B';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(160, 305, 760, 90);

      ctx.fillStyle = '#D8BD7B';
      ctx.font = 'bold 26px "Tajawal", sans-serif';
      ctx.fillText('تمت قراءة الـ 30 جزءاً كاملاً بتوفيق الله وفضله', 540, 360);

      // Dua Excerpt
      ctx.fillStyle = '#FAF4EB';
      ctx.font = '28px "Amiri", "Tajawal", serif';
      const sampleDua = [
        'اللَّهُمَّ ارْحَمْنَا بالقُرْآنِ، وَاجْعَلْهُ لَنَا إِمَاماً وَنُوراً وَهُدًى وَرَحْمَةً',
        'اللَّهُمَّ ذَكِّرْنَا مِنْهُ مَا نَسِينَا، وَعَلِّمْنَا مِنْهُ مَا جَهِلْنَا',
        'وَارْزُقْنَا تِلاَوَتَهُ آنَاءَ اللَّيْلِ وَأَطْرَافَ النَّهَارِ',
        'وَاجْعَلْهُ لَنَا حُجَّةً يَا رَبَّ العَالَمِينَ',
        'اللَّهُمَّ اجْعَلْ خَيْرَ أَعْمَارِنَا أَوَاخِرَهَا، وَخَيْرَ أَعْمَالِنَا خَوَاتِمَهَا',
        'وَتَقَبَّلْ مِنْ كُلِّ مَنْ شَارَكَ وَقَرَأَ وَاسْتَمَعَ',
      ];

      let yPos = 470;
      sampleDua.forEach((line) => {
        ctx.fillText(line, 540, yPos);
        yPos += 58;
      });

      // Participant readers count & names
      const readers = Array.from(
        new Set(khatmah.parts.map((p) => p.reservedBy).filter(Boolean))
      );
      if (readers.length > 0) {
        ctx.fillStyle = '#D8BD7B';
        ctx.font = 'bold 24px "Tajawal", sans-serif';
        ctx.fillText(`بمشاركة القراء الكرام (${readers.length} قارئ)`, 540, 890);

        ctx.fillStyle = '#A7D4C8';
        ctx.font = '22px "Tajawal", sans-serif';
        const displayReaders =
          readers.length > 8 ? `${readers.slice(0, 8).join(' · ')} وغيرهم` : readers.join(' · ');
        ctx.fillText(displayReaders, 540, 935);
      }

      // App Footer Branding
      ctx.fillStyle = '#A7D4C8';
      ctx.font = 'bold 24px "Tajawal", sans-serif';
      ctx.fillText('تطبيق ثَبَات 🌿 رفيقك اليومي للقرآن والاستقامة', 540, 1200);

      const dateStr = new Date().toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      ctx.fillStyle = '#D8BD7B';
      ctx.font = '20px "Tajawal", sans-serif';
      ctx.fillText(dateStr, 540, 1240);

      // Export as PNG Download
      const dataUrl = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = dataUrl;
      downloadLink.download = `khatmah_${Date.now()}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      triggerSuccessHaptic();
    } catch (e) {
      console.error('Failed to export certificate:', e);
    } finally {
      setIsExportingCertificate(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-khatmah-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-md animate-fade-in font-tajawal text-slate-800 dark:text-slate-100"
      dir="rtl"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white dark:bg-[#0B1528] border border-[#D8BD7B]/30 shadow-2xl overflow-hidden">
        {/* ===================================================================
            MODAL HEADER
            =================================================================== */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-[#123F35] via-[#164e41] to-[#123F35] text-[#FAF4EB] shrink-0 border-b border-[#D8BD7B]/30">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[#D8BD7B]/20 border border-[#D8BD7B]/40 flex items-center justify-center shrink-0 text-[#D8BD7B] shadow-inner">
                <Users className="w-6 h-6 animate-pulse" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2
                    id="group-khatmah-title"
                    className="text-lg sm:text-xl font-bold truncate tracking-wide"
                  >
                    {khatmah.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditTitle(khatmah.title);
                      setEditTargetDate(khatmah.targetDate || '');
                      setShowEditKhatmahModal(true);
                    }}
                    className="p-1 rounded-lg hover:bg-white/10 text-[#D8BD7B] transition-colors cursor-pointer"
                    title="تعديل اسم الختمة وتاريخها"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#A7D4C8] truncate">
                  ختمة جماعية مشتركة · {khatmah.parts.length} جزءاً متفرقاً بين القراء
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleStartNewKhatmah}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#FAF4EB] text-xs font-bold transition-all cursor-pointer border border-white/10 active:scale-95"
                title="إنشاء ختمة جديدة"
              >
                <Plus className="w-3.5 h-3.5 text-[#D8BD7B]" />
                <span>ختمة جديدة</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#FAF4EB] transition-colors cursor-pointer active:scale-95"
                aria-label="إغلاق النافذة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* ===================================================================
              OVERALL PROGRESS BAR & STATS
              =================================================================== */}
          <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[#EADBCC]">
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#D8BD7B]" />
                <span>تم قراءة {stats.completed} من 30 جزءاً</span>
              </span>
              <span className="font-mono text-sm text-[#D8BD7B]">{stats.percent}%</span>
            </div>

            {/* Progress Track */}
            <div className="w-full h-3.5 bg-black/30 rounded-full overflow-hidden p-0.5 border border-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-[#D8BD7B] transition-all duration-700 ease-out shadow-sm"
                style={{ width: `${Math.max(stats.percent, 3)}%` }}
              />
            </div>

            {/* 3 Quick Stat Badges */}
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="bg-black/20 rounded-xl p-2 border border-white/10">
                <div className="text-[11px] text-[#A7D4C8] mb-0.5">🟢 متاح للحجز</div>
                <div className="text-base font-bold text-white font-mono">{stats.available}</div>
              </div>
              <div className="bg-black/20 rounded-xl p-2 border border-white/10">
                <div className="text-[11px] text-amber-300 mb-0.5">🟡 قيد القراءة</div>
                <div className="text-base font-bold text-amber-200 font-mono">{stats.reserved}</div>
              </div>
              <div className="bg-black/20 rounded-xl p-2 border border-white/10">
                <div className="text-[11px] text-emerald-300 mb-0.5">✓ تمت القراءة</div>
                <div className="text-base font-bold text-emerald-200 font-mono">{stats.completed}</div>
              </div>
            </div>
          </div>
        </div>

        {/* ===================================================================
            ACTION BAR (WhatsApp Sharing, Copy Link, Dua Khatm)
            =================================================================== */}
        <div className="p-3 sm:p-4 bg-[#FAF4EB]/60 dark:bg-[#070e1c] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>دعوة ومشاركة الختمة (واتساب)</span>
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#15223E] hover:bg-slate-50 dark:hover:bg-[#1C2C50] text-slate-700 dark:text-slate-200 text-xs font-bold transition-all border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">تم النسخ بنجاح</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#D8BD7B]" />
                  <span>نسخ الرابط والتقرير</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#15223E] hover:bg-slate-50 dark:hover:bg-[#1C2C50] text-slate-700 dark:text-slate-200 text-xs font-bold transition-all border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="عرض رمز QR للمسجد ومجالس التلاوة"
            >
              <QrCode className="w-4 h-4 text-[#123F35] dark:text-emerald-400" />
              <span>رمز QR للمجلس</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStoryPayload({
                  type: 'khatmah',
                  titleAr: khatmah.title,
                  titleEn: 'Holy Quran Khatmah Circle',
                  textAr: `«خَتْمَةُ قُرْآنٍ مُبَارَكَة» • أتممنا بحمد الله ${stats.completed} من ٣٠ جزءاً في ${khatmah.title}`,
                  textEn: `Khatmah Circle "${khatmah.title}" • ${stats.completed}/30 Juz completed together on Thabat.`,
                  referenceAr: 'سورة البقرة: ١٨٥',
                  referenceEn: 'Al-Baqarah: 185',
                  stats: {
                    completedHabits: stats.completed,
                    totalHabits: 30,
                    khatmahTitle: khatmah.title,
                    participantsCount: stats.reserved + stats.completed,
                  },
                });
                setShowStoryModal(true);
              }}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#15223E] hover:bg-slate-50 dark:hover:bg-[#1C2C50] text-slate-700 dark:text-slate-200 text-xs font-bold transition-all border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="إنشاء بطاقة ستوري لمشاركتها"
            >
              <Camera className="w-4 h-4 text-[#D8BD7B]" />
              <span>بطاقة ستوري (9:16)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowDuaModal(true)}
            className="px-3.5 py-2 rounded-xl bg-[#123F35] dark:bg-emerald-700 hover:bg-[#164e41] text-[#FAF4EB] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
          >
            <Sparkles className="w-4 h-4 text-[#D8BD7B]" />
            <span>دعاء ختم القرآن</span>
          </button>
        </div>

        {/* ===================================================================
            CELEBRATION BANNER (If 100% Completed)
            =================================================================== */}
        {stats.isAllCompleted && showCelebrationBanner && (
          <div className="p-4 bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-amber-500/20 border-b border-amber-400/40 flex items-center justify-between gap-3 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400/30 text-amber-500 flex items-center justify-center shrink-0">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-amber-800 dark:text-amber-300">
                  🎉 مبارك! تم بحمد الله وتوفيقه إتمام الختمة كاملة (100%)
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  تقبل الله من جميع القراء، يمكنكم الآن قراءة دعاء الختم وتحميل شهادة الإتمام.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowDuaModal(true)}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-all shrink-0 cursor-pointer shadow-sm active:scale-95"
            >
              قراءة دعاء الختم
            </button>
          </div>
        )}

        {/* ===================================================================
            FILTER TABS & SEARCH
            =================================================================== */}
        <div className="p-3 sm:px-6 sm:py-3 bg-slate-50 dark:bg-[#0e1a2f] border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filter === 'all'
                  ? 'bg-[#123F35] text-white shadow-xs'
                  : 'bg-white dark:bg-[#15223E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E2E50]'
              }`}
            >
              الكل (30)
            </button>
            <button
              type="button"
              onClick={() => setFilter('available')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filter === 'available'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white dark:bg-[#15223E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E2E50]'
              }`}
            >
              المتاح ({stats.available})
            </button>
            <button
              type="button"
              onClick={() => setFilter('reserved')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filter === 'reserved'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-white dark:bg-[#15223E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E2E50]'
              }`}
            >
              قيد القراءة ({stats.reserved})
            </button>
            <button
              type="button"
              onClick={() => setFilter('completed')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                filter === 'completed'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white dark:bg-[#15223E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E2E50]'
              }`}
            >
              المكتمل ({stats.completed})
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث برقم الجزء، السورة، أو القارئ..."
              className="w-full pr-9 pl-3 py-1.5 rounded-xl text-xs bg-white dark:bg-[#15223E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-[#D8BD7B]"
            />
          </div>
        </div>

        {/* ===================================================================
            30-JUZ INTERACTIVE GRID
            =================================================================== */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {filteredParts.map((part) => {
              const meta = JUZ_DETAILS[part.juzNumber - 1];
              const isAvailable = part.status === 'available';
              const isReserved = part.status === 'reserved';
              const isCompleted = part.status === 'completed';

              return (
                <div
                  key={part.juzNumber}
                  onClick={() => handleOpenJuzAction(part)}
                  className={`relative p-3.5 rounded-2xl border transition-all cursor-pointer group active:scale-[0.98] flex flex-col justify-between min-h-[110px] ${
                    isCompleted
                      ? 'bg-blue-50/60 dark:bg-blue-950/20 border-blue-300/60 dark:border-blue-800/40 hover:border-blue-500'
                      : isReserved
                      ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300/70 dark:border-amber-700/50 hover:border-amber-500'
                      : 'bg-white dark:bg-[#15223E]/50 border-emerald-300/40 dark:border-emerald-800/30 hover:border-emerald-500'
                  }`}
                >
                  {/* Card Top: Number, Name, Page */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold font-mono shrink-0 shadow-xs ${
                          isCompleted
                            ? 'bg-blue-600 text-white'
                            : isReserved
                            ? 'bg-amber-500 text-white'
                            : 'bg-[#123F35] text-[#D8BD7B]'
                        }`}
                      >
                        {part.juzNumber}
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                          {meta?.nameAr || `الجزء ${part.juzNumber}`}
                        </h4>
                        <span className="text-[11px] text-[#5A6D65] dark:text-slate-400">
                          ({meta?.popularNameAr})
                        </span>
                      </div>
                    </div>

                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                      ص {meta?.startPage}
                    </span>
                  </div>

                  {/* Card Middle: Surah Range */}
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 truncate">
                    {meta?.surahRangeAr}
                  </p>

                  {/* Card Bottom: Status Pill */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between gap-2">
                    {isAvailable && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span>متاح للحجز (انقر للحجز)</span>
                      </span>
                    )}

                    {isReserved && (
                      <div className="flex items-center justify-between w-full">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 truncate max-w-[170px]">
                          <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="truncate">قيد القراءة: {part.reservedBy}</span>
                        </span>
                        <span className="text-[10px] font-bold text-amber-600 underline shrink-0">
                          تحديث
                        </span>
                      </div>
                    )}

                    {isCompleted && (
                      <div className="flex items-center justify-between w-full">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 dark:text-blue-300 truncate max-w-[170px]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          <span className="truncate">تمت القراءة: {part.reservedBy}</span>
                        </span>
                        <span className="text-[10px] font-bold text-blue-500 shrink-0">
                          ✓ مكتمل
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredParts.length === 0 && (
            <div className="text-center py-12 text-slate-400 dark:text-slate-500 space-y-2">
              <BookOpen className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-bold">لا توجد أجزاء مطابقة للبحث أو الفلتر المحدد.</p>
            </div>
          )}
        </div>

        {/* ===================================================================
            MODAL FOOTER (Switch Khatmah, Total Stats)
            =================================================================== */}
        <div className="p-3 sm:p-4 bg-slate-50 dark:bg-[#070e1c] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>الختمة الحالية: <strong>{khatmah.title}</strong></span>
            {khatmah.targetDate && (
              <span className="hidden sm:inline font-mono">
                (الموعد: {khatmah.targetDate})
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold transition-all cursor-pointer active:scale-95"
          >
            إغلاق
          </button>
        </div>
      </div>

      {/* =====================================================================
          SUB-MODAL: JUZ ACTION / RESERVATION SHEET
          ===================================================================== */}
      {selectedJuz && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-tajawal"
        >
          <div className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#101d36] border border-[#D8BD7B]/40 shadow-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#123F35] text-[#D8BD7B] flex items-center justify-center text-sm font-bold font-mono">
                  {selectedJuz.juzNumber}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {JUZ_DETAILS[selectedJuz.juzNumber - 1]?.nameAr}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {JUZ_DETAILS[selectedJuz.juzNumber - 1]?.surahRangeAr}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJuz(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* If Juz is AVAILABLE */}
            {selectedJuz.status === 'available' && (
              <div className="space-y-4 pt-2">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  هذا الجزء متاح حالياً للحجز. أدخل اسمك لتأكيد حجز الجزء والبدء في قراءته:
                </p>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    اسم القارئ / الحاجز:
                  </label>
                  <input
                    type="text"
                    value={reservationName}
                    onChange={(e) => setReservationName(e.target.value)}
                    placeholder="مثال: أحمد، أم محمد، فاعل خير..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#15223E] border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-[#D8BD7B]"
                    autoFocus
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleConfirmReservation}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-xs cursor-pointer active:scale-95"
                  >
                    تأكيد حجز الجزء
                  </button>
                  <button
                    type="button"
                    onClick={() => handleJumpToQuran(selectedJuz.juzNumber)}
                    className="px-3.5 py-2.5 rounded-xl bg-[#123F35] text-[#FAF4EB] font-bold text-xs flex items-center gap-1 cursor-pointer hover:bg-[#164e41]"
                    title="قراءة في المصحف"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>المصحف</span>
                  </button>
                </div>
              </div>
            )}

            {/* If Juz is RESERVED */}
            {selectedJuz.status === 'reserved' && (
              <div className="space-y-4 pt-2">
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/40 text-amber-800 dark:text-amber-200 text-xs">
                  محجوز حالياً بواسطة: <strong>{selectedJuz.reservedBy || 'أحد القراء'}</strong>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300">
                  هل أتممت قراءة هذا الجزء بحمد الله، أم تود تعديل الحالة؟
                </p>

                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleMarkCompleted(selectedJuz.juzNumber)}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تأكيد إتمام القراءة (تمت القراءة ✓)</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleJumpToQuran(selectedJuz.juzNumber)}
                      className="flex-1 py-2 rounded-xl bg-[#123F35] text-[#FAF4EB] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#164e41]"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>فتح الجزء في المصحف</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResetJuz(selectedJuz.juzNumber)}
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 hover:text-rose-600 text-slate-600 dark:text-slate-300 font-bold text-xs transition-colors cursor-pointer"
                    >
                      إلغاء الحجز
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* If Juz is COMPLETED */}
            {selectedJuz.status === 'completed' && (
              <div className="space-y-4 pt-2">
                <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-300/40 text-blue-800 dark:text-blue-200 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-blue-500 shrink-0" />
                  <div>
                    تمت قراءة هذا الجزء بواسطة: <strong>{selectedJuz.reservedBy || 'قارئ مبارك'}</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleJumpToQuran(selectedJuz.juzNumber)}
                    className="flex-1 py-2.5 rounded-xl bg-[#123F35] text-[#FAF4EB] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#164e41]"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>مراجعة الجزء في المصحف</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleResetJuz(selectedJuz.juzNumber)}
                    className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    إعادة تعيين (متاح)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-MODAL: DUA KHATM AL-QURAN & CERTIFICATE EXPORT
          ===================================================================== */}
      {showDuaModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in font-tajawal text-slate-800 dark:text-slate-100"
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-[#0B1528] border border-[#D8BD7B]/40 shadow-2xl overflow-hidden">
            {/* Dua Header */}
            <div className="p-4 sm:p-5 bg-gradient-to-r from-[#123F35] to-[#164e41] text-[#FAF4EB] flex items-center justify-between border-b border-[#D8BD7B]/30">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#D8BD7B]/20 text-[#D8BD7B] flex items-center justify-center">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold">
                    دعاء ختم القرآن الكريم
                  </h3>
                  <p className="text-xs text-[#A7D4C8]">
                    المأثور والمستحب عقب إتمام قراءة كتاب الله عز وجل
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDuaModal(false)}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Dua Actions */}
            <div className="p-3 bg-slate-50 dark:bg-[#070e1c] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyDua}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#15223E] border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer active:scale-95"
                >
                  {copiedDua ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400">تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#D8BD7B]" />
                      <span>نسخ نص الدعاء</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openWhatsAppShare(`﷽\n\n📖 *دعاء ختم القرآن الكريم*\n\n${FULL_DUA_KHATM_TEXT}\n\n🌿 تطبيق ثبات`)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>مشاركة بالواتساب</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleExportCertificatePng}
                disabled={isExportingCertificate}
                className="px-3.5 py-1.5 rounded-xl bg-[#123F35] hover:bg-[#164e41] text-[#FAF4EB] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-[#D8BD7B]/30 shadow-xs active:scale-95"
              >
                <Download className="w-3.5 h-3.5 text-[#D8BD7B]" />
                <span>{isExportingCertificate ? 'جارِ التحميل...' : 'حفظ كبطاقة صورة (PNG)'}</span>
              </button>
            </div>

            {/* Dua Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 font-amiri leading-loose text-slate-800 dark:text-slate-100 text-base sm:text-lg">
              <div className="text-center font-bold text-xl sm:text-2xl text-[#123F35] dark:text-[#D8BD7B] pb-2 border-b border-slate-100 dark:border-slate-800">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </div>

              <div className="space-y-4 text-justify">
                {DUA_KHATM_AL_QURAN_PARAGRAPHS.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="p-3 rounded-2xl bg-[#FAF4EB]/60 dark:bg-[#15223E]/40 border border-[#D8BD7B]/20"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              <div className="pt-4 text-center text-xs font-tajawal text-slate-500 dark:text-slate-400">
                وَصَلَّى اللَّهُ وَسَلَّمَ عَلَى نَبِيِّنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ
              </div>
            </div>

            {/* Dua Footer */}
            <div className="p-3 bg-slate-50 dark:bg-[#070e1c] border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setShowDuaModal(false)}
                className="px-4 py-1.5 rounded-xl bg-[#123F35] text-[#FAF4EB] text-xs font-bold hover:bg-[#164e41] transition-all cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-MODAL: EDIT KHATMAH TITLE / TARGET DATE
          ===================================================================== */}
      {showEditKhatmahModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in font-tajawal"
        >
          <div className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-[#101d36] border border-[#D8BD7B]/40 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                تعديل بيانات الختمة
              </h3>
              <button
                type="button"
                onClick={() => setShowEditKhatmahModal(false)}
                className="w-7 h-7 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-200">
                  اسم أو عنوان الختمة:
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="مثال: ختمة رمضان المبارك، ختمة الأهل..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#15223E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-[#D8BD7B]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-200">
                  الموعد المستهدف لإتمام الختمة (اختياري):
                </label>
                <input
                  type="date"
                  value={editTargetDate}
                  onChange={(e) => setEditTargetDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#15223E] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-[#D8BD7B]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleSaveKhatmahMeta}
                className="flex-1 py-2 rounded-xl bg-[#123F35] text-[#FAF4EB] text-xs font-bold hover:bg-[#164e41] transition-all cursor-pointer"
              >
                حفظ التعديلات
              </button>
              <button
                type="button"
                onClick={() => setShowEditKhatmahModal(false)}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MASJID / CIRCLE QR CODE MODAL (PURE SVG)
          ===================================================================== */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
          dir="rtl"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FAF6EE] dark:bg-[#0B1528] border border-[#D8BD7B]/40 dark:border-[#1E2D4A] rounded-3xl max-w-sm w-full p-5 text-center shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-[#123F35] dark:text-emerald-400" />
                <h3 className="font-bold text-[#123F35] dark:text-[#F1F5F9] text-base font-tajawal">
                  رمز QR لدعوة الختمة
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8] mb-4 leading-relaxed font-tajawal">
              امسح الرمز بكاميرا الجوال للانضمام المباشر لختمة: <br />
              <strong className="text-[#123F35] dark:text-emerald-300">"{khatmah.title}"</strong>
            </p>

            {/* Render pure SVG QR Code */}
            <div
              className="flex justify-center my-3"
              dangerouslySetInnerHTML={{
                __html: generatePureSvgQrCode(
                  typeof window !== 'undefined'
                    ? `${window.location.origin}/?modal=khatmah&khatmahId=${encodeURIComponent(khatmah.id)}`
                    : `https://thabat.app/?modal=khatmah&khatmahId=${encodeURIComponent(khatmah.id)}`,
                  220
                ),
              }}
            />

            <p className="text-[11px] text-[#8A6F33] dark:text-amber-400 mt-2 font-medium">
              مثالي للطباعة أو العرض على شاشات المسجد وحلقات التحفيظ
            </p>

            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="w-full mt-4 py-2.5 rounded-xl bg-[#123F35] text-white text-xs font-bold hover:bg-[#195447] cursor-pointer transition-colors"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          STORY CARD EXPORTER (9:16 Story Mode)
          ===================================================================== */}
      {showStoryModal && storyPayload && (
        <StoryCardExporter
          isOpen={showStoryModal}
          onClose={() => setShowStoryModal(false)}
          initialPayload={storyPayload}
        />
      )}
    </div>
  );
};
