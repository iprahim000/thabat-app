import React, { useState, useEffect } from 'react';
import {
  Gamepad2,
  BookOpen,
  BookMarked,
  CheckCircle,
  Calendar,
  Search,
  HelpCircle,
  Sparkles,
  Trophy,
  ArrowRight,
  ChevronLeft,
  Check,
  Flame,
  Award,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  loadGamesUserState,
  getLevelProgress,
  isDailyChallengeCompletedToday,
} from '../../lib/gamesStorage';
import { GameId, LevelInfo, AchievementBadge } from '../../types/games';
import { QuizGame } from './QuizGame';
import { QuranVerseGame } from './QuranVerseGame';
import { HadithGame } from './HadithGame';
import { TrueFalseGame } from './TrueFalseGame';
import { ArrangeEventsGame } from './ArrangeEventsGame';
import { WordSearchGame } from './WordSearchGame';
import { WhoIsProphetGame } from './WhoIsProphetGame';
import { DailyChallengeGame } from './DailyChallengeGame';
import { GamesProgressModal } from './GamesProgressModal';
import { LevelUpCelebrationModal } from './LevelUpCelebrationModal';

interface GameCardMeta {
  id: GameId;
  titleAr: string;
  titleEn: string;
  tagAr: string;
  tagEn: string;
  descriptionAr: string;
  descriptionEn: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
}

const ALL_GAMES: GameCardMeta[] = [
  {
    id: 'daily-challenge',
    titleAr: 'تحدي اليوم',
    titleEn: 'Daily Challenge',
    tagAr: 'متجدد يومياً • 5 أسئلة',
    tagEn: 'Daily • 5 Questions',
    descriptionAr: 'خمسة أسئلة منوعة بين القرآن والحديث والسيرة والآداب تتجدد يومياً.',
    descriptionEn: 'Five balanced daily questions across Quran, Hadith, Sirah, and manners.',
    icon: Calendar,
    iconBg: 'bg-[var(--warning-soft)]',
    iconColor: 'text-[var(--warning-soft-text)]',
  },
  {
    id: 'knowledge-quiz',
    titleAr: 'اختبر معلوماتك',
    titleEn: 'Knowledge Quiz',
    tagAr: 'عقيدة وفقه وتاريخ',
    tagEn: 'Creed & History',
    descriptionAr: 'اختبارات متعددة الخيارات مع شروح تعليمية موثقة.',
    descriptionEn: 'Multiple-choice quiz covering Islamic beliefs, worship, and history.',
    icon: BookOpen,
    iconBg: 'bg-[var(--icon-tile-bg)]',
    iconColor: 'text-[var(--icon-fg)]',
  },
  {
    id: 'quran-verse',
    titleAr: 'أكمل الآية',
    titleEn: 'Complete the Verse',
    tagAr: 'آيات الذكر الحكيم',
    tagEn: 'Quranic Verses',
    descriptionAr: 'أكمل الكلمة الناقصة في الآية الكريمة واكتشف رسمها الكامل وضبطها.',
    descriptionEn: 'Choose the missing word from verified authentic Quranic verses.',
    icon: Sparkles,
    iconBg: 'bg-[var(--accent-soft)]',
    iconColor: 'text-[var(--accent-soft-text)]',
  },
  {
    id: 'hadith-complete',
    titleAr: 'أكمل الحديث',
    titleEn: 'Complete the Hadith',
    tagAr: 'السنة النبوية الموثقة',
    tagEn: 'Verified Hadith',
    descriptionAr: 'أحاديث صحيحة وحسنة مع ذكر الراوي والكتاب وتخريج الأئمة.',
    descriptionEn: 'Fill in missing words in authenticated prophetic traditions.',
    icon: BookMarked,
    iconBg: 'bg-[var(--success-soft)]',
    iconColor: 'text-[var(--success-soft-text)]',
  },
  {
    id: 'true-false',
    titleAr: 'صح أم خطأ؟',
    titleEn: 'True or False',
    tagAr: 'حقائق وأحكام',
    tagEn: 'Facts & Rulings',
    descriptionAr: 'ميز الصواب من الخطأ في عبارات دينية مع بيان المصادر المعتمدة.',
    descriptionEn: 'Validate religious statements with immediate sourced feedback.',
    icon: CheckCircle,
    iconBg: 'bg-[var(--icon-tile-bg)]',
    iconColor: 'text-[var(--icon-fg)]',
  },
  {
    id: 'arrange-events',
    titleAr: 'رتّب الأحداث',
    titleEn: 'Arrange Events',
    tagAr: 'السيرة والتاريخ',
    tagEn: 'Sirah & Milestones',
    descriptionAr: 'رتّب محطات السيرة النبوية والغزوات الكبرى في تسلسلها الزمني.',
    descriptionEn: 'Order pivotal Islamic historical events in their proper timeline.',
    icon: Trophy,
    iconBg: 'bg-[var(--warning-soft)]',
    iconColor: 'text-[var(--warning-soft-text)]',
  },
  {
    id: 'word-search',
    titleAr: 'ابحث عن الكلمة',
    titleEn: 'Word Search',
    tagAr: 'شبكة حروف عربية',
    tagEn: 'Arabic Letter Grid',
    descriptionAr: 'استكشف أسماء الأنبياء ومفردات القرآن والفضائل داخل شبكة الحروف.',
    descriptionEn: 'Find noble names and Quranic vocabulary in an interactive letter grid.',
    icon: Search,
    iconBg: 'bg-[var(--accent-soft)]',
    iconColor: 'text-[var(--accent-soft-text)]',
  },
  {
    id: 'who-is-prophet',
    titleAr: 'من هو النبي؟',
    titleEn: 'Who Is the Prophet?',
    tagAr: 'دلائل وقصص قرآنية',
    tagEn: 'Prophetic Clues',
    descriptionAr: 'استنتج اسم النبي الكريم من خلال دلائل وشواهد قرآنية متدرجة.',
    descriptionEn: 'Identify the prophet through progressive verified clues.',
    icon: HelpCircle,
    iconBg: 'bg-[var(--success-soft)]',
    iconColor: 'text-[var(--success-soft-text)]',
  },
];

export const FaithChallengesSection: React.FC = () => {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  const [userState, setUserState] = useState(() => loadGamesUserState());
  const [activeGameId, setActiveGameId] = useState<GameId | null>(null);
  const [showProgressModal, setShowProgressModal] = useState(false);

  // Level up / achievement celebration modal
  const [celebrationLevel, setCelebrationLevel] = useState<LevelInfo | null>(null);
  const [celebrationAchievements, setCelebrationAchievements] = useState<AchievementBadge[]>([]);

  useEffect(() => {
    const handleUpdate = () => {
      setUserState(loadGamesUserState());
    };
    window.addEventListener('thabat_games_state_changed', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('thabat_games_state_changed', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const levelProgress = getLevelProgress(userState.totalXp);
  const dailyDone = isDailyChallengeCompletedToday(userState);

  const handleReward = (
    xp: number,
    level: LevelInfo | null,
    achievements: AchievementBadge[]
  ) => {
    setUserState(loadGamesUserState());
    if (level || achievements.length > 0) {
      setCelebrationLevel(level);
      setCelebrationAchievements(achievements);
    }
  };

  return (
    <section aria-labelledby="faith-challenges-heading" className="space-y-4 pt-3 font-tajawal">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border)] flex items-center justify-center font-bold shrink-0 shadow-2xs">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="faith-challenges-heading"
              className="text-lg font-bold text-[var(--text)] font-tajawal truncate"
            >
              {isAr ? 'الأسئلة والتحديات' : 'Quizzes & Challenges'}
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-tajawal truncate">
              {isAr ? 'معرفة تنمو، وعلم ينفع.' : 'Knowledge that grows, and beneficial learning.'}
            </p>
          </div>
        </div>

        {/* Player Level & Stats trigger */}
        <button
          type="button"
          onClick={() => setShowProgressModal(true)}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--surface-muted)] hover:bg-[var(--surface-2)] border border-[var(--border)] text-xs font-bold text-[var(--text)] transition-all shadow-2xs cursor-pointer shrink-0"
        >
          <Award className="w-4 h-4 text-[var(--accent-fg)]" />
          <span>المستوى {levelProgress.currentLevel.level}: {levelProgress.currentLevel.titleAr}</span>
          <span className="font-mono text-[var(--primary)]">({userState.totalXp} XP)</span>
        </button>
      </div>

      {/* Featured Daily Challenge Banner */}
      <div
        onClick={() => setActiveGameId('daily-challenge')}
        className={`p-4 sm:p-5 rounded-2xl sm:rounded-3xl border transition-all cursor-pointer relative overflow-hidden group shadow-xs ${
          dailyDone
            ? 'border-[var(--success)]/40 bg-[var(--success-soft)]'
            : 'border-[var(--border-strong)] hover:border-[var(--primary)] bg-[var(--surface)]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[var(--text)]">
                  {isAr ? 'تحدي اليوم الإيماني' : 'Faith Daily Challenge'}
                </h3>
                {dailyDone ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--success-soft)] text-[var(--success-soft-text)] border border-[var(--success)]/30 shadow-2xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                    <span>مكتمل اليوم</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--warning-soft)] text-[var(--warning-soft-text)] border border-[var(--border)]">
                    <Sparkles className="w-3 h-3" />
                    <span>+30 XP مكافأة</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)] line-clamp-1 mt-0.5">
                {dailyDone
                  ? 'أحسنت! أتممت أسئلة اليوم. يمكنك إعادة التدرب ومراجعة المسائل.'
                  : '5 أسئلة منوعة تنتظرك في القرآن والحديث والسيرة والعقيدة والأخلاق.'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)] group-hover:underline">
              <span>{dailyDone ? 'مراجعة التحدي' : 'ابدأ التحدي الآن'}</span>
              <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            </span>
          </div>
        </div>
      </div>

      {/* Grid of All 8 Games */}
      <div className="grid grid-cols-1 min-[340px]:grid-cols-2 lg:grid-cols-4 gap-3">
        {ALL_GAMES.map((game) => {
          const GameIcon = game.icon;
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => setActiveGameId(game.id)}
              className="bg-[var(--surface)] min-h-[96px] p-3.5 sm:p-4 rounded-2xl flex flex-col justify-between gap-3 hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-98 border border-[var(--border)] shadow-2xs overflow-hidden"
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div
                  className={`w-9 h-9 rounded-xl ${game.iconBg} ${game.iconColor} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
                >
                  <GameIcon className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)] truncate max-w-[130px]">
                  {isAr ? game.tagAr : game.tagEn}
                </span>
              </div>

              <div>
                <h4 className="text-sm font-bold text-[var(--text)] font-tajawal group-hover:text-[var(--primary)] transition-colors">
                  {isAr ? game.titleAr : game.titleEn}
                </h4>
                <p className="text-[11px] text-[var(--text-muted)] font-tajawal line-clamp-2 mt-1 leading-snug">
                  {isAr ? game.descriptionAr : game.descriptionEn}
                </p>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-[var(--border-subtle)] w-full text-xs font-bold text-[var(--primary)]">
                <span>{isAr ? 'العب الآن' : 'Play Now'}</span>
                <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180 group-hover:-translate-x-1 transition-transform" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Game Modals */}
      {activeGameId === 'knowledge-quiz' && (
        <QuizGame
          isOpen={true}
          onClose={() => setActiveGameId(null)}
          onRewardAwarded={handleReward}
        />
      )}

      {activeGameId === 'quran-verse' && (
        <QuranVerseGame
          isOpen={true}
          onClose={() => setActiveGameId(null)}
          onRewardAwarded={handleReward}
        />
      )}

      {activeGameId === 'hadith-complete' && (
        <HadithGame
          isOpen={true}
          onClose={() => setActiveGameId(null)}
          onRewardAwarded={handleReward}
        />
      )}

      {activeGameId === 'true-false' && (
        <TrueFalseGame
          isOpen={true}
          onClose={() => setActiveGameId(null)}
          onRewardAwarded={handleReward}
        />
      )}

      {activeGameId === 'arrange-events' && (
        <ArrangeEventsGame
          isOpen={true}
          onClose={() => setActiveGameId(null)}
          onRewardAwarded={handleReward}
        />
      )}

      {activeGameId === 'word-search' && (
        <WordSearchGame
          isOpen={true}
          onClose={() => setActiveGameId(null)}
          onRewardAwarded={handleReward}
        />
      )}

      {activeGameId === 'who-is-prophet' && (
        <WhoIsProphetGame
          isOpen={true}
          onClose={() => setActiveGameId(null)}
          onRewardAwarded={handleReward}
        />
      )}

      {activeGameId === 'daily-challenge' && (
        <DailyChallengeGame
          isOpen={true}
          onClose={() => setActiveGameId(null)}
          onRewardAwarded={handleReward}
        />
      )}

      {/* Player Progress Modal */}
      <GamesProgressModal
        isOpen={showProgressModal}
        onClose={() => setShowProgressModal(false)}
      />

      {/* Level Up Celebratory Modal */}
      <LevelUpCelebrationModal
        level={celebrationLevel}
        achievements={celebrationAchievements}
        onClose={() => {
          setCelebrationLevel(null);
          setCelebrationAchievements([]);
        }}
      />
    </section>
  );
};
