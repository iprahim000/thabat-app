import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  Search,
  Bookmark,
  CheckCircle2,
  History,
  X,
  ArrowRight,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SEERAH_BOOK_CHAPTERS, searchSeerahChapters } from '../data/seerah/seerahBookData';
import { useSeerahStorage, useLibraryReadingPrefs } from '../lib/libraryStorage';
import { BookReaderHeader } from '../components/reading/BookReaderHeader';
import { BookChapterNav } from '../components/reading/BookChapterNav';
import { QuranEvidenceCard, HadithEvidenceCard } from '../components/reading/EvidenceCallout';
import { ModalShell } from '../components/ui/ModalShell';
import type { SeerahChapter } from '../types';

export const PropheticSeerahScreen: React.FC = () => {
  const { lang, isRTL, registerScreenBackHandler } = useApp();
  const isAr = lang === 'ar';

  const {
    bookmarks,
    completedChapters,
    lastChapterId,
    isBookmarked,
    isCompleted,
    toggleBookmark,
    toggleCompleted,
    markLastChapter,
  } = useSeerahStorage();

  const {
    fontSize,
    minFontSize,
    maxFontSize,
    lineHeight,
    updateFontSize,
    toggleLineHeight,
  } = useLibraryReadingPrefs();

  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarksOnly, setBookmarksOnly] = useState(false);
  const [showTocModal, setShowTocModal] = useState(false);

  useEffect(() => {
    if (activeChapterId !== null) {
      registerScreenBackHandler(() => {
        setActiveChapterId(null);
        return true;
      });
    } else {
      registerScreenBackHandler(null);
    }
    return () => registerScreenBackHandler(null);
  }, [activeChapterId, registerScreenBackHandler]);

  const filteredChapters = useMemo(() => {
    let items = searchSeerahChapters(searchQuery);
    if (bookmarksOnly) {
      items = items.filter((ch) => bookmarks.includes(ch.id));
    }
    return items;
  }, [searchQuery, bookmarksOnly, bookmarks]);

  const activeChapter: SeerahChapter | undefined = useMemo(() => {
    if (!activeChapterId) return undefined;
    return SEERAH_BOOK_CHAPTERS.find((c) => c.id === activeChapterId);
  }, [activeChapterId]);

  const lastReadChapter = useMemo(() => {
    if (!lastChapterId) return undefined;
    return SEERAH_BOOK_CHAPTERS.find((c) => c.id === lastChapterId);
  }, [lastChapterId]);

  const handleOpenChapter = (chapterId: string) => {
    markLastChapter(chapterId);
    setActiveChapterId(chapterId);
    setShowTocModal(false);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const readingProgressPercent = Math.round(
    (completedChapters.length / SEERAH_BOOK_CHAPTERS.length) * 100
  );

  if (activeChapter) {
    const idx = SEERAH_BOOK_CHAPTERS.findIndex((c) => c.id === activeChapter.id);
    const prevChapter = idx > 0 ? SEERAH_BOOK_CHAPTERS[idx - 1] : undefined;
    const nextChapter =
      idx >= 0 && idx < SEERAH_BOOK_CHAPTERS.length - 1
        ? SEERAH_BOOK_CHAPTERS[idx + 1]
        : undefined;
    const lineClass = lineHeight === 'relaxed' ? 'leading-loose' : 'leading-relaxed';

    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 pb-20 max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveChapterId(null)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs sm:text-sm font-bold text-[var(--text)] hover:border-[var(--border-strong)] flex items-center gap-1.5 cursor-pointer font-tajawal"
          >
            {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            <span>{isAr ? 'فهرس فصول السيرة' : 'All Biography Chapters'}</span>
          </button>
        </div>

        <BookReaderHeader
          title={isAr ? activeChapter.titleAr : activeChapter.titleEn}
          subtitle={
            isAr
              ? `الفصل ${activeChapter.order} من ${SEERAH_BOOK_CHAPTERS.length} · ${activeChapter.periodAr}`
              : `Chapter ${activeChapter.order} of ${SEERAH_BOOK_CHAPTERS.length} · ${activeChapter.periodEn}`
          }
          progressCurrent={activeChapter.order}
          progressTotal={SEERAH_BOOK_CHAPTERS.length}
          fontSize={fontSize}
          minFontSize={minFontSize}
          maxFontSize={maxFontSize}
          onChangeFontSize={updateFontSize}
          lineHeight={lineHeight}
          onToggleLineHeight={toggleLineHeight}
          isBookmarked={isBookmarked(activeChapter.id)}
          onToggleBookmark={() => toggleBookmark(activeChapter.id)}
          onOpenIndex={() => setShowTocModal(true)}
          indexLabel={isAr ? 'الفصول' : 'Chapters'}
          isAr={isAr}
        />

        {/* Main Book Chapter Prose */}
        <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
          <p className="text-xs sm:text-sm font-bold text-[var(--accent-fg)] font-tajawal">
            {isAr ? activeChapter.summaryAr : activeChapter.summaryEn}
          </p>

          <div className="space-y-4 pt-2 border-t border-[var(--border)]">
            {activeChapter.paragraphsAr.map((para, pIdx) => (
              <p
                key={pIdx}
                style={{ fontSize: `${fontSize}px` }}
                className={`font-tajawal text-[var(--text)] ${lineClass}`}
              >
                {para}
              </p>
            ))}
          </div>

          {activeChapter.historicalNoteAr && (
            <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-soft)] p-3.5 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[var(--accent-soft-text)] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-[var(--accent-soft-text)] font-tajawal leading-relaxed">
                {activeChapter.historicalNoteAr}
              </p>
            </div>
          )}
        </article>

        {/* Quran & Hadith Evidence */}
        {(activeChapter.quranEvidence.length > 0 || activeChapter.hadithEvidence.length > 0) && (
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--text)] font-tajawal">
              {isAr ? 'الشواهد من القرآن والسنة' : 'Quran & Sunnah References'}
            </h3>
            <div className="space-y-3">
              {activeChapter.quranEvidence.map((ev, eIdx) => (
                <QuranEvidenceCard
                  key={`${ev.verseKey}-${eIdx}`}
                  verseKey={ev.verseKey}
                  note={ev.contextAr}
                  isAr={isAr}
                />
              ))}
              {activeChapter.hadithEvidence.map((h, hIdx) => (
                <HadithEvidenceCard
                  key={hIdx}
                  textAr={h.textAr}
                  sourceAr={h.sourceAr}
                  textEn={h.textEn}
                  sourceEn={h.sourceEn}
                  isAr={isAr}
                />
              ))}
            </div>
          </section>
        )}

        {/* Key Lessons & Sources */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="space-y-2">
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--accent-fg)] font-tajawal">
              {isAr ? 'الدروس والعبر المستفادة' : 'Lessons & Takeaways'}
            </h3>
            <ul className="space-y-2 list-disc list-inside text-[var(--text)] font-tajawal">
              {activeChapter.lessonsAr.map((lesson, lIdx) => (
                <li
                  key={lIdx}
                  style={{ fontSize: `${Math.max(15, fontSize - 1)}px` }}
                  className={lineClass}
                >
                  {lesson}
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-[var(--border)] text-xs text-[var(--text-muted)] font-tajawal">
            <span className="font-bold text-[var(--text)]">
              {isAr ? 'المصادر المعتمدة: ' : 'Sources: '}
            </span>
            <span>{activeChapter.sourcesAr.join(' · ')}</span>
          </div>
        </section>

        <BookChapterNav
          hasPrev={Boolean(prevChapter)}
          hasNext={Boolean(nextChapter)}
          prevLabel={prevChapter ? prevChapter.titleAr : undefined}
          nextLabel={nextChapter ? nextChapter.titleAr : undefined}
          onPrev={() => prevChapter && handleOpenChapter(prevChapter.id)}
          onNext={() => nextChapter && handleOpenChapter(nextChapter.id)}
          isCompleted={isCompleted(activeChapter.id)}
          onToggleComplete={() => toggleCompleted(activeChapter.id)}
          completeLabelAr="أتممت قراءة هذا الفصل"
          completeLabelEn="Chapter completed"
          isAr={isAr}
          isRTL={isRTL}
        />

        {/* Table of Contents Modal via unified ModalShell */}
        <ModalShell
          open={showTocModal}
          onClose={() => setShowTocModal(false)}
          title={isAr ? 'فهرس فصول السيرة النبوية' : 'Biography Chapters Index'}
          dir={isRTL ? 'rtl' : 'ltr'}
          variant="sheet"
        >
          <div className="p-4 space-y-2">
            {SEERAH_BOOK_CHAPTERS.map((ch) => {
              const current = ch.id === activeChapter.id;
              const done = isCompleted(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleOpenChapter(ch.id)}
                  className={`w-full min-h-[52px] p-3 rounded-xl border text-start flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    current
                      ? 'bg-[var(--accent-soft)] border-[var(--border-strong)]'
                      : 'bg-[var(--surface-2)] border-[var(--border)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono tabular-nums font-bold text-[var(--accent-fg)]">
                      {ch.order}. {isAr ? ch.periodAr : ch.periodEn}
                    </p>
                    <p className="text-sm font-bold text-[var(--text)] font-tajawal truncate">
                      {isAr ? ch.titleAr : ch.titleEn}
                    </p>
                  </div>
                  {done && <CheckCircle2 className="w-4 h-4 text-[var(--accent-fg)] shrink-0" />}
                </button>
              );
            })}
          </div>
        </ModalShell>
      </div>
    );
  }

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-5 pb-20 max-w-4xl mx-auto">
      {/* Book Overview Header */}
      <header className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[var(--text)] font-tajawal">
              {isAr ? 'السيرة النبوية' : 'Prophetic Biography'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal mt-0.5">
              {isAr
                ? 'كتاب مرتّب زمنياً يتناول حياة النبي محمد ﷺ ودروسه التربوية من مولده حتى وفاته.'
                : 'A chronological biography of the Prophet Muhammad ﷺ with authentic citations and reflections.'}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums font-bold text-[var(--accent-fg)] shrink-0">
            {completedChapters.length}/{SEERAH_BOOK_CHAPTERS.length}
          </span>
        </div>

        {/* Reading Progress Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] font-tajawal">
            <span>{isAr ? 'تقدّم القراءة في الكتاب' : 'Book Reading Progress'}</span>
            <span className="font-mono tabular-nums font-bold text-[var(--accent-fg)]">
              {readingProgressPercent}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
            <div
              style={{ width: `${readingProgressPercent}%` }}
              className="h-full bg-[var(--primary)] rounded-full transition-all duration-300"
            />
          </div>
        </div>

        {/* Continue Reading Last Chapter */}
        {lastReadChapter && (
          <button
            type="button"
            onClick={() => handleOpenChapter(lastReadChapter.id)}
            className="w-full min-h-[52px] p-3 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] flex items-center justify-between gap-3 text-start cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <History className="w-4 h-4 text-[var(--accent-soft-text)] shrink-0" />
              <div className="min-w-0">
                <span className="block text-[11px] font-bold text-[var(--accent-soft-text)] font-tajawal">
                  {isAr ? 'متابعة القراءة من آخر فصل' : 'Continue Reading'}
                </span>
                <span className="block text-sm font-bold text-[var(--text)] font-tajawal truncate">
                  {lastReadChapter.order}. {isAr ? lastReadChapter.titleAr : lastReadChapter.titleEn}
                </span>
              </div>
            </div>
            <span className="text-xs font-bold text-[var(--accent-fg)] font-tajawal shrink-0">
              {isAr ? 'قراءة' : 'Read'}
            </span>
          </button>
        )}
      </header>

      {/* Search & Bookmarks Filter */}
      <section className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAr ? 'ابحث في فصول السيرة وأحداثها...' : 'Search biography chapters...'
            }
            className="w-full min-h-[46px] pr-10 pl-10 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-xs sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal"
          />
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={isAr ? 'مسح البحث' : 'Clear search'}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] absolute left-2 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setBookmarksOnly((v) => !v)}
          aria-pressed={bookmarksOnly}
          className={`min-h-[46px] px-3.5 rounded-2xl border text-xs font-bold font-tajawal flex items-center gap-1.5 cursor-pointer transition-colors ${
            bookmarksOnly
              ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] text-[var(--accent-soft-text)]'
              : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${bookmarksOnly ? 'fill-current' : ''}`} />
          <span className="hidden sm:inline">{isAr ? 'المحفوظة' : 'Saved'}</span>
          <span className="font-mono tabular-nums">{bookmarks.length}</span>
        </button>
      </section>

      {/* Chapters List */}
      {filteredChapters.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
          <p className="text-sm font-bold text-[var(--text)] font-tajawal">
            {isAr ? 'لا توجد فصول مطابقة للبحث' : 'No matching chapters'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredChapters.map((ch) => {
            const done = isCompleted(ch.id);
            const saved = isBookmarked(ch.id);
            return (
              <div
                key={ch.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenChapter(ch.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenChapter(ch.id);
                  }
                }}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] p-4 sm:p-5 text-start transition-all cursor-pointer flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono tabular-nums font-bold text-sm shrink-0 ${
                      done
                        ? 'bg-[var(--success-soft)] text-[var(--success-soft-text)]'
                        : 'bg-[var(--icon-tile-bg)] text-[var(--icon-fg)]'
                    }`}
                  >
                    {done ? <CheckCircle2 className="w-5 h-5" /> : ch.order}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-bold text-[var(--accent-fg)] font-tajawal">
                      {isAr ? ch.periodAr : ch.periodEn}
                    </p>
                    <h2 className="text-base sm:text-lg font-extrabold text-[var(--text)] font-tajawal">
                      {isAr ? ch.titleAr : ch.titleEn}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal leading-relaxed line-clamp-2">
                      {isAr ? ch.summaryAr : ch.summaryEn}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleBookmark(ch.id);
                  }}
                  aria-label={isAr ? 'حفظ علامة' : 'Bookmark chapter'}
                  aria-pressed={saved}
                  className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    saved
                      ? 'text-[var(--accent-fg)] bg-[var(--accent-soft)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
