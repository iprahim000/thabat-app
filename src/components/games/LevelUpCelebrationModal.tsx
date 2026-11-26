import React from 'react';
import { Trophy, Sparkles, Award } from 'lucide-react';
import { ModalShell } from '../ui/ModalShell';
import { LevelInfo, AchievementBadge } from '../../types/games';

interface LevelUpCelebrationModalProps {
  level: LevelInfo | null;
  achievements: AchievementBadge[];
  onClose: () => void;
}

export const LevelUpCelebrationModal: React.FC<LevelUpCelebrationModalProps> = ({
  level,
  achievements,
  onClose,
}) => {
  if (!level && achievements.length === 0) return null;

  return (
    <ModalShell
      open={Boolean(level || achievements.length > 0)}
      onClose={onClose}
      variant="center"
      maxWidthClass="max-w-md"
    >
      <div className="py-6 text-center space-y-4 font-tajawal">
        <div className="w-20 h-20 rounded-3xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] mx-auto flex items-center justify-center border border-[var(--icon-tile-border)] shadow-xs animate-bounce">
          <Trophy className="w-10 h-10" />
        </div>

        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[var(--warning-soft)] text-[var(--warning-soft-text)] border border-[var(--warning-soft-border)]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>مبارك! إنجاز إيماني جديد</span>
          </span>

          {level && (
            <div className="pt-2">
              <h3 className="text-xl font-bold text-[var(--text)]">
                ارتقيت إلى المستوى {level.level}: {level.titleAr}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                «يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ»
              </p>
            </div>
          )}

          {achievements.length > 0 && (
            <div className="pt-3 space-y-2">
              <h4 className="text-xs font-bold text-[var(--text-muted)]">
                أوسمة جديدة تم فتحها:
              </h4>
              <div className="space-y-2">
                {achievements.map((ach) => (
                  <div
                    key={ach.id}
                    className="p-3 rounded-2xl bg-[var(--success-soft)] border border-[var(--success-soft-border)] text-[var(--success-soft-text)] text-start flex items-center gap-3"
                  >
                    <Award className="w-6 h-6 text-[var(--success-soft-text)] shrink-0" />
                    <div>
                      <h5 className="text-sm font-bold">{ach.titleAr}</h5>
                      <p className="text-xs opacity-85">{ach.descriptionAr}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="pt-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm shadow-xs transition-all cursor-pointer"
          >
            الحمد لله، متابعة المسيرة
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
