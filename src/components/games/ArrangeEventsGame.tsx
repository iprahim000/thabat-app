import React, { useState } from 'react';
import { Check, X, ArrowUp, ArrowDown, RotateCcw, Award, Calendar, CheckCircle2, ArrowRight } from 'lucide-react';
import { GameModalShell } from './GameModalShell';
import { ARRANGE_EVENTS_SETS } from '../../data/games/arrangeEventsData';
import { recordGameSession } from '../../lib/gamesStorage';
import { LevelInfo, AchievementBadge, HistoricalEventItem } from '../../types/games';

interface ArrangeEventsGameProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardAwarded?: (xp: number, level: LevelInfo | null, achievements: AchievementBadge[]) => void;
}

export const ArrangeEventsGame: React.FC<ArrangeEventsGameProps> = ({
  isOpen,
  onClose,
  onRewardAwarded,
}) => {
  const [sets] = useState(() => ARRANGE_EVENTS_SETS);
  const [currentSetIndex, setCurrentSetIndex] = useState(0);
  const currentSet = sets[currentSetIndex];

  // Helper to shuffle array
  const shuffleEvents = (events: HistoricalEventItem[]) => {
    return [...events].sort(() => Math.random() - 0.5);
  };

  const [currentItems, setCurrentItems] = useState<HistoricalEventItem[]>(() =>
    shuffleEvents(currentSet.events)
  );
  const [isChecked, setIsChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  if (!isOpen) return null;

  const moveUp = (index: number) => {
    if (index <= 0 || isChecked) return;
    const next = [...currentItems];
    const temp = next[index - 1];
    next[index - 1] = next[index];
    next[index] = temp;
    setCurrentItems(next);
  };

  const moveDown = (index: number) => {
    if (index >= currentItems.length - 1 || isChecked) return;
    const next = [...currentItems];
    const temp = next[index + 1];
    next[index + 1] = next[index];
    next[index] = temp;
    setCurrentItems(next);
  };

  const handleCheckOrder = () => {
    if (isChecked) return;
    setIsChecked(true);

    const correctlyOrdered = currentItems.every((item, idx) => item.order === idx + 1);
    setIsCorrect(correctlyOrdered);

    if (correctlyOrdered) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextSet = () => {
    if (currentSetIndex + 1 < sets.length) {
      const nextIdx = currentSetIndex + 1;
      setCurrentSetIndex(nextIdx);
      setCurrentItems(shuffleEvents(sets[nextIdx].events));
      setIsChecked(false);
      setIsCorrect(false);
    } else {
      const res = recordGameSession({
        gameId: 'arrange-events',
        gameNameAr: 'رتّب الأحداث التاريخية',
        gameNameEn: 'Arrange the Events',
        correctCount: score + (isCorrect ? 1 : 0),
        incorrectCount: sets.length - (score + (isCorrect ? 1 : 0)),
        totalQuestions: sets.length,
        hadFiveStreak: false,
      });

      setEarnedXp(res.xpEarned);
      setIsFinished(true);

      if (onRewardAwarded) {
        onRewardAwarded(res.xpEarned, res.newLevelReached, res.newAchievementsUnlocked);
      }
    }
  };

  const handleRestart = () => {
    setCurrentSetIndex(0);
    setCurrentItems(shuffleEvents(sets[0].events));
    setIsChecked(false);
    setIsCorrect(false);
    setScore(0);
    setIsFinished(false);
    setEarnedXp(0);
  };

  return (
    <GameModalShell
      isOpen={isOpen}
      onClose={onClose}
      titleAr="رتّب الأحداث"
      titleEn="Arrange the Events"
      icon={<Calendar className="w-5 h-5" />}
      currentStep={!isFinished ? currentSetIndex : undefined}
      totalSteps={!isFinished ? sets.length : undefined}
      score={!isFinished ? score : undefined}
    >
      {!isFinished ? (
        <div className="space-y-4 font-tajawal">
          {/* Header Info */}
          <div className="p-4 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] space-y-1">
            <h3 className="text-base font-bold text-[var(--text)]">
              {currentSet.topicAr}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {currentSet.descriptionAr} (استخدم أسهم الترتيب لوضع الأحداث في مكانها الصحيح)
            </p>
          </div>

          {/* Draggable/Movable Event Cards */}
          <div className="space-y-2.5">
            {currentItems.map((event, idx) => {
              const isItemCorrect = event.order === idx + 1;

              let cardStyle =
                'bg-[var(--surface)] border-[var(--border)] text-[var(--text)]';

              if (isChecked) {
                if (isItemCorrect) {
                  cardStyle =
                    'bg-[var(--success-soft)] border-[var(--success)] text-[var(--success-soft-text)]';
                } else {
                  cardStyle =
                    'bg-[var(--warning-soft)] border-[var(--warning)] text-[var(--warning-soft-text)]';
                }
              }

              return (
                <div
                  key={event.id}
                  className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 shadow-2xs ${cardStyle}`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-7 h-7 rounded-xl bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border-subtle)] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold truncate leading-snug">{event.titleAr}</p>
                      {isChecked && (
                        <span className="text-[11px] opacity-80 font-mono block mt-0.5">
                          {event.yearHOrContextAr}
                        </span>
                      )}
                    </div>
                  </div>

                  {!isChecked ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveUp(idx)}
                        aria-label="تحريك لأعلى"
                        className="w-9 h-9 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-muted)] border border-[var(--border-subtle)] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-[var(--text)] transition-colors cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === currentItems.length - 1}
                        onClick={() => moveDown(idx)}
                        aria-label="تحريك لأسفل"
                        className="w-9 h-9 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-muted)] border border-[var(--border-subtle)] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-[var(--text)] transition-colors cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      {isItemCorrect ? (
                        <Check className="w-5 h-5 text-[var(--success)] stroke-[3]" />
                      ) : (
                        <span className="text-xs font-bold font-mono text-[var(--warning-soft-text)]">
                          الموقع الأصلي: {event.order}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Explanation when checked */}
          {isChecked && (
            <div
              className={`p-4 rounded-2xl border space-y-2 animate-fade-in ${
                isCorrect
                  ? 'bg-[var(--success-soft)] border-[var(--success)]/30 text-[var(--text)]'
                  : 'bg-[var(--warning-soft)] border-[var(--warning)]/30 text-[var(--text)]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {isCorrect ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--success-soft-text)] stroke-[3]" />
                    <span className="text-[var(--success-soft-text)]">ترتيب صحيح ومتقن! أحسنت</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[var(--warning-soft-text)]" />
                    <span className="text-[var(--warning-soft-text)]">الترتيب التاريخي الصحيح:</span>
                  </>
                )}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed">{currentSet.explanationAr}</p>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex justify-end pt-2">
            {!isChecked ? (
              <button
                type="button"
                onClick={handleCheckOrder}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm shadow-xs active:scale-95 transition-all cursor-pointer"
              >
                التحقق من الترتيب
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextSet}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm shadow-xs active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                <span>{currentSetIndex + 1 < sets.length ? 'المجموعة التالية' : 'عرض النتيجة'}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            )}
          </div>
        </div>
      ) : (
        /* Results Screen */
        <div className="py-6 text-center space-y-5 font-tajawal">
          <div className="w-20 h-20 rounded-3xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] mx-auto flex items-center justify-center border border-[var(--border)] shadow-xs">
            <Award className="w-10 h-10" />
          </div>

          <div className="space-y-1">
            <h3 className="text-xl font-bold text-[var(--text)]">
              اكتمل ترتيب المحطات التاريخية!
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              «لَقَدْ كَانَ فِي قَصَصِهِمْ عِبْرَةٌ لِّأُولِي الْأَلْبَابِ»
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
            <div className="p-3 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
              <span className="text-xs text-[var(--text-muted)] block">المجموعات</span>
              <span className="text-lg font-bold font-mono text-[var(--primary)]">
                {score} / {sets.length}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
              <span className="text-xs text-[var(--text-muted)] block">الدقة</span>
              <span className="text-lg font-bold font-mono text-[var(--primary)]">
                {Math.round((score / sets.length) * 100)}%
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
              <span className="text-xs text-[var(--text-muted)] block">النقاط</span>
              <span className="text-lg font-bold font-mono text-[var(--accent-fg)]">
                +{earnedXp} XP
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            <button
              type="button"
              onClick={handleRestart}
              className="min-h-[46px] px-5 py-2 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text)] font-bold text-sm flex items-center gap-2 cursor-pointer transition-all"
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
