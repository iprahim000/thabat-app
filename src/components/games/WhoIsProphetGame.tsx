import React, { useState } from 'react';
import { Check, X, ArrowRight, RotateCcw, Award, HelpCircle, ChevronLeft, Sparkles } from 'lucide-react';
import { GameModalShell } from './GameModalShell';
import { WHO_IS_PROPHET_QUESTIONS } from '../../data/games/whoIsProphetData';
import { recordGameSession } from '../../lib/gamesStorage';
import { LevelInfo, AchievementBadge } from '../../types/games';

interface WhoIsProphetGameProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardAwarded?: (xp: number, level: LevelInfo | null, achievements: AchievementBadge[]) => void;
}

export const WhoIsProphetGame: React.FC<WhoIsProphetGameProps> = ({
  isOpen,
  onClose,
  onRewardAwarded,
}) => {
  const [questions, setQuestions] = useState(() => WHO_IS_PROPHET_QUESTIONS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [cluesRevealed, setCluesRevealed] = useState(1);
  const [selectedProphet, setSelectedProphet] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [hadFiveStreak, setHadFiveStreak] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  if (!isOpen) return null;

  const currentQ = questions[currentIndex];

  const handleRevealNextClue = () => {
    if (cluesRevealed < 3) {
      setCluesRevealed((prev) => prev + 1);
    }
  };

  const handleSelectOption = (prophet: string) => {
    if (isAnswered) return;
    setSelectedProphet(prophet);
    setIsAnswered(true);

    const isCorrect = prophet === currentQ.prophetNameAr;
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
      setCluesRevealed(1);
      setSelectedProphet(null);
      setIsAnswered(false);
    } else {
      const res = recordGameSession({
        gameId: 'who-is-prophet',
        gameNameAr: 'من هو النبي؟',
        gameNameEn: 'Who Is the Prophet?',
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
    setCluesRevealed(1);
    setSelectedProphet(null);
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
      titleAr="من هو النبي؟"
      titleEn="Who Is the Prophet?"
      icon={<HelpCircle className="w-5 h-5" />}
      currentStep={!isFinished ? currentIndex : undefined}
      totalSteps={!isFinished ? questions.length : undefined}
      score={!isFinished ? score : undefined}
    >
      {!isFinished ? (
        <div className="space-y-4 font-tajawal">
          {/* Progressive Clues Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-muted)]">
                إشارات ودلائل عن النبي الكريم:
              </span>
              <span className="text-xs font-mono text-[var(--accent-fg)] font-bold">
                دليل {cluesRevealed} من 3
              </span>
            </div>

            {currentQ.cluesAr.slice(0, cluesRevealed).map((clue, idx) => (
              <div
                key={idx}
                className="p-3.5 sm:p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] flex items-start gap-3 shadow-2xs animate-fade-in"
              >
                <span className="w-7 h-7 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--icon-tile-border)] font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <p className="text-sm sm:text-base font-medium leading-relaxed flex-1">{clue}</p>
              </div>
            ))}

            {/* Reveal More Clues Button */}
            {!isAnswered && cluesRevealed < 3 && (
              <button
                type="button"
                onClick={handleRevealNextClue}
                className="w-full py-2.5 rounded-xl border border-dashed border-[var(--border-strong)] text-[var(--accent-fg)] text-xs font-bold hover:bg-[var(--accent-soft)] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>إظهار إشارة ودليل إضافي</span>
              </button>
            )}
          </div>

          {/* Options Grid */}
          <div className="space-y-2 pt-2">
            <span className="text-xs font-bold text-[var(--text-muted)] block">
              اختر اسم النبي المقصود:
            </span>
            <div className="grid grid-cols-2 gap-3">
              {currentQ.optionsAr.map((option, idx) => {
                const isSelected = selectedProphet === option;
                const isCorrectOption = option === currentQ.prophetNameAr;

                let btnStyle =
                  'bg-[var(--surface)] border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--accent-soft)]';

                if (isAnswered) {
                  if (isCorrectOption) {
                    btnStyle =
                      'bg-[var(--success-soft)] border-[var(--success)] text-[var(--success-soft-text)] ring-2 ring-[var(--focus-ring)]';
                  } else if (isSelected) {
                    btnStyle =
                      'bg-[var(--danger-soft)] border-[var(--danger)] text-[var(--danger-soft-text)] ring-2 ring-[var(--danger)]/30';
                  } else {
                    btnStyle = 'opacity-50 bg-[var(--surface-muted)] border-transparent text-[var(--text-muted)]';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelectOption(option)}
                    className={`min-h-[54px] p-3 rounded-2xl border text-center font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 cursor-pointer ${btnStyle}`}
                  >
                    <span>{option}</span>
                    {isAnswered && isCorrectOption && (
                      <Check className="w-4 h-4 text-[var(--success-soft-text)] stroke-[3]" />
                    )}
                    {isAnswered && isSelected && !isCorrectOption && (
                      <X className="w-4 h-4 text-[var(--danger-soft-text)] stroke-[3]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Explanation when answered */}
          {isAnswered && (
            <div
              className={`p-4 rounded-2xl border space-y-2 animate-fade-in ${
                selectedProphet === currentQ.prophetNameAr
                  ? 'bg-[var(--success-soft)] border-[var(--success-soft-border)] text-[var(--success-soft-text)]'
                  : 'bg-[var(--warning-soft)] border-[var(--warning-soft-border)] text-[var(--warning-soft-text)]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {selectedProphet === currentQ.prophetNameAr ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--success-soft-text)] stroke-[3]" />
                    <span>إجابة صحيحة! نعم هو {currentQ.prophetNameAr}</span>
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4 text-[var(--danger)] stroke-[3]" />
                    <span>الإجابة الصحيحة: {currentQ.prophetNameAr}</span>
                  </>
                )}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed">{currentQ.explanationAr}</p>
              <div className="text-[11px] font-medium opacity-75 pt-1 border-t border-current/10">
                الشواهد القرآنية: {currentQ.referenceAr}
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
              اكتملت معرفة أنبياء الله الكرام!
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              «أُولَٰئِكَ الَّذِينَ هَدَى اللَّهُ ۖ فَبِهُدَاهُمُ اقْتَدِهْ»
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
