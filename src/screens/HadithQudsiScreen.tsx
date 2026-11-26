import React, { useState, useMemo } from 'react';
import {
  Search,
  Heart,
  Bookmark,
  X,
  BookOpenText,
  Sparkles,
  ZoomIn,
  ZoomOut,
  History,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  HADITH_QUDSI_COLLECTIONS,
  HADITH_QUDSI_LIST,
  searchHadithQudsi,
  getAdjacentHadithQudsi,
} from '../data/hadithQudsiData';
import { HadithQudsiBookFilter, HadithQudsiItem } from '../types';
import { useHadithQudsiState } from '../lib/hadithQudsiStorage';
import { HadithQudsiCard } from '../components/hadithQudsi/HadithQudsiCard';
import { HadithQudsiDetailModal } from '../components/hadithQudsi/HadithQudsiDetailModal';
import { DeveloperCard } from '../components/DeveloperCard';

export const HadithQudsiScreen: React.FC = () => {
  const { lang, isRTL } = useApp();
  const isAr = lang === 'ar';

  const {
    favorites,
    bookmarks,
    lastReadId,
    fontSize,
    minFontSize,
    maxFontSize,
    isFavorite,
    isBookmarked,
    toggleFavorite,
    toggleBookmark,
    markLastRead,
    updateFontSize,
  } = useHadithQudsiState();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCollection, setSelectedCollection] = useState<HadithQudsiBookFilter>('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
  const [activeHadith, setActiveHadith] = useState<HadithQudsiItem | null>(null);

  const filteredHadiths = useMemo(() => {
    return searchHadithQudsi({
      query: searchQuery,
      collection: selectedCollection,
      favoritesOnly: showFavoritesOnly,
      bookmarksOnly: showBookmarksOnly,
      favoriteIds: favorites,
      bookmarkIds: bookmarks,
    });
  }, [
    searchQuery,
    selectedCollection,
    showFavoritesOnly,
    showBookmarksOnly,
    favorites,
    bookmarks,
  ]);

  const lastReadHadith = useMemo(() => {
    if (!lastReadId) return null;
    return HADITH_QUDSI_LIST.find((h) => h.id === lastReadId) || null;
  }, [lastReadId]);

  const adjacent = useMemo(() => {
    if (!activeHadith) return { prev: undefined, next: undefined };
    return getAdjacentHadithQudsi(activeHadith.id, filteredHadiths);
  }, [activeHadith, filteredHadiths]);

  const handleOpenDetails = (item: HadithQudsiItem) => {
    markLastRead(item.id);
    setActiveHadith(item);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCollection('all');
    setShowFavoritesOnly(false);
    setShowBookmarksOnly(false);
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCollection !== 'all' ||
    showFavoritesOnly ||
    showBookmarksOnly;

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className="space-y-5 pb-24 px-3 sm:px-4 max-w-3xl mx-auto select-none"
    >
      {/* Header & Welcoming Introduction */}
      <header className="pt-2 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[var(--text)] font-tajawal tracking-tight">
              {isAr ? 'الأحاديث القدسية' : 'Hadith Qudsi'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal mt-0.5">
              {isAr
                ? 'أحاديث يرويها النبي ﷺ عن ربّه تبارك وتعالى'
                : 'Sacred Hadiths narrated by the Prophet ﷺ from Allah Almighty'}
            </p>
          </div>
          <span className="text-xs font-bold font-tajawal text-[var(--accent-fg)] shrink-0 pt-1">
            {HADITH_QUDSI_LIST.length} {isAr ? 'حديثاً صحيحاً' : 'Authentic Hadiths'}
          </span>
        </div>

        {/* Welcoming Explanatory Card */}
        <div className="rounded-2xl p-4 border border-[var(--border)] bg-[var(--surface)] space-y-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--accent-fg)] font-tajawal">
            <BookOpenText className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'ما هو الحديث القدسي؟' : 'What is Hadith Qudsi?'}</span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text)] leading-relaxed font-tajawal">
            {isAr
              ? 'الحديث القدسي هو ما يخبرنا به النبي محمد ﷺ مسنداً إياه إلى الله عز وجل فيقول: «قال الله تعالى» أو «يقول الله». ويختلف عن القرآن الكريم بأن القرآن متعبَّد بتلاوته ومعجزٌ بلفظه ومنقول بالتواتر، أما الأحاديث القدسية فثابتة بأسانيد السنة النبوية. جمعنا لك هنا باقةً موثقةً من الصحيحين (البخاري ومسلم).'
              : 'Hadith Qudsi is a narration in which the Prophet Muhammad ﷺ conveys words attributed directly to Allah Almighty. Unlike the Noble Quran, it is preserved through authentic Prophetic chains and is not recited in prayer as Quranic revelation. All entries here are strictly verified from Sahih al-Bukhari and Sahih Muslim.'}
          </p>
        </div>

        {/* Continue Reading From Last Position */}
        {lastReadHadith && (
          <button
            type="button"
            onClick={() => handleOpenDetails(lastReadHadith)}
            className="w-full min-h-[56px] p-3.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-soft)] flex items-center justify-between gap-3 text-start hover:opacity-95 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-primary-bg)] text-[var(--icon-tile-primary-fg)] flex items-center justify-center shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-bold text-[var(--accent-soft-text)] font-tajawal">
                  {isAr ? 'متابعة القراءة من حيث توقفت' : 'Continue from last position'}
                </span>
                <span className="block text-sm font-extrabold text-[var(--text)] font-tajawal truncate">
                  {isAr ? lastReadHadith.titleAr : lastReadHadith.titleEn}
                </span>
              </div>
            </div>
            <span className="text-xs font-bold text-[var(--accent-fg)] font-tajawal shrink-0">
              {isAr ? 'فتح' : 'Open'}
            </span>
          </button>
        )}
      </header>

      {/* Search, Font Size, Favorites & Bookmarks Controls */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث بكلمة من الحديث، الراوي، أو المصدر...'
                  : 'Search Hadith text, narrator, or source...'
              }
              className="w-full min-h-[46px] pr-10 pl-9 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-xs sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal"
            />
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] absolute left-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFavoritesOnly((v) => !v)}
            aria-label={isAr ? 'المفضلة' : 'Favorites'}
            aria-pressed={showFavoritesOnly}
            className={`min-h-[46px] px-3 rounded-2xl border flex items-center justify-center gap-1.5 text-xs font-bold font-tajawal transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
              showFavoritesOnly
                ? 'bg-[var(--danger-soft)] border-[var(--danger)]/40 text-[var(--danger-soft-text)]'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${showFavoritesOnly ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">{isAr ? 'المفضلة' : 'Favorites'}</span>
            {favorites.length > 0 && (
              <span className="font-mono text-[11px]">{favorites.length}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowBookmarksOnly((v) => !v)}
            aria-label={isAr ? 'العلامات المحفوظة' : 'Bookmarks'}
            aria-pressed={showBookmarksOnly}
            className={`min-h-[46px] px-3 rounded-2xl border flex items-center justify-center gap-1.5 text-xs font-bold font-tajawal transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
              showBookmarksOnly
                ? 'bg-[var(--accent-soft)] border-[var(--border-strong)] text-[var(--accent-soft-text)]'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${showBookmarksOnly ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">{isAr ? 'العلامات' : 'Saved'}</span>
            {bookmarks.length > 0 && (
              <span className="font-mono text-[11px]">{bookmarks.length}</span>
            )}
          </button>
        </div>

        {/* Collection Filter & Font Size Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Filter by Hadith Collection */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCollection('all')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold font-tajawal transition-colors cursor-pointer ${
                selectedCollection === 'all'
                  ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--border-strong)]'
                  : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]'
              }`}
            >
              {isAr ? 'الكل' : 'All'}
            </button>
            {HADITH_QUDSI_COLLECTIONS.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => setSelectedCollection(col.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold font-tajawal transition-colors cursor-pointer ${
                  selectedCollection === col.id
                    ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--border-strong)]'
                    : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]'
                }`}
              >
                {col.id === 'muttafaqun'
                  ? isAr
                    ? 'متفق عليه'
                    : 'Muttafaqun Alayh'
                  : isAr
                  ? col.nameAr
                  : col.nameEn}
              </button>
            ))}
          </div>

          {/* Persistent Arabic Font Size Controls */}
          <div className="flex items-center justify-between sm:justify-end gap-1.5 px-3 py-1 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-tajawal text-[var(--text-muted)] shrink-0">
            <span>{isAr ? 'حجم الخط:' : 'Font:'}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => updateFontSize(fontSize - 2)}
                disabled={fontSize <= minFontSize}
                aria-label={isAr ? 'تصغير الخط' : 'Decrease font size'}
                className="w-8 h-8 rounded-lg hover:bg-[var(--surface-2)] disabled:opacity-35 flex items-center justify-center cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="font-mono text-xs w-6 text-center text-[var(--text)]">
                {fontSize}
              </span>
              <button
                type="button"
                onClick={() => updateFontSize(fontSize + 2)}
                disabled={fontSize >= maxFontSize}
                aria-label={isAr ? 'تكبير الخط' : 'Increase font size'}
                className="w-8 h-8 rounded-lg hover:bg-[var(--surface-2)] disabled:opacity-35 flex items-center justify-center cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Hadith Qudsi List */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--icon-fg)]" />
            <h2 className="text-xs sm:text-sm font-bold text-[var(--text)] font-tajawal">
              {showFavoritesOnly
                ? isAr
                  ? 'الأحاديث القدسية المفضلة'
                  : 'Favorite Hadith Qudsi'
                : showBookmarksOnly
                ? isAr
                  ? 'العلامات المرجعية المحفوظة'
                  : 'Bookmarked Hadith Qudsi'
                : isAr
                ? 'مختارات الأحاديث القدسية الصحيحة'
                : 'Verified Hadith Qudsi Collection'}
            </h2>
          </div>
          <span className="text-xs text-[var(--text-muted)] font-tajawal">
            {filteredHadiths.length} {isAr ? 'حديث' : 'hadiths'}
          </span>
        </div>

        {filteredHadiths.length > 0 ? (
          <div className="space-y-4">
            {filteredHadiths.map((item) => (
              <HadithQudsiCard
                key={item.id}
                hadith={item}
                fontSize={fontSize}
                isFavorite={isFavorite(item.id)}
                isBookmarked={isBookmarked(item.id)}
                isLastRead={lastReadId === item.id}
                onToggleFavorite={toggleFavorite}
                onToggleBookmark={toggleBookmark}
                onOpenDetails={handleOpenDetails}
                isAr={isAr}
              />
            ))}
          </div>
        ) : (
          <div className="bg-[var(--surface)] rounded-3xl p-8 text-center space-y-3 border border-[var(--border)]">
            <div className="w-12 h-12 rounded-2xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text)] font-tajawal">
              {isAr ? 'لا توجد أحاديث مطابقة حالياً' : 'No matching Hadith Qudsi found'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-tajawal max-w-sm mx-auto">
              {isAr
                ? 'جرّب تعديل كلمات البحث أو إعادة ضبط خيارات التصفية.'
                : 'Try adjusting your search query or resetting the active filters.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-xs font-tajawal cursor-pointer"
              >
                {isAr ? 'عرض جميع الأحاديث القدسية' : 'Show All Hadith Qudsi'}
              </button>
            )}
          </div>
        )}
      </section>

      {/* Dedicated Hadith Qudsi Detail Modal */}
      <HadithQudsiDetailModal
        hadith={activeHadith}
        isOpen={Boolean(activeHadith)}
        onClose={() => setActiveHadith(null)}
        fontSize={fontSize}
        minFontSize={minFontSize}
        maxFontSize={maxFontSize}
        onChangeFontSize={updateFontSize}
        isFavorite={activeHadith ? isFavorite(activeHadith.id) : false}
        isBookmarked={activeHadith ? isBookmarked(activeHadith.id) : false}
        onToggleFavorite={toggleFavorite}
        onToggleBookmark={toggleBookmark}
        onNavigatePrev={
          adjacent.prev ? () => handleOpenDetails(adjacent.prev!) : undefined
        }
        onNavigateNext={
          adjacent.next ? () => handleOpenDetails(adjacent.next!) : undefined
        }
        hasPrev={Boolean(adjacent.prev)}
        hasNext={Boolean(adjacent.next)}
        isAr={isAr}
      />

      <DeveloperCard className="mt-8" />
    </div>
  );
};

export default HadithQudsiScreen;
