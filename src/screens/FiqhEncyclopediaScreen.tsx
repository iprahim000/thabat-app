import React, { useState, useMemo, useEffect } from 'react';
import {
  Scale,
  Search,
  Bookmark,
  CheckCircle2,
  History,
  X,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  ChevronDown,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  FIQH_CATEGORIES,
  FIQH_DISCLAIMER_AR,
  FIQH_DISCLAIMER_EN,
  searchFiqhTopics,
} from '../data/fiqh/fiqhData';
import { useFiqhStorage, useLibraryReadingPrefs } from '../lib/libraryStorage';
import { BookReaderHeader } from '../components/reading/BookReaderHeader';
import { BookChapterNav } from '../components/reading/BookChapterNav';
import { QuranEvidenceCard, HadithEvidenceCard } from '../components/reading/EvidenceCallout';
import { ModalShell } from '../components/ui/ModalShell';
import type { FiqhCategoryId, FiqhCategoryTopic } from '../types';

export const FiqhEncyclopediaScreen: React.FC = () => {
  const { lang, isRTL, registerScreenBackHandler } = useApp();
  const isAr = lang === 'ar';

  const {
    bookmarks,
    completedTopics,
    lastTopicId,
    isBookmarked,
    isCompleted,
    toggleBookmark,
    toggleCompleted,
    markLastTopic,
  } = useFiqhStorage();

  const {
    fontSize,
    minFontSize,
    maxFontSize,
    lineHeight,
    updateFontSize,
    toggleLineHeight,
  } = useLibraryReadingPrefs();

  const [activeTopicId, setActiveTopicId] = useState<FiqhCategoryId | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarksOnly, setBookmarksOnly] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [showTocModal, setShowTocModal] = useState(false);

  useEffect(() => {
    if (activeTopicId !== null) {
      registerScreenBackHandler(() => {
        setActiveTopicId(null);
        return true;
      });
    } else {
      registerScreenBackHandler(null);
    }
    return () => registerScreenBackHandler(null);
  }, [activeTopicId, registerScreenBackHandler]);

  const filteredTopics = useMemo(() => {
    let items = searchFiqhTopics(searchQuery);
    if (bookmarksOnly) {
      items = items.filter((cat) => bookmarks.includes(cat.id));
    }
    return items;
  }, [searchQuery, bookmarksOnly, bookmarks]);

  const activeTopic: FiqhCategoryTopic | undefined = useMemo(() => {
    if (!activeTopicId) return undefined;
    return FIQH_CATEGORIES.find((c) => c.id === activeTopicId);
  }, [activeTopicId]);

  const lastReadTopic = useMemo(() => {
    if (!lastTopicId) return undefined;
    return FIQH_CATEGORIES.find((c) => c.id === lastTopicId);
  }, [lastTopicId]);

  const handleOpenTopic = (id: FiqhCategoryId) => {
    markLastTopic(id);
    setActiveTopicId(id);
    setOpenFaqIdx(0);
    setShowTocModal(false);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const progressPercent = Math.round((completedTopics.length / FIQH_CATEGORIES.length) * 100);

  if (activeTopic) {
    const idx = FIQH_CATEGORIES.findIndex((c) => c.id === activeTopic.id);
    const prevTopic = idx > 0 ? FIQH_CATEGORIES[idx - 1] : undefined;
    const nextTopic =
      idx >= 0 && idx < FIQH_CATEGORIES.length - 1 ? FIQH_CATEGORIES[idx + 1] : undefined;
    const lineClass = lineHeight === 'relaxed' ? 'leading-loose' : 'leading-relaxed';

    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 pb-20 max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveTopicId(null)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs sm:text-sm font-bold text-[var(--text)] hover:border-[var(--border-strong)] flex items-center gap-1.5 cursor-pointer font-tajawal"
          >
            {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            <span>{isAr ? 'جميع أبواب الفقه الميسّر' : 'All Fiqh Categories'}</span>
          </button>
        </div>

        <BookReaderHeader
          title={isAr ? activeTopic.titleAr : activeTopic.titleEn}
          subtitle={isAr ? activeTopic.subtitleAr : activeTopic.subtitleEn}
          progressCurrent={activeTopic.order}
          progressTotal={FIQH_CATEGORIES.length}
          fontSize={fontSize}
          minFontSize={minFontSize}
          maxFontSize={maxFontSize}
          onChangeFontSize={updateFontSize}
          lineHeight={lineHeight}
          onToggleLineHeight={toggleLineHeight}
          isBookmarked={isBookmarked(activeTopic.id)}
          onToggleBookmark={() => toggleBookmark(activeTopic.id)}
          onOpenIndex={() => setShowTocModal(true)}
          indexLabel={isAr ? 'الأبواب' : 'Topics'}
          isAr={isAr}
        />

        {/* Educational Disclaimer inside topic */}
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-soft)] p-3.5 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[var(--accent-soft-text)] shrink-0 mt-0.5" />
          <p className="text-xs font-bold text-[var(--accent-soft-text)] font-tajawal leading-relaxed">
            {isAr ? FIQH_DISCLAIMER_AR : FIQH_DISCLAIMER_EN}
          </p>
        </div>

        {/* Intro Card */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <h3 className="text-sm sm:text-base font-extrabold text-[var(--accent-fg)] font-tajawal">
            {isAr ? 'مقدمة تمهيدية' : 'Introduction'}
          </h3>
          <p
            style={{ fontSize: `${fontSize}px` }}
            className={`font-tajawal text-[var(--text)] ${lineClass}`}
          >
            {isAr ? activeTopic.introAr : activeTopic.introEn}
          </p>
        </section>

        {/* Subtopics / Lessons */}
        {activeTopic.subtopics.map((sub) => (
          <section
            key={sub.id}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
          >
            <h3 className="text-base sm:text-lg font-extrabold text-[var(--text)] font-tajawal">
              {isAr ? sub.titleAr : sub.titleEn}
            </h3>

            <p
              style={{ fontSize: `${fontSize}px` }}
              className={`font-tajawal text-[var(--text)] ${lineClass}`}
            >
              {sub.explanationAr}
            </p>

            {sub.stepsAr && sub.stepsAr.length > 0 && (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-2">
                <h4 className="text-xs sm:text-sm font-extrabold text-[var(--accent-fg)] font-tajawal">
                  {isAr ? 'الخطوات العملية بالترتيب' : 'Step-by-Step Guide'}
                </h4>
                <ol className="space-y-2 text-[var(--text)] font-tajawal">
                  {sub.stepsAr.map((step, sIdx) => (
                    <li
                      key={sIdx}
                      style={{ fontSize: `${Math.max(15, fontSize - 1)}px` }}
                      className={lineClass}
                    >
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {sub.pillarsOrConditionsAr && sub.pillarsOrConditionsAr.length > 0 && (
              <div className="space-y-3">
                {sub.pillarsOrConditionsAr.map((group, gIdx) => (
                  <div
                    key={gIdx}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-2"
                  >
                    <h4 className="text-xs sm:text-sm font-extrabold text-[var(--accent-fg)] font-tajawal">
                      {group.labelAr}
                    </h4>
                    <ul className="space-y-1.5 list-disc list-inside text-[var(--text)] font-tajawal">
                      {group.itemsAr.map((it, iIdx) => (
                        <li
                          key={iIdx}
                          style={{ fontSize: `${Math.max(15, fontSize - 1)}px` }}
                          className={lineClass}
                        >
                          {it}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {sub.invalidatorsAr && sub.invalidatorsAr.length > 0 && (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-2">
                <h4 className="text-xs sm:text-sm font-extrabold text-[var(--accent-fg)] font-tajawal">
                  {isAr ? 'المبطلات والنواقض' : 'Nullifiers & Invalidators'}
                </h4>
                <ul className="space-y-1.5 list-disc list-inside text-[var(--text)] font-tajawal">
                  {sub.invalidatorsAr.map((inv, invIdx) => (
                    <li
                      key={invIdx}
                      style={{ fontSize: `${Math.max(15, fontSize - 1)}px` }}
                      className={lineClass}
                    >
                      {inv}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {sub.evidenceQuran && sub.evidenceQuran.length > 0 && (
              <div className="space-y-2.5">
                {sub.evidenceQuran.map((ev, eIdx) => (
                  <QuranEvidenceCard
                    key={`${ev.verseKey}-${eIdx}`}
                    verseKey={ev.verseKey}
                    note={ev.noteAr}
                    isAr={isAr}
                  />
                ))}
              </div>
            )}

            {sub.evidenceHadith && sub.evidenceHadith.length > 0 && (
              <div className="space-y-2.5">
                {sub.evidenceHadith.map((h, hIdx) => (
                  <HadithEvidenceCard
                    key={hIdx}
                    textAr={h.textAr}
                    sourceAr={h.sourceAr}
                    isAr={isAr}
                  />
                ))}
              </div>
            )}
          </section>
        ))}

        {/* Consensus & Recognized Madhhab Differences */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="space-y-2">
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--accent-fg)] font-tajawal">
              {isAr ? 'ما اتفق عليه العلماء (مواضع الإجماع)' : 'Agreed-Upon Foundations'}
            </h3>
            <ul className="space-y-2 list-disc list-inside text-[var(--text)] font-tajawal">
              {activeTopic.consensusPointsAr.map((pt, pIdx) => (
                <li
                  key={pIdx}
                  style={{ fontSize: `${Math.max(15, fontSize - 1)}px` }}
                  className={lineClass}
                >
                  {pt}
                </li>
              ))}
            </ul>
          </div>

          {activeTopic.scholarlyDifferences.length > 0 && (
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--text)] font-tajawal">
                {isAr
                  ? 'مسائل فيها خلاف فقهي معتبر بين المذاهب'
                  : 'Recognized Madhhab Differences'}
              </h3>
              <div className="space-y-2.5">
                {activeTopic.scholarlyDifferences.map((diff, dIdx) => (
                  <div
                    key={dIdx}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 space-y-1"
                  >
                    <p className="text-xs sm:text-sm font-extrabold text-[var(--accent-fg)] font-tajawal">
                      {diff.issueAr}
                    </p>
                    <p
                      style={{ fontSize: `${Math.max(14, fontSize - 2)}px` }}
                      className={`font-tajawal text-[var(--text)] ${lineClass}`}
                    >
                      {diff.noteAr}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Common Mistakes & FAQs */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          {activeTopic.commonMistakesAr.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--text)] font-tajawal">
                {isAr ? 'أخطاء شائعة يُنصح بتجنبها' : 'Common Mistakes to Avoid'}
              </h3>
              <ul className="space-y-2 list-disc list-inside text-[var(--text)] font-tajawal">
                {activeTopic.commonMistakesAr.map((m, mIdx) => (
                  <li
                    key={mIdx}
                    style={{ fontSize: `${Math.max(15, fontSize - 1)}px` }}
                    className={lineClass}
                  >
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {activeTopic.faqs.length > 0 && (
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--accent-fg)] font-tajawal">
                {isAr ? 'أسئلة فقهية شائعة' : 'Frequently Asked Questions'}
              </h3>
              <div className="space-y-2">
                {activeTopic.faqs.map((faq, fIdx) => {
                  const isOpen = openFaqIdx === fIdx;
                  return (
                    <div
                      key={fIdx}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : fIdx)}
                        aria-expanded={isOpen}
                        className="w-full min-h-[46px] p-3.5 flex items-center justify-between gap-2 text-start cursor-pointer"
                      >
                        <span className="text-xs sm:text-sm font-bold text-[var(--text)] font-tajawal">
                          {faq.questionAr}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-3.5 pb-3.5 pt-1 border-t border-[var(--border-subtle)]">
                          <p
                            style={{ fontSize: `${Math.max(14, fontSize - 1)}px` }}
                            className={`font-tajawal text-[var(--text)] ${lineClass}`}
                          >
                            {faq.answerAr}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)] font-tajawal">
            <span className="font-bold text-[var(--text)]">
              {isAr ? 'المراجع الفقهية المعتمدة: ' : 'References: '}
            </span>
            <span>{activeTopic.referencesAr.join(' · ')}</span>
          </div>
        </section>

        <BookChapterNav
          hasPrev={Boolean(prevTopic)}
          hasNext={Boolean(nextTopic)}
          prevLabel={prevTopic ? prevTopic.titleAr : undefined}
          nextLabel={nextTopic ? nextTopic.titleAr : undefined}
          onPrev={() => prevTopic && handleOpenTopic(prevTopic.id)}
          onNext={() => nextTopic && handleOpenTopic(nextTopic.id)}
          isCompleted={isCompleted(activeTopic.id)}
          onToggleComplete={() => toggleCompleted(activeTopic.id)}
          completeLabelAr="أتممت قراءة هذا الباب"
          completeLabelEn="Topic completed"
          isAr={isAr}
          isRTL={isRTL}
        />

        <ModalShell
          open={showTocModal}
          onClose={() => setShowTocModal(false)}
          title={isAr ? 'فهرس أبواب الفقه الميسّر' : 'Fiqh Categories'}
          dir={isRTL ? 'rtl' : 'ltr'}
          variant="sheet"
        >
          <div className="p-4 space-y-2">
            {FIQH_CATEGORIES.map((cat) => {
              const current = cat.id === activeTopic.id;
              const done = isCompleted(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleOpenTopic(cat.id)}
                  className={`w-full min-h-[52px] p-3 rounded-xl border text-start flex items-center justify-between gap-2 cursor-pointer ${
                    current
                      ? 'bg-[var(--accent-soft)] border-[var(--border-strong)]'
                      : 'bg-[var(--surface-2)] border-[var(--border)]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text)] font-tajawal">
                      {cat.order}. {isAr ? cat.titleAr : cat.titleEn}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] font-tajawal truncate">
                      {isAr ? cat.subtitleAr : cat.subtitleEn}
                    </p>
                  </div>
                  {done && <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />}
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
      {/* Header & Educational Disclaimer */}
      <header className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[var(--text)] font-tajawal">
              {isAr ? 'موسوعة الفقه الميسّر' : 'Simplified Fiqh Encyclopedia'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal mt-0.5">
              {isAr
                ? 'أحكام العبادات والمعاملات الأساسية بأسلوب واضح مستند إلى الكتاب والسنة.'
                : 'Essential worship and dealings jurisprudence explained clearly with balanced scholarly notes.'}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums font-bold text-[var(--accent-fg)] shrink-0">
            {completedTopics.length}/{FIQH_CATEGORIES.length}
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] font-tajawal">
            <span>{isAr ? 'الأبواب المقروءة' : 'Completed Chapters'}</span>
            <span className="font-mono tabular-nums font-bold text-[var(--accent-fg)]">
              {progressPercent}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--surface-2)] border border-[var(--border-subtle)] overflow-hidden">
            <div
              style={{ width: `${progressPercent}%` }}
              className="h-full bg-[var(--primary)] rounded-full transition-all duration-300"
            />
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] p-3 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[var(--accent-soft-text)] shrink-0 mt-0.5" />
          <p className="text-xs font-bold text-[var(--accent-soft-text)] font-tajawal leading-relaxed">
            {isAr ? FIQH_DISCLAIMER_AR : FIQH_DISCLAIMER_EN}
          </p>
        </div>

        {lastReadTopic && (
          <button
            type="button"
            onClick={() => handleOpenTopic(lastReadTopic.id)}
            className="w-full min-h-[52px] p-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] flex items-center justify-between gap-3 text-start cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <History className="w-4 h-4 text-[var(--icon-fg)] shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-[var(--text)] font-tajawal truncate">
                {isAr
                  ? `متابعة القراءة: ${lastReadTopic.titleAr}`
                  : `Continue: ${lastReadTopic.titleEn}`}
              </span>
            </div>
            <span className="text-xs font-bold text-[var(--accent-fg)] font-tajawal shrink-0">
              {isAr ? 'فتح' : 'Open'}
            </span>
          </button>
        )}
      </header>

      {/* Search & Bookmarks */}
      <section className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAr ? 'ابحث في المسائل الفقهية (الوضوء، السهو، الزكاة...)...' : 'Search Fiqh topics...'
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

      {/* 9 Categories Grid */}
      {filteredTopics.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-2">
          <Scale className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
          <p className="text-sm font-bold text-[var(--text)] font-tajawal">
            {isAr ? 'لا توجد أبواب مطابقة للبحث' : 'No matching topics'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredTopics.map((cat) => {
            const done = isCompleted(cat.id);
            const saved = isBookmarked(cat.id);
            return (
              <div
                key={cat.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenTopic(cat.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenTopic(cat.id);
                  }
                }}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] p-4 text-start transition-all cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono tabular-nums font-bold text-xs shrink-0 ${
                        done
                          ? 'bg-[var(--success-soft)] text-[var(--success-soft-text)]'
                          : 'bg-[var(--icon-tile-bg)] text-[var(--icon-fg)]'
                      }`}
                    >
                      {done ? <CheckCircle2 className="w-4 h-4" /> : cat.order}
                    </div>
                    <h2 className="text-base font-extrabold text-[var(--text)] font-tajawal truncate">
                      {isAr ? cat.titleAr : cat.titleEn}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleBookmark(cat.id);
                    }}
                    aria-label={isAr ? 'حفظ علامة' : 'Bookmark'}
                    aria-pressed={saved}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      saved
                        ? 'text-[var(--accent-fg)] bg-[var(--accent-soft)]'
                        : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal leading-relaxed line-clamp-2">
                  {isAr ? cat.subtitleAr : cat.subtitleEn}
                </p>

                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-fg)] font-tajawal pt-1">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'قراءة الأحكام والأدلة' : 'Read rulings & evidence'}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
