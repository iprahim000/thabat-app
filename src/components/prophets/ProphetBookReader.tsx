import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  List,
  RotateCcw,
  Sparkles,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  flattenBookPages,
  getBookStats,
  type ProphetStoryBook,
} from '../../data/prophets/stories';
import { groupProphetVersesBySurah, type ResolvedProphet } from '../../lib/prophetsIndex';
import { ProphetBookCover } from './ProphetBookCover';
import { ProphetSourceDrawer } from './ProphetSourceDrawer';
import { ProphetVerseCard } from './ProphetVerseCard';

const STORY_PROGRESS_STORAGE_KEY = 'thabat_prophet_story_progress_v1';
const VERSE_BATCH_SIZE = 15;

interface SavedProgressMap {
  [prophetId: string]: {
    pageIndex: number;
    completed?: boolean;
    updatedAt: string;
  };
}

function readSavedProgress(prophetId: string): number {
  if (typeof localStorage === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(STORY_PROGRESS_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as SavedProgressMap;
    const entry = parsed?.[prophetId];
    return typeof entry?.pageIndex === 'number' && entry.pageIndex >= 0 ? entry.pageIndex : 0;
  } catch {
    return 0;
  }
}

function writeSavedProgress(prophetId: string, pageIndex: number, completed: boolean): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORY_PROGRESS_STORAGE_KEY);
    const parsed: SavedProgressMap = raw ? JSON.parse(raw) : {};
    parsed[prophetId] = {
      pageIndex,
      completed,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORY_PROGRESS_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

interface ProphetBookReaderProps {
  book: ProphetStoryBook;
  prophet: ResolvedProphet;
  onBack: () => void;
  onOpenPageInMushaf: (page: number) => void;
}

export const ProphetBookReader: React.FC<ProphetBookReaderProps> = ({
  book,
  prophet,
  onBack,
  onOpenPageInMushaf,
}) => {
  const pages = useMemo(() => flattenBookPages(book), [book]);
  const stats = useMemo(() => getBookStats(book), [book]);

  const [savedResumePage] = useState<number>(() => {
    const saved = readSavedProgress(book.id);
    return saved < pages.length ? saved : 0;
  });

  // Always start on Page 1 (Cover + Introduction + Chapter 1) when opening a prophet
  // so the reader immediately sees the storybook cover and narrative paragraphs, while
  // offering a one-tap resume button if they read further in an earlier session.
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [turnDirection, setTurnDirection] = useState<'next' | 'prev' | 'none'>('none');
  const [chaptersOpen, setChaptersOpen] = useState<boolean>(false);
  const [showAllVerses, setShowAllVerses] = useState<boolean>(false);
  const [versesLimit, setVersesLimit] = useState<number>(VERSE_BATCH_SIZE);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const topAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPageIndex(0);
    setTurnDirection('none');
    setChaptersOpen(false);
    setShowAllVerses(false);
    setVersesLimit(VERSE_BATCH_SIZE);
  }, [book.id]);

  // Persist reading progress whenever user flips past Page 1
  useEffect(() => {
    if (pageIndex > 0 || pages.length === 1) {
      writeSavedProgress(book.id, pageIndex, pageIndex === pages.length - 1);
    }
  }, [book.id, pageIndex, pages.length]);

  const currentItem = pages[pageIndex] || pages[0];
  const isFirstPage = pageIndex === 0;
  const isLastPage = pageIndex === pages.length - 1;
  const progressPercent = pages.length > 0 ? Math.round(((pageIndex + 1) / pages.length) * 100) : 100;

  const goToPage = useCallback(
    (targetIdx: number, scroll = true) => {
      const clamped = Math.max(0, Math.min(pages.length - 1, targetIdx));
      if (clamped === pageIndex) return;
      setTurnDirection(clamped > pageIndex ? 'next' : 'prev');
      setPageIndex(clamped);
      setChaptersOpen(false);
      if (scroll && topAnchorRef.current && typeof topAnchorRef.current.scrollIntoView === 'function') {
        topAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [pageIndex, pages.length]
  );

  const handleNextPage = useCallback(() => {
    if (!isLastPage) goToPage(pageIndex + 1);
  }, [isLastPage, goToPage, pageIndex]);

  const handlePrevPage = useCallback(() => {
    if (!isFirstPage) goToPage(pageIndex - 1);
  }, [isFirstPage, goToPage, pageIndex]);

  // Keyboard Arrow Navigation (RTL: ArrowLeft = Next page, ArrowRight = Prev page)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') {
        handleNextPage();
      } else if (e.key === 'ArrowRight') {
        handlePrevPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNextPage, handlePrevPage]);

  // Touch Swipe Navigation (RTL: swipe right -> next, swipe left -> prev or natural book feel)
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 52 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    // In RTL book reading: swipe right (dx > 0) turns forward to next page; swipe left turns back
    if (dx > 0) {
      handleNextPage();
    } else {
      handlePrevPage();
    }
  };

  const chapterStartIndices = useMemo(() => {
    const map = new Map<string, number>();
    pages.forEach((item) => {
      if (!map.has(item.chapter.id)) {
        map.set(item.chapter.id, item.globalIndex);
      }
    });
    return map;
  }, [pages]);

  const groupedAllVerses = useMemo(
    () => (showAllVerses ? groupProphetVersesBySurah(prophet.shownVerses.slice(0, versesLimit)) : []),
    [showAllVerses, prophet.shownVerses, versesLimit]
  );

  const animationClass =
    turnDirection === 'next'
      ? 'story-page-enter-next'
      : turnDirection === 'prev'
      ? 'story-page-enter-prev'
      : '';

  if (!currentItem) return null;

  return (
    <div dir="rtl" lang="ar" ref={topAnchorRef} className="space-y-4 min-w-0">
      {/* Top Reader Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="العودة إلى قائمة الأنبياء"
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text)] font-tajawal inline-flex items-center gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>كل الأنبياء</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[var(--text-muted)] font-tajawal tabular-nums px-2">
            صفحة {pageIndex + 1} من {pages.length}
          </span>

          <button
            type="button"
            onClick={() => setChaptersOpen((prev) => !prev)}
            aria-expanded={chaptersOpen}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--primary)] font-tajawal inline-flex items-center gap-1.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <List className="w-4 h-4 shrink-0" />
            <span>فهرس الفصول</span>
          </button>
        </div>
      </div>

      {/* Reading Progress Bar */}
      <div className="space-y-1">
        <div
          role="progressbar"
          aria-valuenow={pageIndex + 1}
          aria-valuemin={1}
          aria-valuemax={pages.length}
          aria-label="تقدم قراءة القصة"
          className="h-1.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-[var(--primary)] transition-[width] duration-200 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Collapsible Chapter Navigation Drawer */}
      {chaptersOpen && (
        <nav
          aria-label="فهرس فصول القصة"
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4 space-y-2"
        >
          <p className="text-xs font-bold text-[var(--text-muted)] font-tajawal px-1">
            انتقل إلى أي فصل في القصة
          </p>
          <div className="space-y-1.5">
            {book.chapters.map((ch) => {
              const targetIdx = chapterStartIndices.get(ch.id) ?? 0;
              const isActive = currentItem.chapter.id === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => goToPage(targetIdx)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-right font-tajawal text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)] font-bold border border-[var(--border-strong)]'
                      : 'bg-[var(--surface-muted)] text-[var(--text)] hover:bg-[var(--surface)] border border-transparent'
                  }`}
                >
                  <span>{ch.titleAr}</span>
                  <span className="text-[11px] tabular-nums opacity-80 shrink-0">
                    صفحة {targetIdx + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Book Cover on Page 1 (immediately followed by Chapter 1 narrative below) */}
      {isFirstPage && (
        <ProphetBookCover
          book={book}
          chaptersCount={stats.chaptersCount}
          pagesCount={stats.pagesCount}
          savedPageIndex={savedResumePage}
          onResumeSaved={savedResumePage > 0 ? () => goToPage(savedResumePage) : undefined}
        />
      )}

      {/* Story Page Surface with Mushaf-inspired smooth page transition & swipe support */}
      <article
        key={currentItem.page.id}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`bg-[var(--surface)] rounded-3xl border border-[var(--border)] p-5 sm:p-7 space-y-5 ${animationClass}`}
      >
        {/* Chapter Heading & Transition Line */}
        <header className="space-y-2 pb-3 border-b border-[var(--border)]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[var(--primary)] font-tajawal">
            <span>{currentItem.chapter.titleAr}</span>
            {!isFirstPage && (
              <span className="text-[var(--text-muted)] font-medium">
                {book.nameAr} عليه السلام
              </span>
            )}
          </div>

          {currentItem.chapterPageIndex === 0 && currentItem.chapter.transitionAr && (
            <p className="text-xs sm:text-sm italic text-[var(--text-muted)] font-tajawal leading-relaxed">
              {currentItem.chapter.transitionAr}
            </p>
          )}

          {currentItem.page.headingAr && (
            <h2 className="text-lg sm:text-xl font-black text-[var(--text)] font-tajawal pt-1">
              {currentItem.page.headingAr}
            </h2>
          )}
        </header>

        {/* Pure Connected Narrative Paragraphs */}
        <div className="space-y-4">
          {currentItem.page.paragraphsAr.map((paragraph, pIdx) => (
            <p
              key={pIdx}
              className="text-[15px] sm:text-base leading-[2] text-[var(--text)] font-tajawal text-right"
            >
              {paragraph}
            </p>
          ))}
        </div>

        {/* Collapsible Supporting Sources Drawer (Quran & Sahih Hadith) */}
        <ProphetSourceDrawer
          pageId={currentItem.page.id}
          quranRefs={currentItem.page.quranRefs}
          hadithRefs={currentItem.page.hadithRefs}
          onOpenPageInMushaf={onOpenPageInMushaf}
        />
      </article>

      {/* Final Page Lessons & Completion Spread */}
      {isLastPage && book.lessonsAr.length > 0 && (
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm sm:text-base font-black text-[var(--primary)] font-tajawal">
            <Sparkles className="w-4 h-4 shrink-0" />
            <h3>العِبر والدروس المستفادة</h3>
          </div>

          <ul className="space-y-2.5 text-xs sm:text-sm leading-relaxed text-[var(--text)] font-tajawal">
            {book.lessonsAr.map((lesson, idx) => (
              <li
                key={idx}
                className="rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)] p-3.5 flex items-start gap-2.5"
              >
                <span className="font-bold text-[var(--accent-fg)] tabular-nums shrink-0">
                  {idx + 1}.
                </span>
                <span>{lesson}</span>
              </li>
            ))}
          </ul>

          {pages.length > 1 && (
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => goToPage(0)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text)] font-tajawal inline-flex items-center gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>إعادة القراءة من البداية</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* Previous / Next Page Navigation Bar (always accessible when >1 page) */}
      {pages.length > 1 && (
        <nav
          aria-label="التنقل بين صفحات القصة"
          className="flex items-center justify-between gap-3 pt-1"
        >
          <button
            type="button"
            onClick={handlePrevPage}
            disabled={isFirstPage}
            className="min-h-[44px] flex-1 px-4 py-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-bold text-[var(--text)] font-tajawal inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <ChevronRight className="w-4 h-4 shrink-0" />
            <span>الصفحة السابقة</span>
          </button>

          <button
            type="button"
            onClick={handleNextPage}
            disabled={isLastPage}
            className="min-h-[44px] flex-1 px-4 py-2.5 rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-bold text-[var(--on-primary)] font-tajawal inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <span>الصفحة التالية</span>
            <ChevronLeft className="w-4 h-4 shrink-0" />
          </button>
        </nav>
      )}

      {/* Optional Collapsed Full Quranic Index (keeps full verse browsing optional, never replacing story) */}
      {prophet.shownVerses.length > 0 && (
        <div className="pt-2 border-t border-[var(--border)] space-y-4">
          <button
            type="button"
            onClick={() => setShowAllVerses((prev) => !prev)}
            aria-expanded={showAllVerses}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)] text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text)] font-tajawal flex items-center justify-between gap-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <span className="inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 shrink-0 text-[var(--primary)]" />
              <span className="tabular-nums">
                جميع مواضع ذكره في المصحف ({prophet.shownVerses.length} آية)
              </span>
            </span>
            {showAllVerses ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          {showAllVerses && (
            <div className="space-y-5">
              {groupedAllVerses.map((group) => (
                <div key={group.surahNumber} className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h4 className="text-sm font-bold text-[var(--primary)] font-tajawal">
                      {group.surahNameAr}
                    </h4>
                    <span className="text-xs text-[var(--text-muted)] font-tajawal tabular-nums">
                      {group.verses.length} مواضع
                    </span>
                  </div>
                  <div className="space-y-3">
                    {group.verses.map((v) => (
                      <ProphetVerseCard
                        key={v.key}
                        verse={v}
                        surahNameAr={group.surahNameAr}
                        surahNameEn={group.surahNameEn}
                        onOpenInMushaf={onOpenPageInMushaf}
                      />
                    ))}
                  </div>
                </div>
              ))}

              {prophet.shownVerses.length > versesLimit && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVersesLimit((prev) => prev + VERSE_BATCH_SIZE)}
                    className="min-h-[44px] px-5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-bold text-[var(--primary)] font-tajawal inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>عرض المزيد</span>
                    <ChevronDown className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
