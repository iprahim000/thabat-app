import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Heart,
  X,
  BookOpen,
  Sparkles,
  Layers,
  ArrowUpDown,
  WifiOff,
  ChevronDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  HADITH_BOOKS,
  HADITH_CATEGORIES,
  HADITHS_DATABASE,
  getHadithOfTheDay,
  searchHadiths,
  getAdjacentHadiths,
} from '../data/hadithData';
import { HadithItem, HadithBookId, HadithCategory } from '../types';
import { useHadithFavorites } from '../lib/hadithFavorites';
import { useOnlineStatus } from '../lib/useOnlineStatus';
import { HadithCard } from '../components/hadith/HadithCard';
import { HadithOfTheDayCard } from '../components/hadith/HadithOfTheDayCard';
import { HadithCategoryCard } from '../components/hadith/HadithCategoryCard';
import { HadithDetailModal } from '../components/hadith/HadithDetailModal';
import { DeveloperCard } from '../components/DeveloperCard';

export const HadithScreen: React.FC = () => {
  const { lang, isRTL } = useApp();
  const isAr = lang === 'ar';
  const isOnline = useOnlineStatus();

  const { favorites, toggleFavorite, isFavorite } = useHadithFavorites();

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<HadithCategory | 'all'>('all');
  const [selectedBook, setSelectedBook] = useState<HadithBookId | 'all'>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'number' | 'narrator'>('default');
  const [showFilters, setShowFilters] = useState(false);

  // Selected Hadith for Modal
  const [activeHadith, setActiveHadith] = useState<HadithItem | null>(null);

  // Hadith of the Day
  const hadithOfTheDay = useMemo(() => getHadithOfTheDay(), []);

  // Filtered & Searched Results
  const filteredHadiths = useMemo(() => {
    return searchHadiths({
      query: searchQuery,
      category: selectedCategory,
      bookId: selectedBook,
      grade: selectedGrade,
      favoritesOnly: showFavoritesOnly,
      favoriteIds: favorites,
      sortBy,
    });
  }, [searchQuery, selectedCategory, selectedBook, selectedGrade, showFavoritesOnly, favorites, sortBy]);

  // Adjacent Hadiths for navigation in modal
  const adjacent = useMemo(() => {
    if (!activeHadith) return { prev: undefined, next: undefined };
    return getAdjacentHadiths(activeHadith.id, filteredHadiths);
  }, [activeHadith, filteredHadiths]);

  const activeFiltersCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedBook !== 'all' ? 1 : 0) +
    (selectedGrade !== 'all' ? 1 : 0) +
    (showFavoritesOnly ? 1 : 0) +
    (sortBy !== 'default' ? 1 : 0);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedBook('all');
    setSelectedGrade('all');
    setShowFavoritesOnly(false);
    setSortBy('default');
  };

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className="space-y-6 pb-24 px-3 sm:px-4 max-w-3xl mx-auto select-none"
    >
      {/* ====================================================================
          A. HEADER SECTION
          ==================================================================== */}
      <header className="space-y-1.5 text-right pt-2">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[var(--text)] font-tajawal tracking-tight">
              {isAr ? 'الأحاديث النبوية' : 'Prophetic Hadiths'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] font-tajawal mt-0.5">
              {isAr
                ? 'من هدي النبي ﷺ، نتعلم ونقتدي.'
                : 'From the prophetic guidance: learning and following.'}
            </p>
          </div>

          {/* Quick Offline indicator */}
          {!isOnline && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--warning-soft)] text-[var(--warning-soft-text)] border border-[var(--border)] text-[11px] font-tajawal shrink-0">
              <WifiOff className="w-3.5 h-3.5" />
              <span>{isAr ? 'يعمل دون إنترنت' : 'Offline Mode'}</span>
            </div>
          )}
        </div>
      </header>

      {/* ====================================================================
          B. SEARCH BAR & QUICK FILTERS TOGGLE
          ==================================================================== */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          {/* Functional Search Field */}
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث في نصوص الأحاديث، الرواة، الكتب، أو الأبواب...'
                  : 'Search by Hadith text, narrator, book...'
              }
              className="w-full min-h-[46px] pr-10 pl-9 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-xs sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] font-tajawal"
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

          {/* Favorites Filter Button */}
          <button
            type="button"
            onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
            aria-label={isAr ? 'عرض الأحاديث المحفوظة' : 'Show saved Hadiths'}
            className={`min-h-[46px] px-3.5 rounded-2xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer text-xs font-bold font-tajawal focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
              showFavoritesOnly
                ? 'bg-[var(--danger-soft)] border-[var(--danger)]/40 text-[var(--danger-soft-text)] shadow-2xs'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${showFavoritesOnly ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">{isAr ? 'المفضلة' : 'Saved'}</span>
            {favorites.length > 0 && (
              <span className="font-mono text-[11px] px-1.5 py-0.2 rounded-full bg-[var(--danger)] text-white font-bold">
                {favorites.length}
              </span>
            )}
          </button>

          {/* Filter Drawer Toggle */}
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            aria-label={isAr ? 'تصفية الأحاديث' : 'Filter Hadiths'}
            className={`min-h-[46px] px-3.5 rounded-2xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer text-xs font-bold font-tajawal focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
              showFilters || activeFiltersCount > 0
                ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--border-strong)] shadow-xs'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
            }`}
          >
            <Filter className="w-4 h-4" />
            <span className="hidden sm:inline">{isAr ? 'تصفية' : 'Filters'}</span>
            {activeFiltersCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-[var(--on-primary)]" />
            )}
          </button>
        </div>

        {/* Expandable Filter Controls */}
        {showFilters && (
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 space-y-3.5 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--accent-fg)] font-tajawal">
              <span>{isAr ? 'خيارات التصفية والفرز:' : 'Filters & Sorting:'}</span>
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[var(--text-muted)] hover:text-[var(--text)] underline cursor-pointer"
                >
                  {isAr ? 'إعادة ضبط' : 'Reset'}
                </button>
              )}
            </div>

            {/* Filter by Book Collection */}
            <div className="space-y-1.5">
              <label className="block text-[11px] text-[var(--text-muted)] font-tajawal">
                {isAr ? 'المصدر / ديوان الحديث:' : 'Collection:'}
              </label>
              <select
                value={selectedBook}
                onChange={(e) => setSelectedBook(e.target.value as HadithBookId | 'all')}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs font-tajawal text-[var(--text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <option value="all">{isAr ? 'جميع الكتب (الكتب الثمانية)' : 'All Collections (8 Books)'}</option>
                {HADITH_BOOKS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {isAr ? b.nameAr : b.nameEn}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter by Authenticity Grade & Sort By */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-[11px] text-[var(--text-muted)] font-tajawal">
                  {isAr ? 'درجة الصحة:' : 'Authenticity Grade:'}
                </label>
                <select
                  value={selectedGrade}
                  onChange={(e) => setSelectedGrade(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs font-tajawal text-[var(--text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <option value="all">{isAr ? 'جميع الدرجات' : 'All Grades'}</option>
                  <option value="متفق عليه">{isAr ? 'متفق عليه' : 'Muttafaqun Alayh'}</option>
                  <option value="صحيح">{isAr ? 'صحيح' : 'Sahih'}</option>
                  <option value="حسن">{isAr ? 'حسن' : 'Hasan'}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] text-[var(--text-muted)] font-tajawal">
                  {isAr ? 'الترتيب حسب:' : 'Sort By:'}
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs font-tajawal text-[var(--text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <option value="default">{isAr ? 'ترتيب الكتب المعتمد' : 'Default Collection Order'}</option>
                  <option value="number">{isAr ? 'رقم الحديث' : 'Hadith Number'}</option>
                  <option value="narrator">{isAr ? 'الراوي أبجدياً' : 'Narrator (Alphabetical)'}</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ====================================================================
          C. HADITH OF THE DAY (Featured Card)
          Shown when no active search or custom filter is applied
          ==================================================================== */}
      {!searchQuery && selectedCategory === 'all' && selectedBook === 'all' && !showFavoritesOnly && (
        <HadithOfTheDayCard
          hadith={hadithOfTheDay}
          isFavorite={isFavorite(hadithOfTheDay.id)}
          onToggleFavorite={toggleFavorite}
          onOpenDetails={(h) => setActiveHadith(h)}
          isAr={isAr}
        />
      )}

      {/* ====================================================================
          D. HADITH CATEGORIES (7 Categories)
          ==================================================================== */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--icon-fg)]" />
            <h2 className="text-xs sm:text-sm font-bold text-[var(--text)] font-tajawal">
              {isAr ? 'أبواب الهدي النبوي:' : 'Hadith Categories:'}
            </h2>
          </div>

          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="text-xs text-[var(--accent-fg)] font-bold hover:underline font-tajawal cursor-pointer"
            >
              {isAr ? 'عرض جميع الأبواب' : 'Show all'}
            </button>
          )}
        </div>

        {/* 2-Column Responsive Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {HADITH_CATEGORIES.map((cat) => {
            const count = HADITHS_DATABASE.filter((h) => h.category === cat.id).length;
            return (
              <HadithCategoryCard
                key={cat.id}
                category={cat}
                count={count}
                isSelected={selectedCategory === cat.id}
                onClick={() =>
                  setSelectedCategory(selectedCategory === cat.id ? 'all' : cat.id)
                }
                isAr={isAr}
              />
            );
          })}
        </div>
      </section>

      {/* ====================================================================
          E. LATEST / FILTERED HADITHS LIST
          ==================================================================== */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[var(--icon-fg)]" />
            <h2 className="text-xs sm:text-sm font-bold text-[var(--text)] font-tajawal">
              {showFavoritesOnly
                ? isAr
                  ? 'الأحاديث المحفوظة'
                  : 'Saved Hadiths'
                : selectedCategory !== 'all'
                ? HADITH_CATEGORIES.find((c) => c.id === selectedCategory)?.nameAr || ''
                : isAr
                ? 'رياض الأحاديث الشريفة'
                : 'Prophetic Traditions'}
            </h2>
          </div>

          <span className="text-xs text-[var(--text-muted)] font-tajawal">
            {filteredHadiths.length} {isAr ? 'حديث' : 'hadiths'}
          </span>
        </div>

        {/* List of Hadiths */}
        {filteredHadiths.length > 0 ? (
          <div className="space-y-3.5">
            {filteredHadiths.map((hadith) => (
              <HadithCard
                key={hadith.id}
                hadith={hadith}
                isFavorite={isFavorite(hadith.id)}
                onToggleFavorite={toggleFavorite}
                onOpenDetails={(h) => setActiveHadith(h)}
                isAr={isAr}
              />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-8 text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-sm text-[var(--text)] font-tajawal">
              {showFavoritesOnly
                ? isAr
                  ? 'لم تقم بحفظ أي أحاديث بعد'
                  : 'No saved hadiths yet'
                : isAr
                ? 'لا توجد أحاديث مطابقة لبحثك'
                : 'No hadiths match your search'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-tajawal max-w-sm mx-auto">
              {showFavoritesOnly
                ? isAr
                  ? 'يمكنك حفظ أي حديث من خلال الضغط على أيقونة القلب للرجوع إليه دون إنترنت.'
                  : 'You can bookmark any hadith by tapping the heart icon.'
                : isAr
                ? 'جرّب كتابة كلمات أخرى أو تغيير خيارات التصفية والكتب.'
                : 'Try searching with different terms or reset your filters.'}
            </p>
            {(searchQuery || selectedCategory !== 'all' || selectedBook !== 'all' || showFavoritesOnly) && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-xs font-tajawal transition-all cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                {isAr ? 'عرض جميع الأحاديث' : 'Show All Hadiths'}
              </button>
            )}
          </div>
        )}
      </section>

      {/* ====================================================================
          HADITH DETAIL MODAL
          ==================================================================== */}
      {activeHadith && (
        <HadithDetailModal
          hadith={activeHadith}
          isOpen={Boolean(activeHadith)}
          onClose={() => setActiveHadith(null)}
          isFavorite={isFavorite(activeHadith.id)}
          onToggleFavorite={toggleFavorite}
          onNavigatePrev={
            adjacent.prev ? () => setActiveHadith(adjacent.prev!) : undefined
          }
          onNavigateNext={
            adjacent.next ? () => setActiveHadith(adjacent.next!) : undefined
          }
          hasPrev={Boolean(adjacent.prev)}
          hasNext={Boolean(adjacent.next)}
          isAr={isAr}
        />
      )}

      {/* ====================================================================
          DEVELOPER CONTACT CARD (at the very bottom of the Hadith screen)
          ==================================================================== */}
      <DeveloperCard className="mt-8" />
    </div>
  );
};

export default HadithScreen;
