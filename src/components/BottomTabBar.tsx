import React from 'react';
import { Sparkles, User, BookOpen, Target, HeartHandshake } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ScreenId } from '../types';

export const BottomTabBar: React.FC = () => {
  const { currentScreen, navigateTo, t, quranFocusMode } = useApp();

  // Exactly 5 clean tabs requested:
  // 1. المصحف الشريف (Quran)
  // 2. المساعد الذكي (AI Assistant)
  // 3. ثباتي (Main Unified Dashboard)
  // 4. المسبحة (Rosary / Dhikr)
  // 5. حسابي (Profile)
  const tabs: { id: ScreenId; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'quran', label: t('quranMushaf'), icon: BookOpen },
    { id: 'assistant', label: t('assistant'), icon: Sparkles },
    { id: 'thabati', label: t('thabati'), icon: Target },
    { id: 'dhikr', label: t('dhikr'), icon: HeartHandshake },
    { id: 'account', label: t('myAccount'), icon: User },
  ];

  const isHiddenByFocus = currentScreen === 'quran' && quranFocusMode;

  return (
    <nav
      className={`fixed bottom-0 inset-x-0 z-50 w-full bg-[#FAF6EE]/95 dark:bg-[#0B1325]/95 backdrop-blur-lg border-t border-[#E8DECF] dark:border-[#1E2D4A] py-1 px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-lg transition-all duration-300 ${
        isHiddenByFocus
          ? 'translate-y-full opacity-0 pointer-events-none transform'
          : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="mx-auto flex w-full max-w-md items-stretch justify-between">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentScreen === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => navigateTo(tab.id)}
              className={`flex-1 min-w-[48px] basis-0 flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl transition-all relative cursor-pointer font-tajawal ${
                isActive
                  ? 'text-[#123F35] dark:text-emerald-400 font-bold'
                  : 'text-[#5A6D65] dark:text-[#94A3B8] hover:text-[#123F35] dark:hover:text-slate-200'
              }`}
            >
              <div
                className={`p-1.5 rounded-lg transition-transform ${
                  isActive
                    ? 'bg-[#EADBCC]/80 dark:bg-[#15223E] text-[#123F35] dark:text-emerald-400 border border-[#D8BD7B]/40 dark:border-emerald-500/30 scale-105 shadow-2xs'
                    : 'bg-transparent text-current'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
              </div>
              <span className="text-[10px] min-[360px]:text-[11px] leading-tight text-center line-clamp-2 break-words mt-0.5 font-medium max-w-full">
                {tab.label}
              </span>
              {isActive && (
                <span className="absolute bottom-0 w-1.5 h-1.5 rounded-full bg-[#123F35] dark:bg-emerald-400" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
