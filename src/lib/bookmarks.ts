export interface QuranBookmark {
  page: number; // 1 to 604
  createdAt: string; // ISO date string
  label?: string;
}

export const STORAGE_KEY_BOOKMARKS = 'thabat_quran_bookmarks_v1';
export const STORAGE_KEY_LEGACY_BOOKMARK = 'thabat_quran_bookmark';
export const MAX_BOOKMARKS = 50;

/**
 * Validates and retrieves all bookmarks from localStorage with seamless legacy migration.
 */
export function getBookmarks(): QuranBookmark[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }

  let list: QuranBookmark[] = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BOOKMARKS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        list = parsed
          .filter(
            (b) =>
              b &&
              typeof b === 'object' &&
              Number.isInteger(b.page) &&
              b.page >= 1 &&
              b.page <= 604 &&
              typeof b.createdAt === 'string'
          )
          .slice(0, MAX_BOOKMARKS);
      }
    }
  } catch {
    list = [];
  }

  // Legacy single bookmark migration
  try {
    const legacyRaw = localStorage.getItem(STORAGE_KEY_LEGACY_BOOKMARK);
    if (legacyRaw) {
      const legacyPage = parseInt(legacyRaw, 10);
      if (Number.isInteger(legacyPage) && legacyPage >= 1 && legacyPage <= 604) {
        const alreadyExists = list.some((b) => b.page === legacyPage);
        if (!alreadyExists) {
          list.unshift({
            page: legacyPage,
            createdAt: new Date().toISOString(),
          });
          if (list.length > MAX_BOOKMARKS) {
            list = list.slice(0, MAX_BOOKMARKS);
          }
          localStorage.setItem(STORAGE_KEY_BOOKMARKS, JSON.stringify(list));
        }
      }
    }
  } catch {
    // Ignore legacy read errors
  }

  return list;
}

/**
 * Persists bookmarks to localStorage and keeps the legacy single bookmark in sync.
 */
export function saveBookmarks(bookmarks: QuranBookmark[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;

  const valid = (bookmarks || [])
    .filter(
      (b) =>
        b &&
        typeof b === 'object' &&
        Number.isInteger(b.page) &&
        b.page >= 1 &&
        b.page <= 604
    )
    .slice(0, MAX_BOOKMARKS);

  try {
    localStorage.setItem(STORAGE_KEY_BOOKMARKS, JSON.stringify(valid));
  } catch (err) {
    console.error('Failed to save bookmarks:', err);
  }

  // Keep legacy single-bookmark key in sync with newest or first bookmark
  try {
    if (valid.length > 0) {
      localStorage.setItem(STORAGE_KEY_LEGACY_BOOKMARK, valid[0].page.toString());
    } else {
      localStorage.removeItem(STORAGE_KEY_LEGACY_BOOKMARK);
    }
  } catch {
    // Ignore
  }

  // Notify listeners across app
  try {
    window.dispatchEvent(new CustomEvent('thabat_bookmarks_changed', { detail: valid }));
  } catch {
    // Ignore
  }
}

/**
 * Check if a page is currently bookmarked.
 */
export function isPageBookmarked(page: number, bookmarks?: QuranBookmark[]): boolean {
  const current = bookmarks || getBookmarks();
  return current.some((b) => b.page === page);
}

/**
 * Toggle bookmark for a page. Returns new state and updated list.
 */
export function toggleBookmarkForPage(
  page: number,
  label?: string
): { isBookmarked: boolean; bookmarks: QuranBookmark[] } {
  if (page < 1 || page > 604) {
    return { isBookmarked: false, bookmarks: getBookmarks() };
  }

  const current = getBookmarks();
  const existingIdx = current.findIndex((b) => b.page === page);

  if (existingIdx >= 0) {
    // Remove
    const updated = current.filter((_, idx) => idx !== existingIdx);
    saveBookmarks(updated);
    return { isBookmarked: false, bookmarks: updated };
  } else {
    // Add to top
    const newBookmark: QuranBookmark = {
      page,
      createdAt: new Date().toISOString(),
      label: label?.trim() || undefined,
    };
    const updated = [newBookmark, ...current.filter((b) => b.page !== page)].slice(0, MAX_BOOKMARKS);
    saveBookmarks(updated);
    return { isBookmarked: true, bookmarks: updated };
  }
}

/**
 * Remove a specific page bookmark.
 */
export function removeBookmark(page: number): QuranBookmark[] {
  const current = getBookmarks();
  const updated = current.filter((b) => b.page !== page);
  saveBookmarks(updated);
  return updated;
}
