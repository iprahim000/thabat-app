import React, { useState } from 'react';
import { Check, RotateCcw, Award, Search, Sparkles } from 'lucide-react';
import { GameModalShell } from './GameModalShell';
import { WORD_SEARCH_PUZZLES } from '../../data/games/wordSearchData';
import { recordGameSession } from '../../lib/gamesStorage';
import { LevelInfo, AchievementBadge } from '../../types/games';

interface WordSearchGameProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardAwarded?: (xp: number, level: LevelInfo | null, achievements: AchievementBadge[]) => void;
}

export const WordSearchGame: React.FC<WordSearchGameProps> = ({
  isOpen,
  onClose,
  onRewardAwarded,
}) => {
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const currentPuzzle = WORD_SEARCH_PUZZLES[puzzleIndex];

  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [selectedCells, setSelectedCells] = useState<[number, number][]>([]);
  const [isFinished, setIsFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  if (!isOpen) return null;

  const isCellSelected = (r: number, c: number) => {
    return selectedCells.some(([row, col]) => row === r && col === c);
  };

  const isCellInFoundWord = (r: number, c: number) => {
    return currentPuzzle.words.some((w) => {
      if (!foundWords.includes(w.word)) return false;
      return w.coordinates.some(([row, col]) => row === r && col === c);
    });
  };

  const handleCellClick = (r: number, c: number) => {
    if (isFinished) return;

    // Toggle cell selection
    let nextCells: [number, number][];
    if (isCellSelected(r, c)) {
      nextCells = selectedCells.filter(([row, col]) => !(row === r && col === c));
    } else {
      nextCells = [...selectedCells, [r, c]];
    }
    setSelectedCells(nextCells);

    // Form word from selected cells
    const formedWord = nextCells.map(([row, col]) => currentPuzzle.grid[row][col]).join('');

    // Check if formed word matches any unfound word
    const matchedWordObj = currentPuzzle.words.find(
      (w) => !foundWords.includes(w.word) && w.word === formedWord
    );

    if (matchedWordObj) {
      const nextFound = [...foundWords, matchedWordObj.word];
      setFoundWords(nextFound);
      setSelectedCells([]);

      // Check if all words found
      if (nextFound.length === currentPuzzle.words.length) {
        const res = recordGameSession({
          gameId: 'word-search',
          gameNameAr: 'ابحث عن الكلمة',
          gameNameEn: 'Find the Word',
          correctCount: currentPuzzle.words.length,
          incorrectCount: 0,
          totalQuestions: currentPuzzle.words.length,
          hadFiveStreak: false,
        });

        setEarnedXp(res.xpEarned);
        setIsFinished(true);

        if (onRewardAwarded) {
          onRewardAwarded(res.xpEarned, res.newLevelReached, res.newAchievementsUnlocked);
        }
      }
    }
  };

  const handleClearSelection = () => {
    setSelectedCells([]);
  };

  const handleRestart = () => {
    setFoundWords([]);
    setSelectedCells([]);
    setIsFinished(false);
    setEarnedXp(0);
  };

  const handleNextPuzzle = () => {
    const nextIdx = (puzzleIndex + 1) % WORD_SEARCH_PUZZLES.length;
    setPuzzleIndex(nextIdx);
    setFoundWords([]);
    setSelectedCells([]);
    setIsFinished(false);
    setEarnedXp(0);
  };

  return (
    <GameModalShell
      isOpen={isOpen}
      onClose={onClose}
      titleAr="ابحث عن الكلمة"
      titleEn="Find the Word"
      icon={<Search className="w-5 h-5" />}
      score={!isFinished ? foundWords.length : undefined}
      totalSteps={!isFinished ? currentPuzzle.words.length : undefined}
    >
      {!isFinished ? (
        <div className="space-y-4 font-tajawal">
          {/* Theme Banner */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
            <div>
              <span className="text-xs text-[var(--text-muted)] block">موضوع الشبكة</span>
              <h4 className="text-sm sm:text-base font-bold text-[var(--text)]">
                {currentPuzzle.themeAr}
              </h4>
            </div>
            <div className="text-xs font-mono font-bold px-3 py-1 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)] border border-[var(--accent-soft-border)]">
              {foundWords.length} / {currentPuzzle.words.length} كلمات مكتشفة
            </div>
          </div>

          {/* Words To Find Badges */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[var(--text-muted)] block">
              الكلمات المطلوب إيجادها:
            </span>
            <div className="flex flex-wrap gap-2">
              {currentPuzzle.words.map((w) => {
                const isFound = foundWords.includes(w.word);
                return (
                  <div
                    key={w.word}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold font-tajawal transition-all flex items-center gap-1.5 ${
                      isFound
                        ? 'bg-[var(--success-soft)] text-[var(--success-soft-text)] border border-[var(--success-soft-border)] line-through opacity-80'
                        : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]'
                    }`}
                  >
                    {isFound && <Check className="w-3.5 h-3.5 text-[var(--success-soft-text)] stroke-[3]" />}
                    <span>{w.word}</span>
                    <span className="text-[10px] opacity-75 font-normal">({w.descriptionAr})</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Letter Matrix Grid */}
          <div className="max-w-[320px] mx-auto p-3 rounded-3xl bg-[var(--surface-muted)] border border-[var(--border)] shadow-xs">
            <div className="grid grid-cols-6 gap-2">
              {currentPuzzle.grid.map((row, r) =>
                row.map((letter, c) => {
                  const selected = isCellSelected(r, c);
                  const inFound = isCellInFoundWord(r, c);

                  let cellStyle =
                    'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--border-strong)]';

                  if (inFound) {
                    cellStyle =
                      'bg-[var(--success-soft)] text-[var(--success-soft-text)] font-extrabold shadow-xs scale-95 border-[var(--success)]';
                  } else if (selected) {
                    cellStyle =
                      'bg-[var(--primary)] text-[var(--on-primary)] font-extrabold border-[var(--primary)] ring-2 ring-[var(--focus-ring)] scale-105';
                  }

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => handleCellClick(r, c)}
                      className={`w-10 h-10 rounded-xl text-base font-bold font-amiri flex items-center justify-center transition-all cursor-pointer border select-none ${cellStyle}`}
                    >
                      {letter}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Selected letters preview & clear */}
          {selectedCells.length > 0 && (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--warning-soft)] border border-[var(--warning-soft-border)] text-xs">
              <span className="font-bold font-amiri text-sm text-[var(--warning-soft-text)]">
                الكلمة المحددة: {selectedCells.map(([r, c]) => currentPuzzle.grid[r][c]).join('')}
              </span>
              <button
                type="button"
                onClick={handleClearSelection}
                className="text-xs font-bold text-[var(--danger)] hover:underline cursor-pointer"
              >
                إلغاء التحديد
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
              أحسنت! وجدت جميع الكلمات
            </h3>
            <p className="text-sm text-[var(--text-muted)]">
              اكتملت شبكة {currentPuzzle.themeAr} بنجاح
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
            <div className="p-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
              <span className="text-xs text-[var(--text-muted)] block">الكلمات المكتشفة</span>
              <span className="text-lg font-bold font-mono text-[var(--accent-fg)]">
                {currentPuzzle.words.length} / {currentPuzzle.words.length}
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
              onClick={handleNextPuzzle}
              className="min-h-[46px] px-5 py-2 rounded-xl bg-[var(--surface-muted)] hover:bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] font-bold text-sm flex items-center gap-2 cursor-pointer transition-all"
            >
              <span>الشبكة التالية</span>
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
