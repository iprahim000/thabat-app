import React, { useState } from 'react';
import { Check, X, ArrowRight, RotateCcw, Award, Sparkles, BookOpen } from 'lucide-react';
import { GameModalShell } from './GameModalShell';
import { KNOWLEDGE_QUIZ_QUESTIONS } from '../../data/games/knowledgeQuizData';
import { recordGameSession } from '../../lib/gamesStorage';
import { LevelInfo, AchievementBadge } from '../../types/games';

interface QuizGameProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardAwarded?: (xp: number, level: LevelInfo | null, achievements: AchievementBadge[]) => void;
}

export const QuizGame: React.FC<QuizGameProps> = ({
  isOpen,
  onClose,
  onRewardAwarded,
}) => {
  const [questions, setQuestions] = useState(() => KNOWLEDGE_QUIZ_QUESTIONS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [hadFiveStreak, setHadFiveStreak] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  if (!isOpen) return null;

  const currentQ = questions[currentIndex];

  const handleSelectOption = (index: number) => {
    if (isAnswered) return;
    setSelectedAnswer(index);
    setIsAnswered(true);

    const isCorrect = index === currentQ.correctIndex;
    let nextScore = score;
    let nextStreak = currentStreak;
    let nextHadFive = hadFiveStreak;

    if (isCorrect) {
      nextScore += 1;
      setScore(nextScore);
      nextStreak += 1;
      setCurrentStreak(nextStreak);
      if (nextStreak >= 5) {
        setHadFiveStreak(true);
        nextHadFive = true;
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
      // Finished game session
      const correctCount = score;
      const incorrectCount = questions.length - score;
      const res = recordGameSession({
        gameId: 'knowledge-quiz',
        gameNameAr: 'اختبر معلوماتك الإيمانية',
        gameNameEn: 'Islamic Knowledge Quiz',
        correctCount,
        incorrectCount,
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
      titleAr="اختبر معلوماتك"
      titleEn="Islamic Knowledge Quiz"
      icon={<BookOpen className="w-5 h-5" />}
      currentStep={!isFinished ? currentIndex : undefined}
      totalSteps={!isFinished ? questions.length : undefined}
      score={!isFinished ? score : undefined}
    >
      {!isFinished ? (
        <div className="space-y-5 font-tajawal">
          {/* Question Text */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-xs space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--accent-soft)] text-[var(--accent-soft-text)] border border-[var(--accent-soft-border)]">
              {currentQ.category === 'beliefs' && 'العقيدة والإيمان'}
              {currentQ.category === 'worship' && 'العبادات والفقه'}
              {currentQ.category === 'prophets' && 'قصص الأنبياء'}
              {currentQ.category === 'history' && 'التاريخ الإسلامي'}
              {currentQ.category === 'quran' && 'علوم القرآن'}
              {currentQ.category === 'manners' && 'الآداب والأخلاق'}
            </span>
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
                'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--accent-soft)]';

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
                  onClick={() => handleSelectOption(idx)}
                  className={`min-h-[54px] p-3.5 rounded-2xl border text-start font-medium text-sm sm:text-base transition-all flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                >
                  <span className="flex-1">{option}</span>
                  {isAnswered && isCorrectOption && (
                    <div className="w-6 h-6 rounded-full bg-[var(--success-soft)] text-[var(--success-soft-text)] border border-[var(--success-soft-border)] flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                  {isAnswered && isSelected && !isCorrectOption && (
                    <div className="w-6 h-6 rounded-full bg-[var(--danger-soft)] text-[var(--danger-soft-text)] border border-[var(--danger-soft-border)] flex items-center justify-center shrink-0">
                      <X className="w-4 h-4 stroke-[3]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback & Explanation Card */}
          {isAnswered && (
            <div
              className={`p-4 rounded-2xl border space-y-2 animate-fade-in ${
                selectedAnswer === currentQ.correctIndex
                  ? 'bg-[var(--success-soft)] border-[var(--success-soft-border)] text-[var(--success-soft-text)]'
                  : 'bg-[var(--warning-soft)] border-[var(--warning-soft-border)] text-[var(--warning-soft-text)]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {selectedAnswer === currentQ.correctIndex ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--success-soft-text)] stroke-[3]" />
                    <span>إجابة صحيحة! أحسنت</span>
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4 text-[var(--danger)] stroke-[3]" />
                    <span>الإجابة الصحيحة هي: {currentQ.optionsAr[currentQ.correctIndex]}</span>
                  </>
                )}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed">{currentQ.explanationAr}</p>
              <div className="text-[11px] font-medium opacity-75 pt-1 border-t border-current/10">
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
          <div className="w-20 h-20 rounded-3xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] mx-auto flex items-center justify-center border border-[var(--icon-tile-border)] shadow-xs">
            <Award className="w-10 h-10" />
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-bold text-[var(--text)]">
              اكتمل الاختبار الإيماني!
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              «وَقُل رَّبِّ زِدْنِي عِلْمًا» • أحسنت سعياً في طلب المعرفة النافعة
            </p>
          </div>

          {/* Stats Badges */}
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
              <span className="text-xs text-[var(--text-muted)] block">النقاط المكتسبة</span>
              <span className="text-lg font-bold font-mono text-[var(--warning-soft-text)]">
                +{earnedXp} XP
              </span>
            </div>
          </div>

          {hadFiveStreak && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--warning-soft)] text-[var(--warning-soft-text)] text-xs font-bold border border-[var(--warning-soft-border)]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>مكافأة سلسلة 5 إجابات متتالية صحيحة (+15 XP)</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            <button
              type="button"
              onClick={handleRestart}
              className="min-h-[46px] px-5 py-2 rounded-xl bg-[var(--surface-muted)] hover:bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] font-bold text-sm flex items-center gap-2 cursor-pointer transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة الاختبار</span>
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
