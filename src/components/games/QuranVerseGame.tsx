import React, { useState } from 'react';
import { Check, X, ArrowRight, RotateCcw, Award, BookOpen, Sparkles } from 'lucide-react';
import { GameModalShell } from './GameModalShell';
import { QURAN_VERSE_QUESTIONS } from '../../data/games/quranVerseData';
import { recordGameSession } from '../../lib/gamesStorage';
import { LevelInfo, AchievementBadge } from '../../types/games';

interface QuranVerseGameProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardAwarded?: (xp: number, level: LevelInfo | null, achievements: AchievementBadge[]) => void;
}

export const QuranVerseGame: React.FC<QuranVerseGameProps> = ({
  isOpen,
  onClose,
  onRewardAwarded,
}) => {
  const [questions, setQuestions] = useState(() => QURAN_VERSE_QUESTIONS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [hadFiveStreak, setHadFiveStreak] = useState(false);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  if (!isOpen) return null;

  const currentQ = questions[currentIndex];

  const handleSelectOption = (word: string) => {
    if (isAnswered) return;
    setSelectedWord(word);
    setIsAnswered(true);

    const isCorrect = word === currentQ.correctWordAr;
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
      setSelectedWord(null);
      setIsAnswered(false);
    } else {
      const res = recordGameSession({
        gameId: 'quran-verse',
        gameNameAr: 'أكمل الآية الكريمة',
        gameNameEn: 'Complete the Quranic Verse',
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
    setSelectedWord(null);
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
      titleAr="أكمل الآية"
      titleEn="Complete the Quranic Verse"
      icon={<BookOpen className="w-5 h-5" />}
      currentStep={!isFinished ? currentIndex : undefined}
      totalSteps={!isFinished ? questions.length : undefined}
      score={!isFinished ? score : undefined}
    >
      {!isFinished ? (
        <div className="space-y-5 font-tajawal">
          {/* Verse Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[var(--surface-2)] border border-[var(--border-strong)] shadow-xs space-y-3 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[var(--accent-soft)] text-[var(--accent-soft-text)] border border-[var(--accent-soft-border)]">
              <span>سورة {currentQ.surahNameAr}</span>
              <span>•</span>
              <span>الآية {currentQ.ayahNumber}</span>
            </div>

            <p className="text-lg sm:text-xl font-amiri font-bold text-[var(--text)] leading-loose py-2">
              {currentQ.verseWithBlankAr}
            </p>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-2 gap-3">
            {currentQ.optionsAr.map((option, idx) => {
              const isSelected = selectedWord === option;
              const isCorrectOption = option === currentQ.correctWordAr;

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
                  className={`min-h-[58px] p-3.5 rounded-2xl border text-center font-bold font-amiri text-base sm:text-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${btnStyle}`}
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

          {/* Full Verse & Explanation Card */}
          {isAnswered && (
            <div className="p-4 rounded-2xl bg-[var(--success-soft)] border border-[var(--success-soft-border)] space-y-2 animate-fade-in text-[var(--success-soft-text)]">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Check className="w-4 h-4 text-[var(--success-soft-text)] stroke-[3]" />
                <span>الآية الكريمة كاملة:</span>
              </div>
              <p className="text-base sm:text-lg font-amiri font-bold leading-relaxed text-center py-1">
                ﴿ {currentQ.completeVerseAr} ﴾
              </p>
              <p className="text-xs sm:text-sm leading-relaxed border-t border-[var(--success-soft-border)] pt-2 opacity-90">
                {currentQ.explanationAr}
              </p>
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
                <span>{currentIndex + 1 < questions.length ? 'الآية التالية' : 'عرض النتيجة'}</span>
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
              اكتمل تحدي آيات الذكر الحكيم!
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              «الَّذِي يَقْرَأُ القُرْآنَ وَهُوَ ماهِرٌ به مع السَّفَرَةِ الكِرامِ البَرَرَةِ»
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
              <span>إعادة المحاولة</span>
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
