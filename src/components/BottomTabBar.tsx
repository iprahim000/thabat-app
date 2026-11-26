import React from 'react';
import { BookOpen, Target, HeartHandshake } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ScreenId } from '../types';

export const BottomTabBar: React.FC = () => {
  const { currentScreen, navigateTo, t, quranFocusMode } = useApp();

  // Exactly 3 equal tabs:
  // 1. المصحف (Quran)
  // 2. ثباتي (Main Unified Dashboard)
  // 3. المسبحة (Rosary / Dhikr)
  const tabs: { id: ScreenId; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'quran', label: t('quranTab'), icon: BookOpen },
    { id: 'thabati', label: t('thabati'), icon: Target },
    { id: 'dhikr', label: t('dhikr'), icon: HeartHandshake },
  ];

  const isHiddenByFocus = currentScreen === 'quran' && quranFocusMode;

  return (
    <nav
      aria-label="Bottom Navigation"
      className={`fixed bottom-0 inset-x-0 z-[var(--z-tabbar,40)] w-full bg-[var(--nav-bg)] border-t border-[var(--nav-border)] py-1 px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-md transition-all duration-300 ${
        isHiddenByFocus
          ? 'translate-y-full opacity-0 pointer-events-none transform'
          : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="mx-auto flex w-full max-w-lg items-stretch justify-around px-0.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentScreen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateTo(tab.id)}
              className={`flex-1 min-w-[44px] sm:min-w-[48px] basis-0 flex flex-col items-center justify-center min-h-[48px] py-1 px-0.5 rounded-xl transition-all relative cursor-pointer font-tajawal focus:outline-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                isActive
                  ? 'text-[var(--nav-active-fg)] font-bold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <div
                className={`p-1 min-[360px]:p-1.5 rounded-lg transition-transform ${
                  isActive
                    ? 'bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)] border border-[var(--nav-active-border)] scale-105 shadow-2xs'
                    : 'bg-transparent text-current'
                }`}
              >
                <Icon className="w-4 h-4 min-[360px]:w-5 min-[360px]:h-5 shrink-0" />
              </div>
              <span className="text-[10px] min-[360px]:text-[11px] leading-tight text-center truncate whitespace-nowrap mt-0.5 font-medium max-w-full">
                {tab.label}
              </span>
              {isActive && (
                <span className="absolute bottom-0 w-1.5 h-1.5 rounded-full bg-[var(--nav-active-fg)]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
