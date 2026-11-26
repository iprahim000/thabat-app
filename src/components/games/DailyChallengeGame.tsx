import React, { useState } from 'react';
import { Check, X, ArrowRight, RotateCcw, Award, Calendar, Sparkles, CheckCircle2 } from 'lucide-react';
import { GameModalShell } from './GameModalShell';
import { getDailyChallengeForDate } from '../../data/games/dailyChallengeData';
import {
  recordGameSession,
  isDailyChallengeCompletedToday,
  loadGamesUserState,
} from '../../lib/gamesStorage';
import { LevelInfo, AchievementBadge } from '../../types/games';

interface DailyChallengeGameProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardAwarded?: (xp: number, level: LevelInfo | null, achievements: AchievementBadge[]) => void;
}

export const DailyChallengeGame: React.FC<DailyChallengeGameProps> = ({
  isOpen,
  onClose,
  onRewardAwarded,
}) => {
  const [questions] = useState(() => getDailyChallengeForDate(new Date()));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [hadFiveStreak, setHadFiveStreak] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  const alreadyDoneToday = isDailyChallengeCompletedToday(loadGamesUserState());

  if (!isOpen) return null;

  const currentQ = questions[currentIndex];

  const handleSelectOption = (index: number) => {
    if (isAnswered) return;
    setSelectedAnswer(index);
    setIsAnswered(true);

    const isCorrect = index === currentQ.correctIndex;
    let nextScore = score;
    let nextStreak = currentStreak;

    if (isCorrect) {
      nextScore += 1;
      setScore(nextScore);
      nextStreak += 1;
      setCurrentStreak(nextStreak);
      if (nextStreak >= 5) {
        setHadFiveStreak(true);
      }
    } else {
      setCurrentStreak(0);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setIsAnswered(false);
    } else {
      const res = recordGameSession({
        gameId: 'daily-challenge',
        gameNameAr: 'تحدي اليوم الإيماني',
        gameNameEn: 'Faith Daily Challenge',
        correctCount: score,
        incorrectCount: questions.length - score,
        totalQuestions: questions.length,
        hadFiveStreak,
        isDailyChallenge: true,
      });

      setEarnedXp(res.xpEarned);
      setIsFinished(true);

      if (onRewardAwarded) {
        onRewardAwarded(res.xpEarned, res.newLevelReached, res.newAchievementsUnlocked);
      }
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setIsAnswered(false);
    setScore(0);
    setCurrentStreak(0);
    setHadFiveStreak(false);
    setIsFinished(false);
    setEarnedXp(0);
  };

  return (
    <GameModalShell
      isOpen={isOpen}
      onClose={onClose}
      titleAr="تحدي اليوم"
      titleEn="Daily Faith Challenge"
      icon={<Calendar className="w-5 h-5" />}
      currentStep={!isFinished ? currentIndex : undefined}
      totalSteps={!isFinished ? questions.length : undefined}
      score={!isFinished ? score : undefined}
    >
      {!isFinished ? (
        <div className="space-y-4 font-tajawal">
          {/* Header Badge */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[var(--accent-soft)] text-[var(--accent-soft-text)] border border-[var(--border)]">
              {currentQ.typeLabelAr}
            </span>
            {alreadyDoneToday && (
              <span className="text-[11px] font-bold text-[var(--success-soft-text)] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>أُنجز اليوم (وضع التدريب)</span>
              </span>
            )}
          </div>

          {/* Question Text */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-xs">
            <h3 className="text-base sm:text-lg font-bold text-[var(--text)] leading-relaxed">
              {currentQ.questionAr}
            </h3>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQ.optionsAr.map((option, idx) => {
              const isSelected = selectedAnswer === idx;
              const isCorrectOption = idx === currentQ.correctIndex;

              let btnStyle =
                'bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]';

              if (isAnswered) {
                if (isCorrectOption) {
                  btnStyle =
                    'bg-[var(--success-soft)] border-[var(--success)] text-[var(--success-soft-text)] ring-2 ring-[var(--success)]/30';
                } else if (isSelected) {
                  btnStyle =
                    'bg-[var(--danger-soft)] border-[var(--danger)] text-[var(--danger-soft-text)] ring-2 ring-[var(--danger)]/30';
                } else {
                  btnStyle = 'opacity-50 bg-[var(--surface-2)] border-transparent text-[var(--text-muted)]';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(idx)}
                  className={`min-h-[54px] p-3.5 rounded-2xl border text-start font-medium text-sm sm:text-base transition-all flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                >
                  <span className="flex-1">{option}</span>
                  {isAnswered && isCorrectOption && (
                    <div className="w-6 h-6 rounded-full bg-[var(--success-soft)] text-[var(--success-soft-text)] border border-[var(--success)]/40 flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                  {isAnswered && isSelected && !isCorrectOption && (
                    <div className="w-6 h-6 rounded-full bg-[var(--danger-soft)] text-[var(--danger-soft-text)] border border-[var(--danger)]/40 flex items-center justify-center shrink-0">
                      <X className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation when answered */}
          {isAnswered && (
            <div
              className={`p-4 rounded-2xl border space-y-2 animate-fade-in text-[var(--text)] ${
                selectedAnswer === currentQ.correctIndex
                  ? 'bg-[var(--success-soft)] border-[var(--success)]/30'
                  : 'bg-[var(--warning-soft)] border-[var(--warning)]/30'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {selectedAnswer === currentQ.correctIndex ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--success-soft-text)] stroke-[3]" />
                    <span className="text-[var(--success-soft-text)]">إجابة صحيحة! أحسنت</span>
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4 text-[var(--danger-soft-text)] stroke-[3]" />
                    <span className="text-[var(--warning-soft-text)]">الإجابة الصحيحة هي: {currentQ.optionsAr[currentQ.correctIndex]}</span>
                  </>
                )}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed">{currentQ.explanationAr}</p>
              <div className="text-[11px] font-medium text-[var(--text-muted)] pt-1 border-t border-[var(--border-subtle)]">
                المصدر: {currentQ.referenceAr}
              </div>
            </div>
          )}

          {/* Next Button */}
          {isAnswered && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm shadow-xs active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                <span>{currentIndex + 1 < questions.length ? 'السؤال التالي' : 'عرض النتيجة'}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Results Screen */
        <div className="py-6 text-center space-y-5 font-tajawal">
          <div className="w-20 h-20 rounded-3xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] mx-auto flex items-center justify-center border border-[var(--border)] shadow-xs">
            <Award className="w-10 h-10" />
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-bold text-[var(--text)]">
              اكتمل تحدي اليوم بنجاح!
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              ثباتك اليومي على طلب العلم يرفع درجاتك وينير دربك
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
            <div className="p-3 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
              <span className="text-xs text-[var(--text-muted)] block">الدرجة</span>
              <span className="text-lg font-bold font-mono text-[var(--primary)]">
                {score} / {questions.length}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
              <span className="text-xs text-[var(--text-muted)] block">الدقة</span>
              <span className="text-lg font-bold font-mono text-[var(--primary)]">
                {Math.round((score / questions.length) * 100)}%
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
              <span className="text-xs text-[var(--text-muted)] block">النقاط</span>
              <span className="text-lg font-bold font-mono text-[var(--accent-fg)]">
                +{earnedXp} XP
              </span>
            </div>
          </div>

          {earnedXp > 0 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--success-soft)] text-[var(--success-soft-text)] text-xs font-bold border border-[var(--success)]/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>مكافأة إنجاز تحدي اليوم (+30 XP)</span>
            </div>
          )}

          {alreadyDoneToday && earnedXp === 0 && (
            <p className="text-xs text-[var(--text-muted)]">
              تم احتساب مكافأة تحدي اليوم مسبقاً لهذا التاريخ. غداً يتجدد التحدي بأسئلة ومكافأة جديدة بإذن الله!
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            <button
              type="button"
              onClick={handleRestart}
              className="min-h-[46px] px-5 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text)] font-bold text-sm flex items-center gap-2 cursor-pointer transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة التدرب</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-6 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm shadow-xs flex items-center gap-2 cursor-pointer transition-all"
            >
              <span>العودة للألعاب</span>
            </button>
          </div>
        </div>
      )}
    </GameModalShell>
  );
};
