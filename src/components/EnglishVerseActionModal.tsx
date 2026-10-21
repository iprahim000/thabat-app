import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Share2,
  Bookmark,
  BookmarkCheck,
  Volume2,
  VolumeX,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { triggerSuccessHaptic, triggerSelectionHaptic } from '../lib/haptics';

export interface EnglishVerseActionTarget {
  verseKey: string;
  textArabic: string;
  textEnglish: string;
  surahNumber: number;
  ayahNumber: number;
  surahNameEn: string;
  surahNameAr: string;
  surahMeaningEn?: string;
  pageNumber: number;
}

interface EnglishVerseActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  verse: EnglishVerseActionTarget | null;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  onOpenShareModal: () => void;
  onOpenTafsir: () => void;
  isPlayingAudio: boolean;
  onToggleAudio: () => void;
  onMarkPageRead?: () => void;
}

export const EnglishVerseActionModal: React.FC<EnglishVerseActionModalProps> = ({
  isOpen,
  onClose,
  verse,
  isBookmarked,
  onToggleBookmark,
  onOpenShareModal,
  onOpenTafsir,
  isPlayingAudio,
  onToggleAudio,
  onMarkPageRead,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !verse) return null;

  const handleCopy = async () => {
    try {
      const formatted = `«${verse.textArabic}»\n\n"${verse.textEnglish}"\n\n— Surah ${verse.surahNameEn} (${verse.surahNameAr}) ${verse.verseKey}\n🌿 Thabat • English Quran Reader`;
      await navigator.clipboard.writeText(formatted);
      triggerSuccessHaptic();
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
    }
  };

  const handleAudio = () => {
    triggerSelectionHaptic();
    onToggleAudio();
  };

  const handleBookmark = () => {
    triggerSuccessHaptic();
    onToggleBookmark();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#0c231d] border border-[#d4af37]/30 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-stone-100 animate-in slide-in-from-bottom duration-300"
        onClick={(e) => e.stopPropagation()}
        dir="ltr"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#091a15] border-b border-[#d4af37]/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-lg bg-[#d4af37]/15 border border-[#d4af37]/30 text-[#d4af37] font-mono font-bold text-xs">
              {verse.verseKey}
            </span>
            <div>
              <h3 className="font-bold text-sm text-stone-100 flex items-center gap-1.5">
                <span>Surah {verse.surahNameEn}</span>
                <span className="font-amiri text-stone-400">({verse.surahNameAr})</span>
              </h3>
              {verse.surahMeaningEn && (
                <p className="text-[11px] text-[#d4af37]/80">"{verse.surahMeaningEn}" • Page {verse.pageNumber}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Verse Snippet Preview */}
        <div className="p-5 overflow-y-auto space-y-4 max-h-[45vh] bg-[#0a201a]/50 scrollbar-thin">
          <div dir="rtl" className="text-right font-amiri font-bold text-xl sm:text-2xl leading-relaxed text-[#f3f4f6]">
            {verse.textArabic}
          </div>
          <div className="text-left font-sans text-sm sm:text-base leading-relaxed text-[#d1d5db] border-t border-[#d4af37]/15 pt-3">
            {verse.textEnglish}
          </div>
        </div>

        {/* Action Buttons Grid */}
        <div className="p-4 bg-[#091a15] border-t border-[#d4af37]/20 grid grid-cols-2 gap-2.5">
          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-xs transition-all cursor-pointer border ${
              copied
                ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300'
                : 'bg-[#14352b] hover:bg-[#1a4437] border-[#d4af37]/20 text-stone-200'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#d4af37]" />
                <span>Copy Verse</span>
              </>
            )}
          </button>

          {/* Share as Card */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShareModal();
            }}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-xs bg-[#14352b] hover:bg-[#1a4437] border border-[#d4af37]/20 text-stone-200 transition-all cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-[#d4af37]" />
            <span>Share Card</span>
          </button>

          {/* Audio Recitation */}
          <button
            type="button"
            onClick={handleAudio}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-xs transition-all cursor-pointer border ${
              isPlayingAudio
                ? 'bg-[#d4af37]/20 border-[#d4af37] text-[#d4af37]'
                : 'bg-[#14352b] hover:bg-[#1a4437] border-[#d4af37]/20 text-stone-200'
            }`}
          >
            {isPlayingAudio ? (
              <>
                <VolumeX className="w-4 h-4 text-[#d4af37] animate-pulse" />
                <span>Pause Audio</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-[#d4af37]" />
                <span>Listen Audio</span>
              </>
            )}
          </button>

          {/* Bookmark Toggle */}
          <button
            type="button"
            onClick={handleBookmark}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-xs transition-all cursor-pointer border ${
              isBookmarked
                ? 'bg-[#d4af37] text-stone-950 font-extrabold border-[#d4af37]'
                : 'bg-[#14352b] hover:bg-[#1a4437] border-[#d4af37]/20 text-stone-200'
            }`}
          >
            {isBookmarked ? (
              <>
                <BookmarkCheck className="w-4 h-4" />
                <span>Page Bookmarked ✓</span>
              </>
            ) : (
              <>
                <Bookmark className="w-4 h-4 text-[#d4af37]" />
                <span>Bookmark Page</span>
              </>
            )}
          </button>

          {/* Tafsir & Reflections */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTafsir();
            }}
            className="col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs bg-gradient-to-r from-[#d4af37]/20 via-[#d4af37]/30 to-[#d4af37]/20 hover:from-[#d4af37]/30 hover:to-[#d4af37]/40 border border-[#d4af37]/40 text-[#fde047] transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#d4af37]" />
            <span>Open Tafsir & Deep Contemplation</span>
            <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
          </button>
        </div>
      </div>
    </div>
  );
};
