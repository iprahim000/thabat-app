import React from 'react';
import { X, Award, RotateCcw, Home, Sparkles } from 'lucide-react';
import { ModalShell } from '../ui/ModalShell';

interface GameModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  titleAr: string;
  titleEn: string;
  icon: React.ReactNode;
  currentStep?: number;
  totalSteps?: number;
  score?: number;
  xpEarned?: number;
  children: React.ReactNode;
}

export const GameModalShell: React.FC<GameModalShellProps> = ({
  isOpen,
  onClose,
  titleAr,
  titleEn,
  icon,
  currentStep,
  totalSteps,
  score,
  xpEarned,
  children,
}) => {
  if (!isOpen) return null;

  const progressPercent =
    currentStep !== undefined && totalSteps !== undefined && totalSteps > 0
      ? Math.round(((currentStep + 1) / totalSteps) * 100)
      : 0;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      variant="sheet"
      maxWidthClass="max-w-2xl"
      title={
        <div className="flex items-center justify-between gap-3 w-full pr-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border)] flex items-center justify-center shrink-0">
              {icon}
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[var(--text)] font-tajawal truncate">
                {titleAr}
              </h2>
              <p className="text-xs text-[var(--text-muted)] font-tajawal truncate">
                {titleEn}
              </p>
            </div>
          </div>

          {score !== undefined && (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)] text-xs font-bold font-mono">
              <Award className="w-4 h-4 text-[var(--accent-fg)]" />
              <span>{score}</span>
              {totalSteps !== undefined && <span className="opacity-70">/{totalSteps}</span>}
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Step progress bar if applicable */}
        {totalSteps !== undefined && currentStep !== undefined && totalSteps > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)] font-tajawal">
              <span>
                السؤال {currentStep + 1} من {totalSteps}
              </span>
              <span className="font-mono">{progressPercent}%</span>
            </div>
            <div className="w-full bg-[var(--surface-2)] h-2 rounded-full overflow-hidden">
              <div
                style={{ width: `${progressPercent}%` }}
                className="h-full bg-[var(--primary)] rounded-full transition-all duration-300"
              />
            </div>
          </div>
        )}

        {/* Content body */}
        <div className="min-h-[300px]">{children}</div>
      </div>
    </ModalShell>
  );
};
