import React, { useState, useEffect } from 'react';
import {
  Brain,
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
  Award,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  loadGamesUserState,
  getLevelProgress,
  isDailyChallengeCompletedToday,
} from '../lib/gamesStorage';
import { GameId, LevelInfo, AchievementBadge } from '../types/games';
import { QuizGame } from '../components/games/QuizGame';
import { QuranVerseGame } from '../components/games/QuranVerseGame';
import { HadithGame } from '../components/games/HadithGame';
import { TrueFalseGame } from '../components/games/TrueFalseGame';
import { ArrangeEventsGame } from '../components/games/ArrangeEventsGame';
import { WordSearchGame } from '../components/games/WordSearchGame';
import { WhoIsProphetGame } from '../components/games/WhoIsProphetGame';
import { DailyChallengeGame } from '../components/games/DailyChallengeGame';
import { GamesProgressModal } from '../components/games/GamesProgressModal';
import { LevelUpCelebrationModal } from '../components/games/LevelUpCelebrationModal';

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
    iconBg: 'bg-[var(--icon-tile-bg)]',
    iconColor: 'text-[var(--icon-fg)]',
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
    iconBg: 'bg-[var(--icon-tile-bg)]',
    iconColor: 'text-[var(--icon-fg)]',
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
    iconBg: 'bg-[var(--icon-tile-bg)]',
    iconColor: 'text-[var(--icon-fg)]',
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
    iconBg: 'bg-[var(--icon-tile-bg)]',
    iconColor: 'text-[var(--icon-fg)]',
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
    iconBg: 'bg-[var(--icon-tile-bg)]',
    iconColor: 'text-[var(--icon-fg)]',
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
    iconBg: 'bg-[var(--icon-tile-bg)]',
    iconColor: 'text-[var(--icon-fg)]',
  },
];

export const GamesScreen: React.FC = () => {
  const { lang, navigateTo, canGoBack, goBack } = useApp();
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

  const handleBack = () => {
    if (canGoBack) {
      goBack();
    } else {
      navigateTo('thabati');
    }
  };

  return (
    <div className="space-y-6 pb-6 font-tajawal">
      {/* Top Breadcrumb & Page Title Banner */}
      <div
        className="rounded-3xl p-6 sm:p-7 shadow-md relative overflow-hidden border border-[var(--hero-border)] font-tajawal"
        style={{ background: 'var(--hero-bg)', color: 'var(--on-hero)' }}
      >
        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--hero-pill-bg)] hover:opacity-90 text-[var(--hero-pill-text)] text-xs font-bold transition-all border border-[var(--hero-pill-border)] cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              <span>{isAr ? 'الرجوع للرئيسية' : 'Back to Home'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowProgressModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--hero-pill-bg)] hover:opacity-90 text-[var(--hero-pill-text)] text-xs font-bold transition-all border border-[var(--hero-pill-border)] cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span>{isAr ? 'سجل الأوسمة' : 'Badges & Stats'}</span>
            </button>
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold bg-[var(--hero-pill-bg)] text-[var(--hero-pill-text)] border border-[var(--hero-pill-border)]">
              <Brain className="w-3.5 h-3.5" />
              <span>{isAr ? 'مكتبة الألعاب التعليمية' : 'Educational Games Library'}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--on-hero)]">
              {isAr ? 'الأسئلة والتحديات' : 'Quizzes & Challenges'}
            </h1>

            <p className="text-xs sm:text-sm text-[var(--on-hero-muted)] max-w-lg leading-relaxed">
              {isAr
                ? 'اختبر معلوماتك واكتسب معرفة جديدة عبر 8 ألعاب إيمانية تعليمية موثقة.'
                : 'Test your knowledge and gain new wisdom across 8 authentic educational faith games.'}
            </p>
          </div>

          {/* Level Progress Inside Hero Banner */}
          <div className="pt-2 border-t border-[var(--hero-pill-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[var(--hero-pill-bg)] border border-[var(--hero-pill-border)] flex items-center justify-center font-bold text-[var(--hero-pill-text)]">
                {levelProgress.currentLevel.level}
              </div>
              <div>
                <span className="font-bold text-[var(--on-hero)] block">
                  المستوى {levelProgress.currentLevel.level}: {levelProgress.currentLevel.titleAr}
                </span>
                <span className="text-[var(--on-hero-muted)] text-[11px] font-mono">
                  {userState.totalXp} XP • {levelProgress.nextLevel ? `متبقي ${levelProgress.xpRequiredForNext} XP للمستوى التالي` : 'الحد الأقصى'}
                </span>
              </div>
            </div>

            <div className="w-full sm:w-48 bg-[var(--hero-pill-bg)] h-2 rounded-full overflow-hidden">
              <div
                style={{ width: `${levelProgress.percent}%` }}
                className="h-full bg-[var(--on-hero)] rounded-full transition-all duration-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Featured Daily Challenge Card */}
      <div
        onClick={() => setActiveGameId('daily-challenge')}
        className={`bg-[var(--surface)] p-5 rounded-2xl sm:rounded-3xl border transition-all cursor-pointer relative overflow-hidden group shadow-xs ${
          dailyDone
            ? 'border-[var(--success)]/40 bg-[var(--success-soft)]/30'
            : 'border-[var(--border-strong)] hover:bg-[var(--surface-2)]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-[var(--text)]">
                  {isAr ? 'تحدي اليوم الإيماني' : 'Faith Daily Challenge'}
                </h3>
                {dailyDone ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--success-soft)] text-[var(--success-soft-text)] shadow-2xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                    <span>مكتمل اليوم</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                    <Sparkles className="w-3 h-3" />
                    <span>+30 XP مكافأة</span>
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] line-clamp-1 mt-0.5">
                {dailyDone
                  ? 'أحسنت! أتممت أسئلة اليوم. يمكنك إعادة التدرب ومراجعة المسائل.'
                  : '5 أسئلة منوعة تنتظرك في القرآن والحديث والسيرة والعقيدة والأخلاق.'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-fg)] group-hover:underline">
              <span>{dailyDone ? 'مراجعة التحدي' : 'ابدأ التحدي الآن'}</span>
              <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            </span>
          </div>
        </div>
      </div>

      {/* Grid of All 8 Educational Games */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-[var(--text)] font-tajawal">
            {isAr ? 'جميع الألعاب والتحديات (8 ألعاب)' : 'All Games & Challenges (8 Games)'}
          </h2>
          <span className="text-xs text-[var(--text-muted)] font-tajawal">
            {isAr ? 'اختر لعبة وابدأ الآن' : 'Choose a game to play'}
          </span>
        </div>

        <div className="grid grid-cols-1 min-[340px]:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {ALL_GAMES.map((game) => {
            const GameIcon = game.icon;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => setActiveGameId(game.id)}
                className="bg-[var(--surface)] min-h-[105px] p-4 rounded-2xl flex flex-col justify-between gap-3 hover:border-[var(--border-strong)] transition-all cursor-pointer group text-start active:scale-98 border border-[var(--border)] shadow-2xs overflow-hidden"
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div
                    className={`w-10 h-10 rounded-xl ${game.iconBg} ${game.iconColor} border border-[var(--border-subtle)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
                  >
                    <GameIcon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)] truncate max-w-[130px]">
                    {isAr ? game.tagAr : game.tagEn}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[var(--text)] font-tajawal group-hover:text-[var(--accent-fg)] transition-colors">
                    {isAr ? game.titleAr : game.titleEn}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] font-tajawal line-clamp-2 mt-1 leading-snug">
                    {isAr ? game.descriptionAr : game.descriptionEn}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] w-full text-xs font-bold text-[var(--accent-fg)]">
                  <span>{isAr ? 'العب الآن' : 'Play Now'}</span>
                  <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180 group-hover:-translate-x-1 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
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
    </div>
  );
};
