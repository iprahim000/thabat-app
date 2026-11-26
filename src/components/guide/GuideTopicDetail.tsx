import React from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Info,
  BookOpen,
} from 'lucide-react';
import { GuideTopic } from '../../data/guide/types';

interface GuideTopicDetailProps {
  topic: GuideTopic;
  categoryTitle?: string;
  onBack: () => void;
  isAr?: boolean;
}

export const GuideTopicDetail: React.FC<GuideTopicDetailProps> = ({
  topic,
  categoryTitle,
  onBack,
  isAr = true,
}) => {
  const title = isAr ? topic.titleAr : topic.titleEn;
  const summary = isAr ? topic.summaryAr : topic.summaryEn;
  const steps = isAr ? topic.stepsAr || [] : topic.stepsEn || [];
  const notes = isAr ? topic.notesAr || [] : topic.notesEn || [];

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Top Navigation & Breadcrumb */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] text-xs sm:text-sm font-bold text-[var(--text)] transition-all cursor-pointer shadow-xs"
          aria-label={isAr ? 'العودة للقائمة' : 'Back to list'}
        >
          {isAr ? <ArrowRight className="w-4 h-4 text-[var(--primary)]" /> : <ArrowLeft className="w-4 h-4 text-[var(--primary)]" />}
          <span>{isAr ? 'الرجوع للقائمة' : 'Back to topics'}</span>
        </button>

        {categoryTitle && (
          <span className="text-xs font-medium text-[var(--text-muted)] truncate max-w-[180px]">
            {categoryTitle}
          </span>
        )}
      </div>

      {/* Topic Header Card */}
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--accent-soft)] text-[var(--accent-soft-text)] border border-[var(--border)]">
            <BookOpen className="w-3 h-3" />
            <span>{isAr ? 'شرح خطوة بخطوة' : 'Step-by-Step Guide'}</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--text)] leading-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
            {summary}
          </p>
        </div>
      </div>

      {/* Numbered Steps Section */}
      {steps.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs sm:text-sm font-bold text-[var(--text)] px-1 flex items-center gap-2">
            <span>{isAr ? 'خطوات التنفيذ المباشرة:' : 'Direct Action Steps:'}</span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)]">
              {steps.length} {isAr ? 'خطوات' : 'steps'}
            </span>
          </h3>

          <div className="space-y-2.5">
            {steps.map((step, idx) => (
              <div
                key={idx}
                className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 shadow-xs flex items-start gap-3.5"
              >
                <div className="flex items-center justify-center w-7 h-7 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] font-bold font-mono text-xs shrink-0 border border-[var(--border)]">
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                  <p className="text-xs sm:text-sm font-medium text-[var(--text)] leading-relaxed">
                    {step}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notes & Tips Section */}
      {notes.length > 0 && (
        <div className="p-4 rounded-2xl bg-[var(--warning-soft)] border border-[var(--border)] space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--warning-soft-text)]">
            <Info className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تنبيه وأمانة علمية:' : 'Important Note:'}</span>
          </div>
          <div className="space-y-1.5 text-xs text-[var(--text-muted)] leading-relaxed ps-6">
            {notes.map((note, idx) => (
              <p key={idx}>{note}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
