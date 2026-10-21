import React from 'react';
import { Trophy, CheckCircle, Check, Flame, Calendar, Sparkles, BookOpen, Moon, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ChallengesScreen: React.FC = () => {
  const {
    challenges,
    toggleChallengeDay,
    completeNextChallengeDay,
    startChallenge,
    navigateTo,
    t,
    lang,
  } = useApp();

  return (
    <div className="space-y-6 pb-6 font-tajawal">
      
      {/* Challenges Header Banner */}
      <div className="bg-gradient-to-br from-[#123F35] via-[#164E41] to-[#0D3028] text-white rounded-3xl p-6 sm:p-7 shadow-md relative overflow-hidden border border-[#D8BD7B]/30 font-tajawal">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#1D5B4D]/70 text-[#FAF4EB] border border-[#D8BD7B]/30 backdrop-blur-md">
            <Trophy className="w-3.5 h-3.5 text-[#D8BD7B]" />
            <span>{t('allChallenges')}</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FAF4EB]">
            {lang === 'ar' ? 'التحديات الإيمانية المباركة' : 'Spiritual Habit Challenges'}
          </h2>

          <p className="text-xs sm:text-sm text-emerald-100/90 max-w-lg leading-relaxed">
            {lang === 'ar'
              ? 'تحديات محددة المدة لبناء عادات إيمانية راسخة، وتجاوز العقبات بالهمة العالية والتدرج في الخير.'
              : 'Goal-oriented time-boxed challenges designed to solidify consistent Islamic habits.'}
          </p>
        </div>
      </div>

      {/* Challenges List */}
      <div className="space-y-4">
        {challenges.map((challenge) => {
          const isComplete = challenge.completedDays.length === challenge.daysTotal;
          const isStarted = Boolean(challenge.startedAt);
          const percent = Math.round((challenge.completedDays.length / challenge.daysTotal) * 100);

          return (
            <div
              key={challenge.id}
              className={`spiritual-card rounded-2xl p-5 sm:p-6 shadow-xs transition-all space-y-4 ${
                isComplete
                  ? 'border-[#D8BD7B] dark:border-emerald-700/60 ring-2 ring-[#D8BD7B]/20'
                  : 'border-[#E8DECF] dark:border-[#1E2D4A] hover:border-[#D8BD7B]/50'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-emerald-300 border border-[#D8BD7B]/30 font-mono">
                      {challenge.daysTotal} {t('days')}
                    </span>
                    
                    {isComplete ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{t('completedChallenge')}</span>
                      </span>
                    ) : isStarted ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FAF6EE] dark:bg-emerald-950/70 text-[#123F35] dark:text-emerald-300 border border-[#D8BD7B]/30">
                        <Flame className="w-3.5 h-3.5 text-[#D8BD7B]" />
                        <span>{t('activeChallenge')}</span>
                      </span>
                    ) : null}

                    {challenge.category === 'quran' && (
                      <button
                        type="button"
                        onClick={() => navigateTo('quran')}
                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F4EBDD] dark:bg-[#15223E] border border-[#D8BD7B]/40 text-[#123F35] dark:text-[#D8BD7B] rounded-xl text-xs font-bold hover:bg-[#EADBCC] cursor-pointer"
                        title="فتح المصحف الشريف"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#123F35] dark:text-[#D8BD7B]" />
                        <span>{lang === 'ar' ? 'فتح المصحف' : 'Open Mushaf'}</span>
                      </button>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-[#123F35] dark:text-[#F1F5F9]">
                    {lang === 'ar' ? challenge.titleAr : challenge.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-[#5A6D65] dark:text-[#94A3B8]">
                    {lang === 'ar' ? challenge.descriptionAr : challenge.description}
                  </p>

                  {challenge.startedAt && (
                    <div className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1 pt-0.5 font-mono">
                      <Calendar className="w-3 h-3" />
                      <span>{t('startedDate')}: {challenge.startedAt}</span>
                    </div>
                  )}
                </div>

                {/* Primary Action Button */}
                <div className="shrink-0 flex items-center gap-2">
                  {!isStarted ? (
                    <button
                      type="button"
                      onClick={() => startChallenge(challenge.id)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#123F35] hover:bg-[#195447] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#FAF4EB] font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Flame className="w-3.5 h-3.5 text-[#D8BD7B]" />
                      <span>{t('startChallenge')}</span>
                    </button>
                  ) : !isComplete ? (
                    <button
                      type="button"
                      onClick={() => completeNextChallengeDay(challenge.id)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EADBCC] dark:bg-[#15223E] hover:bg-[#D8BD7B]/40 text-[#123F35] dark:text-emerald-200 border border-[#D8BD7B]/30 font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>{t('markDayDone')}</span>
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Progress Bar & Day Status */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#5A6D65] dark:text-[#94A3B8] mb-1.5">
                  <span>{t('challengeProgress')}</span>
                  <span className="text-[#123F35] dark:text-emerald-400 font-mono font-bold">
                    <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                      {challenge.completedDays.length} / {challenge.daysTotal}
                    </span>{' '}
                    {t('days')} ({percent}%)
                  </span>
                </div>
                <div className="w-full bg-[#EADBCC]/50 dark:bg-[#1E2D4A] h-2.5 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${percent}%` }}
                    className="h-full bg-gradient-to-r from-[#123F35] to-[#2D836E] dark:from-emerald-600 dark:to-teal-500 rounded-full transition-all duration-300"
                  />
                </div>
              </div>

              {/* Interactive Day Circles */}
              <div className="pt-2">
                <div className="text-xs font-semibold text-[#123F35] dark:text-slate-300 mb-2">
                  {lang === 'ar' ? 'انقر على اليوم لتوثيق الإنجاز:' : 'Tap day to mark progress:'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: challenge.daysTotal }, (_, i) => i + 1).map((dayNum) => {
                    const isDayDone = challenge.completedDays.includes(dayNum);
                    return (
                      <button
                        key={dayNum}
                        type="button"
                        onClick={() => toggleChallengeDay(challenge.id, dayNum)}
                        className={`min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl flex items-center justify-center font-bold text-xs transition-all cursor-pointer font-mono ${
                          isDayDone
                            ? 'bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs scale-105'
                            : 'bg-[#FAF6EE] dark:bg-[#15223E] text-[#5A6D65] dark:text-[#94A3B8] border border-[#E8DECF] dark:border-[#1E2D4A] hover:bg-[#EADBCC]'
                        }`}
                        title={`Day ${dayNum}`}
                      >
                        {isDayDone ? <Check className="w-4 h-4 stroke-[3]" /> : dayNum}
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};
