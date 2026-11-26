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
import { ModalShell } from './ui/ModalShell';
import { ENABLE_VERSE_AUDIO } from '../config';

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
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(formatted);
      }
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
    <ModalShell
      open={isOpen}
      onClose={onClose}
      variant="sheet"
      maxWidthClass="max-w-lg"
      dir="ltr"
      title={
        <div className="flex items-center gap-2.5">
          <span className="px-2.5 py-1 rounded-lg bg-[var(--badge-bg)] border border-[var(--badge-border)] text-[var(--badge-text)] font-mono font-bold text-xs">
            {verse.verseKey}
          </span>
          <div>
            <h3 className="font-bold text-sm text-[var(--text)] flex items-center gap-1.5 line-clamp-1">
              <span>Surah {verse.surahNameEn}</span>
              <span className="font-amiri text-[var(--text-muted)]">({verse.surahNameAr})</span>
            </h3>
            {verse.surahMeaningEn && (
              <p className="text-[11px] text-[var(--accent-fg)] line-clamp-1">"{verse.surahMeaningEn}" • Page {verse.pageNumber}</p>
            )}
          </div>
        </div>
      }
      bodyClassName="bg-[var(--surface)] text-[var(--text)] p-0"
    >

        {/* Verse Snippet Preview */}
        <div className="p-5 overflow-y-auto space-y-4 max-h-[45vh] bg-[var(--surface-2)] scrollbar-thin">
          <div dir="rtl" className="text-right font-amiri font-bold text-xl sm:text-2xl leading-relaxed text-[var(--text)]">
            {verse.textArabic}
          </div>
          <div className="text-left font-sans text-sm sm:text-base leading-relaxed text-[var(--text-muted)] border-t border-[var(--border-subtle)] pt-3">
            {verse.textEnglish}
          </div>
        </div>

        {/* Action Buttons Grid */}
        <div className="p-4 bg-[var(--surface)] border-t border-[var(--border)] grid grid-cols-2 gap-2.5">
          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-xs transition-all cursor-pointer border ${
              copied
                ? 'bg-[var(--success-soft)] border-[var(--border-strong)] text-[var(--success-soft-text)]'
                : 'bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] border-[var(--border)] text-[var(--text)]'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[var(--success)]" />
                <span>Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[var(--accent-fg)]" />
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
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-xs bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] border border-[var(--border)] text-[var(--text)] transition-all cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-[var(--accent-fg)]" />
            <span>Share Card</span>
          </button>

          {/* Audio Recitation */}
          {ENABLE_VERSE_AUDIO && (
            <button
              type="button"
              onClick={handleAudio}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-xs transition-all cursor-pointer border ${
                isPlayingAudio
                  ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] text-[var(--accent-soft-text)]'
                  : 'bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] border-[var(--border)] text-[var(--text)]'
              }`}
            >
              {isPlayingAudio ? (
                <>
                  <VolumeX className="w-4 h-4 text-[var(--accent-fg)] animate-pulse" />
                  <span>Pause Audio</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-[var(--accent-fg)]" />
                  <span>Listen Audio</span>
                </>
              )}
            </button>
          )}

          {/* Bookmark Toggle */}
          <button
            type="button"
            onClick={handleBookmark}
            className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-bold text-xs transition-all cursor-pointer border ${
              isBookmarked
                ? 'bg-[var(--primary)] text-[var(--on-primary)] font-extrabold border-[var(--border-strong)]'
                : 'bg-[var(--surface-2)] hover:bg-[var(--surface-soft)] border-[var(--border)] text-[var(--text)]'
            }`}
          >
            {isBookmarked ? (
              <>
                <BookmarkCheck className="w-4 h-4" />
                <span>Page Bookmarked ✓</span>
              </>
            ) : (
              <>
                <Bookmark className="w-4 h-4 text-[var(--accent-fg)]" />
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
            className="col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-xs bg-[var(--primary)] hover:bg-[var(--primary-hover)] border border-[var(--border-strong)] text-[var(--on-primary)] transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Open Tafsir & Deep Contemplation</span>
            <Sparkles className="w-3.5 h-3.5" />
          </button>
        </div>
    </ModalShell>
  );
};
