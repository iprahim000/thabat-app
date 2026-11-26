import React from 'react';
import {
  Trophy,
  Award,
  CheckCircle,
  XCircle,
  Calendar,
  Sparkles,
  Lock,
  ChevronRight,
  TrendingUp,
  Flame,
} from 'lucide-react';
import { ModalShell } from '../ui/ModalShell';
import {
  loadGamesUserState,
  getLevelProgress,
  getAchievementsWithStatus,
  GAME_LEVELS,
} from '../../lib/gamesStorage';

interface GamesProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GamesProgressModal: React.FC<GamesProgressModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const userState = loadGamesUserState();
  const levelProgress = getLevelProgress(userState.totalXp);
  const achievements = getAchievementsWithStatus(userState);

  const totalAnswered = userState.totalCorrectAnswers + userState.totalIncorrectAnswers;
  const accuracy = totalAnswered > 0 ? Math.round((userState.totalCorrectAnswers / totalAnswered) * 100) : 0;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      variant="sheet"
      maxWidthClass="max-w-2xl"
      title={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center shrink-0 border border-[var(--border)]">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text)] font-tajawal">
              سجل التقدم والأوسمة الإيمانية
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-tajawal">
              إحصائيات الألعاب التعليمية ومسيرة ارتقائك في طلب العلم
            </p>
          </div>
        </div>
      }
    >
      <div className="space-y-6 font-tajawal">
        {/* Level Progression Card */}
        <div
          style={{ backgroundImage: 'var(--hero-bg)' }}
          className="p-5 rounded-2xl sm:rounded-3xl text-[var(--on-hero)] border border-[var(--hero-border)] shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--hero-pill-bg)] border border-[var(--hero-pill-border)] flex items-center justify-center font-bold text-xl text-[var(--on-hero)]">
                {levelProgress.currentLevel.level}
              </div>
              <div>
                <span className="text-xs text-[var(--on-hero-muted)] block">المستوى الحالي</span>
                <h3 className="text-lg font-bold text-[var(--on-hero)]">
                  {levelProgress.currentLevel.titleAr}
                </h3>
              </div>
            </div>

            <div className="text-end">
              <span className="text-xs text-[var(--on-hero-muted)] block">إجمالي النقاط</span>
              <span className="text-xl font-bold font-mono text-[var(--on-hero)]">
                {userState.totalXp} XP
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs text-[var(--on-hero-muted)]">
              {levelProgress.nextLevel ? (
                <>
                  <span>
                    المتبقي للمستوى التالي ({levelProgress.nextLevel.titleAr}):
                  </span>
                  <span className="font-mono font-bold text-[var(--on-hero)]">
                    {levelProgress.xpRequiredForNext} XP
                  </span>
                </>
              ) : (
                <span className="text-[var(--on-hero)] font-bold">
                  وصلت إلى أعلى مستوى إيماني! بارك الله في علمك
                </span>
              )}
            </div>
            <div className="w-full bg-[var(--hero-pill-bg)] h-2.5 rounded-full overflow-hidden">
              <div
                style={{ width: `${levelProgress.percent}%` }}
                className="h-full bg-[var(--on-hero)] rounded-full transition-all duration-500"
              />
            </div>
          </div>
        </div>

        {/* Detailed Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] text-center space-y-1">
            <CheckCircle className="w-5 h-5 text-[var(--success)] mx-auto" />
            <span className="text-xs text-[var(--text-muted)] block">إجابات صحيحة</span>
            <span className="text-lg font-bold font-mono text-[var(--success-soft-text)]">
              {userState.totalCorrectAnswers}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] text-center space-y-1">
            <XCircle className="w-5 h-5 text-[var(--danger)] mx-auto" />
            <span className="text-xs text-[var(--text-muted)] block">إجابات خاطئة</span>
            <span className="text-lg font-bold font-mono text-[var(--danger-soft-text)]">
              {userState.totalIncorrectAnswers}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] text-center space-y-1">
            <TrendingUp className="w-5 h-5 text-[var(--primary)] mx-auto" />
            <span className="text-xs text-[var(--text-muted)] block">نسبة الدقة</span>
            <span className="text-lg font-bold font-mono text-[var(--primary)]">
              {accuracy}%
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] text-center space-y-1">
            <Calendar className="w-5 h-5 text-[var(--accent-fg)] mx-auto" />
            <span className="text-xs text-[var(--text-muted)] block">تحديات يومية منجزة</span>
            <span className="text-lg font-bold font-mono text-[var(--accent-fg)]">
              {userState.dailyChallengesCompleted}
            </span>
          </div>
        </div>

        {/* Achievements Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-[var(--text)]">
              الأوسمة والشارات المكتسبة ({achievements.filter((a) => a.unlocked).length} / {achievements.length})
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {achievements.map((ach) => {
              const percent = Math.min(100, Math.round((ach.progress / ach.target) * 100));
              return (
                <div
                  key={ach.id}
                  className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                    ach.unlocked
                      ? 'bg-[var(--success-soft)] border-[var(--success)]/30 text-[var(--text)] shadow-2xs'
                      : 'bg-[var(--surface-muted)] border-[var(--border)] opacity-75 text-[var(--text)]'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      ach.unlocked
                        ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
                        : 'bg-[var(--surface-2)] text-[var(--text-muted)]'
                    }`}
                  >
                    {ach.unlocked ? <Trophy className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-bold truncate">{ach.titleAr}</h5>
                      <span className="text-[11px] font-mono font-bold">
                        {ach.progress} / {ach.target}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] line-clamp-1 leading-snug">
                      {ach.descriptionAr}
                    </p>
                    <div className="w-full bg-[var(--surface-2)] h-1.5 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${percent}%` }}
                        className={`h-full rounded-full transition-all ${
                          ach.unlocked ? 'bg-[var(--primary)]' : 'bg-[var(--text-muted)]'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="space-y-3 pt-2">
          <h4 className="text-sm font-bold text-[var(--text)]">
            سجل الجلسات الأخيرة
          </h4>

          {userState.recentActivity.length === 0 ? (
            <p className="text-xs text-center text-[var(--text-muted)] py-4">
              لم تسجل أي جولات حتى الآن. اختر إحدى الألعاب وابدأ أول تحدٍ!
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {userState.recentActivity.slice(0, 8).map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-[var(--text)] block">
                      {act.gameNameAr}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {new Date(act.date).toLocaleDateString('ar-SA', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="text-end">
                    <span className="font-mono font-bold text-[var(--primary)] block">
                      {act.score} / {act.total}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[var(--accent-fg)]">
                      +{act.xpEarned} XP
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};
