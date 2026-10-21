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
      className={`bg-[#FFFDF5] text-stone-900 border border-[#c5a059]/50 shadow-lg flex flex-col ${
        isMobileModal ? 'w-full max-h-[80vh] rounded-t-3xl' : 'w-full rounded-2xl overflow-hidden'
      }`}
      dir="rtl"
    >
      {/* 
        ========================================================================
        PANEL HEADER: SIMPLE, CALM, UNCLUTTERED
        ========================================================================
      */}
      <div className="bg-[#FAF4E2] border-b border-[#c5a059]/30 px-4 py-2.5 flex items-center justify-between select-none">
        <div className="flex items-center gap-2">
          <span className="font-amiri font-bold text-base text-stone-950">
            سُورَةُ {surahMeta?.nameAr || ''}
          </span>
          <span className="text-[#845b16]">•</span>
          <span className="font-amiri font-bold text-sm text-[#845b16]">
            الآية {toArabicNumeral(ayahNum)}
          </span>
        </div>

        {/* Minimal Controls */}
        <div className="flex items-center gap-1">
          {prevVerse && (
            <button
              type="button"
              onClick={() => onSelectVerse(prevVerse)}
              className="p-1 rounded-lg hover:bg-black/5 text-[#845b16] cursor-pointer"
              title="الآية السابقة"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          {nextVerse && (
            <button
              type="button"
              onClick={() => onSelectVerse(nextVerse)}
              className="p-1 rounded-lg hover:bg-black/5 text-[#845b16] cursor-pointer"
              title="الآية التالية"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-black/10 text-stone-500 cursor-pointer ms-2"
            title="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 
        ========================================================================
        THREE CLEAN TABS: 🌿 معنى الآية | 📚 التفسير | 🌐 الترجمة
        ========================================================================
      */}
      <div className="bg-[#FAF4E2]/60 border-b border-[#c5a059]/30 px-3 py-1.5 flex items-center gap-1.5">
        {/* Tab 1: معنى الآية */}
        <button
          type="button"
          onClick={() => onTabChange('meanings')}
          className={`flex-1 py-1 px-2 rounded-lg text-xs font-bold font-tajawal transition-colors cursor-pointer text-center ${
            activeTab === 'meanings'
              ? 'bg-[#b8860b] text-white shadow-xs'
              : 'text-stone-700 hover:bg-[#EBDCB6]'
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
              ? 'bg-[#b8860b] text-white shadow-xs'
              : 'text-stone-700 hover:bg-[#EBDCB6]'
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
              ? 'bg-[#b8860b] text-white shadow-xs'
              : 'text-stone-700 hover:bg-[#EBDCB6]'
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
        <div className="px-4 py-1.5 bg-[#FAF6ED] border-b border-[#c5a059]/20 flex items-center justify-between text-xs">
          <span className="text-stone-600 font-tajawal">الكتاب:</span>
          <select
            value={selectedTafsirId}
            onChange={(e) => setSelectedTafsirId(parseInt(e.target.value, 10))}
            className="bg-transparent border-0 font-bold text-[#845b16] focus:ring-0 cursor-pointer py-0 text-xs"
          >
            {TAFSIR_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.nameAr}
              </option>
            ))}
          </select>
        </div>
      )}

      {activeTab === 'translation' && (
        <div className="px-4 py-1.5 bg-[#FAF6ED] border-b border-[#c5a059]/20 flex items-center justify-between text-xs">
          <span className="text-stone-600 font-tajawal">اللغة:</span>
          <select
            value={selectedTransId}
            onChange={(e) => setSelectedTransId(parseInt(e.target.value, 10))}
            className="bg-transparent border-0 font-bold text-[#845b16] focus:ring-0 cursor-pointer py-0 text-xs"
          >
            {TRANSLATION_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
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
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 max-h-[50vh] sm:max-h-[60vh] scrollbar-thin">
        
        {/* Loading Spinner */}
        {isLoading && (
          <div className="py-10 text-center space-y-2">
            <div className="w-6 h-6 rounded-full border-2 border-[#c5a059] border-t-transparent animate-spin mx-auto" />
            <p className="text-xs font-tajawal text-stone-500">جاري التحميل...</p>
          </div>
        )}

        {/* Error Fallback */}
        {hasError && !isLoading && (
          <div className="py-8 text-center space-y-2">
            <Info className="w-6 h-6 text-amber-700 mx-auto" />
            <p className="text-sm font-amiri font-bold text-stone-800">
              المصدر غير متاح حاليًا
            </p>
          </div>
        )}

        {/* Peaceful Content Typography */}
        {!isLoading && !hasError && content && (
          <div className="space-y-3">
            {/* 1. MEANING */}
            {activeTab === 'meanings' && (
              <p
                className="font-amiri text-base sm:text-lg text-stone-900 leading-[2.2] select-text"
                dangerouslySetInnerHTML={{ __html: content.text }}
              />
            )}

            {/* 2. TAFSIR */}
            {activeTab === 'tafsir' && (
              <div
                className="font-amiri text-base sm:text-lg text-stone-900 leading-[2.2] select-text space-y-2"
                dangerouslySetInnerHTML={{ __html: content.text }}
              />
            )}

            {/* 3. TRANSLATION */}
            {activeTab === 'translation' && (
              <p
                className={`text-sm sm:text-base text-stone-900 leading-relaxed select-text font-normal ${
                  selectedTransId === 234 ? 'font-amiri text-base leading-[2.2]' : 'font-sans'
                }`}
                dir={selectedTransId === 234 ? 'rtl' : 'ltr'}
              >
                {content.text}
              </p>
            )}

            {/* Subtle Minimal Source Attribution */}
            <div className="pt-3 border-t border-[#c5a059]/20 text-[11px] text-stone-500 font-tajawal flex items-center justify-between">
              <span>المصدر:</span>
              <span className="text-stone-700 truncate max-w-[80%] font-medium">
                {content.source}
              </span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
