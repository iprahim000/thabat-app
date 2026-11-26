import React, { useState } from 'react';
import { Check, X, ArrowRight, RotateCcw, Award, CheckCircle, XCircle } from 'lucide-react';
import { GameModalShell } from './GameModalShell';
import { TRUE_FALSE_QUESTIONS } from '../../data/games/trueFalseData';
import { recordGameSession } from '../../lib/gamesStorage';
import { LevelInfo, AchievementBadge } from '../../types/games';

interface TrueFalseGameProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardAwarded?: (xp: number, level: LevelInfo | null, achievements: AchievementBadge[]) => void;
}

export const TrueFalseGame: React.FC<TrueFalseGameProps> = ({
  isOpen,
  onClose,
  onRewardAwarded,
}) => {
  const [questions, setQuestions] = useState(() => TRUE_FALSE_QUESTIONS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userChoice, setUserChoice] = useState<boolean | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [hadFiveStreak, setHadFiveStreak] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  if (!isOpen) return null;

  const currentQ = questions[currentIndex];

  const handleChoose = (choice: boolean) => {
    if (isAnswered) return;
    setUserChoice(choice);
    setIsAnswered(true);

    const isCorrect = choice === currentQ.isTrue;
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
      setUserChoice(null);
      setIsAnswered(false);
    } else {
      const res = recordGameSession({
        gameId: 'true-false',
        gameNameAr: 'صح أم خطأ؟',
        gameNameEn: 'True or False',
        correctCount: score,
        incorrectCount: questions.length - score,
        totalQuestions: questions.length,
        hadFiveStreak,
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
    setUserChoice(null);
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
      titleAr="صح أم خطأ؟"
      titleEn="True or False"
      icon={<CheckCircle className="w-5 h-5" />}
      currentStep={!isFinished ? currentIndex : undefined}
      totalSteps={!isFinished ? questions.length : undefined}
      score={!isFinished ? score : undefined}
    >
      {!isFinished ? (
        <div className="space-y-5 font-tajawal">
          {/* Statement Card */}
          <div className="p-6 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] shadow-xs text-center space-y-2">
            <span className="text-xs font-bold text-[var(--text-muted)]">
              حدد صحة العبارة التالية:
            </span>
            <p className="text-lg sm:text-xl font-bold text-[var(--text)] leading-relaxed py-2">
              «{currentQ.statementAr}»
            </p>
          </div>

          {/* True / False Buttons */}
          <div className="grid grid-cols-2 gap-4">
            {/* True Button */}
            <button
              type="button"
              disabled={isAnswered}
              onClick={() => handleChoose(true)}
              className={`min-h-[64px] p-4 rounded-2xl border text-center font-bold text-base sm:text-lg transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xs ${
                isAnswered
                  ? currentQ.isTrue
                    ? 'bg-[var(--success-soft)] border-[var(--success)] text-[var(--success-soft-text)] ring-2 ring-[var(--focus-ring)]'
                    : userChoice === true
                    ? 'bg-[var(--danger-soft)] border-[var(--danger)] text-[var(--danger-soft-text)]'
                    : 'opacity-40 bg-[var(--surface-muted)] border-transparent text-[var(--text-muted)]'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--success-soft-text)] hover:bg-[var(--success-soft)] hover:border-[var(--success-soft-border)]'
              }`}
            >
              <Check className="w-6 h-6 stroke-[3]" />
              <span>صحيح</span>
            </button>

            {/* False Button */}
            <button
              type="button"
              disabled={isAnswered}
              onClick={() => handleChoose(false)}
              className={`min-h-[64px] p-4 rounded-2xl border text-center font-bold text-base sm:text-lg transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xs ${
                isAnswered
                  ? !currentQ.isTrue
                    ? 'bg-[var(--success-soft)] border-[var(--success)] text-[var(--success-soft-text)] ring-2 ring-[var(--focus-ring)]'
                    : userChoice === false
                    ? 'bg-[var(--danger-soft)] border-[var(--danger)] text-[var(--danger-soft-text)]'
                    : 'opacity-40 bg-[var(--surface-muted)] border-transparent text-[var(--text-muted)]'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--danger-soft-text)] hover:bg-[var(--danger-soft)] hover:border-[var(--danger-soft-border)]'
              }`}
            >
              <X className="w-6 h-6 stroke-[3]" />
              <span>خطأ</span>
            </button>
          </div>

          {/* Feedback & Source */}
          {isAnswered && (
            <div
              className={`p-4 rounded-2xl border space-y-2 animate-fade-in ${
                userChoice === currentQ.isTrue
                  ? 'bg-[var(--success-soft)] border-[var(--success-soft-border)] text-[var(--success-soft-text)]'
                  : 'bg-[var(--warning-soft)] border-[var(--warning-soft-border)] text-[var(--warning-soft-text)]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {userChoice === currentQ.isTrue ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--success-soft-text)] stroke-[3]" />
                    <span>إجابة صحيحة! أحسنت</span>
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4 text-[var(--danger)] stroke-[3]" />
                    <span>
                      إجابة غير صحيحة؛ العبارة في الأصل: {currentQ.isTrue ? 'صحيحة' : 'خاطئة'}
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed">{currentQ.explanationAr}</p>
              <div className="text-[11px] font-medium opacity-75 pt-1 border-t border-current/10">
                المصدر المعتمد: {currentQ.referenceAr}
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
          <div className="w-20 h-20 rounded-3xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] mx-auto flex items-center justify-center border border-[var(--icon-tile-border)] shadow-xs">
            <Award className="w-10 h-10" />
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-bold text-[var(--text)]">
              اكتمل اختبار صح أم خطأ!
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              «فَبَشِّرْ عِبَادِ الَّذِينَ يَسْتَمِعُونَ الْقَوْلَ فَيَتَّبِعُونَ أَحْسَنَهُ»
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
            <div className="p-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
              <span className="text-xs text-[var(--text-muted)] block">الدرجة</span>
              <span className="text-lg font-bold font-mono text-[var(--accent-fg)]">
                {score} / {questions.length}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
              <span className="text-xs text-[var(--text-muted)] block">الدقة</span>
              <span className="text-lg font-bold font-mono text-[var(--accent-fg)]">
                {Math.round((score / questions.length) * 100)}%
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
              <span className="text-xs text-[var(--text-muted)] block">النقاط</span>
              <span className="text-lg font-bold font-mono text-[var(--warning-soft-text)]">
                +{earnedXp} XP
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            <button
              type="button"
              onClick={handleRestart}
              className="min-h-[46px] px-5 py-2 rounded-xl bg-[var(--surface-muted)] hover:bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] font-bold text-sm flex items-center gap-2 cursor-pointer transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة اللعب</span>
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
