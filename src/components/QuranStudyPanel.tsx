import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  Info,
} from 'lucide-react';
import {
  QuranVerse,
  TRANSLATION_OPTIONS,
  TAFSIR_OPTIONS,
  fetchVerseTranslation,
  fetchVerseTafsir,
  toArabicNumeral,
} from '../lib/quranApi';
import { SURAHS_META } from '../data/quranMeta';

export type StudyTab = 'meanings' | 'tafsir' | 'translation';

interface QuranStudyPanelProps {
  verse: QuranVerse;
  versesOnPage: QuranVerse[];
  activeTab: StudyTab;
  onTabChange: (tab: StudyTab) => void;
  onSelectVerse: (verse: QuranVerse) => void;
  onClose: () => void;
  isMobileModal?: boolean;
}

const STORAGE_KEY_TRANS_ID = 'thabat_quran_trans_id';
const STORAGE_KEY_TAFSIR_ID = 'thabat_quran_tafsir_id';

export const QuranStudyPanel: React.FC<QuranStudyPanelProps> = ({
  verse,
  versesOnPage,
  activeTab,
  onTabChange,
  onSelectVerse,
  onClose,
  isMobileModal = false,
}) => {
  // Selected translation language ID (Default: English Saheeh International = 20)
  const [selectedTransId, setSelectedTransId] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_TRANS_ID);
    return saved ? parseInt(saved, 10) : 20;
  });

  // Selected Tafsir ID (Default: Ibn Kathir = 14)
  const [selectedTafsirId, setSelectedTafsirId] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_TAFSIR_ID);
    return saved ? parseInt(saved, 10) : 14;
  });

  // Data states
  const [content, setContent] = useState<{ text: string; source: string; author: string } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);

  // Parse Surah and Ayah number from verse_key (e.g. "2:255")
  const [surahNumStr, ayahNumStr] = verse.verse_key.split(':');
  const surahNum = parseInt(surahNumStr, 10);
  const ayahNum = parseInt(ayahNumStr, 10);
  const surahMeta = SURAHS_META.find((s) => s.number === surahNum);

  // Find index of current verse on the page for next/prev navigation
  const currentIndex = versesOnPage.findIndex((v) => v.verse_key === verse.verse_key);
  const prevVerse = currentIndex > 0 ? versesOnPage[currentIndex - 1] : null;
  const nextVerse = currentIndex >= 0 && currentIndex < versesOnPage.length - 1 ? versesOnPage[currentIndex + 1] : null;

  // Persist settings
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_TRANS_ID, selectedTransId.toString());
  }, [selectedTransId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_TAFSIR_ID, selectedTafsirId.toString());
  }, [selectedTafsirId]);

  // Load content whenever verse, tab, or source selection changes
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setHasError(false);

    const loadData = async () => {
      try {
        if (activeTab === 'meanings') {
          // Short simple explanation: Al-Tafsir Al-Muyassar (ID: 16)
          const data = await fetchVerseTafsir(verse.verse_key, 16);
          if (active) {
            setContent(data);
            setIsLoading(false);
          }
        } else if (activeTab === 'tafsir') {
          // Full Tafsir (Ibn Kathir, Al-Sa'di, Al-Baghawi)
          const data = await fetchVerseTafsir(verse.verse_key, selectedTafsirId);
          if (active) {
            setContent(data);
            setIsLoading(false);
          }
        } else if (activeTab === 'translation') {
          // Translation (English, French, Turkish, Urdu, Indonesian)
          const data = await fetchVerseTranslation(verse.verse_key, selectedTransId);
          if (active) {
            setContent(data);
            setIsLoading(false);
          }
        }
      } catch (err) {
        if (active) {
          console.error('Error fetching Quran study data:', err);
          setHasError(true);
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [verse.verse_key, activeTab, selectedTransId, selectedTafsirId]);

  return (
    <div
      className={`bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-md flex flex-col ${
        isMobileModal
          ? 'w-full max-h-[85vh] rounded-t-3xl overflow-hidden'
          : 'w-full max-h-[calc(100vh-6rem)] rounded-2xl overflow-hidden'
      }`}
      dir="rtl"
    >
      {/* Visual grab bar on mobile */}
      {isMobileModal && (
        <div className="pt-2.5 pb-1 bg-[var(--surface-2)] flex justify-center items-center shrink-0">
          <div className="w-12 h-1.5 rounded-full bg-[var(--border)]" />
        </div>
      )}

      {/* 
        ========================================================================
        PANEL HEADER: SIMPLE, CALM, UNCLUTTERED
        ========================================================================
      */}
      <div className="bg-[var(--surface-2)] border-b border-[var(--border-subtle)] px-4 py-2.5 flex items-center justify-between select-none shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-amiri font-bold text-base sm:text-lg text-[var(--text)]">
            سُورَةُ {surahMeta?.nameAr || ''}
          </span>
          <span className="text-[var(--accent-fg)]">•</span>
          <span className="font-amiri font-bold text-sm sm:text-base text-[var(--accent-fg)]">
            الآية {toArabicNumeral(ayahNum)}
          </span>
        </div>

        {/* Minimal Controls */}
        <div className="flex items-center gap-1">
          {prevVerse && (
            <button
              type="button"
              onClick={() => onSelectVerse(prevVerse)}
              className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl hover:bg-[var(--surface-soft)] text-[var(--accent-fg)] cursor-pointer flex items-center justify-center transition-colors"
              title="الآية السابقة"
              aria-label="الآية السابقة"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          {nextVerse && (
            <button
              type="button"
              onClick={() => onSelectVerse(nextVerse)}
              className="min-h-[36px] min-w-[36px] p-1.5 rounded-xl hover:bg-[var(--surface-soft)] text-[var(--accent-fg)] cursor-pointer flex items-center justify-center transition-colors"
              title="الآية التالية"
              aria-label="الآية التالية"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] p-2 rounded-xl hover:bg-[var(--surface-soft)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer ms-1 flex items-center justify-center transition-colors"
            aria-label="إغلاق التفسير"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 
        ========================================================================
        THREE CLEAN TABS: 🌿 معنى الآية | 📚 التفسير | 🌐 الترجمة
        ========================================================================
      */}
      <div className="bg-[var(--surface-2)] border-b border-[var(--border-subtle)] px-3 py-1.5 flex items-center gap-1.5">
        {/* Tab 1: معنى الآية */}
        <button
          type="button"
          onClick={() => onTabChange('meanings')}
          className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold font-tajawal transition-colors cursor-pointer text-center ${
            activeTab === 'meanings'
              ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
              : 'text-[var(--text)] hover:bg-[var(--surface-soft)]'
          }`}
        >
          🌿 معنى الآية
        </button>

        {/* Tab 2: التفسير */}
        <button
          type="button"
          onClick={() => onTabChange('tafsir')}
          className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold font-tajawal transition-colors cursor-pointer text-center ${
            activeTab === 'tafsir'
              ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
              : 'text-[var(--text)] hover:bg-[var(--surface-soft)]'
          }`}
        >
          📚 التفسير
        </button>

        {/* Tab 3: الترجمة */}
        <button
          type="button"
          onClick={() => onTabChange('translation')}
          className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold font-tajawal transition-colors cursor-pointer text-center ${
            activeTab === 'translation'
              ? 'bg-[var(--primary)] text-[var(--on-primary)] shadow-xs'
              : 'text-[var(--text)] hover:bg-[var(--surface-soft)]'
          }`}
        >
          🌐 الترجمة
        </button>
      </div>

      {/* 
        ========================================================================
        SUBTLE SELECTOR (Only shown for Tafsir book or Translation language)
        ========================================================================
      */}
      {activeTab === 'tafsir' && (
        <div className="px-4 py-1.5 bg-[var(--surface-2)] border-b border-[var(--border-subtle)] flex items-center justify-between text-xs">
          <span className="text-[var(--text-muted)] font-tajawal">الكتاب:</span>
          <select
            value={selectedTafsirId}
            onChange={(e) => setSelectedTafsirId(parseInt(e.target.value, 10))}
            className="bg-transparent border-0 font-bold text-[var(--accent-fg)] focus:ring-0 cursor-pointer py-0 text-xs"
          >
            {TAFSIR_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id} className="bg-[var(--surface)] text-[var(--text)]">
                {opt.nameAr}
              </option>
            ))}
          </select>
        </div>
      )}

      {activeTab === 'translation' && (
        <div className="px-4 py-1.5 bg-[var(--surface-2)] border-b border-[var(--border-subtle)] flex items-center justify-between text-xs">
          <span className="text-[var(--text-muted)] font-tajawal">اللغة:</span>
          <select
            value={selectedTransId}
            onChange={(e) => setSelectedTransId(parseInt(e.target.value, 10))}
            className="bg-transparent border-0 font-bold text-[var(--accent-fg)] focus:ring-0 cursor-pointer py-0 text-xs"
          >
            {TRANSLATION_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id} className="bg-[var(--surface)] text-[var(--text)]">
                {opt.nativeName}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* 
        ========================================================================
        CONTENT AREA: CALM, COMFORTABLE READING, BREATHING SPACE
        ========================================================================
      */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 max-h-[62vh] sm:max-h-[68vh] scrollbar-thin overscroll-contain">
        
        {/* Loading Spinner */}
        {isLoading && (
          <div className="py-10 text-center space-y-2">
            <div className="w-6 h-6 rounded-full border-2 border-[var(--accent-fg)] border-t-transparent animate-spin mx-auto" />
            <p className="text-xs font-tajawal text-[var(--text-muted)]">جاري التحميل...</p>
          </div>
        )}

        {/* Technical Error Fallback Card */}
        {hasError && !isLoading && (
          <div className="py-8 px-4 text-center space-y-3 bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl max-w-sm mx-auto">
            <div className="w-10 h-10 rounded-full bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center mx-auto">
              <Info className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-amiri font-bold text-[var(--text)]">
                تعذر تحميل المحتوى
              </p>
              <p className="text-xs text-[var(--text-muted)] font-tajawal">
                حدث خطأ أثناء قراءة البيانات المدمجة. يرجى إعادة المحاولة.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                setHasError(false);
              }}
              className="min-h-[44px] px-4 py-2 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold rounded-xl shadow-xs cursor-pointer transition-all active:scale-95 inline-flex items-center gap-1.5"
            >
              <span>إعادة المحاولة</span>
            </button>
          </div>
        )}

        {/* Peaceful Content Typography */}
        {!isLoading && !hasError && content && (
          <div className="space-y-3">
            {/* 1. MEANING */}
            {activeTab === 'meanings' && (
              <p
                className="font-amiri text-base sm:text-lg text-[var(--text)] leading-[2.2] select-text"
                dangerouslySetInnerHTML={{ __html: content.text }}
              />
            )}

            {/* 2. TAFSIR */}
            {activeTab === 'tafsir' && (
              <div
                className="font-amiri text-base sm:text-lg text-[var(--text)] leading-[2.2] select-text space-y-2"
                dangerouslySetInnerHTML={{ __html: content.text }}
              />
            )}

            {/* 3. TRANSLATION */}
            {activeTab === 'translation' && (
              <p
                className={`text-sm sm:text-base text-[var(--text)] leading-relaxed select-text font-normal ${
                  selectedTransId === 234 ? 'font-amiri text-base leading-[2.2]' : 'font-sans'
                }`}
                dir={selectedTransId === 234 ? 'rtl' : 'ltr'}
              >
                {content.text}
              </p>
            )}

            {/* Subtle Minimal Source Attribution */}
            <div className="pt-3 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] font-tajawal flex items-center justify-between">
              <span>المصدر:</span>
              <span className="text-[var(--text)] truncate max-w-[80%] font-medium">
                {content.source}
              </span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
