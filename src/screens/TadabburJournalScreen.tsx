import React, { useState, useMemo, useEffect } from 'react';
import {
  NotebookPen,
  Search,
  Heart,
  Trash2,
  Pencil,
  ExternalLink,
  Plus,
  X,
  Info,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SURAHS_META } from '../data/quranMeta';
import { getExactPageForVerseKey, getBundledVerseDisplayText } from '../lib/prophetsIndex';
import {
  useTadabburJournal,
  filterAndSortTadabburEntries,
} from '../lib/libraryStorage';
import { ModalShell } from '../components/ui/ModalShell';
import type { TadabburEntry } from '../types';

export const TadabburJournalScreen: React.FC = () => {
  const { lang, isRTL, navigateTo } = useApp();
  const isAr = lang === 'ar';

  const {
    entries,
    createEntry,
    updateEntry,
    deleteEntry,
    toggleFavorite,
  } = useTadabburJournal();

  // Composer / Editor state
  const [editingEntry, setEditingEntry] = useState<TadabburEntry | null>(null);
  const [showComposer, setShowComposer] = useState<boolean>(false);
  const [selectedSurah, setSelectedSurah] = useState<number>(1);
  const [selectedAyah, setSelectedAyah] = useState<number>(1);
  const [previewText, setPreviewText] = useState<string>('');
  const [previewPage, setPreviewPage] = useState<number>(1);
  const [loadingPreview, setLoadingPreview] = useState<boolean>(false);
  const [titleInput, setTitleInput] = useState<string>('');
  const [noteInput, setNoteInput] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  // List filter & sort state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterSurah, setFilterSurah] = useState<number | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<TadabburEntry | null>(null);

  const selectedSurahMeta = SURAHS_META[selectedSurah - 1] || SURAHS_META[0];
  const maxAyah = selectedSurahMeta.versesCount;

  // Keep ayah valid when switching Surahs
  useEffect(() => {
    if (selectedAyah > maxAyah) {
      setSelectedAyah(1);
    } else if (selectedAyah < 1) {
      setSelectedAyah(1);
    }
  }, [selectedSurah, selectedAyah, maxAyah]);

  // Fetch exact offline Mushaf verse text whenever selected Surah/Ayah changes
  useEffect(() => {
    let active = true;
    const clampedAyah = Math.max(1, Math.min(maxAyah, selectedAyah));
    const verseKey = `${selectedSurah}:${clampedAyah}`;
    setLoadingPreview(true);
    getExactPageForVerseKey(verseKey)
      .then(async (page) => {
        if (!active) return;
        setPreviewPage(page);
        const text = await getBundledVerseDisplayText(page, verseKey);
        if (active) {
          setPreviewText(text);
          setLoadingPreview(false);
        }
      })
      .catch(() => {
        if (active) setLoadingPreview(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSurah, selectedAyah, maxAyah]);

  const openNewComposer = () => {
    setEditingEntry(null);
    setSelectedSurah(1);
    setSelectedAyah(1);
    setTitleInput('');
    setNoteInput('');
    setFormError('');
    setShowComposer(true);
  };

  const openEditComposer = (entry: TadabburEntry) => {
    setEditingEntry(entry);
    setSelectedSurah(entry.surahNumber);
    setSelectedAyah(entry.ayahNumber);
    setTitleInput(entry.title || '');
    setNoteInput(entry.note);
    setFormError('');
    setShowComposer(true);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNote = noteInput.trim();
    if (!trimmedNote) {
      setFormError(
        isAr ? 'يرجى كتابة تأمّلك أو ملاحظتك قبل الحفظ.' : 'Please write your reflection before saving.'
      );
      return;
    }

    const clampedAyah = Math.max(1, Math.min(maxAyah, selectedAyah));

    if (editingEntry) {
      updateEntry(editingEntry.id, {
        surahNumber: selectedSurah,
        ayahNumber: clampedAyah,
        verseTextSnapshot: previewText || editingEntry.verseTextSnapshot,
        title: titleInput,
        note: trimmedNote,
      });
    } else {
      createEntry({
        surahNumber: selectedSurah,
        ayahNumber: clampedAyah,
        verseTextSnapshot: previewText,
        title: titleInput,
        note: trimmedNote,
      });
    }

    setEditingEntry(null);
    setTitleInput('');
    setNoteInput('');
    setFormError('');
    setShowComposer(false);
  };

  const handleOpenInMushaf = async (verseKey: string, knownPage?: number) => {
    const page = knownPage || (await getExactPageForVerseKey(verseKey));
    try {
      localStorage.setItem('thabat_last_quran_page', String(page));
      window.dispatchEvent(new CustomEvent('thabat_navigate_page', { detail: page }));
    } catch {}
    navigateTo('quran');
  };

  const filteredEntries = useMemo(() => {
    return filterAndSortTadabburEntries(entries, {
      query: searchQuery,
      surahNumber: filterSurah,
      favoritesOnly,
      sortOrder,
      surahNameLookup: (surahNumber) => {
        const meta = SURAHS_META[surahNumber - 1];
        return meta ? `${meta.nameAr} ${meta.nameEn}` : '';
      },
    });
  }, [entries, searchQuery, filterSurah, favoritesOnly, sortOrder]);

  const formatTimestamp = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(isAr ? 'ar-SA' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-5 pb-20 max-w-3xl mx-auto">
      {/* Header & Personal Reflection Notice */}
      <header className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[var(--text)] font-tajawal">
              {isAr ? 'دفتر التدبّر' : 'Quran Reflection Journal'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal mt-0.5">
              {isAr
                ? 'مساحتك الخاصة لتدوين خواطرك الإيمانية وتدبّراتك المرتبطة بآيات القرآن الكريم.'
                : 'Your private space to write personal reflections linked directly to Quranic verses.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => (showComposer ? setShowComposer(false) : openNewComposer())}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs sm:text-sm font-bold font-tajawal flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
          >
            {showComposer ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>
              {showComposer
                ? isAr
                  ? 'إغلاق المحرر'
                  : 'Close'
                : isAr
                ? 'تدوينة جديدة'
                : 'New Reflection'}
            </span>
          </button>
        </div>

        {/* Strict Personal Note vs Authoritative Tafsir Disclaimer */}
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] p-3 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[var(--accent-soft-text)] shrink-0 mt-0.5" />
          <p className="text-xs font-bold text-[var(--accent-soft-text)] font-tajawal leading-relaxed">
            {isAr
              ? 'تنبيه مهم: التدوينات المحفوظة هنا هي ملاحظات وتأملات شخصية يكتبها المستخدم لنفسه، وليست تفسيراً علمياً أو معتمداً للقرآن الكريم.'
              : 'Notice: Entries saved here are your personal notes and reflections — NOT authoritative Tafsir or formal Quranic exegesis.'}
          </p>
        </div>
      </header>

      {/* Reflection Composer / Edit Form */}
      {showComposer && (
        <form
          onSubmit={handleSaveEntry}
          className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[var(--text)] font-tajawal">
              {editingEntry
                ? isAr
                  ? 'تعديل تدوينة التدبّر'
                  : 'Edit Reflection'
                : isAr
                ? 'إضافة تدوينة تدبّر جديدة'
                : 'New Quran Reflection'}
            </h2>
            <span className="text-xs font-bold text-[var(--accent-fg)] font-tajawal">
              {isAr ? 'تأمل شخصي' : 'Personal Note'}
            </span>
          </div>

          {/* Surah & Ayah Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="tadabbur-surah-select"
                className="block text-xs font-bold text-[var(--text)] font-tajawal"
              >
                {isAr ? 'اختر السورة' : 'Select Surah'}
              </label>
              <select
                id="tadabbur-surah-select"
                value={selectedSurah}
                onChange={(e) => {
                  setSelectedSurah(Number(e.target.value));
                  setSelectedAyah(1);
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs sm:text-sm text-[var(--text)] font-tajawal focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                {SURAHS_META.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. {isAr ? s.nameAr : `${s.nameEn} (${s.nameAr})`} ({s.versesCount})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="tadabbur-ayah-select"
                className="block text-xs font-bold text-[var(--text)] font-tajawal"
              >
                {isAr ? `رقم الآية (1 – ${maxAyah})` : `Ayah Number (1–${maxAyah})`}
              </label>
              <select
                id="tadabbur-ayah-select"
                value={selectedAyah}
                onChange={(e) => setSelectedAyah(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs sm:text-sm text-[var(--text)] font-mono tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                {Array.from({ length: maxAyah }, (_, i) => i + 1).map((num) => (
                  <option key={num} value={num}>
                    {num}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Bundled Verse Preview */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--accent-fg)] font-tajawal flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {isAr
                    ? `سورة ${selectedSurahMeta.nameAr} · الآية ${selectedAyah}`
                    : `Surah ${selectedSurahMeta.nameEn} · Ayah ${selectedAyah}`}
                </span>
              </span>
              <button
                type="button"
                onClick={() => handleOpenInMushaf(`${selectedSurah}:${selectedAyah}`, previewPage)}
                className="text-xs font-bold text-[var(--accent-fg)] hover:underline flex items-center gap-1 cursor-pointer font-tajawal"
              >
                <span>{isAr ? 'افتح في المصحف' : 'Open in Mushaf'}</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
            {loadingPreview ? (
              <p className="text-xs text-[var(--text-muted)] font-tajawal">
                {isAr ? 'جارٍ جلب الآية من المصحف المحلي...' : 'Loading bundled verse...'}
              </p>
            ) : previewText ? (
              <p
                dir="rtl"
                className="font-amiri text-base sm:text-lg leading-loose text-[var(--text)]"
              >
                ﴿{previewText}﴾
              </p>
            ) : null}
          </div>

          {/* Optional Title */}
          <div className="space-y-1">
            <label
              htmlFor="tadabbur-title-input"
              className="block text-xs font-bold text-[var(--text)] font-tajawal"
            >
              {isAr ? 'عنوان مختصر (اختياري)' : 'Short title (optional)'}
            </label>
            <input
              id="tadabbur-title-input"
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder={isAr ? 'مثال: وقفة مع وعد الله...' : 'e.g. A personal takeaway...'}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal"
            />
          </div>

          {/* Reflection Textarea */}
          <div className="space-y-1">
            <label
              htmlFor="tadabbur-note-input"
              className="block text-xs font-bold text-[var(--text)] font-tajawal"
            >
              {isAr ? 'تدبّرك وملاحظتك الشخصية' : 'Your personal reflection'}
            </label>
            <textarea
              id="tadabbur-note-input"
              rows={4}
              value={noteInput}
              onChange={(e) => {
                setNoteInput(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder={
                isAr
                  ? 'اكتب ما استوقَفَك في هذه الآية أو كيف ستعمل بها في يومك (ملاحظة شخصية)...'
                  : 'Write your personal thoughts or action steps inspired by this verse...'
              }
              className="w-full p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal leading-relaxed"
            />
            {formError && (
              <p className="text-xs font-bold text-[var(--danger-soft-text)] font-tajawal pt-1">
                {formError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setEditingEntry(null);
                setShowComposer(false);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs sm:text-sm font-bold text-[var(--text)] cursor-pointer font-tajawal"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs sm:text-sm font-bold cursor-pointer font-tajawal transition-colors"
            >
              {editingEntry
                ? isAr
                  ? 'حفظ التعديلات'
                  : 'Update Reflection'
                : isAr
                ? 'حفظ في الدفتر'
                : 'Save Reflection'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <section className="space-y-2.5">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAr
                ? 'ابحث في ملاحظاتك أو نص الآية أو اسم السورة...'
                : 'Search reflections, verses, or Surah names...'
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

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={isAr ? 'تصفية حسب السورة' : 'Filter by Surah'}
            value={filterSurah}
            onChange={(e) =>
              setFilterSurah(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="min-h-[40px] px-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-bold text-[var(--text)] font-tajawal"
          >
            <option value="all">{isAr ? 'كل السور' : 'All Surahs'}</option>
            {SURAHS_META.map((s) => (
              <option key={s.number} value={s.number}>
                {s.number}. {isAr ? s.nameAr : s.nameEn}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setFavoritesOnly((v) => !v)}
            aria-pressed={favoritesOnly}
            className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-bold font-tajawal flex items-center gap-1.5 cursor-pointer transition-colors ${
              favoritesOnly
                ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] text-[var(--accent-soft-text)]'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
            <span>{isAr ? 'المفضلة فقط' : 'Favorites'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))}
            className="min-h-[40px] px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-bold text-[var(--text)] font-tajawal cursor-pointer"
          >
            {sortOrder === 'newest'
              ? isAr
                ? 'الترتيب: الأحدث أولاً'
                : 'Sort: Newest'
              : isAr
              ? 'الترتيب: الأقدم أولاً'
              : 'Sort: Oldest'}
          </button>
        </div>
      </section>

      {/* Saved Entries List */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center space-y-3">
          <NotebookPen className="w-9 h-9 text-[var(--accent-fg)] mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-[var(--text)] font-tajawal">
              {entries.length === 0
                ? isAr
                  ? 'دفترك جاهز لتدوينة التدبّر الأولى'
                  : 'Your Reflection Journal is Empty'
                : isAr
                ? 'لا توجد تدوينات مطابقة للبحث'
                : 'No matching reflections'}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal">
              {isAr
                ? 'اختر أي سورة وآية لتسجيل تأمّلاتك الشخصية وحفظها محلياً على جهازك.'
                : 'Select any Surah and Ayah to record your private reflections offline.'}
            </p>
          </div>
          {!showComposer && entries.length === 0 && (
            <button
              type="button"
              onClick={openNewComposer}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs sm:text-sm font-bold font-tajawal cursor-pointer transition-colors"
            >
              {isAr ? 'ابدأ تدوينتك الأولى' : 'Write First Reflection'}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredEntries.map((entry) => {
            const surahMeta = SURAHS_META[entry.surahNumber - 1];
            const wasEdited = entry.updatedAt && entry.updatedAt !== entry.createdAt;
            return (
              <article
                key={entry.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3"
              >
                {/* Metadata & Actions Row */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-bold text-[var(--accent-fg)] font-tajawal">
                      {surahMeta
                        ? isAr
                          ? `سورة ${surahMeta.nameAr} · الآية ${entry.ayahNumber}`
                          : `Surah ${surahMeta.nameEn} · Ayah ${entry.ayahNumber}`
                        : entry.verseKey}{' '}
                      ·{' '}
                      <span className="text-[var(--text-muted)]">
                        {isAr ? 'تأمّل شخصي (ليس تفسيراً)' : 'Personal note (not Tafsir)'}
                      </span>
                    </p>
                    {entry.title && (
                      <h3 className="text-base font-extrabold text-[var(--text)] font-tajawal">
                        {entry.title}
                      </h3>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(entry.id)}
                      aria-label={isAr ? 'تفضيل' : 'Favorite'}
                      aria-pressed={entry.isFavorite}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                        entry.isFavorite
                          ? 'text-[var(--accent-fg)] bg-[var(--accent-soft)]'
                          : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${entry.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditComposer(entry)}
                      aria-label={isAr ? 'تعديل التدوينة' : 'Edit reflection'}
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--accent-fg)] cursor-pointer transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(entry)}
                      aria-label={isAr ? 'حذف التدوينة' : 'Delete reflection'}
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger-soft-text)] cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Linked Verse Quote */}
                {entry.verseTextSnapshot && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 space-y-2">
                    <p
                      dir="rtl"
                      className="font-amiri text-base sm:text-lg leading-loose text-[var(--text)]"
                    >
                      ﴿{entry.verseTextSnapshot}﴾
                    </p>
                  </div>
                )}

                {/* User Reflection Note */}
                <p className="text-sm sm:text-base font-tajawal text-[var(--text)] leading-relaxed whitespace-pre-line">
                  {entry.note}
                </p>

                {/* Footer Timestamps & Mushaf Jump */}
                <div className="pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)] font-tajawal">
                  <div className="space-x-2 rtl:space-x-reverse">
                    <span>
                      {isAr ? 'أُنشئت: ' : 'Created: '}
                      {formatTimestamp(entry.createdAt)}
                    </span>
                    {wasEdited && (
                      <span>
                        · {isAr ? 'عُدّلت: ' : 'Updated: '}
                        {formatTimestamp(entry.updatedAt)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenInMushaf(entry.verseKey)}
                    className="font-bold text-[var(--accent-fg)] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>{isAr ? 'افتح الآية في المصحف' : 'Open in Mushaf'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Explicit Delete Confirmation via ModalShell */}
      <ModalShell
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={isAr ? 'تأكيد حذف التدوينة' : 'Confirm Deletion'}
        variant="center"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <div className="p-5 space-y-4">
          <p className="text-sm text-[var(--text)] font-tajawal leading-relaxed">
            {isAr
              ? 'هل أنت متأكد من حذف هذه التدوينة نهائياً من دفتر التدبّر؟ لا يمكن التراجع عن الحذف بعد تأكيده.'
              : 'Are you sure you want to permanently delete this reflection? This action cannot be undone.'}
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs sm:text-sm font-bold text-[var(--text)] font-tajawal cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (deleteTarget) {
                  deleteEntry(deleteTarget.id);
                  setDeleteTarget(null);
                }
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs sm:text-sm font-bold font-tajawal cursor-pointer transition-colors"
            >
              {isAr ? 'تأكيد الحذف' : 'Delete'}
            </button>
          </div>
        </div>
      </ModalShell>
    </div>
  );
};
