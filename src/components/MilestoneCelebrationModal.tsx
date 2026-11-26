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
import { ModalShell } from './ui/ModalShell';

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
      <ModalShell
        open={isOpen}
        onClose={onClose}
        variant="sheet"
        maxWidthClass="max-w-xl"
        dir={isRTL ? 'rtl' : 'ltr'}
        title={
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border)] flex items-center justify-center shadow-xs shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text)] font-tajawal">
                {isAr ? 'أوسمة الاستقامة ودروع الثبات' : 'Istiqama Milestones & Shields'}
              </h2>
              <p className="text-xs text-[var(--text-muted)] font-tajawal">
                {isAr ? 'احتفِ بكل خطوة في مسيرتك الإيمانية' : 'Celebrate every step of your spiritual journey'}
              </p>
            </div>
          </div>
        }
        footer={
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="font-medium">
              {isAr ? '✨ استمروا فإن أحب العمل إلى الله أدومه' : '✨ Consistent deeds are most beloved'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-4 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-semibold cursor-pointer transition-colors"
            >
              {isAr ? 'إغلاق' : 'Close'}
            </button>
          </div>
        }
        bodyClassName="p-4 sm:p-5 space-y-5"
      >
            {/* Current Streak & Streak Shield Status Hero */}
            <div
              style={{ background: 'var(--hero-bg)' }}
              className="relative overflow-hidden rounded-2xl text-[var(--on-hero)] p-5 border border-[var(--hero-border)] shadow-md"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[var(--on-hero-muted)] font-bold">
                    {isAr ? 'سلسلة الاستقامة الحالية' : 'Current Streak'}
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <Flame className="w-7 h-7 text-[var(--on-hero)]" />
                    <span className="text-3xl font-extrabold font-mono text-[var(--on-hero)]">
                      {streaks.currentStreak}
                    </span>
                    <span className="text-sm font-semibold text-[var(--on-hero-muted)]">
                      {isAr ? 'يوماً متواصلاً' : 'Days'}
                    </span>
                  </div>
                </div>

                {/* Streak Shield Status */}
                <div className="text-right bg-[var(--hero-pill-bg)] p-3 rounded-2xl border border-[var(--hero-pill-border)]">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--on-hero)] font-bold mb-1">
                    <Shield className="w-4 h-4 text-[var(--on-hero)]" />
                    <span>{isAr ? 'درع الاستمرار' : 'Streak Shield'}</span>
                  </div>
                  <p className="text-sm font-mono font-bold text-[var(--on-hero)]">
                    <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>{shieldData.available} / 2</span> {isAr ? 'متاح' : 'Available'}
                  </p>
                </div>
              </div>

              {/* Shield Explanation & Activation */}
              <div className="mt-4 pt-3 border-t border-[var(--hero-pill-border)] flex items-center justify-between gap-2 text-xs text-[var(--on-hero-muted)]">
                <span className="text-[11px] leading-relaxed max-w-[70%]">
                  {isAr
                    ? 'يحمي درع الاستمرار سلسلتك تلقائياً عند فوات يوم بعذر طارئ.'
                    : 'The Streak Shield preserves your streak if an unforeseen day is missed.'}
                </span>
                {shieldData.available > 0 && (
                  <button
                    type="button"
                    onClick={handleUseShield}
                    className="py-1.5 px-3 rounded-xl bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] font-bold text-xs hover:border-[var(--border-strong)] transition-colors cursor-pointer shadow-xs shrink-0"
                  >
                    {isAr ? 'تفعيل الدرع' : 'Use Shield'}
                  </button>
                )}
              </div>
            </div>

            {/* Next Milestone Goal Card */}
            {status.next && (
              <div className="p-4 rounded-2xl bg-[var(--accent-soft)] border border-[var(--border-strong)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{status.next.icon}</span>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[var(--accent-soft-text)]">
                      {isAr ? 'الوسام القادم' : 'Next Milestone'}
                    </span>
                    <h4 className="text-sm font-bold text-[var(--text)] font-tajawal">
                      {isAr ? status.next.titleAr : status.next.titleEn} ({status.next.days} {isAr ? 'يوم' : 'days'})
                    </h4>
                    <p className="text-xs text-[var(--text-muted)]">
                      {isAr ? status.next.descAr : status.next.descEn}
                    </p>
                  </div>
                </div>
                <div className="text-center px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] shrink-0">
                  <span className="text-xs font-mono font-bold text-[var(--accent-fg)] block">
                    {status.daysRemaining}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)]">
                    {isAr ? 'أيام متبقية' : 'days left'}
                  </span>
                </div>
              </div>
            )}

            {/* All Milestones List */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2 font-tajawal">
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
                          ? 'bg-[var(--surface)] border-[var(--border-strong)] shadow-xs'
                          : 'bg-[var(--surface-2)] border-dashed border-[var(--border)] opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shadow-xs ${
                            isUnlocked
                              ? 'bg-[var(--icon-tile-bg)] border border-[var(--border)]'
                              : 'bg-[var(--surface)] border border-[var(--border-subtle)]'
                          }`}
                        >
                          {milestone.icon}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-[var(--text)] font-tajawal">
                              {isAr ? milestone.titleAr : milestone.titleEn}
                            </h4>
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)]">
                              {milestone.days} {isAr ? 'يوم' : 'd'}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">
                            {isAr ? milestone.descAr : milestone.descEn}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => handleShareBadge(milestone)}
                            className="p-2 rounded-xl bg-[var(--surface-2)] hover:border-[var(--border-strong)] border border-[var(--border)] text-[var(--icon-fg)] cursor-pointer transition-colors shadow-xs"
                            title={isAr ? 'مشاركة بطاقة الإنجاز في القصة' : 'Share Milestone to Story'}
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="p-2 rounded-xl text-[var(--text-muted)]">
                            <Lock className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

      </ModalShell>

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
