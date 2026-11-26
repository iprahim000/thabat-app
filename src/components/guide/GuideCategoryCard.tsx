import React from 'react';
import {
  BookOpen,
  HeartHandshake,
  Target,
  Users,
  ShieldCheck,
  HelpCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { GuideCategory } from '../../data/guide/types';

interface GuideCategoryCardProps {
  category: GuideCategory;
  topicsCount: number;
  isSelected?: boolean;
  onClick: () => void;
  isAr?: boolean;
}

export const GuideCategoryCard: React.FC<GuideCategoryCardProps> = ({
  category,
  topicsCount,
  isSelected = false,
  onClick,
  isAr = true,
}) => {
  const getIcon = (name: string) => {
    switch (name) {
      case 'Clock':
        return <Clock className="w-5 h-5 text-[var(--primary)]" />;
      case 'BookOpen':
        return <BookOpen className="w-5 h-5 text-[var(--accent-fg)]" />;
      case 'HeartHandshake':
        return <HeartHandshake className="w-5 h-5 text-[var(--primary)]" />;
      case 'Target':
        return <Target className="w-5 h-5 text-[var(--success)]" />;
      case 'Users':
        return <Users className="w-5 h-5 text-[var(--icon-fg)]" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-5 h-5 text-[var(--success)]" />;
      case 'HelpCircle':
      default:
        return <HelpCircle className="w-5 h-5 text-[var(--accent-fg)]" />;
    }
  };

  const title = isAr ? category.titleAr : category.titleEn;
  const description = isAr ? category.descriptionAr : category.descriptionEn;
  const badge = isAr ? category.badgeAr : category.badgeEn;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group w-full text-start p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 min-h-[120px] shadow-xs active:scale-[0.98] ${
        isSelected
          ? 'bg-[var(--surface)] border-[var(--border-strong)] ring-2 ring-[var(--primary)]/20 shadow-md'
          : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]'
      }`}
      aria-label={`${title} - ${topicsCount} ${isAr ? 'موضوعات' : 'topics'}`}
    >
      <div className="flex items-center justify-between w-full">
        <div className="p-2.5 rounded-xl bg-[var(--icon-tile-bg)] border border-[var(--border)] group-hover:scale-105 transition-transform shrink-0">
          {getIcon(category.iconName)}
        </div>
        {badge && (
          <span className="text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-medium bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)]">
            {badge}
          </span>
        )}
      </div>

      <div className="space-y-1 w-full">
        <h3 className="font-bold text-xs sm:text-sm text-[var(--text)] group-hover:text-[var(--primary)] transition-colors line-clamp-1">
          {title}
        </h3>
        <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 leading-relaxed">
          {description}
        </p>
      </div>

      <div className="flex items-center justify-between w-full pt-1 border-t border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)]">
        <span>
          {topicsCount} {isAr ? 'موضوعاً' : 'topics'}
        </span>
        <div className="flex items-center gap-0.5 text-[var(--primary)] font-semibold">
          <span>{isAr ? 'تصفح' : 'Open'}</span>
          {isAr ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </div>
      </div>
    </button>
  );
};
