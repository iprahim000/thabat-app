import React from 'react';
import {
  Shield,
  Sparkles,
  Moon,
  HeartHandshake,
  Scale,
  Users,
  Award,
  Layers,
} from 'lucide-react';
import { HadithCategoryMeta } from '../../data/hadithData';

interface HadithCategoryCardProps {
  category: HadithCategoryMeta;
  count: number;
  isSelected: boolean;
  onClick: () => void;
  isAr?: boolean;
}

export const HadithCategoryCard: React.FC<HadithCategoryCardProps> = ({
  category,
  count,
  isSelected,
  onClick,
  isAr = true,
}) => {
  const getIcon = () => {
    switch (category.iconName) {
      case 'Shield':
        return <Shield className="w-5 h-5 shrink-0" />;
      case 'Sparkles':
        return <Sparkles className="w-5 h-5 shrink-0" />;
      case 'Moon':
        return <Moon className="w-5 h-5 shrink-0" />;
      case 'HeartHandshake':
        return <HeartHandshake className="w-5 h-5 shrink-0" />;
      case 'Scale':
        return <Scale className="w-5 h-5 shrink-0" />;
      case 'Users':
        return <Users className="w-5 h-5 shrink-0" />;
      case 'Award':
        return <Award className="w-5 h-5 shrink-0" />;
      default:
        return <Layers className="w-5 h-5 shrink-0" />;
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[72px] p-3.5 rounded-2xl border text-right transition-all flex flex-col justify-between gap-1.5 cursor-pointer relative select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
        isSelected
          ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)] shadow-md'
          : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]'
      }`}
    >
      <div className="flex items-center justify-between w-full">
        <div
          className={`p-2 rounded-xl transition-colors ${
            isSelected
              ? 'bg-[var(--on-primary)]/15 text-[var(--on-primary)]'
              : 'bg-[var(--icon-tile-bg)] text-[var(--icon-fg)]'
          }`}
        >
          {getIcon()}
        </div>
        <span
          className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
            isSelected
              ? 'bg-[var(--on-primary)]/15 text-[var(--on-primary)]'
              : 'bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)]'
          }`}
        >
          {count} {isAr ? 'حديث' : 'hadith'}
        </span>
      </div>

      <div className="mt-1 w-full text-right">
        <h3 className="font-bold text-xs sm:text-sm font-tajawal truncate leading-snug">
          {isAr ? category.nameAr : category.nameEn}
        </h3>
        <p
          className={`text-[10px] font-tajawal truncate mt-0.5 ${
            isSelected ? 'text-[var(--on-primary)]/80' : 'text-[var(--text-muted)]'
          }`}
        >
          {isAr ? category.descriptionAr : category.nameEn}
        </p>
      </div>
    </button>
  );
};

export default HadithCategoryCard;
