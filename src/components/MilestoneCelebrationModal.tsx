import React, { useState } from 'react';
import {
  X,
  Trophy,
  Shield,
  Flame,
  Sparkles,
  Share2,
  Check,
  Lock,
  ChevronRight,
  ChevronLeft,
  HeartHandshake,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  MILESTONES_LIST,
  MilestoneBadge,
  calculateMilestonesStatus,
  getStreakShields,
  useStreakShield,
  awardStreakShield,
} from '../lib/streakMilestones';
import { StoryCardExporter, StoryPayload } from './StoryCardExporter';

interface MilestoneCelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MilestoneCelebrationModal: React.FC<MilestoneCelebrationModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { lang, isRTL, streaks, showNotification } = useApp();
  const [shieldData, setShieldData] = useState(() => getStreakShields());
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [activeStoryPayload, setActiveStoryPayload] = useState<StoryPayload | null>(null);

  if (!isOpen) return null;

  const isAr = lang === 'ar';
  const status = calculateMilestonesStatus(streaks.currentStreak);

  const handleUseShield = () => {
    const success = useStreakShield(isAr ? 'حماية يدوية للاستمرار' : 'Manual streak protection');
    if (success) {
      setShieldData(getStreakShields());
      showNotification(
        isAr ? 'تم تفعيل درع الاستمرار بنجاح! ثباتك محفوظ بإذن الله.' : 'Streak Shield activated! Your streak is protected.',
        'success'
      );
    }
  };

  const handleShareBadge = (badge: MilestoneBadge) => {
    setActiveStoryPayload({
      type: 'streak',
      titleAr: badge.titleAr,
      titleEn: badge.titleEn,
      textAr: `«وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا وَإِنَّ اللَّهَ لَمَعَ الْمُحْسِنِينَ» • حققت وسام ${badge.titleAr}`,
      textEn: `Achieved the "${badge.titleEn}" milestone with ${streaks.currentStreak} days of Istiqama on Thabat.`,
      referenceAr: 'العنكبوت: ٦٩',
      referenceEn: 'Al-Ankabut: 69',
      stats: {
        streakDays: streaks.currentStreak,
      },
    });
    setShowStoryModal(true);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
        dir={isRTL ? 'rtl' : 'ltr'}
        role="dialog"
        aria-modal="true"
      >
        <div className="bg-[#FAF6EE] dark:bg-[#0B1528] border border-[#D8BD7B]/40 dark:border-[#1E2D4A] rounded-3xl max-w-xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="px-5 py-4 border-b border-[#E8DECF] dark:border-[#1E2D4A] flex items-center justify-between bg-[#F4EBDD]/60 dark:bg-[#111C33]/60">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-500 flex items-center justify-center shadow-xs">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal">
                  {isAr ? 'أوسمة الاستقامة ودروع الثبات' : 'Istiqama Milestones & Shields'}
                </h2>
                <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal">
                  {isAr ? 'احتفِ بكل خطوة في مسيرتك الإيمانية' : 'Celebrate every step of your spiritual journey'}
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

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
            {/* Current Streak & Streak Shield Status Hero */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#123F35] to-[#0A2620] text-white p-5 border border-[#D8BD7B]/40 shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#D8BD7B] font-bold">
                    {isAr ? 'سلسلة الاستقامة الحالية' : 'Current Streak'}
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <Flame className="w-7 h-7 text-amber-400 fill-amber-400" />
                    <span className="text-3xl font-extrabold font-mono text-white">
                      {streaks.currentStreak}
                    </span>
                    <span className="text-sm font-semibold text-emerald-200">
                      {isAr ? 'يوماً متواصلاً' : 'Days'}
                    </span>
                  </div>
                </div>

                {/* Streak Shield Status */}
                <div className="text-right bg-white/10 backdrop-blur-xs p-3 rounded-2xl border border-white/10">
                  <div className="flex items-center gap-1.5 text-xs text-amber-300 font-bold mb-1">
                    <Shield className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{isAr ? 'درع الاستمرار' : 'Streak Shield'}</span>
                  </div>
                  <p className="text-sm font-mono font-bold text-white">
                    <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>{shieldData.available} / 2</span> {isAr ? 'متاح' : 'Available'}
                  </p>
                </div>
              </div>

              {/* Shield Explanation & Activation */}
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-emerald-100">
                <span className="text-[11px] leading-relaxed max-w-[70%]">
                  {isAr
                    ? 'يحمي درع الاستمرار سلسلتك تلقائياً عند فوات يوم بعذر طارئ.'
                    : 'The Streak Shield preserves your streak if an unforeseen day is missed.'}
                </span>
                {shieldData.available > 0 && (
                  <button
                    type="button"
                    onClick={handleUseShield}
                    className="py-1.5 px-3 rounded-xl bg-amber-400 text-stone-900 font-bold text-xs hover:bg-amber-300 transition-colors cursor-pointer shadow-xs"
                  >
                    {isAr ? 'تفعيل الدرع' : 'Use Shield'}
                  </button>
                )}
              </div>
            </div>

            {/* Next Milestone Goal Card */}
            {status.next && (
              <div className="p-4 rounded-2xl bg-[#F4EBDD] dark:bg-[#132038] border border-[#D8BD7B]/50 dark:border-[#1E2D4A] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{status.next.icon}</span>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#8A6F33] dark:text-amber-400">
                      {isAr ? 'الوسام القادم' : 'Next Milestone'}
                    </span>
                    <h4 className="text-sm font-bold text-[#123F35] dark:text-slate-100 font-tajawal">
                      {isAr ? status.next.titleAr : status.next.titleEn} ({status.next.days} {isAr ? 'يوم' : 'days'})
                    </h4>
                    <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8]">
                      {isAr ? status.next.descAr : status.next.descEn}
                    </p>
                  </div>
                </div>
                <div className="text-center px-3 py-1.5 rounded-xl bg-white dark:bg-[#1A2A48] border border-[#D8BD7B]/30">
                  <span className="text-xs font-mono font-bold text-[#123F35] dark:text-amber-400 block">
                    {status.daysRemaining}
                  </span>
                  <span className="text-[10px] text-[#7A8C84] dark:text-slate-400">
                    {isAr ? 'أيام متبقية' : 'days left'}
                  </span>
                </div>
              </div>
            )}

            {/* All Milestones List */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#7A8C84] dark:text-slate-400 mb-2 font-tajawal">
                {isAr ? 'سجل الأوسمة والإنجازات' : 'All Milestones'}
              </h3>

              <div className="grid grid-cols-1 gap-2.5">
                {MILESTONES_LIST.map((milestone) => {
                  const isUnlocked = streaks.currentStreak >= milestone.days;

                  return (
                    <div
                      key={milestone.id}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        isUnlocked
                          ? 'bg-white dark:bg-[#15223E] border-amber-400/50 shadow-xs'
                          : 'bg-[#F4EBDD]/40 dark:bg-[#10192C]/40 border-dashed border-[#E8DECF] dark:border-slate-800 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shadow-xs ${
                            isUnlocked
                              ? 'bg-amber-500/15 border border-amber-400/40'
                              : 'bg-stone-200 dark:bg-slate-800'
                          }`}
                        >
                          {milestone.icon}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-[#123F35] dark:text-slate-100 font-tajawal">
                              {isAr ? milestone.titleAr : milestone.titleEn}
                            </h4>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#123F35]/10 dark:bg-emerald-500/20 text-[#123F35] dark:text-emerald-300">
                              {milestone.days} {isAr ? 'يوم' : 'd'}
                            </span>
                          </div>
                          <p className="text-xs text-[#5A6D65] dark:text-slate-400 mt-0.5">
                            {isAr ? milestone.descAr : milestone.descEn}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => handleShareBadge(milestone)}
                            className="p-2 rounded-xl bg-[#F4EBDD] dark:bg-[#1E2D4A] hover:bg-[#EADBCC] dark:hover:bg-[#25375A] text-[#123F35] dark:text-amber-400 cursor-pointer transition-colors shadow-xs"
                            title={isAr ? 'مشاركة بطاقة الإنجاز في القصة' : 'Share Milestone to Story'}
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="p-2 rounded-xl text-stone-400 dark:text-slate-600">
                            <Lock className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-[#E8DECF] dark:border-[#1E2D4A] bg-[#F4EBDD]/60 dark:bg-[#111C33]/60 flex items-center justify-between">
            <span className="text-xs text-[#5A6D65] dark:text-slate-400 font-medium">
              {isAr ? '✨ استمروا فإن أحب العمل إلى الله أدومه' : '✨ The most beloved deeds are those done consistently'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-5 rounded-xl bg-[#123F35] hover:bg-[#195447] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>
          </div>
        </div>
      </div>

      {/* Render StoryCardExporter if user clicked share */}
      {showStoryModal && activeStoryPayload && (
        <StoryCardExporter
          isOpen={showStoryModal}
          onClose={() => setShowStoryModal(false)}
          initialPayload={activeStoryPayload}
        />
      )}
    </>
  );
};
