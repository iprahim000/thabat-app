import React, { useState } from 'react';
import {
  Hand,
  BookOpen,
  Sparkles,
  Moon,
  Heart,
  GraduationCap,
  ShieldCheck,
  Compass,
  Check,
  Target,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GOALS } from '../data/initialData';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Hand,
  BookOpen,
  Sparkles,
  Moon,
  Heart,
  GraduationCap,
  ShieldCheck,
  Compass,
};

export const OnboardingScreen: React.FC = () => {
  const { profile, updateProfile, navigateTo, goBack, t, lang } = useApp();
  const [selectedGoal, setSelectedGoal] = useState<string>(profile.selectedGoal || 'salah');

  const handleSave = () => {
    updateProfile({ selectedGoal });
    goBack();
  };

  return (
    <div className="space-y-6 pb-6">
      
      {/* Hero Welcome */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white rounded-3xl p-6 sm:p-8 text-center shadow-md relative overflow-hidden">
        <h2 className="text-3xl sm:text-4xl font-amiri font-bold mb-2">
          {t('appName')}
        </h2>
        <p className="text-xs sm:text-sm text-emerald-100 max-w-md mx-auto">
          {t('tagline')}
        </p>
      </div>

      {/* Goal Question */}
      <div className="text-center space-y-1">
        <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
          {lang === 'ar' ? 'ما هو تركيزك الإيماني الأساسي؟' : 'What is your primary spiritual focus?'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {lang === 'ar'
            ? 'اختر هدفك لتهيئة الأوراد والعادات اليومية المناسبة، ويمكنك تغييره في أي وقت'
            : 'Select your focus to tailor your daily reminders and habits. You can adjust anytime.'}
        </p>
      </div>

      {/* Goals Grid (8 goals from user snippet) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {GOALS.map((goal) => {
          const Icon = ICON_MAP[goal.icon] || Compass;
          const isSelected = selectedGoal === goal.id;

          return (
            <div
              key={goal.id}
              onClick={() => setSelectedGoal(goal.id)}
              className={`p-4 sm:p-5 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                isSelected
                  ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 shadow-sm ring-2 ring-emerald-500/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    isSelected
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                {isSelected && (
                  <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base">
                  {lang === 'ar' ? goal.nameAr : goal.nameEn}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                  {lang === 'ar' ? goal.descriptionAr : goal.descriptionEn}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Save Button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={handleSave}
          className="w-full py-3.5 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-base shadow-md transition-all active:scale-[0.99] cursor-pointer"
        >
          {lang === 'ar' ? 'تأكيد وحفظ الهدف' : 'Save & Confirm Goal'}
        </button>
      </div>

    </div>
  );
};
