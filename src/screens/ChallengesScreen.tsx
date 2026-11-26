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
      <div
        className="rounded-3xl p-6 sm:p-7 shadow-md relative overflow-hidden border border-[var(--hero-border)] font-tajawal"
        style={{ background: 'var(--hero-bg)', color: 'var(--on-hero)' }}
      >
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--hero-pill-bg)] text-[var(--hero-pill-text)] border border-[var(--hero-pill-border)]">
            <Trophy className="w-3.5 h-3.5" />
            <span>{t('allChallenges')}</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--on-hero)]">
            {lang === 'ar' ? 'التحديات الإيمانية المباركة' : 'Spiritual Habit Challenges'}
          </h2>

          <p className="text-xs sm:text-sm text-[var(--on-hero-muted)] max-w-lg leading-relaxed">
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
              className={`bg-[var(--surface)] rounded-2xl p-5 sm:p-6 shadow-xs transition-all space-y-4 border ${
                isComplete
                  ? 'border-[var(--border-strong)] ring-2 ring-[var(--focus-ring)]/20'
                  : 'border-[var(--border)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)] font-mono">
                      {challenge.daysTotal} {t('days')}
                    </span>
                    
                    {isComplete ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--primary)] text-[var(--on-primary)] shadow-xs">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{t('completedChallenge')}</span>
                      </span>
                    ) : isStarted ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--accent-soft)] text-[var(--accent-soft-text)] border border-[var(--border)]">
                        <Flame className="w-3.5 h-3.5 text-[var(--accent-fg)]" />
                        <span>{t('activeChallenge')}</span>
                      </span>
                    ) : null}

                    {challenge.category === 'quran' && (
                      <button
                        type="button"
                        onClick={() => navigateTo('quran')}
                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-[var(--accent-soft)] border border-[var(--border)] text-[var(--accent-soft-text)] rounded-xl text-xs font-bold hover:bg-[var(--surface-2)] cursor-pointer"
                        title="فتح المصحف الشريف"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[var(--icon-fg)]" />
                        <span>{lang === 'ar' ? 'فتح المصحف' : 'Open Mushaf'}</span>
                      </button>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-[var(--text)]">
                    {lang === 'ar' ? challenge.titleAr : challenge.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                    {lang === 'ar' ? challenge.descriptionAr : challenge.description}
                  </p>

                  {challenge.startedAt && (
                    <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-1 pt-0.5 font-mono">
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
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>{t('startChallenge')}</span>
                    </button>
                  ) : !isComplete ? (
                    <button
                      type="button"
                      onClick={() => completeNextChallengeDay(challenge.id)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--accent-soft)] hover:bg-[var(--surface-2)] text-[var(--accent-soft-text)] border border-[var(--border)] font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>{t('markDayDone')}</span>
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Progress Bar & Day Status */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                  <span>{t('challengeProgress')}</span>
                  <span className="text-[var(--accent-fg)] font-mono font-bold">
                    <span dir="ltr" className="inline-block" style={{ unicodeBidi: 'isolate' }}>
                      {challenge.completedDays.length} / {challenge.daysTotal}
                    </span>{' '}
                    {t('days')} ({percent}%)
                  </span>
                </div>
                <div className="w-full bg-[var(--surface-2)] border border-[var(--border-subtle)] h-2.5 rounded-full overflow-hidden">
                  <div
                    style={{ width: `${percent}%` }}
                    className="h-full bg-[var(--primary)] rounded-full transition-all duration-300"
                  />
                </div>
              </div>

              {/* Interactive Day Circles */}
              <div className="pt-2">
                <div className="text-xs font-semibold text-[var(--text)] mb-2">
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
                            ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs scale-105'
                            : 'bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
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

export default ChallengesScreen;
