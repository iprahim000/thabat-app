import React from 'react';
import {
  Sparkles,
  BookOpen,
  Scale,
  NotebookPen,
  BookOpenText,
  BookMarked,
  ScrollText,
  ChevronLeft,
  ChevronRight,
  Library,
  HeartHandshake,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAsmaStorage, useSeerahStorage, useFiqhStorage, useTadabburJournal } from '../lib/libraryStorage';
import { ASMA_ALLAH_AL_HUSNA } from '../data/asmaAllahAlHusna';
import { SEERAH_BOOK_CHAPTERS } from '../data/seerah/seerahBookData';
import { FIQH_CATEGORIES } from '../data/fiqh/fiqhData';
import type { ScreenId } from '../types';

interface LibraryCardItem {
  id: string;
  screen: ScreenId;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  metaAr?: string;
  metaEn?: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const IslamicLibraryScreen: React.FC = () => {
  const { lang, isRTL, navigateTo } = useApp();
  const isAr = lang === 'ar';

  const { bookmarks: asmaBookmarks } = useAsmaStorage();
  const { completedChapters } = useSeerahStorage();
  const { completedTopics } = useFiqhStorage();
  const { entries: tadabburEntries } = useTadabburJournal();

  const coreSections: LibraryCardItem[] = [
    {
      id: 'asma-allah',
      screen: 'asma-allah',
      titleAr: 'أسماء الله الحسنى',
      titleEn: 'Names of Allah',
      subtitleAr: 'تعرّف على معاني الأسماء الحسنى وأدلتها وكيفية التعبّد بها.',
      subtitleEn: 'Explore the 99 Names of Allah, their meanings, evidence, and reflections.',
      metaAr: `${ASMA_ALLAH_AL_HUSNA.length} اسماً · ${asmaBookmarks.length} علامة محفوظة`,
      metaEn: `${ASMA_ALLAH_AL_HUSNA.length} Names · ${asmaBookmarks.length} saved`,
      icon: Sparkles,
    },
    {
      id: 'prophetic-seerah',
      screen: 'prophetic-seerah',
      titleAr: 'السيرة النبوية',
      titleEn: 'Prophetic Biography',
      subtitleAr: 'سيرة النبي ﷺ مرتّبة زمنياً من البعثة وما قبلها حتى الوفاة.',
      subtitleEn: 'Chronological biography of Prophet Muhammad ﷺ from early life to passing.',
      metaAr: `${completedChapters.length} / ${SEERAH_BOOK_CHAPTERS.length} فصول مقروءة`,
      metaEn: `${completedChapters.length} / ${SEERAH_BOOK_CHAPTERS.length} chapters read`,
      icon: BookOpen,
    },
    {
      id: 'fiqh',
      screen: 'fiqh',
      titleAr: 'موسوعة الفقه الميسّر',
      titleEn: 'Simplified Fiqh Encyclopedia',
      subtitleAr: 'أحكام الطهارة والصلاة والصيام والزكاة والحج والمعاملات بأسلوب ميسّر.',
      subtitleEn: 'Clear jurisprudence guide across 9 essential chapters of worship & dealings.',
      metaAr: `${completedTopics.length} / ${FIQH_CATEGORIES.length} أبواب مقروءة`,
      metaEn: `${completedTopics.length} / ${FIQH_CATEGORIES.length} topics read`,
      icon: Scale,
    },
    {
      id: 'tadabbur',
      screen: 'tadabbur',
      titleAr: 'دفتر التدبّر',
      titleEn: 'Quran Reflection Journal',
      subtitleAr: 'دوّن تأملاتك الشخصية المرتبطة بآيات القرآن الكريم دون إنترنت.',
      subtitleEn: 'Record personal reflections linked to exact Quranic verses offline.',
      metaAr: `${tadabburEntries.length} تدوينات محفوظة`,
      metaEn: `${tadabburEntries.length} saved entries`,
      icon: NotebookPen,
    },
  ];

  const existingLibrarySections: LibraryCardItem[] = [
    {
      id: 'quran',
      screen: 'quran',
      titleAr: 'المصحف الشريف',
      titleEn: 'The Noble Quran',
      subtitleAr: 'القراءة والتفسير الميسر والبحث والترجمة.',
      subtitleEn: 'Mushaf reader, Tafsir Al-Muyassar, search, and translations.',
      icon: BookOpen,
    },
    {
      id: 'hadith',
      screen: 'hadith',
      titleAr: 'الأحاديث النبوية',
      titleEn: 'Prophetic Hadiths',
      subtitleAr: 'موسوعة الأحاديث النبوية المحققة والمصنفة.',
      subtitleEn: 'Verified collections of Prophetic Hadiths.',
      icon: BookMarked,
    },
    {
      id: 'hadith-qudsi',
      screen: 'hadith-qudsi',
      titleAr: 'الأحاديث القدسية',
      titleEn: 'Hadith Qudsi',
      subtitleAr: 'أحاديث صحيحة يرويها النبي ﷺ عن ربّه.',
      subtitleEn: 'Authentic Sacred Hadiths narrated by the Prophet ﷺ from Allah.',
      icon: BookOpenText,
    },
    {
      id: 'prophets',
      screen: 'prophets',
      titleAr: 'قصص الأنبياء',
      titleEn: 'Stories of the Prophets',
      subtitleAr: 'مواضع ذكر الأنبياء في القرآن الكريم وسيرهم.',
      subtitleEn: 'Prophetic stories and verses throughout the Quran.',
      icon: ScrollText,
    },
    {
      id: 'dhikr',
      screen: 'dhikr',
      titleAr: 'موسوعة الأذكار والمسبحة',
      titleEn: 'Adhkar & Tasbeeh',
      subtitleAr: 'أذكار الصباح والمساء وبعد الصلاة والتسبيح.',
      subtitleEn: 'Morning, evening, post-prayer Adhkar and counter.',
      icon: HeartHandshake,
    },
  ];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 pb-20 max-w-4xl mx-auto">
      {/* Header Banner */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-2">
        <div className="flex items-center gap-2.5 text-[var(--icon-fg)]">
          <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] flex items-center justify-center shrink-0">
            <Library className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[var(--text)] font-tajawal">
              {isAr ? 'المكتبة الإسلامية' : 'Islamic Knowledge Library'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal">
              {isAr
                ? 'محتوى علمي وتربوي موثوق يعمل بالكامل دون اتصال بالإنترنت.'
                : 'Authentic Islamic knowledge, study guides, and personal reflection tools available offline.'}
            </p>
          </div>
        </div>
      </section>

      {/* Primary Four Library Additions */}
      <section className="space-y-3">
        <h2 className="text-sm sm:text-base font-bold text-[var(--text)] font-tajawal px-1">
          {isAr ? 'أقسام العلم والتدبّر' : 'Study & Reflection Sections'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {coreSections.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.screen)}
                className="w-full min-h-[112px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] p-4 text-start transition-all cursor-pointer flex items-start gap-3.5 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-[var(--text)] font-tajawal truncate">
                      {isAr ? item.titleAr : item.titleEn}
                    </h3>
                    {isRTL ? (
                      <ChevronLeft className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal leading-relaxed line-clamp-2">
                    {isAr ? item.subtitleAr : item.subtitleEn}
                  </p>
                  {item.metaAr && (
                    <p className="text-xs font-bold text-[var(--accent-fg)] font-tajawal pt-0.5">
                      {isAr ? item.metaAr : item.metaEn}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Complementary Existing Sections */}
      <section className="space-y-3">
        <h2 className="text-sm sm:text-base font-bold text-[var(--text)] font-tajawal px-1">
          {isAr ? 'مكتبة القرآن والسنة والأذكار' : 'Quran, Hadith & Adhkar Sections'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {existingLibrarySections.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.screen)}
                className="min-h-[76px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] p-3.5 text-start transition-all cursor-pointer flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-[var(--text)] font-tajawal truncate">
                    {isAr ? item.titleAr : item.titleEn}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] font-tajawal line-clamp-1 mt-0.5">
                    {isAr ? item.subtitleAr : item.subtitleEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
