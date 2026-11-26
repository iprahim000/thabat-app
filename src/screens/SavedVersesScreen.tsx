import React, { useState } from 'react';
import {
  Bookmark,
  Search,
  BookOpen,
  Pencil,
  Trash2,
  Check,
  X,
  Sparkles,
  MessageSquare,
  Share2,
  ArrowRight,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SavedVerse } from '../types';
import { VerseShareModal } from '../components/VerseShareModal';

export const SavedVersesScreen: React.FC = () => {
  const {
    savedVerses,
    removeSavedVerse,
    updateSavedVerseNote,
    openVerseDetail,
    navigateTo,
    lang,
    isRTL,
    showNotification,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingVerseKey, setEditingVerseKey] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [sharingVerse, setSharingVerse] = useState<SavedVerse | null>(null);

  const isAr = lang === 'ar';

  // Filter verses by search query (surah, ayah, text, or note content)
  const filteredVerses = savedVerses.filter((v) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      v.surahNameAr.toLowerCase().includes(q) ||
      v.surahNameEn.toLowerCase().includes(q) ||
      v.textArabic.toLowerCase().includes(q) ||
      v.verseKey.includes(q) ||
      (v.note && v.note.toLowerCase().includes(q))
    );
  });

  const handleStartEditNote = (verse: SavedVerse) => {
    setEditingVerseKey(verse.verseKey);
    setNoteInput(verse.note || '');
  };

  const handleSaveNote = (verseKey: string) => {
    updateSavedVerseNote(verseKey, noteInput);
    setEditingVerseKey(null);
    showNotification(
      isAr ? 'تم حفظ خاطرة وتدبر الآية بنجاح' : 'Personal reflection saved',
      'success'
    );
  };

  const handleDeleteNote = (verseKey: string) => {
    updateSavedVerseNote(verseKey, '');
    setEditingVerseKey(null);
    showNotification(
      isAr ? 'تم مسح الخاطرة' : 'Reflection removed',
      'info'
    );
  };

  const handleRemoveVerse = (verseKey: string) => {
    removeSavedVerse(verseKey);
    showNotification(
      isAr ? 'تمت إزالة الآية من المحفوظات' : 'Verse removed from saved list',
      'info'
    );
  };

  return (
    <div className="space-y-6 pb-12 font-tajawal" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header Banner */}
      <div className="spiritual-card rounded-3xl p-5 sm:p-6 border border-[var(--border)] shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] border border-[var(--border-subtle)] text-[var(--icon-fg)] flex items-center justify-center shadow-xs">
              <Bookmark className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[var(--text)]">
                {isAr ? 'آياتي المحفوظة وتدبراتي' : 'Saved Verses & Reflections'}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {isAr
                  ? `${savedVerses.length} آية محفوظة مع خواطرك وتدبراتك الشخصية`
                  : `${savedVerses.length} saved verses with personal notes`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo('quran')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>{isAr ? 'تصفح المصحف' : 'Read Mushaf'}</span>
          </button>
        </div>

        {/* Search Bar */}
        {savedVerses.length > 0 && (
          <div className="relative pt-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'ابحث في الآيات المحفوظة أو الخواطر...' : 'Search saved verses or reflections...'}
              className="w-full min-h-[44px] px-10 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
            />
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-5 rtl:right-3.5 ltr:left-3.5" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] absolute top-3 rtl:left-2 ltr:right-2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Saved Verses List */}
      {savedVerses.length === 0 ? (
        <div className="spiritual-card rounded-3xl p-8 sm:p-12 text-center space-y-4 border border-[var(--border)]">
          <div className="w-16 h-16 rounded-2xl bg-[var(--icon-tile-bg)] border border-[var(--border-subtle)] text-[var(--icon-fg)] mx-auto flex items-center justify-center shadow-xs">
            <Bookmark className="w-8 h-8" />
          </div>
          <div className="space-y-1.5 max-w-sm mx-auto">
            <h3 className="text-base font-bold text-[var(--text)]">
              {isAr ? 'لا توجد آيات محفوظة بعد' : 'No Saved Verses Yet'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              {isAr
                ? 'أثناء تلاوة القرآن الكريم، اضغط على زر حفظ الآية لتدوين خواطرك وتأملاتك وحفظ الآيات المؤثرة في قلبك هنا.'
                : 'While reciting the Quran, tap the bookmark icon on any ayah to write reflections and revisit them anytime.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('quran')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold transition-all shadow-xs inline-flex items-center gap-2 cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>{isAr ? 'ابدأ تلاوة القرآن الآن' : 'Start Reading Quran'}</span>
          </button>
        </div>
      ) : filteredVerses.length === 0 ? (
        <div className="text-center py-12 text-xs text-[var(--text-muted)]">
          {isAr ? 'لم يتم العثور على نتائج تطابق بحثك' : 'No matches found for your search query'}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredVerses.map((verse) => {
            const isEditing = editingVerseKey === verse.verseKey;
            const hasNote = Boolean(verse.note && verse.note.trim());

            return (
              <div
                key={verse.verseKey}
                className="spiritual-card rounded-2xl p-4 sm:p-5 border border-[var(--border)] space-y-3.5 shadow-2xs transition-all hover:border-[var(--border-strong)]"
              >
                {/* Verse Header: Surah, Ayah, Date & Quick actions */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[var(--badge-bg)] border border-[var(--badge-border)] text-[var(--badge-text)] font-mono">
                      {verse.verseKey}
                    </span>
                    <h3 className="text-sm font-bold text-[var(--text)]">
                      {isAr ? `سورة ${verse.surahNameAr}` : `Surah ${verse.surahNameEn}`} - {isAr ? `آية ${verse.ayahNumber}` : `Ayah ${verse.ayahNumber}`}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    {/* Share Card Trigger */}
                    <button
                      type="button"
                      onClick={() => setSharingVerse(verse)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--accent-fg)] hover:bg-[var(--surface-2)] cursor-pointer"
                      title={isAr ? 'مشاركة كبطاقة' : 'Share Card'}
                    >
                      <Share2 className="w-4 h-4" />
                    </button>

                    {/* View Ayah in Context */}
                    <button
                      type="button"
                      onClick={() => openVerseDetail(verse.verseKey)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface-2)] cursor-pointer"
                      title={isAr ? 'عرض التفاسير والترجمة' : 'View Tafsir'}
                    >
                      <BookOpen className="w-4 h-4" />
                    </button>

                    {/* Remove from saved */}
                    <button
                      type="button"
                      onClick={() => handleRemoveVerse(verse.verseKey)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                      title={isAr ? 'إزالة من المحفوظات' : 'Remove verse'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Sacred Quran Text */}
                <p className="text-base sm:text-lg font-amiri font-bold leading-relaxed text-[var(--text)] bg-[var(--surface-2)] p-3.5 rounded-xl border border-[var(--border-subtle)]">
                  «{verse.textArabic}»
                </p>

                {/* Personal Reflection / Notes Box */}
                <div className="pt-1">
                  {isEditing ? (
                    <div className="space-y-2 p-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--border)]">
                      <label className="block text-xs font-bold text-[var(--accent-soft-text)]">
                        {isAr ? 'تدبراتي وخواطري حول هذه الآية:' : 'Personal Reflection / Notes:'}
                      </label>
                      <textarea
                        rows={3}
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder={isAr ? 'اكتب ما استقر في قلبك عند تلاوة هذه الآية المباركة...' : 'Write your personal thoughts on this ayah...'}
                        className="w-full p-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                      />
                      <div className="flex items-center justify-end gap-2 pt-1">
                        {hasNote && (
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(verse.verseKey)}
                            className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                          >
                            {isAr ? 'حذف الخاطرة' : 'Delete'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingVerseKey(null)}
                          className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold text-[var(--text-muted)] hover:bg-[var(--surface-2)] cursor-pointer"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveNote(verse.verseKey)}
                          className="min-h-[36px] px-4 py-1 rounded-lg text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] shadow-xs cursor-pointer flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isAr ? 'حفظ الخاطرة' : 'Save'}</span>
                        </button>
                      </div>
                    </div>
                  ) : hasNote ? (
                    <div className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-subtle)] flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent-soft-text)]">
                          <MessageSquare className="w-3 h-3" />
                          <span>{isAr ? 'خواطر وتدبرات شخصية:' : 'Personal Reflection:'}</span>
                        </div>
                        <p className="text-xs text-[var(--text)] whitespace-pre-wrap leading-relaxed">
                          {verse.note}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleStartEditNote(verse)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold text-[var(--accent-soft-text)] hover:bg-[var(--surface-2)] transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStartEditNote(verse)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl border border-dashed border-[var(--border)] hover:border-[var(--border-strong)] text-[var(--text-muted)] hover:text-[var(--text)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[var(--accent-fg)]" />
                      <span>{isAr ? 'إضافة تدبر أو خاطرة على هذه الآية...' : 'Add personal reflection note...'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Share Verse Card Modal if opened */}
      {sharingVerse && (
        <VerseShareModal
          isOpen={Boolean(sharingVerse)}
          onClose={() => setSharingVerse(null)}
          verse={{
            textAr: sharingVerse.textArabic,
            textEn: sharingVerse.textArabic,
            referenceAr: `سورة ${sharingVerse.surahNameAr} - آية ${sharingVerse.ayahNumber}`,
            referenceEn: `Surah ${sharingVerse.surahNameEn} - Ayah ${sharingVerse.ayahNumber}`,
          }}
          lang={lang}
        />
      )}
    </div>
  );
};
