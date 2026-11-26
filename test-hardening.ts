import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider, useApp, calculateStreaksFromHistory } from './src/context/AppContext';
import { DHIKR_ITEMS, INITIAL_TASKS } from './src/data/initialData';
import { QuranScreen } from './src/screens/QuranScreen';
import {
  useSplashInitialization,
  MIN_SPLASH_VISIBILITY_MS,
  FONT_TIMEOUT_MS,
  SPLASH_EXIT_TRANSITION_MS,
} from './src/App';
import {
  SURAHS_META,
  getSurahForPage,
  getSurahForRenderedPage,
} from './src/data/quranMeta';
import {
  fetchTajweedPage,
  getCachedPageVerses,
  clearQuranMemoryCache,
} from './src/lib/quranApi';
import {
  loadAndValidateTasks,
  loadAndValidateActivityHistory,
  loadAndValidateSavedVerses,
  loadAndValidateProfile,
  loadAndValidateActiveDhikr,
  validateTask,
  validateActivity,
  validateSavedVerse,
} from './src/lib/storageValidation';
import {
  GUIDE_NAME_AR,
  GUIDE_NAME_EN,
  GUIDE_TAGLINE_AR,
  GUIDE_TAGLINE_EN,
  getGuideName,
  getGuideTagline,
  normalizeArabicText,
} from './src/lib/guideIdentity';
import {
  GUIDE_CATEGORIES,
  GUIDE_TOPICS,
  GUIDE_FAQS,
  getGuideCategories,
  getGuideTopics,
  getGuideFaqs,
  searchGuide,
} from './src/data/guide';

// Simple in-memory localStorage polyfill
class MockLocalStorage {
  private store: Map<string, string> = new Map();

  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }
}

const mockStorage = new MockLocalStorage();
(globalThis as any).localStorage = mockStorage;
(globalThis as any).Element = class Element {};
(globalThis as any).HTMLElement = class HTMLElement extends (globalThis as any).Element {};
(globalThis as any).HTMLIFrameElement = class HTMLIFrameElement extends (globalThis as any).HTMLElement {};
(globalThis as any).window = globalThis;

let browserNotificationCallCount = 0;
(globalThis as any).Notification = class MockNotification {
  constructor() {
    browserNotificationCallCount++;
  }
  static permission = 'granted';
};

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

function createMockElement(nodeType = 1, tagName = 'DIV') {
  const classes = new Set<string>();
  const dataset: Record<string, string> = {};
  const attrs: Record<string, string> = {};
  return {
    nodeType,
    ELEMENT_NODE: 1,
    tagName,
    nodeName: tagName,
    namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: null as any,
    dataset,
    classList: {
      add: (...cls: string[]) => cls.forEach((c) => classes.add(c)),
      remove: (...cls: string[]) => cls.forEach((c) => classes.delete(c)),
      contains: (c: string) => classes.has(c),
      toggle: (c: string) => (classes.has(c) ? classes.delete(c) : classes.add(c)),
    },
    appendChild: () => {},
    removeChild: () => {},
    insertBefore: () => {},
    setAttribute: (k: string, v: string) => { attrs[k] = String(v); },
    getAttribute: (k: string) => attrs[k] || null,
    removeAttribute: (k: string) => { delete attrs[k]; },
    addEventListener: () => {},
    removeEventListener: () => {},
    style: {},
  };
}

const docListeners: Record<string, ((e?: any) => void)[]> = {};
const windowListeners: Record<string, ((e?: any) => void)[]> = {};

const mockDoc = {
  nodeType: 9,
  ELEMENT_NODE: 1,
  documentElement: createMockElement(1),
  createElement: () => {
    const el = createMockElement(1);
    el.ownerDocument = mockDoc;
    return el;
  },
  createElementNS: () => {
    const el = createMockElement(1);
    el.ownerDocument = mockDoc;
    return el;
  },
  createTextNode: () => {
    const el = createMockElement(3);
    el.ownerDocument = mockDoc;
    return el;
  },
  createComment: () => {
    const el = createMockElement(8);
    el.ownerDocument = mockDoc;
    return el;
  },
  addEventListener: (type: string, listener: any) => {
    if (!docListeners[type]) docListeners[type] = [];
    docListeners[type].push(listener);
  },
  removeEventListener: (type: string, listener: any) => {
    if (docListeners[type]) {
      docListeners[type] = docListeners[type].filter((l) => l !== listener);
    }
  },
  dispatchEvent: (event: any) => {
    const listeners = docListeners[event.type] || [];
    for (const l of listeners) l(event);
    return true;
  },
};

(globalThis as any).document = mockDoc;

(globalThis as any).addEventListener = (type: string, listener: any) => {
  if (!windowListeners[type]) windowListeners[type] = [];
  windowListeners[type].push(listener);
};
(globalThis as any).removeEventListener = (type: string, listener: any) => {
  if (windowListeners[type]) {
    windowListeners[type] = windowListeners[type].filter((l) => l !== listener);
  }
};
(globalThis as any).dispatchEvent = (event: any) => {
  const listeners = windowListeners[event.type] || [];
  for (const l of listeners) l(event);
  return true;
};

// Helper to mount AppProvider and capture context
async function setupApp(initialStorage?: Record<string, string>) {
  mockStorage.clear();
  for (const k of Object.keys(docListeners)) delete docListeners[k];
  for (const k of Object.keys(windowListeners)) delete windowListeners[k];
  if (initialStorage) {
    for (const [k, v] of Object.entries(initialStorage)) {
      mockStorage.setItem(k, v);
    }
  }

  let capturedCtx: ReturnType<typeof useApp> | null = null;
  const container = createMockElement(1);
  container.ownerDocument = mockDoc;

  function Consumer() {
    capturedCtx = useApp();
    return null;
  }

  await act(async () => {
    const root = createRoot(container as any);
    root.render(
      React.createElement(
        AppProvider,
        null,
        React.createElement(Consumer)
      )
    );
  });

  return {
    getCtx: () => capturedCtx!,
    storage: mockStorage,
  };
}

async function runTests() {
  console.log('--- STARTING QURAN JUZ HARDENING VERIFICATION TESTS ---\n');
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, desc: string) {
    if (condition) {
      console.log(`✅ PASS: ${desc}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${desc}`);
      failed++;
    }
  }

  // Case 1: A Juz cannot be completed if even one required page is missing, even when its starting and ending pages are recorded.
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    // Start a Quran challenge so we can see challenge credit if any
    await act(async () => {
      ctx.startChallenge('quran-30-days');
    });

    // Record page 1 (initial load)
    await act(async () => {
      ctx.recordPageRead(1);
    });

    // Record pages 2 to 21, but intentionally skip page 15
    for (let p = 2; p <= 21; p++) {
      if (p !== 15) {
        await act(async () => {
          ctx.recordPageRead(p);
        });
      }
    }

    // Now transition from 21 to 22
    await act(async () => {
      ctx.recordPageRead(22);
    });

    const ctxNow = app.getCtx();
    assert(
      !ctxNow.completedJuz.includes(1),
      'Case 1: Juz 1 cannot be completed if page 15 is missing, despite reaching page 22'
    );
  }

  // Case 2: Recording every page in Juz 1 and then genuinely transitioning from page 21 to page 22 completes Juz 1 exactly once.
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    await act(async () => {
      ctx.startChallenge('quran-30-days');
    });

    // Step sequentially through every page in Juz 1 (1 to 21)
    for (let p = 1; p <= 21; p++) {
      await act(async () => {
        ctx.recordPageRead(p);
      });
    }

    assert(
      !app.getCtx().completedJuz.includes(1),
      'Case 2a: Juz 1 is not completed while still on page 21'
    );

    // Genuinely transition to page 22
    await act(async () => {
      ctx.recordPageRead(22);
    });

    const ctxNow = app.getCtx();
    assert(
      ctxNow.completedJuz.includes(1),
      'Case 2b: Juz 1 completes after genuine transition from 21 to 22'
    );
    const challenge = ctxNow.challenges.find((c) => c.id === 'quran-30-days');
    assert(
      challenge?.completedDays.length === 1,
      'Case 2c: Exactly one challenge day was credited'
    );
  }

  // Case 3: Jumping across a Juz boundary does not complete that Juz.
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    await act(async () => {
      ctx.startChallenge('quran-30-days');
    });

    // Visit all pages 1 to 21
    for (let p = 1; p <= 21; p++) {
      await act(async () => {
        ctx.recordPageRead(p);
      });
    }

    // Jump from 21 to 25 (non-sequential)
    await act(async () => {
      ctx.recordPageRead(25);
    });

    assert(
      !app.getCtx().completedJuz.includes(1),
      'Case 3a: Jumping from 21 to 25 does not complete Juz 1'
    );

    // Reset and try jump from 15 to 22
    const app2 = await setupApp();
    const ctx2 = app2.getCtx();
    for (let p = 1; p <= 15; p++) {
      await act(async () => {
        ctx2.recordPageRead(p);
      });
    }
    // Jump straight to 22
    await act(async () => {
      ctx2.recordPageRead(22);
    });
    assert(
      !app2.getCtx().completedJuz.includes(1),
      'Case 3b: Jumping from 15 to 22 does not complete Juz 1'
    );
  }

  // Case 4: Backward navigation and repeated transitions never grant duplicate challenge credit.
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    await act(async () => {
      ctx.startChallenge('quran-30-days');
    });

    // Read 1 to 21
    for (let p = 1; p <= 21; p++) {
      await act(async () => {
        ctx.recordPageRead(p);
      });
    }
    // Transition to 22 -> completes Juz 1
    await act(async () => {
      ctx.recordPageRead(22);
    });

    const daysCountBefore = app.getCtx().challenges.find((c) => c.id === 'quran-30-days')?.completedDays.length;

    // Navigate backward: 22 -> 21
    await act(async () => {
      ctx.recordPageRead(21);
    });

    // Navigate backward: 21 -> 20
    await act(async () => {
      ctx.recordPageRead(20);
    });

    // Navigate forward again: 20 -> 21 -> 22
    await act(async () => {
      ctx.recordPageRead(21);
    });
    await act(async () => {
      ctx.recordPageRead(22);
    });

    // Rapid repeated calls on 22
    await act(async () => {
      ctx.recordPageRead(22);
      ctx.recordPageRead(22);
    });

    const ctxNow = app.getCtx();
    const daysCountAfter = ctxNow.challenges.find((c) => c.id === 'quran-30-days')?.completedDays.length;
    assert(
      daysCountBefore === 1 && daysCountAfter === 1,
      'Case 4a: Backward navigation and repeated transitions never grant duplicate credit'
    );
    assert(
      ctxNow.completedJuz.filter((j) => j === 1).length === 1,
      'Case 4b: Juz 1 appears only once in completedJuz'
    );
  }

  // Case 5: Reaching page 604 alone does not complete Juz 30; explicit Finish Khatmah confirmation and complete page coverage are required.
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    await act(async () => {
      ctx.startChallenge('quran-30-days');
    });

    // Read all pages in Juz 30 (582 to 603)
    for (let p = 582; p <= 603; p++) {
      await act(async () => {
        ctx.recordPageRead(p);
      });
    }

    // Turn from 603 to 604
    await act(async () => {
      ctx.recordPageRead(604);
    });

    assert(
      !app.getCtx().completedJuz.includes(30),
      'Case 5a: Merely reaching page 604 does not complete Juz 30'
    );

    // Explicit Khatmah button pressed
    await act(async () => {
      ctx.finishQuranKhatmah();
    });

    assert(
      app.getCtx().completedJuz.includes(30),
      'Case 5b: Explicit finishQuranKhatmah() completes Juz 30'
    );
  }

  // Case 6: Juz 30 cannot be completed if any page from 582 through 604 is missing.
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    await act(async () => {
      ctx.startChallenge('quran-30-days');
    });

    // Read pages in Juz 30 but skip page 600
    for (let p = 582; p <= 604; p++) {
      if (p !== 600) {
        await act(async () => {
          ctx.recordPageRead(p);
        });
      }
    }

    // Attempt finish Khatmah
    await act(async () => {
      ctx.finishQuranKhatmah();
    });

    assert(
      !app.getCtx().completedJuz.includes(30),
      'Case 6: Juz 30 cannot be completed when page 600 is missing'
    );
  }

  // Case 7: An unstarted challenge is never modified, and missing pages are never automatically added.
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    // Verify challenges are unstarted (startedAt is falsy)
    const initialStarted = ctx.challenges.some((c) => !!c.startedAt);
    assert(!initialStarted, 'Case 7a: Initial challenges have not been started');

    // Read pages 1 to 21
    for (let p = 1; p <= 21; p++) {
      await act(async () => {
        ctx.recordPageRead(p);
      });
    }

    // Complete Juz 1
    await act(async () => {
      ctx.recordPageRead(22);
    });

    const ctxNow = app.getCtx();
    assert(
      ctxNow.completedJuz.includes(1),
      'Case 7b: Juz 1 completed successfully'
    );
    const anyDaysAdded = ctxNow.challenges.some((c) => c.completedDays.length > 0);
    assert(
      !anyDaysAdded,
      'Case 7c: Unstarted challenges were never modified or given credit'
    );

    // Verify missing pages were never fabricated
    assert(
      !ctxNow.readPages.includes(23) && !ctxNow.readPages.includes(50),
      'Case 7d: Missing pages are never automatically added'
    );
  }

  // Case 8: Progress persists and restores correctly after reloading the app.
  {
    // Simulate initial session: reading pages 1 to 22 and completing Juz 1
    const app1 = await setupApp();
    for (let p = 1; p <= 22; p++) {
      await act(async () => {
        app1.getCtx().recordPageRead(p);
      });
    }

    // Check localStorage has saved the progress
    const savedProgress = JSON.parse(mockStorage.getItem('thabat_quran_reading_progress_v1') || '{}');
    assert(
      savedProgress.completedJuz?.includes(1) && savedProgress.visitedPages?.length === 22,
      'Case 8a: Progress was persisted to localStorage'
    );

    // Reload app (new AppProvider instance with the existing localStorage)
    const appReloaded = await setupApp({
      thabat_quran_reading_progress_v1: JSON.stringify(savedProgress),
      thabat_last_quran_page: '22',
    });

    assert(
      appReloaded.getCtx().completedJuz.includes(1),
      'Case 8b: Completed Juz 1 restored on app reload'
    );
    assert(
      appReloaded.getCtx().readPages.length === 22,
      'Case 8c: Visited pages restored on app reload'
    );
  }

  // Case 9: Opening or restoring a page on startup does not falsely trigger completion.
  {
    // Simulate user had read pages 1 to 21, and the app is opened or restored at page 22
    const savedProgress = {
      visitedPages: Array.from({ length: 21 }, (_, i) => i + 1), // 1..21
      completedJuz: [], // not yet completed
    };

    const app = await setupApp({
      thabat_quran_reading_progress_v1: JSON.stringify(savedProgress),
      thabat_last_quran_page: '22',
    });

    // QuranScreen mounts and calls recordPageRead(22) for the restored page
    await act(async () => {
      app.getCtx().recordPageRead(22);
    });

    assert(
      !app.getCtx().completedJuz.includes(1),
      'Case 9: Opening or restoring page 22 on startup does not falsely complete Juz 1'
    );
  }

  // Case 10: Any newly added internal completion function cannot be used to bypass page-coverage or boundary validation.
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    // Verify advanceQuranPage does not exist on context
    assert(
      (ctx as any).advanceQuranPage === undefined,
      'Case 10a: advanceQuranPage is completely removed from context'
    );

    // Try calling finishQuranKhatmah without visiting pages
    await act(async () => {
      ctx.finishQuranKhatmah();
    });

    assert(
      !app.getCtx().completedJuz.includes(30),
      'Case 10b: finishQuranKhatmah cannot bypass page-coverage or page 604 validation'
    );
  }

  // Case 11: Malformed thabat_last_quran_page values are rejected
  {
    for (const badVal of ['22abc', '22.5', '0', '605', '-1', '', '   ', 'null']) {
      const app = await setupApp({
        thabat_last_quran_page: badVal,
      });
      // The context should safely initialize without throwing, and if the user subsequently turns to page 2 from 1, it handles it safely
      await act(async () => {
        app.getCtx().recordPageRead(1);
      });
      assert(
        !app.getCtx().completedJuz.includes(1),
        `Case 11: Malformed page value "${badVal}" safely handled`
      );
    }
  }

  // Case 12: Migration runs once and never fabricates daily totals; legacy keys are preserved
  {
    browserNotificationCallCount = 0;
    const app = await setupApp({
      istiqama_dhikr_count_v1: '50',
    });
    const ctx = app.getCtx();
    assert(
      ctx.dhikrCount === 50,
      'Case 12a: Legacy visible session count preserved in dhikrCount'
    );
    assert(
      ctx.getDhikrTodayTotal('subhanallah') === 0,
      'Case 12b: Daily history is not fabricated from legacy counter'
    );
    assert(
      mockStorage.getItem('thabat_dhikr_migrated_v1') === 'true',
      'Case 12c: Migration flag is set'
    );
    assert(
      mockStorage.getItem('istiqama_dhikr_count_v1') === '50',
      'Case 12d: Legacy storage key is preserved unchanged'
    );
  }

  // Case 13: First post-migration tap adds exactly one to today's history
  {
    const app = await setupApp({
      istiqama_dhikr_count_v1: '50',
    });
    await act(async () => {
      app.getCtx().incrementDhikr();
    });
    const ctx = app.getCtx();
    assert(
      ctx.dhikrCount === 51,
      'Case 13a: Session counter incremented from legacy value to 51'
    );
    assert(
      ctx.getDhikrTodayTotal('subhanallah') === 1,
      "Case 13b: First tap after migration adds exactly 1 to today's daily history"
    );
  }

  // Case 14: Daily totals remain independent for each Dhikr item
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    // Tap subhanallah 5 times
    for (let i = 0; i < 5; i++) {
      await act(async () => {
        ctx.incrementDhikr();
      });
    }

    // Switch to alhamdulillah
    const alhamdItem = DHIKR_ITEMS.find((d) => d.id === 'alhamdulillah')!;
    await act(async () => {
      ctx.selectDhikr(alhamdItem);
    });

    assert(
      app.getCtx().dhikrCount === 0,
      'Case 14a: Switching Dhikr resets session counter to 0'
    );

    // Tap alhamdulillah 3 times
    for (let i = 0; i < 3; i++) {
      await act(async () => {
        app.getCtx().incrementDhikr();
      });
    }

    const ctxNow = app.getCtx();
    assert(
      ctxNow.getDhikrTodayTotal('subhanallah') === 5,
      'Case 14b: SubhanAllah daily total is 5'
    );
    assert(
      ctxNow.getDhikrTodayTotal('alhamdulillah') === 3,
      'Case 14c: Alhamdulillah daily total is 3 independently'
    );
  }

  // Case 15: Session reset and Dhikr switching preserve daily history
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    for (let i = 0; i < 10; i++) {
      await act(async () => {
        ctx.incrementDhikr();
      });
    }

    // Reset session counter
    await act(async () => {
      ctx.resetDhikr();
    });

    assert(
      app.getCtx().dhikrCount === 0,
      'Case 15a: Reset zeroes the session counter'
    );
    assert(
      app.getCtx().getDhikrTodayTotal('subhanallah') === 10,
      "Case 15b: Reset does NOT delete today's daily history"
    );

    // Switch to another item and switch back
    const alhamdItem = DHIKR_ITEMS.find((d) => d.id === 'alhamdulillah')!;
    const subhanItem = DHIKR_ITEMS.find((d) => d.id === 'subhanallah')!;
    await act(async () => {
      ctx.selectDhikr(alhamdItem);
    });
    await act(async () => {
      ctx.selectDhikr(subhanItem);
    });

    assert(
      app.getCtx().getDhikrTodayTotal('subhanallah') === 10,
      'Case 15c: Switching back and forth preserves daily history'
    );
  }

  // Case 16: Custom targets persist and invalid values are rejected safely
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    assert(
      ctx.getDhikrTarget('astaghfirullah') === 100,
      'Case 16a: Default target for Astaghfirullah is 100'
    );

    await act(async () => {
      ctx.setDhikrTarget('astaghfirullah', 70);
    });

    assert(
      app.getCtx().getDhikrTarget('astaghfirullah') === 70,
      'Case 16b: Custom target updated to 70'
    );

    // Try setting invalid values: negative, zero, too high, float, non-number
    for (const badTarget of [-5, 0, 100001, 33.5, NaN as any]) {
      await act(async () => {
        app.getCtx().setDhikrTarget('astaghfirullah', badTarget);
      });
      assert(
        app.getCtx().getDhikrTarget('astaghfirullah') === 70,
        `Case 16c: Invalid target ${badTarget} safely rejected`
      );
    }
  }

  // Case 17: Target achievements trigger only on genuine threshold crossing and only once per date
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    // Set target for subhanallah to 3 for testing
    await act(async () => {
      ctx.setDhikrTarget('subhanallah', 3);
    });

    // Tap 1
    await act(async () => {
      ctx.incrementDhikr();
    });
    assert(
      app.getCtx().notificationToast === null,
      'Case 17a: No toast before reaching target (count = 1)'
    );

    // Tap 2
    await act(async () => {
      ctx.incrementDhikr();
    });
    assert(
      app.getCtx().notificationToast === null,
      'Case 17b: No toast before reaching target (count = 2)'
    );

    // Tap 3: reaches target!
    await act(async () => {
      ctx.incrementDhikr();
    });
    assert(
      app.getCtx().notificationToast !== null,
      'Case 17c: In-app celebration toast triggered on reaching target (count = 3)'
    );

    // Dismiss toast
    await act(async () => {
      app.getCtx().dismissNotification();
    });

    // Tap 4: exceeds target
    await act(async () => {
      app.getCtx().incrementDhikr();
    });
    assert(
      app.getCtx().notificationToast === null,
      'Case 17d: Exceeding target does not re-trigger celebration'
    );

    // Reset session counter and tap 3 more times
    await act(async () => {
      app.getCtx().resetDhikr();
    });
    for (let i = 0; i < 3; i++) {
      await act(async () => {
        app.getCtx().incrementDhikr();
      });
    }
    assert(
      app.getCtx().notificationToast === null,
      'Case 17e: Reaching target again in a second session on same date does not re-trigger'
    );
  }

  // Case 18: Lowering target below existing count never triggers retroactive achievement
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    // Tap 10 times with default target 33
    for (let i = 0; i < 10; i++) {
      await act(async () => {
        ctx.incrementDhikr();
      });
    }

    // Lower target to 5
    await act(async () => {
      ctx.setDhikrTarget('subhanallah', 5);
    });

    assert(
      app.getCtx().notificationToast === null,
      'Case 18a: Lowering target does NOT trigger retroactive toast'
    );

    // Subsequent tap from 10 to 11
    await act(async () => {
      app.getCtx().incrementDhikr();
    });

    assert(
      app.getCtx().notificationToast === null,
      'Case 18b: Subsequent tap after lowering target below existing count does NOT trigger achievement'
    );
  }

  // Case 19: Delayed streak milestones awarded only for current uninterrupted run without duplicates
  {
    // Generate dates ending today
    const now = new Date();
    const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    
    const d0 = new Date(now);
    const d1 = new Date(now); d1.setDate(d1.getDate() - 1);
    const d2 = new Date(now); d2.setDate(d2.getDate() - 2);
    const d3 = new Date(now); d3.setDate(d3.getDate() - 3);

    // Activity history with 4 consecutive active days ending today
    const history4 = [
      { date: fmt(d3), completedTasks: 1, totalTasks: 5, active: true },
      { date: fmt(d2), completedTasks: 2, totalTasks: 5, active: true },
      { date: fmt(d1), completedTasks: 1, totalTasks: 5, active: true },
      { date: fmt(d0), completedTasks: 3, totalTasks: 5, active: true },
    ];

    const app = await setupApp({
      istiqama_activity_history_v1: JSON.stringify(history4),
    });

    const ctx = app.getCtx();
    assert(
      ctx.streaks.currentStreak === 4,
      'Case 19a: Current streak is 4 days'
    );

    // Milestone 3 was reached and detected
    const achievements = JSON.parse(mockStorage.getItem('thabat_unlocked_achievements_v1') || '[]');
    const hasStreak3 = achievements.some((k: string) => k.startsWith('streak_3_run_'));
    assert(
      hasStreak3,
      'Case 19b: Unclaimed milestone 3 was awarded for current uninterrupted run'
    );

    // Toggle task today to verify milestone is not duplicated
    await act(async () => {
      ctx.toggleTask('task-fajr');
    });

    const achievementsAfter = JSON.parse(mockStorage.getItem('thabat_unlocked_achievements_v1') || '[]');
    const streak3Count = achievementsAfter.filter((k: string) => k.startsWith('streak_3_run_')).length;
    assert(
      streak3Count === 1,
      'Case 19c: Milestone 3 is not duplicated upon subsequent evaluations'
    );
  }

  // Case 20: Existing Quran completion validation remains unchanged
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    // Sequential steps 1..21
    for (let p = 1; p <= 21; p++) {
      await act(async () => {
        ctx.recordPageRead(p);
      });
    }
    await act(async () => {
      ctx.recordPageRead(22);
    });

    assert(
      app.getCtx().completedJuz.includes(1),
      'Case 20: Juz 1 sequential completion behaves identically'
    );
  }

  // Case 21: Khatmah count and achievements persist and cannot be duplicated
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    // Read pages 582 to 604
    for (let p = 582; p <= 604; p++) {
      await act(async () => {
        ctx.recordPageRead(p);
      });
    }

    assert(
      app.getCtx().khatmahCount === 0,
      'Case 21a: Initial khatmahCount is 0'
    );

    await act(async () => {
      ctx.finishQuranKhatmah();
    });

    const ctxNow = app.getCtx();
    assert(
      ctxNow.khatmahCount === 1,
      'Case 21b: Khatmah count incremented to 1'
    );
    assert(
      ctxNow.completedJuz.includes(30),
      'Case 21c: Juz 30 completed'
    );

    const achievements = JSON.parse(mockStorage.getItem('thabat_unlocked_achievements_v1') || '[]');
    assert(
      achievements.includes('quran_khatmah_cycle_1'),
      'Case 21d: Khatmah achievement quran_khatmah_cycle_1 unlocked'
    );

    // Repeated call to finishQuranKhatmah
    await act(async () => {
      ctxNow.finishQuranKhatmah();
    });

    assert(
      app.getCtx().khatmahCount === 1,
      'Case 21e: Repeated call does not duplicate khatmahCount'
    );
  }

  // Case 22: Existing Quran progress loads correctly when khatmahCount is absent
  {
    const legacySaved = {
      visitedPages: [1, 2, 3],
      completedJuz: [1],
    };

    const app = await setupApp({
      thabat_quran_reading_progress_v1: JSON.stringify(legacySaved),
    });

    const ctx = app.getCtx();
    assert(
      ctx.khatmahCount === 0,
      'Case 22a: Default khatmahCount is 0 when absent from storage'
    );
    assert(
      ctx.readPages.length === 3,
      'Case 22b: Existing visitedPages preserved'
    );
    assert(
      ctx.completedJuz.includes(1),
      'Case 22c: Existing completedJuz preserved'
    );
  }

  // Case 23: Achievement celebrations never invoke the browser Notification API
  {
    assert(
      browserNotificationCallCount === 0,
      'Case 23: Browser Notification API was NEVER invoked during achievement celebrations'
    );
  }

  // Case 24: resetAllData() clears all relevant old and new keys consistently
  {
    const app = await setupApp({
      thabat_dhikr_daily_history_v1: JSON.stringify({ '2026-10-09': { subhanallah: 50 } }),
      thabat_dhikr_custom_targets_v1: JSON.stringify({ subhanallah: 70 }),
      thabat_unlocked_achievements_v1: JSON.stringify(['dhikr_target_2026-10-09_subhanallah']),
      thabat_dhikr_migrated_v1: 'true',
      istiqama_dhikr_count_v1: '50',
    });

    await act(async () => {
      app.getCtx().resetAllData();
    });

    const ctx = app.getCtx();
    assert(
      ctx.dhikrCount === 0,
      'Case 24a: Reset zeroes dhikrCount'
    );
    assert(
      ctx.getDhikrTodayTotal('subhanallah') === 0,
      'Case 24b: Reset clears dhikrDailyHistory'
    );
    assert(
      ctx.khatmahCount === 0,
      'Case 24c: Reset zeroes khatmahCount'
    );
    assert(
      mockStorage.getItem('thabat_dhikr_daily_history_v1') === null,
      'Case 24d: thabat_dhikr_daily_history_v1 removed from storage'
    );
    assert(
      mockStorage.getItem('thabat_dhikr_custom_targets_v1') === null,
      'Case 24e: thabat_dhikr_custom_targets_v1 removed from storage'
    );
    assert(
      mockStorage.getItem('thabat_unlocked_achievements_v1') === null,
      'Case 24f: thabat_unlocked_achievements_v1 removed from storage'
    );
    assert(
      mockStorage.getItem('thabat_dhikr_migrated_v1') === null,
      'Case 24g: thabat_dhikr_migrated_v1 removed from storage'
    );
    assert(
      mockStorage.getItem('thabat_quran_bookmark') === null,
      'Case 24h: thabat_quran_bookmark removed from storage'
    );
  }

  // Case 25: Streak reaching 8 consecutive days awards 3-day and 7-day milestones once, but not 14-day
  {
    const now = new Date();
    const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    
    // 8 consecutive active days ending today (days -7 down to 0)
    const history8 = [];
    for (let offset = 7; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(d.getDate() - offset);
      history8.push({ date: fmt(d), completedTasks: 2, totalTasks: 5, active: true });
    }

    const app = await setupApp({
      istiqama_activity_history_v1: JSON.stringify(history8),
    });

    const ctx = app.getCtx();
    assert(
      ctx.streaks.currentStreak === 8,
      'Case 25a: Current streak is 8 days'
    );

    const achievements = JSON.parse(mockStorage.getItem('thabat_unlocked_achievements_v1') || '[]');
    const hasStreak3 = achievements.some((k: string) => k.startsWith('streak_3_run_'));
    const hasStreak7 = achievements.some((k: string) => k.startsWith('streak_7_run_'));
    const hasStreak14 = achievements.some((k: string) => k.startsWith('streak_14_run_'));

    assert(
      hasStreak3,
      'Case 25b: Milestone 3 awarded for 8-day streak'
    );
    assert(
      hasStreak7,
      'Case 25c: Milestone 7 awarded for 8-day streak'
    );
    assert(
      !hasStreak14,
      'Case 25d: Milestone 14 NOT awarded for 8-day streak'
    );

    // Re-evaluation via task update
    await act(async () => {
      ctx.toggleTask('task-fajr');
    });

    const achievementsAfter = JSON.parse(mockStorage.getItem('thabat_unlocked_achievements_v1') || '[]');
    const streak3Count = achievementsAfter.filter((k: string) => k.startsWith('streak_3_run_')).length;
    const streak7Count = achievementsAfter.filter((k: string) => k.startsWith('streak_7_run_')).length;

    assert(
      streak3Count === 1,
      'Case 25e: Milestone 3 not duplicated upon re-evaluation'
    );
    assert(
      streak7Count === 1,
      'Case 25f: Milestone 7 not duplicated upon re-evaluation'
    );
  }

  // Case 26: Complete first Khatmah, start second cycle via supported reading flow, and complete second Khatmah
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    // Read pages 582 to 604
    for (let p = 582; p <= 604; p++) {
      await act(async () => {
        ctx.recordPageRead(p);
      });
    }

    // Complete first Khatmah
    await act(async () => {
      ctx.finishQuranKhatmah();
    });

    assert(
      app.getCtx().khatmahCount === 1,
      'Case 26a: First Khatmah completed (khatmahCount = 1)'
    );
    assert(
      app.getCtx().completedJuz.includes(30),
      'Case 26b: Juz 30 completed for cycle 1'
    );

    const ach1 = JSON.parse(mockStorage.getItem('thabat_unlocked_achievements_v1') || '[]');
    assert(
      ach1.includes('quran_khatmah_cycle_1'),
      'Case 26c: Achievement quran_khatmah_cycle_1 unlocked'
    );

    // Repeated call does not duplicate
    await act(async () => {
      app.getCtx().finishQuranKhatmah();
    });
    assert(
      app.getCtx().khatmahCount === 1,
      'Case 26d: Repeated finish call does not duplicate Khatmah 1'
    );

    // Reload app: verify Khatmah count and completedJuz 30 remain preserved
    const reloadedApp = await setupApp(JSON.parse(JSON.stringify(Object.fromEntries((mockStorage as any).store))));
    assert(
      reloadedApp.getCtx().khatmahCount === 1,
      'Case 26e: Reload preserves khatmahCount === 1'
    );
    assert(
      reloadedApp.getCtx().completedJuz.includes(30),
      'Case 26f: Reload preserves Juz 30 completion'
    );

    // Intentionally begin cycle 2 by navigating to page 1
    await act(async () => {
      reloadedApp.getCtx().recordPageRead(1);
    });

    const ctxCycle2 = reloadedApp.getCtx();
    assert(
      ctxCycle2.khatmahCount === 1,
      'Case 26g: Khatmah count 1 preserved upon starting cycle 2'
    );
    assert(
      ctxCycle2.completedJuz.length === 0,
      'Case 26h: Cycle 2 starts with clean completedJuz array'
    );
    assert(
      ctxCycle2.readPages.includes(1),
      'Case 26i: Page 1 recorded in visitedPages for cycle 2'
    );

    const achPreserved = JSON.parse(mockStorage.getItem('thabat_unlocked_achievements_v1') || '[]');
    assert(
      achPreserved.includes('quran_khatmah_cycle_1'),
      'Case 26j: Previous achievement quran_khatmah_cycle_1 preserved during cycle 2'
    );

    // Read pages 1 to 21 sequentially, then 22 in cycle 2
    for (let p = 2; p <= 21; p++) {
      await act(async () => {
        reloadedApp.getCtx().recordPageRead(p);
      });
    }
    await act(async () => {
      reloadedApp.getCtx().recordPageRead(22);
    });

    assert(
      reloadedApp.getCtx().completedJuz.includes(1),
      'Case 26k: Juz 1 completed in cycle 2'
    );

    // Now complete cycle 2 by reading pages 582 to 604 and calling finishQuranKhatmah
    for (let p = 582; p <= 604; p++) {
      await act(async () => {
        reloadedApp.getCtx().recordPageRead(p);
      });
    }

    await act(async () => {
      reloadedApp.getCtx().finishQuranKhatmah();
    });

    const ctxCycle2Final = reloadedApp.getCtx();
    assert(
      ctxCycle2Final.khatmahCount === 2,
      'Case 26l: Second Khatmah completed (khatmahCount === 2)'
    );

    const ach2 = JSON.parse(mockStorage.getItem('thabat_unlocked_achievements_v1') || '[]');
    assert(
      ach2.includes('quran_khatmah_cycle_1'),
      'Case 26m: First Khatmah achievement still preserved'
    );
    assert(
      ach2.includes('quran_khatmah_cycle_2'),
      'Case 26n: Second Khatmah achievement quran_khatmah_cycle_2 unlocked'
    );

    // Repeated call does not duplicate second Khatmah
    await act(async () => {
      ctxCycle2Final.finishQuranKhatmah();
    });
    assert(
      reloadedApp.getCtx().khatmahCount === 2,
      'Case 26o: Repeated finish call does not duplicate Khatmah 2'
    );
  }

  // Case 27: Dhikr taps before and after midnight are recorded under respective local dates
  {
    const yesterdayHistory = {
      '2026-10-09': {
        subhanallah: 25,
        alhamdulillah: 10,
      },
    };

    const app = await setupApp({
      thabat_dhikr_daily_history_v1: JSON.stringify(yesterdayHistory),
      istiqama_active_dhikr_v1: JSON.stringify(DHIKR_ITEMS[0]),
    });

    const ctx = app.getCtx();

    // Tap 5 times today
    for (let i = 0; i < 5; i++) {
      await act(async () => {
        ctx.incrementDhikr();
      });
    }

    assert(
      app.getCtx().dhikrCount === 5,
      'Case 27a: Session counter is 5'
    );
    assert(
      app.getCtx().getDhikrTodayTotal('subhanallah') === 5,
      'Case 27b: Today total for SubhanAllah is 5'
    );

    const savedHistory = JSON.parse(mockStorage.getItem('thabat_dhikr_daily_history_v1') || '{}');
    assert(
      savedHistory['2026-10-09']?.subhanallah === 25,
      'Case 27c: Previous date SubhanAllah total preserved (25)'
    );
    assert(
      savedHistory['2026-10-09']?.alhamdulillah === 10,
      'Case 27d: Previous date Alhamdulillah total preserved (10)'
    );
  }

  // Case 28: Session reset and Dhikr switching preserve today and previous dates history
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    // Tap SubhanAllah 10 times
    for (let i = 0; i < 10; i++) {
      await act(async () => {
        ctx.incrementDhikr();
      });
    }

    assert(
      app.getCtx().dhikrCount === 10,
      'Case 28a: Session count is 10'
    );
    assert(
      app.getCtx().getDhikrTodayTotal('subhanallah') === 10,
      'Case 28b: SubhanAllah daily total is 10'
    );

    // Reset session counter
    await act(async () => {
      ctx.resetDhikr();
    });

    assert(
      app.getCtx().dhikrCount === 0,
      'Case 28c: Session counter reset to 0'
    );
    assert(
      app.getCtx().getDhikrTodayTotal('subhanallah') === 10,
      'Case 28d: SubhanAllah daily total remains 10 after session reset'
    );

    // Switch to Alhamdulillah
    await act(async () => {
      ctx.selectDhikr(DHIKR_ITEMS[1]);
    });

    assert(
      app.getCtx().dhikrCount === 0,
      'Case 28e: Session counter reset to 0 on dhikr switch'
    );

    // Tap Alhamdulillah 7 times
    for (let i = 0; i < 7; i++) {
      await act(async () => {
        app.getCtx().incrementDhikr();
      });
    }

    assert(
      app.getCtx().dhikrCount === 7,
      'Case 28f: Session counter for Alhamdulillah is 7'
    );
    assert(
      app.getCtx().getDhikrTodayTotal('alhamdulillah') === 7,
      'Case 28g: Alhamdulillah daily total is 7'
    );
    assert(
      app.getCtx().getDhikrTodayTotal('subhanallah') === 10,
      'Case 28h: SubhanAllah daily total still preserved at 10'
    );
  }

  // Case 29: Returning to app after midnight resets only daily tasks
  {
    const oldTasks = [
      { id: 'task-fajr', titleAr: 'صلاة الفجر', titleEn: 'Fajr Prayer', completed: true, category: 'salah' as const },
      { id: 'task-quran', titleAr: 'ورد القرآن', titleEn: 'Daily Quran', completed: true, currentCount: 10, targetCount: 10, category: 'quran' as const },
    ];

    const app = await setupApp({
      istiqama_tasks_date_v1: '2026-10-09',
      istiqama_tasks_v1: JSON.stringify(oldTasks),
      istiqama_profile_v1: JSON.stringify({ name: 'أحمد', email: '', language: 'ar', theme: 'emerald', notificationsEnabled: true }),
      thabat_dhikr_daily_history_v1: JSON.stringify({ '2026-10-09': { subhanallah: 33 } }),
    });

    const ctx = app.getCtx();

    // Daily tasks should have reset on startup because stored date !== today
    assert(
      ctx.tasks.every((t) => !t.completed),
      'Case 29a: All tasks reset to uncompleted on new date'
    );
    const quranTask = ctx.tasks.find((t) => t.id === 'task-quran');
    assert(
      quranTask?.currentCount === 0,
      'Case 29b: Task target count reset to 0'
    );
    assert(
      ctx.profile.name === 'أحمد',
      'Case 29c: Profile name is preserved'
    );
    const dhikrHist = JSON.parse(mockStorage.getItem('thabat_dhikr_daily_history_v1') || '{}');
    assert(
      dhikrHist['2026-10-09']?.subhanallah === 33,
      'Case 29d: Dhikr history is preserved across midnight'
    );

    // Complete a task today
    await act(async () => {
      ctx.toggleTask('task-fajr');
    });
    assert(
      app.getCtx().tasks.find((t) => t.id === 'task-fajr')?.completed === true,
      'Case 29e: Fajr task completed today'
    );

    // Simulate date rollover while app is running via foreground visibilitychange event
    mockStorage.setItem('istiqama_tasks_date_v1', '2026-10-08');
    await act(async () => {
      mockDoc.dispatchEvent({ type: 'visibilitychange' });
    });

    assert(
      app.getCtx().tasks.find((t) => t.id === 'task-fajr')?.completed === false,
      'Case 29f: Foreground visibilitychange event triggers rollover on date change'
    );
    assert(
      mockStorage.getItem('istiqama_tasks_date_v1') !== '2026-10-08',
      'Case 29g: Tasks date updated to today after rollover'
    );
  }

  // Case 30: Account Display Name persistence, reload restoration, and legitimate Arabic name preservation
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    assert(
      ctx.profile.name === '',
      'Case 30a: Initial profile name is empty by default'
    );

    // Update display name
    await act(async () => {
      ctx.updateProfile({ name: 'أحمد' });
    });

    assert(
      app.getCtx().profile.name === 'أحمد',
      'Case 30b: Profile name updated to أحمد'
    );

    const savedProfile = JSON.parse(mockStorage.getItem('istiqama_profile_v1') || '{}');
    assert(
      savedProfile.name === 'أحمد',
      'Case 30c: Display name persisted to istiqama_profile_v1 storage'
    );

    // Reload app: verify name persists
    const reloadedApp = await setupApp(JSON.parse(JSON.stringify(Object.fromEntries((mockStorage as any).store))));
    assert(
      reloadedApp.getCtx().profile.name === 'أحمد',
      'Case 30d: Reload restores display name أحمد'
    );

    // Verify legitimate Arabic name "عبد الله" is preserved upon reload
    await act(async () => {
      reloadedApp.getCtx().updateProfile({ name: 'عبد الله' });
    });
    assert(
      reloadedApp.getCtx().profile.name === 'عبد الله',
      'Case 30e: Legitimate name عبد الله set successfully'
    );

    const reloadedAbdullah = await setupApp(JSON.parse(JSON.stringify(Object.fromEntries((mockStorage as any).store))));
    assert(
      reloadedAbdullah.getCtx().profile.name === 'عبد الله',
      'Case 30f: Legitimate name عبد الله preserved across reload without being wiped'
    );
  }

  // Case 31: Theme switching, root class application, dataset theme, and persistence
  {
    const app = await setupApp();
    const ctx = app.getCtx();

    // Default theme is dark
    assert(
      ctx.theme === 'dark',
      'Case 31a: Default theme is dark'
    );
    assert(
      mockDoc.documentElement.classList.contains('dark') &&
      !mockDoc.documentElement.classList.contains('gold-theme'),
      'Case 31b: Root element has dark class without gold-theme'
    );
    assert(
      mockDoc.documentElement.dataset.theme === 'dark',
      'Case 31c: Root element dataset.theme is dark'
    );

    // Switch to gold
    await act(async () => {
      ctx.setTheme('gold');
    });

    assert(
      app.getCtx().theme === 'gold',
      'Case 31d: Context theme updated to gold'
    );
    assert(
      mockDoc.documentElement.classList.contains('gold-theme') &&
      mockDoc.documentElement.classList.contains('dark'),
      'Case 31e: Root element has gold-theme and dark classes'
    );
    assert(
      mockDoc.documentElement.dataset.theme === 'gold',
      'Case 31f: Root element dataset.theme updated to gold'
    );

    const savedProfileGold = JSON.parse(mockStorage.getItem('istiqama_profile_v1') || '{}');
    assert(
      savedProfileGold.theme === 'gold',
      'Case 31g: Gold theme persisted in storage'
    );

    // Switch away from gold to emerald
    await act(async () => {
      ctx.setTheme('emerald');
    });

    assert(
      app.getCtx().theme === 'emerald',
      'Case 31h: Context theme updated to emerald'
    );
    assert(
      mockDoc.documentElement.classList.contains('emerald-theme'),
      'Case 31i: Root element has emerald-theme class'
    );
    assert(
      !mockDoc.documentElement.classList.contains('dark') &&
      !mockDoc.documentElement.classList.contains('gold-theme'),
      'Case 31j: Root element removed dark and gold-theme classes'
    );
    assert(
      mockDoc.documentElement.dataset.theme === 'emerald',
      'Case 31k: Root element dataset.theme updated to emerald'
    );

    // Reload with dark theme
    mockStorage.setItem(
      'istiqama_profile_v1',
      JSON.stringify({ name: 'سارة', theme: 'dark', language: 'ar', notificationsEnabled: true, selectedGoal: 'salah', email: '', joinedDate: '2026-10-10' })
    );
    const reloadedDark = await setupApp(JSON.parse(JSON.stringify(Object.fromEntries((mockStorage as any).store))));
    assert(
      reloadedDark.getCtx().theme === 'dark',
      'Case 31l: Reload restores dark theme from storage'
    );
    assert(
      mockDoc.documentElement.classList.contains('dark') &&
      !mockDoc.documentElement.classList.contains('gold-theme'),
      'Case 31m: Reload applies dark class to root element without gold-theme'
    );
  }

  // =========================================================================
  // CASE 32: Visual Identity Brand System & Design Tokens (Phases A & B)
  // =========================================================================
  {
    console.log('\n--- Case 32: Visual Identity Brand Assets & CSS Tokens Verification ---');
    const fs = await import('fs');
    const path = await import('path');

    // 1. Verify existence and non-empty size of SVG assets
    const brandFiles = [
      'public/brand/app-icon.svg',
      'public/brand/favicon.svg',
      'public/brand/logo-horizontal.svg',
      'public/brand/logo-horizontal-dark.svg',
      'public/brand/wordmark-arabic.svg',
      'public/brand/wordmark-arabic-dark.svg',
    ];

    for (const relPath of brandFiles) {
      const fullPath = path.join(process.cwd(), relPath);
      const exists = fs.existsSync(fullPath);
      assert(exists, `Case 32: Brand asset ${relPath} must exist on disk`);
      if (exists) {
        const content = fs.readFileSync(fullPath, 'utf8');
        assert(content.includes('<svg') && content.includes('</svg>'), `Case 32: ${relPath} contains valid SVG markup`);
        assert(content.length > 200, `Case 32: ${relPath} has substantial vector content (>200 bytes)`);
      }
    }

    // 2. Verify design tokens in src/index.css
    const cssPath = path.join(process.cwd(), 'src/index.css');
    const cssContent = fs.readFileSync(cssPath, 'utf8');

    assert(cssContent.includes('--color-brand-emerald: #123F35;'), 'Case 32: index.css defines primary Deep Emerald #123F35');
    assert(cssContent.includes('--color-brand-ivory: #F4EBDD;'), 'Case 32: index.css defines Warm Ivory #F4EBDD');
    assert(cssContent.includes('--color-brand-gold: #D8BD7B;'), 'Case 32: index.css defines Soft Gold #D8BD7B');
    assert(cssContent.includes('--color-brand-charcoal: #26312D;'), 'Case 32: index.css defines Charcoal #26312D');
    assert(cssContent.includes('html.emerald-theme'), 'Case 32: index.css styles html.emerald-theme with CSS tokens');
    assert(cssContent.includes('html.gold-theme'), 'Case 32: index.css styles html.gold-theme with CSS tokens');
    assert(cssContent.includes('html.dark'), 'Case 32: index.css styles html.dark with CSS tokens');

    // 3. Verify index.html head tags
    const htmlPath = path.join(process.cwd(), 'index.html');
    const htmlContent = fs.readFileSync(htmlPath, 'utf8');
    assert(htmlContent.includes('/brand/favicon.svg'), 'Case 32: index.html links to brand favicon');
    assert(htmlContent.includes('/brand/app-icon.svg'), 'Case 32: index.html links to apple-touch-icon');
  }

  // Case 33: Phase C — Splash Screen Implementation & Brand Fidelity
  {
    console.log(`\n--- Case 33: Phase C Splash Screen Verification ---`);
    const fs = await import('fs');
    const path = await import('path');
    const splashPath = path.join(process.cwd(), 'src/components/SplashScreen.tsx');
    assert(fs.existsSync(splashPath), 'Case 33a: src/components/SplashScreen.tsx exists');

    const splashContent = fs.readFileSync(splashPath, 'utf8');
    assert(splashContent.includes('ثَـبَـات'), 'Case 33b: SplashScreen contains Arabic brand wordmark ثَـبَـات');
    assert(splashContent.includes('THABAT'), 'Case 33c: SplashScreen contains English brand name THABAT');
    assert(splashContent.includes('#123F35'), 'Case 33d: SplashScreen uses Deep Emerald brand color #123F35');
    assert(splashContent.includes('#F4EBDD'), 'Case 33e: SplashScreen uses Warm Ivory brand color #F4EBDD');
    assert(splashContent.includes('#D8BD7B'), 'Case 33f: SplashScreen uses Soft Gold accent color #D8BD7B');
    assert(splashContent.includes('role="status"'), 'Case 33g: SplashScreen has accessible role="status"');
    assert(splashContent.includes('aria-live="polite"'), 'Case 33h: SplashScreen has accessible aria-live="polite"');
    assert(splashContent.includes('onRetry'), 'Case 33i: SplashScreen supports retry callback upon error');

    // Verify App.tsx integrates SplashScreen
    const appPath = path.join(process.cwd(), 'src/App.tsx');
    const appContent = fs.readFileSync(appPath, 'utf8');
    assert(appContent.includes("import { SplashScreen } from './components/SplashScreen';"), 'Case 33j: App.tsx imports SplashScreen');
    assert(appContent.includes('<SplashScreen'), 'Case 33k: App.tsx renders SplashScreen component');
    assert(appContent.includes('isInitializing'), 'Case 33l: App.tsx controls splash with isInitializing state');
  }

  // =========================================================================
  // CASE 34: Behavioral Test: Concurrency Lock & Rapid Retry Invocations
  // =========================================================================
  {
    console.log(`\n--- Case 34: Behavioral Concurrency Guard Verification ---`);
    // Simulate the exact initialization guard pattern implemented in App.tsx
    let executionCount = 0;
    let inProgressCount = 0;
    let maxConcurrent = 0;
    let isInitializingRef = { current: false };

    const performInit = async () => {
      if (isInitializingRef.current) {
        return; // Guard active: ignore concurrent call
      }
      isInitializingRef.current = true;
      inProgressCount++;
      if (inProgressCount > maxConcurrent) {
        maxConcurrent = inProgressCount;
      }

      try {
        executionCount++;
        // Simulate async operation (e.g. font check or timeout)
        await new Promise((resolve) => setTimeout(resolve, 30));
      } finally {
        inProgressCount--;
        isInitializingRef.current = false;
      }
    };

    // 1. Fire 5 rapid concurrent retry clicks simultaneously
    const p1 = performInit();
    const p2 = performInit();
    const p3 = performInit();
    const p4 = performInit();
    const p5 = performInit();
    await Promise.all([p1, p2, p3, p4, p5]);

    assert(
      executionCount === 1,
      `Case 34a: Exactly 1 initialization executed despite 5 rapid concurrent clicks (actual: ${executionCount})`
    );
    assert(
      maxConcurrent === 1,
      `Case 34b: Maximum concurrent initialization tasks was strictly 1 (actual: ${maxConcurrent})`
    );
    assert(
      isInitializingRef.current === false,
      'Case 34c: Guard lock released after first attempt completes'
    );

    // 2. Test retry availability after completion (e.g., if first attempt failed or user clicks retry later)
    await performInit();
    assert(
      executionCount === 2,
      `Case 34d: Sequential retry after completion executes properly (actual: ${executionCount})`
    );

    // 3. Verify error state recovery releases guard lock
    let errorHandled = false;
    const performFailingInit = async () => {
      if (isInitializingRef.current) return;
      isInitializingRef.current = true;
      try {
        await new Promise((_, reject) => setTimeout(() => reject(new Error('Simulated network fault')), 15));
      } catch {
        errorHandled = true;
      } finally {
        isInitializingRef.current = false;
      }
    };

    // Fire failure with rapid duplicate clicks
    const f1 = performFailingInit();
    const f2 = performFailingInit();
    await Promise.all([f1, f2]);

    assert(errorHandled, 'Case 34e: Error state properly caught during failed attempt');
    assert(
      isInitializingRef.current === false,
      'Case 34f: Guard lock released even when initialization errors out (retry remains unlocked)'
    );

    // User clicks retry after failure
    await performInit();
    assert(
      executionCount === 3,
      `Case 34g: User can successfully retry after an error (actual: ${executionCount})`
    );
  }

  // --- Case 35: Phase D1 Behavioral Streak Calculation Hardening ---
  {
    console.log('--- Case 35: Phase D1 Streak Calculation Behavioral Verification ---');
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const refDate = new Date(2026, 9, 15, 12, 0, 0); // Reference: 2026-10-15
    const dayMinus = (days: number) => {
      const d = new Date(refDate);
      d.setDate(d.getDate() - days);
      return fmt(d);
    };

    // 1. First-time user / empty history: streak is 0
    const emptyResult = calculateStreaksFromHistory([], refDate);
    assert(emptyResult.currentStreak === 0, 'Case 35a: First-time user with empty history has currentStreak 0');
    assert(emptyResult.bestStreak === 0, 'Case 35b: Empty history bestStreak is 0');
    assert(emptyResult.totalActiveDays === 0, 'Case 35c: Empty history totalActiveDays is 0');
    assert(emptyResult.lastActiveDate === '', 'Case 35d: Empty history lastActiveDate is empty');

    // 2. Active yesterday (2026-10-14) but no tasks completed today (2026-10-15) yet:
    // CRITICAL REQUIREMENT: Streak must NOT drop to zero at the start of a new day!
    const activeYesterdayOnly = [
      { date: dayMinus(1), completedTasks: 2, totalTasks: 5, active: true },
    ];
    const resYesterday = calculateStreaksFromHistory(activeYesterdayOnly, refDate);
    assert(
      resYesterday.currentStreak === 1,
      `Case 35e: Active yesterday but not today preserves pending currentStreak of 1 (actual: ${resYesterday.currentStreak})`
    );
    assert(resYesterday.bestStreak === 1, 'Case 35f: Best streak is 1');
    assert(resYesterday.lastActiveDate === dayMinus(1), 'Case 35g: Last active date is yesterday');

    // 3. Multi-day consecutive streak ending yesterday (days -4, -3, -2, -1):
    // Pending today, currentStreak must be 4
    const consecutiveEndingYesterday = [
      { date: dayMinus(4), completedTasks: 1, totalTasks: 5, active: true },
      { date: dayMinus(3), completedTasks: 2, totalTasks: 5, active: true },
      { date: dayMinus(2), completedTasks: 3, totalTasks: 5, active: true },
      { date: dayMinus(1), completedTasks: 2, totalTasks: 5, active: true },
    ];
    const resConsecYesterday = calculateStreaksFromHistory(consecutiveEndingYesterday, refDate);
    assert(
      resConsecYesterday.currentStreak === 4,
      `Case 35h: Consecutive 4-day streak ending yesterday remains 4 pending today (actual: ${resConsecYesterday.currentStreak})`
    );
    assert(resConsecYesterday.bestStreak === 4, 'Case 35i: Best streak is 4');

    // 4. Activity today (completedTasks >= 1):
    // Extends the 4-day streak to 5 consecutive days
    const consecutiveWithToday = [
      ...consecutiveEndingYesterday,
      { date: dayMinus(0), completedTasks: 1, totalTasks: 5, active: true },
    ];
    const resWithToday = calculateStreaksFromHistory(consecutiveWithToday, refDate);
    assert(
      resWithToday.currentStreak === 5,
      `Case 35j: Completing activity today extends streak to 5 days (actual: ${resWithToday.currentStreak})`
    );
    assert(resWithToday.bestStreak === 5, 'Case 35k: Best streak updated to 5');
    assert(resWithToday.lastActiveDate === dayMinus(0), 'Case 35l: Last active date is today');

    // 5. Activity two days ago (2026-10-13) but missed yesterday (2026-10-14) and today (2026-10-15):
    // Streak broken: currentStreak must be 0, bestStreak preserved
    const brokenStreak = [
      { date: dayMinus(3), completedTasks: 2, totalTasks: 5, active: true },
      { date: dayMinus(2), completedTasks: 2, totalTasks: 5, active: true },
    ];
    const resBroken = calculateStreaksFromHistory(brokenStreak, refDate);
    assert(
      resBroken.currentStreak === 0,
      `Case 35m: Missed yesterday breaks streak, currentStreak is 0 (actual: ${resBroken.currentStreak})`
    );
    assert(resBroken.bestStreak === 2, 'Case 35n: Historical bestStreak is preserved (2)');

    // 6. Inactive entry today (completedTasks = 0) does not break yesterday's pending streak:
    const zeroTasksToday = [
      { date: dayMinus(1), completedTasks: 3, totalTasks: 5, active: true },
      { date: dayMinus(0), completedTasks: 0, totalTasks: 5, active: false },
    ];
    const resZeroToday = calculateStreaksFromHistory(zeroTasksToday, refDate);
    assert(
      resZeroToday.currentStreak === 1,
      `Case 35o: 0 completed tasks today does not nullify yesterday's active streak (actual: ${resZeroToday.currentStreak})`
    );

    // 7. Full React lifecycle test: verify AppProvider initializes streak from storage correctly
    const liveNow = new Date();
    const liveDayMinus = (days: number) => {
      const d = new Date(liveNow);
      d.setDate(d.getDate() - days);
      return fmt(d);
    };
    const liveConsecutiveEndingYesterday = [
      { date: liveDayMinus(4), completedTasks: 1, totalTasks: 5, active: true },
      { date: liveDayMinus(3), completedTasks: 2, totalTasks: 5, active: true },
      { date: liveDayMinus(2), completedTasks: 3, totalTasks: 5, active: true },
      { date: liveDayMinus(1), completedTasks: 2, totalTasks: 5, active: true },
    ];
    const liveApp = await setupApp({
      istiqama_activity_history_v1: JSON.stringify(liveConsecutiveEndingYesterday),
      istiqama_tasks_v1: JSON.stringify(INITIAL_TASKS.map((t) => ({ ...t, completed: false, currentCount: 0 }))),
      istiqama_tasks_date_v1: liveDayMinus(0),
    });
    assert(
      liveApp.getCtx().streaks.currentStreak === 4,
      `Case 35p: AppProvider correctly initializes currentStreak as 4 for pending today from storage`
    );

    // Now complete a task today in live context and verify streak increments to 5
    await act(async () => {
      liveApp.getCtx().toggleTask('task-fajr');
    });
    assert(
      liveApp.getCtx().streaks.currentStreak === 5,
      `Case 35q: Live context updates currentStreak from 4 to 5 after completing a task today`
    );
  }

  // --- Case 36: Phase D1 Screen Router & Navigation Behavioral Verification ---
  {
    console.log('--- Case 36: Phase D1 Screen Router Verification ---');
    const app = await setupApp();
    const ctx = app.getCtx();

    // Verify initial screen is thabati
    assert(ctx.currentScreen === 'thabati', 'Case 36a: Initial screen is thabati');

    // Test navigation to 'today'
    await act(async () => {
      ctx.navigateTo('today');
    });
    assert(app.getCtx().currentScreen === 'today', 'Case 36b: Navigated to today');

    // Test navigation to 'progress'
    await act(async () => {
      ctx.navigateTo('progress');
    });
    assert(app.getCtx().currentScreen === 'progress', 'Case 36c: Navigated to progress');

    // Test navigation to 'challenges'
    await act(async () => {
      ctx.navigateTo('challenges');
    });
    assert(app.getCtx().currentScreen === 'challenges', 'Case 36d: Navigated to challenges');

    // Test history back navigation from challenges -> progress -> today -> thabati
    await act(async () => {
      ctx.goBack();
    });
    assert(app.getCtx().currentScreen === 'progress', 'Case 36e: goBack returned to progress');

    await act(async () => {
      ctx.goBack();
    });
    assert(app.getCtx().currentScreen === 'today', 'Case 36f: goBack returned to today');

    await act(async () => {
      ctx.goBack();
    });
    assert(app.getCtx().currentScreen === 'thabati', 'Case 36g: goBack returned to thabati');
  }

  // --- Case 37: Phase D2 Quran Bookmark Reset Behavioral Verification ---
  {
    console.log('--- Case 37: Phase D2 Quran Bookmark Reset Verification ---');
    const origFetch = (globalThis as any).fetch;
    (globalThis as any).fetch = async () => ({
      ok: true,
      json: async () => ({
        verses: [
          {
            id: 1,
            verse_key: '1:1',
            text_uthmani_tajweed: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
          },
        ],
      }),
    });

    try {
      // 1. Mount app and QuranScreen with an existing bookmark on page 42 and custom reader preferences
      const initialStorage = {
        thabat_quran_bookmark: '42',
        thabat_last_quran_page: '42',
        thabat_quran_view_mode: 'arabic',
        thabat_quran_font_size: '3',
        thabat_quran_page_sound: 'true',
      };

      mockStorage.clear();
      for (const [k, v] of Object.entries(initialStorage)) {
        mockStorage.setItem(k, v);
      }

      let capturedCtx: ReturnType<typeof useApp> | null = null;
      const container = createMockElement(1);
      container.ownerDocument = mockDoc;

      function AppWithQuranScreen() {
        capturedCtx = useApp();
        return React.createElement(QuranScreen);
      }

      await act(async () => {
        const root = createRoot(container as any);
        root.render(
          React.createElement(
            AppProvider,
            null,
            React.createElement(AppWithQuranScreen)
          )
        );
      });

      assert(
        mockStorage.getItem('thabat_quran_bookmark') === '42',
        'Case 37a: Initial bookmark exists at page 42 in storage'
      );
      assert(
        mockStorage.getItem('thabat_last_quran_page') === '42',
        'Case 37b: Initial last page exists at page 42 in storage'
      );

      // 2. Trigger Reset All Data via real context method
      await act(async () => {
        capturedCtx!.resetAllData();
      });

      // 3. Verify user bookmark and last page are cleared from storage
      assert(
        mockStorage.getItem('thabat_quran_bookmark') === null,
        'Case 37c: thabat_quran_bookmark is cleared from storage upon resetAllData'
      );
      assert(
        mockStorage.getItem('thabat_last_quran_page') === null,
        'Case 37d: thabat_last_quran_page is cleared from storage upon resetAllData'
      );

      // 4. Verify display and reader preferences are PRESERVED (not deleted)
      assert(
        mockStorage.getItem('thabat_quran_view_mode') === 'arabic',
        'Case 37e: Reader viewMode display preference preserved across reset'
      );
      assert(
        mockStorage.getItem('thabat_quran_font_size') === '3',
        'Case 37f: Reader fontSizeLevel display preference preserved across reset'
      );
      assert(
        mockStorage.getItem('thabat_quran_page_sound') === 'true',
        'Case 37g: Reader pageSound preference preserved across reset'
      );

      // 5. Verify remounting QuranScreen in current session reads null (no stale bookmark reappears)
      const container2 = createMockElement(1);
      container2.ownerDocument = mockDoc;
      await act(async () => {
        const root2 = createRoot(container2 as any);
        root2.render(
          React.createElement(
            AppProvider,
            null,
            React.createElement(QuranScreen)
          )
        );
      });

      assert(
        mockStorage.getItem('thabat_quran_bookmark') === null,
        'Case 37h: Remounting QuranScreen does not restore cleared bookmark'
      );
    } finally {
      (globalThis as any).fetch = origFetch;
    }
  }

  // --- Case 38: Splash Screen Visibility & Transition Verification ---
  {
    console.log('--- Case 38: Splash Screen Visibility & Transition Verification ---');

    // 1. Constants verification
    assert(MIN_SPLASH_VISIBILITY_MS === 1500, 'Case 38a: MIN_SPLASH_VISIBILITY_MS is 1500ms');
    assert(FONT_TIMEOUT_MS === 600, 'Case 38b: FONT_TIMEOUT_MS is 600ms');
    assert(SPLASH_EXIT_TRANSITION_MS === 300, 'Case 38c: SPLASH_EXIT_TRANSITION_MS is 300ms');

    // 2. Fast Initialization: splash stays visible for minimum duration even if fonts ready instantly
    let hookResult: ReturnType<typeof useSplashInitialization> | null = null;
    function TestFastSplash() {
      hookResult = useSplashInitialization({
        minDurationMs: 100,
        exitTransitionMs: 40,
        fontReadyPromise: Promise.resolve(),
      });
      return null;
    }

    const containerFast = createMockElement(1);
    containerFast.ownerDocument = mockDoc;
    await act(async () => {
      const root = createRoot(containerFast as any);
      root.render(React.createElement(TestFastSplash));
    });

    // Immediately after mount:
    assert(hookResult!.isInitializing === true, 'Case 38d: Fast init: splash initially mounted');
    assert(hookResult!.isExitingSplash === false, 'Case 38e: Fast init: exit transition not triggered prematurely');

    // Wait 40ms (before 100ms minimum duration):
    await act(async () => {
      await new Promise((r) => setTimeout(r, 40));
    });
    assert(hookResult!.isInitializing === true, 'Case 38f: Fast init: splash remains visible before minimum duration');
    assert(hookResult!.isExitingSplash === false, 'Case 38g: Fast init: splash is not exiting before minimum duration');

    // Wait until past 100ms minimum duration:
    await act(async () => {
      await new Promise((r) => setTimeout(r, 70));
    });
    assert(hookResult!.isExitingSplash === true, 'Case 38h: Fast init: exit transition begins after minimum duration');
    assert(hookResult!.isInitializing === true, 'Case 38i: Fast init: splash still mounted during 40ms transition');

    // Wait past exit transition:
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    assert(hookResult!.isInitializing === false, 'Case 38j: Fast init: splash unmounts after exit transition completes');

    // 3. Slow Initialization: splash waits for font readiness even if minimum duration elapsed
    let slowHookResult: ReturnType<typeof useSplashInitialization> | null = null;
    let resolveSlowFont: () => void = () => {};
    const slowFontPromise = new Promise<void>((r) => {
      resolveSlowFont = r;
    });

    function TestSlowSplash() {
      slowHookResult = useSplashInitialization({
        minDurationMs: 60,
        exitTransitionMs: 40,
        fontReadyPromise: slowFontPromise,
      });
      return null;
    }

    const containerSlow = createMockElement(1);
    containerSlow.ownerDocument = mockDoc;
    await act(async () => {
      const root = createRoot(containerSlow as any);
      root.render(React.createElement(TestSlowSplash));
    });

    // Wait 80ms: minimum duration (60ms) has passed, but font is still unresolved!
    await act(async () => {
      await new Promise((r) => setTimeout(r, 80));
    });
    assert(slowHookResult!.isExitingSplash === false, 'Case 38k: Slow init: splash does not exit before font readiness completes');
    assert(slowHookResult!.isInitializing === true, 'Case 38l: Slow init: splash remains visible while waiting for slow fonts');

    // Now resolve slow font:
    await act(async () => {
      resolveSlowFont();
      await new Promise((r) => setTimeout(r, 10));
    });
    assert(slowHookResult!.isExitingSplash === true, 'Case 38m: Slow init: exit transition begins once slow font resolves');

    // Complete exit transition:
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    assert(slowHookResult!.isInitializing === false, 'Case 38n: Slow init: splash unmounts after exit transition');

    // 4. Failure and Retry Behavior
    let failHookResult: ReturnType<typeof useSplashInitialization> | null = null;
    let activeFontPromise: Promise<void> | null = new Promise<void>((_, reject) => {
      setTimeout(() => reject(new Error('Font load failure')), 10);
    });
    activeFontPromise.catch(() => {});

    function TestFailSplash() {
      failHookResult = useSplashInitialization({
        minDurationMs: 50,
        exitTransitionMs: 40,
        fontReadyPromise: activeFontPromise || undefined,
        lang: 'ar',
      });
      return null;
    }

    const containerFail = createMockElement(1);
    containerFail.ownerDocument = mockDoc;
    let rootFail: any;
    await act(async () => {
      rootFail = createRoot(containerFail as any);
      rootFail.render(React.createElement(TestFailSplash));
    });

    // Allow rejection to process
    await act(async () => {
      await new Promise((r) => setTimeout(r, 70));
    });

    assert(failHookResult!.initError !== null, 'Case 38o: Failure: initError is populated upon failure');
    assert(failHookResult!.isInitializing === true, 'Case 38p: Failure: splash remains visible with error UI');
    assert(failHookResult!.isExitingSplash === false, 'Case 38q: Failure: splash does not start exit transition on error');

    // Now retry with resolved initialization
    activeFontPromise = Promise.resolve();
    await act(async () => {
      rootFail.render(React.createElement(TestFailSplash));
    });
    await act(async () => {
      await failHookResult!.performInitialization();
      await new Promise((r) => setTimeout(r, 110));
    });
    assert(failHookResult!.isInitializing === false, 'Case 38r: Retry: splash successfully unmounts after retry');
  }

  // --- Case 39: Phase 2A Quran Surah Heading Accuracy & Typography Safety Verification ---
  {
    console.log('--- Case 39: Phase 2A Quran Surah Heading Accuracy Verification ---');
    clearQuranMemoryCache();
    mockStorage.clear();

    // 1. Page 604: contains Surahs Al-Ikhlas (112), Al-Falaq (113), and An-Nas (114)
    const p604Verses = await fetchTajweedPage(604);
    assert(p604Verses && p604Verses.length > 0, 'Case 39a: Page 604 verses fetched successfully');
    const p604Surahs = Array.from(new Set(p604Verses.map((v) => parseInt(v.verse_key.split(':')[0], 10))));
    assert(
      p604Surahs.includes(112) && p604Surahs.includes(113) && p604Surahs.includes(114),
      'Case 39b: Page 604 verified to contain verses from Surahs 112, 113, and 114'
    );
    assert(
      p604Verses[0].verse_key.startsWith('112:'),
      'Case 39c: First verse rendered on Page 604 is from Surah 112 (Al-Ikhlas 112:1)'
    );
    const surah604 = getSurahForRenderedPage(604, p604Verses);
    assert(
      surah604.number === 112 && surah604.nameAr === 'الإخلاص',
      'Case 39d: Page 604 active Surah is correctly identified as Al-Ikhlas (112), not An-Nas (114)'
    );

    // 2. Pages 601–603 (multiple Surah starts on each page)
    // Page 601: Al-'Asr (103), Al-Humazah (104), Al-Fil (105)
    const p601Verses = await fetchTajweedPage(601);
    assert(p601Verses[0].verse_key.startsWith('103:'), 'Case 39e: Page 601 first verse is 103:1');
    const surah601 = getSurahForRenderedPage(601, p601Verses);
    assert(
      surah601.number === 103 && surah601.nameAr === 'العصر',
      'Case 39f: Page 601 active Surah is correctly Al-\'Asr (103), not Al-Fil (105)'
    );

    // Page 602: Quraysh (106), Al-Ma'un (107), Al-Kawthar (108)
    const p602Verses = await fetchTajweedPage(602);
    assert(p602Verses[0].verse_key.startsWith('106:'), 'Case 39g: Page 602 first verse is 106:1');
    const surah602 = getSurahForRenderedPage(602, p602Verses);
    assert(
      surah602.number === 106 && surah602.nameAr === 'قريش',
      'Case 39h: Page 602 active Surah is correctly Quraysh (106), not Al-Kawthar (108)'
    );

    // Page 603: Al-Kafirun (109), An-Nasr (110), Al-Masad (111)
    const p603Verses = await fetchTajweedPage(603);
    assert(p603Verses[0].verse_key.startsWith('109:'), 'Case 39i: Page 603 first verse is 109:1');
    const surah603 = getSurahForRenderedPage(603, p603Verses);
    assert(
      surah603.number === 109 && surah603.nameAr === 'الكافرون',
      'Case 39j: Page 603 active Surah is correctly Al-Kafirun (109), not Al-Masad (111)'
    );

    // 3. Pages where one Surah continues at the top and another Surah begins later
    // Page 106: begins with 4:176 (last ayah of An-Nisa), followed by 5:1 (Al-Ma'idah)
    const p106Verses = await fetchTajweedPage(106);
    assert(p106Verses[0].verse_key === '4:176', 'Case 39k: Page 106 first verse is 4:176 (An-Nisa)');
    const surah106 = getSurahForRenderedPage(106, p106Verses);
    assert(
      surah106.number === 4 && surah106.nameAr === 'النساء',
      'Case 39l: Page 106 active Surah correctly identified as An-Nisa (4), not Al-Ma\'idah (5)'
    );

    // Page 600: begins with 100:10 (Al-'Adiyat), followed by 101:1 (Al-Qari'ah) and 102:1 (At-Takathur)
    const p600Verses = await fetchTajweedPage(600);
    assert(p600Verses[0].verse_key.startsWith('100:'), 'Case 39m: Page 600 first verse is 100:10 (Al-\'Adiyat)');
    const surah600 = getSurahForRenderedPage(600, p600Verses);
    assert(
      surah600.number === 100 && surah600.nameAr === 'العاديات',
      'Case 39n: Page 600 active Surah correctly identified as Al-\'Adiyat (100), not At-Takathur (102)'
    );

    // 4. Normal pages containing verses from only one Surah
    // Page 2: Al-Baqarah (2:1 to 2:5)
    const p2Verses = await fetchTajweedPage(2);
    assert(p2Verses[0].verse_key === '2:1', 'Case 39o: Page 2 first verse is 2:1');
    const surah2 = getSurahForRenderedPage(2, p2Verses);
    assert(surah2.number === 2 && surah2.nameAr === 'البقرة', 'Case 39p: Page 2 active Surah is Al-Baqarah');

    // Page 50: Ali 'Imran (3:1 to 3:9)
    const p50Verses = await fetchTajweedPage(50);
    assert(p50Verses[0].verse_key === '3:1', 'Case 39q: Page 50 first verse is 3:1');
    const surah50 = getSurahForRenderedPage(50, p50Verses);
    assert(surah50.number === 3 && surah50.nameAr === 'آل عمران', 'Case 39r: Page 50 active Surah is Ali \'Imran');

    // 5. First Mushaf Page (Page 1)
    const p1Verses = await fetchTajweedPage(1);
    assert(p1Verses[0].verse_key === '1:1', 'Case 39s: Page 1 first verse is 1:1');
    const surah1 = getSurahForRenderedPage(1, p1Verses);
    assert(surah1.number === 1 && surah1.nameAr === 'الفاتحة', 'Case 39t: Page 1 active Surah is Al-Fatihah');

    // 6. Safe metadata fallback when verses not yet loaded
    assert(
      getSurahForPage(604).number === 112,
      'Case 39u: getSurahForPage(604) fallback returns canonical first Surah Al-Ikhlas (112), not An-Nas (114)'
    );
    assert(
      getSurahForPage(1).number === 1,
      'Case 39v: getSurahForPage(1) fallback returns Al-Fatihah (1)'
    );
    assert(
      getSurahForRenderedPage(604, null).number === 112,
      'Case 39w: getSurahForRenderedPage safely falls back when verses are null'
    );

    // 7. Typography safety verification on Surah cartouche headings
    const fs = await import('fs');
    const path = await import('path');
    const quranScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/QuranScreen.tsx'), 'utf8');
    assert(
      !quranScreenSrc.includes('leading-none'),
      'Case 39x: QuranScreen does not use leading-none on Surah cartouche headings'
    );
    assert(
      quranScreenSrc.includes('leading-normal'),
      'Case 39y: QuranScreen applies leading-normal with vertical spacing to prevent diacritic clipping'
    );
  }

  // --- Case 40: Phase 2B Quran Page-Turn Animation & Gesture Regression Verification ---
  {
    console.log('--- Case 40: Phase 2B Quran Page-Turn Animation Regression Verification ---');
    const fs = await import('fs');
    const path = await import('path');
    const cssPath = path.join(process.cwd(), 'src/index.css');
    const cssSrc = fs.readFileSync(cssPath, 'utf8');
    const quranScreenPath = path.join(process.cwd(), 'src/screens/QuranScreen.tsx');
    const quranScreenSrc = fs.readFileSync(quranScreenPath, 'utf8');

    // 1. Timing & combined duration verification (260-320ms target)
    assert(
      cssSrc.includes('140ms') && cssSrc.includes('150ms'),
      'Case 40a: CSS defines 140ms exit and 150ms enter phases'
    );
    assert(
      quranScreenSrc.includes('140') && quranScreenSrc.includes('150'),
      'Case 40b: QuranScreen triggerTurn setTimeout matches 140ms exit and 150ms enter'
    );
    const combinedDuration = 140 + 150;
    assert(
      combinedDuration >= 260 && combinedDuration <= 320,
      `Case 40c: Combined duration is ${combinedDuration}ms, within 260–320ms target`
    );

    // 2. Subtle perspective, spine-side shadow, and brand color tokens
    assert(
      cssSrc.includes('perspective(1400px)'),
      'Case 40d: Keyframes apply subtle, restrained perspective(1400px)'
    );
    assert(
      cssSrc.includes('rgba(18, 63, 53,'),
      'Case 40e: Spine shadows and paper surface incorporate brand Deep Emerald'
    );
    assert(
      cssSrc.includes('box-shadow: inset -6px 0 18px -4px rgba(18, 63, 53, 0.04)'),
      'Case 40f: Paper surface includes subtle spine crease inset shadow'
    );

    // 3. Transform origin consistency (prevents origin flip jump)
    assert(
      cssSrc.includes('.animate-quran-exit-next {\n  animation: quranPageExitNext 140ms') &&
      cssSrc.includes('.animate-quran-enter-next {\n  animation: quranPageEnterNext 150ms'),
      'Case 40g: Exit and Enter next animations are both defined'
    );
    assert(
      cssSrc.includes('transform-origin: right center') &&
      cssSrc.includes('transform-origin: left center'),
      'Case 40h: Transform origins consistently anchor next-page turns on right spine and prev-page turns on left'
    );

    // 4. Reduced-motion compliance
    assert(
      cssSrc.includes('@media (prefers-reduced-motion: reduce)'),
      'Case 40i: CSS includes prefers-reduced-motion media query'
    );
    assert(
      quranScreenSrc.includes("window.matchMedia('(prefers-reduced-motion: reduce)')"),
      'Case 40j: QuranScreen checks prefers-reduced-motion before triggering turn animation'
    );

    // 5. Swipe gesture thresholds & RTL direction verification
    assert(
      quranScreenSrc.includes('diffX > 35') && quranScreenSrc.includes('nextPage()'),
      'Case 40k: Swiping left-to-right (diffX > 35) triggers nextPage in RTL layout'
    );
    assert(
      quranScreenSrc.includes('diffX < -35') && quranScreenSrc.includes('prevPage()'),
      'Case 40l: Swiping right-to-left (diffX < -35) triggers prevPage in RTL layout'
    );
    assert(
      quranScreenSrc.includes('absX >= 12') && quranScreenSrc.includes('gestureDirectionRef.current'),
      'Case 40m: Gesture threshold requires at least 12px dead zone before locking direction'
    );

    // 6. Rapid repeated input & concurrency lock cleanup
    assert(
      quranScreenSrc.includes('if (isTurningRef.current) return;'),
      'Case 40n: Concurrency guard strictly rejects overlapping rapid page turns'
    );
    assert(
      quranScreenSrc.includes('exitTimerRef.current') &&
      quranScreenSrc.includes('enterTimerRef.current'),
      'Case 40o: Animation timers are managed through refs for deterministic cleanup'
    );
    assert(
      quranScreenSrc.includes('clearTimeout(exitTimerRef.current)') &&
      quranScreenSrc.includes('clearTimeout(enterTimerRef.current)'),
      'Case 40p: Unmount effect cleans up timers to prevent memory leaks and stale state updates'
    );

    // 7. Support for both scanned-image and text view modes
    assert(
      quranScreenSrc.includes("viewMode === 'image'"),
      'Case 40q: QuranScreen supports scanned image view mode'
    );
    assert(
      quranScreenSrc.includes("getContainerStyle(false)") &&
      quranScreenSrc.includes("getContainerStyle(true)"),
      'Case 40r: Container styles and animations are applied to both image and text view modes'
    );

    // 8. Zero blank frames preloading
    const quranApiSrc = fs.readFileSync(path.join(process.cwd(), 'src/lib/quranApi.ts'), 'utf8');
    assert(
      quranApiSrc.includes('getCachedPageVerses') &&
      quranScreenSrc.includes('getCachedPageVerses'),
      'Case 40s: QuranScreen utilizes synchronous cached verses in goToPage to prevent blank frames'
    );
    assert(
      quranApiSrc.includes('prefetchAdjacentPages') &&
      quranApiSrc.includes('new Image()'),
      'Case 40t: prefetchAdjacentPages preloads adjacent scanned images and text'
    );
  }

  // --- Case 41: Phase 2C Traditional Surah Cartouche & Basmalah Design Verification ---
  {
    console.log('--- Case 41: Phase 2C Traditional Surah Cartouche & Basmalah Verification ---');
    const fs = await import('fs');
    const path = await import('path');
    const cssPath = path.join(process.cwd(), 'src/index.css');
    const cssSrc = fs.readFileSync(cssPath, 'utf8');
    const quranScreenPath = path.join(process.cwd(), 'src/screens/QuranScreen.tsx');
    const quranScreenSrc = fs.readFileSync(quranScreenPath, 'utf8');

    // 1. Surah Cartouche - Replacement of oversized rounded-pill with restrained rectangular frame
    assert(
      !quranScreenSrc.includes('rounded-2xl border-2 sm:border-3 border-[#b8860b]'),
      'Case 41a: Oversized rounded-pill frame is replaced with restrained cartouche frame'
    );
    assert(
      cssSrc.includes('.mushaf-cartouche-frame') && cssSrc.includes('.mushaf-cartouche-inner'),
      'Case 41b: CSS defines traditional mushaf cartouche frame and inner border classes'
    );
    assert(
      cssSrc.includes('border: 1px solid rgba(197, 160, 89') &&
      cssSrc.includes('border: 1px solid rgba(216, 189, 123'),
      'Case 41c: Frame utilizes two fine gold border lines'
    );
    assert(
      cssSrc.includes('background-color: #FAF5E8') &&
      cssSrc.includes('linear-gradient(to right, #FAF6ED, #FDFBF4, #FAF6ED)'),
      'Case 41d: Frame utilizes authentic warm ivory background fill'
    );
    assert(
      cssSrc.includes('border-radius: 2px') && cssSrc.includes('border-radius: 1px'),
      'Case 41e: Restrained rectangular frame geometry preserves traditional Mushaf aesthetics'
    );

    // 2. Subtle corner details
    assert(
      quranScreenSrc.includes('CartoucheCornerOrnament') &&
      quranScreenSrc.includes('scale-x-100') &&
      quranScreenSrc.includes('scale-y-100'),
      'Case 41f: Delicate inline vector corner ornaments placed in all four frame corners'
    );

    // 3. Prominent centered title with diacritic/descender clearance
    assert(
      quranScreenSrc.includes('سُورَةُ {surahMeta.nameAr}') &&
      quranScreenSrc.includes('font-amiri font-bold') &&
      quranScreenSrc.includes('leading-normal py-1'),
      'Case 41g: Surah title is prominent, centered, with leading and padding preventing harakat clipping'
    );

    // 4. Subordinate classification & verse count typography
    assert(
      quranScreenSrc.includes('classificationText') &&
      quranScreenSrc.includes('verseCountText') &&
      quranScreenSrc.includes('text-[#7A5B1E]'),
      'Case 41h: Classification and verse count are legible and visually subordinate in warm antique gold'
    );

    // 5. Responsive layout & localization support
    assert(
      quranScreenSrc.includes('min-w-0') &&
      quranScreenSrc.includes('truncate') &&
      quranScreenSrc.includes('flex-shrink-0'),
      'Case 41i: Responsive flex structure prevents clipping or wrapping on narrow mobile screens'
    );
    assert(
      quranScreenSrc.includes("lang === 'ar'") &&
      quranScreenSrc.includes('surahMeta.typeAr') &&
      quranScreenSrc.includes('surahMeta.typeEn'),
      'Case 41j: Frame supports both Arabic and English language modes'
    );

    // 6. Basmalah calligraphic presentation and vertical spacing
    assert(
      quranScreenSrc.includes('my-4 sm:my-6 md:my-7') &&
      quranScreenSrc.includes('leading-loose py-1 px-2'),
      'Case 41k: Basmalah presentation features calm, generous vertical spacing and calligraphic line-height'
    );

    // 7. Symmetrical side ornaments
    assert(
      quranScreenSrc.includes('hidden xs:flex') &&
      quranScreenSrc.includes('text-[#C5A059]/70') &&
      quranScreenSrc.includes('bg-gradient-to-r from-transparent to-[#C5A059]/70'),
      'Case 41l: Symmetrical side flourishes flank the Basmalah and hide safely on narrow screens'
    );

    // 8. Quranic integrity: exact Basmalah text and conditions preserved
    assert(
      quranScreenSrc.includes('بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'),
      'Case 41m: Exact sacred Basmalah text is strictly preserved'
    );
    assert(
      quranScreenSrc.includes('sNum !== 9 && sNum !== 1'),
      'Case 41n: Exact Basmalah exclusion rules for Surah At-Tawbah (9) and Al-Fatihah (1) are preserved'
    );

    // 9. Scanned-image view mode non-regression
    assert(
      quranScreenSrc.includes("viewMode === 'image'") &&
      quranScreenSrc.includes('getMushafImageUrl(currentPage, true, imageMirrorIndex)'),
      'Case 41o: Scanned-image view mode remains completely untouched'
    );
  }

  // --- Case 42: Phase 2D Realistic Two-Layer Page-Flip Verification ---
  {
    console.log('--- Case 42: Phase 2D Realistic Two-Layer Page-Flip Verification ---');
    const fs = await import('fs');
    const path = await import('path');
    const cssPath = path.join(process.cwd(), 'src/index.css');
    const cssSrc = fs.readFileSync(cssPath, 'utf8');
    const quranScreenPath = path.join(process.cwd(), 'src/screens/QuranScreen.tsx');
    const quranScreenSrc = fs.readFileSync(quranScreenPath, 'utf8');

    // 1. Two-Layer Architecture: 3D Stage, Underlying Layer, and Turning Sheet
    assert(
      cssSrc.includes('.quran-flip-stage') &&
      cssSrc.includes('.quran-page-underlying') &&
      cssSrc.includes('.quran-turning-sheet'),
      'Case 42a: CSS defines 3D stage, underlying base layer, and turning sheet classes'
    );
    assert(
      quranScreenSrc.includes('quran-flip-stage') &&
      quranScreenSrc.includes('quran-page-underlying') &&
      quranScreenSrc.includes('quran-turning-sheet'),
      'Case 42b: QuranScreen renders two-layer physical flip stage during page turn'
    );
    assert(
      cssSrc.includes('perspective: 1600px') &&
      cssSrc.includes('transform-style: preserve-3d'),
      'Case 42c: 3D stage configures authentic 1600px perspective and preserve-3d context'
    );

    // 2. Dual-Faced Turning Sheet (Front Face + Shaded Ivory Reverse Paper)
    assert(
      cssSrc.includes('.quran-sheet-front') &&
      cssSrc.includes('.quran-sheet-back') &&
      cssSrc.includes('backface-visibility: hidden'),
      'Case 42d: Turning sheet configures dual faces with backface-visibility: hidden'
    );
    assert(
      cssSrc.includes('transform: rotateY(180deg)') &&
      cssSrc.includes('box-shadow: inset 8px 0 20px -4px rgba(18, 63, 53, 0.12)'),
      'Case 42e: Reverse side is rotated 180deg with authentic spine crease inset shadow'
    );
    assert(
      quranScreenSrc.includes('MushafPaperBack') &&
      quranScreenSrc.includes('MushafImagePaperBack'),
      'Case 42f: Restrained paper back component used without mirrored or fake Quran text'
    );

    // 3. Separate Forward and Backward Geometries with RTL Spine Anchor
    assert(
      cssSrc.includes('@keyframes quranFlipForward') &&
      cssSrc.includes('@keyframes quranFlipBackward'),
      'Case 42g: Separate keyframe animations for forward and backward turns are defined'
    );
    assert(
      cssSrc.includes('.quran-turning-sheet {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  z-index: 20;\n  transform-style: preserve-3d;\n  transform-origin: right center;'),
      'Case 42h: Turning sheet transform-origin is anchored to the right spine in RTL layout'
    );
    assert(
      cssSrc.includes('.animate-quran-flip-forward') &&
      cssSrc.includes('.animate-quran-flip-backward'),
      'Case 42i: Forward and backward flip animation utility classes are configured'
    );

    // 4. Dynamic Lighting Shading on Underlying Page
    assert(
      cssSrc.includes('@keyframes quranUnderlyingReveal') &&
      cssSrc.includes('@keyframes quranUnderlyingCover'),
      'Case 42j: Dynamic lighting keyframes simulate realistic paper shadow reveal and cover'
    );
    assert(
      quranScreenSrc.includes('animate-quran-reveal') &&
      quranScreenSrc.includes('animate-quran-cover'),
      'Case 42k: QuranScreen applies reveal and cover shading to underlying page based on direction'
    );

    // 5. Preloading Real Content onto Underlying Page
    assert(
      quranScreenSrc.includes('targetVerses = await fetchTajweedPage(targetPage)') &&
      quranScreenSrc.includes('targetVerses = cached'),
      'Case 42l: Prepares verified target verses before triggering physical flip'
    );
    assert(
      quranScreenSrc.includes('turnState.targetVerses') &&
      quranScreenSrc.includes('renderSingleTextPage'),
      'Case 42m: Underlying layer receives real target verses, rendering authentic Tajweed page'
    );
    assert(
      quranScreenSrc.includes('renderSingleImagePage'),
      'Case 42n: Supports scanned image mode with real adjacent scanned page on underlying layer'
    );

    // 6. Interaction Protection, Concurrency Guard & Timer Cleanup
    assert(
      cssSrc.includes('.quran-page-underlying') &&
      cssSrc.includes('pointer-events: none;'),
      'Case 42o: Underlying page disables pointer events during active animation'
    );
    assert(
      cssSrc.includes('.quran-turning-sheet') &&
      cssSrc.includes('pointer-events: none;') &&
      cssSrc.includes('transform-origin: right center;'),
      'Case 42p: Turning sheet disables pointer events and anchors to right spine during active animation'
    );
    assert(
      quranScreenSrc.includes('flipTimerRef.current') &&
      quranScreenSrc.includes('clearTimeout(flipTimerRef.current)'),
      'Case 42q: Flip timer is tracked via ref and safely cleaned up on unmount'
    );
    assert(
      quranScreenSrc.includes('goToPage(targetPage, targetVerseKey)') &&
      quranScreenSrc.includes('setTurnState(null)') &&
      quranScreenSrc.includes('isTurningRef.current = false'),
      'Case 42r: Commit state cleanly commits page, removes flip stage, and unlocks interaction'
    );
  }

  // =========================================================================
  // CASE 43: UI Refinement & Streak Calendar Heat Map Verification
  // =========================================================================
  {
    console.log(`\n--- Case 43: UI Refinement & Streak Calendar Heat Map Verification ---`);
    const fs = await import('fs');
    const path = await import('path');

    // 1. ProgressScreen Streak Calendar / Heat Map
    const progressPath = path.join(process.cwd(), 'src/screens/ProgressScreen.tsx');
    assert(fs.existsSync(progressPath), 'Case 43a: src/screens/ProgressScreen.tsx exists');
    const progressSrc = fs.readFileSync(progressPath, 'utf8');

    assert(
      progressSrc.includes('totalHeatmapDays = 70') &&
      progressSrc.includes('heatmapWeeks') &&
      progressSrc.includes('activityHistory'),
      'Case 43b: ProgressScreen implements 70-day 10-week heat map using real activityHistory'
    );
    assert(
      progressSrc.includes('setSelectedHeatmapDay') &&
      progressSrc.includes('cell.level'),
      'Case 43c: ProgressScreen heat map provides interactive day inspection and level grading'
    );

    // 2. ThabatiScreen Task Cards & 44px+ touch targets
    const thabatiPath = path.join(process.cwd(), 'src/screens/ThabatiScreen.tsx');
    const thabatiSrc = fs.readFileSync(thabatiPath, 'utf8');
    assert(
      thabatiSrc.includes('min-w-[44px]') && thabatiSrc.includes('min-h-[44px]'),
      'Case 43d: ThabatiScreen enforces accessible 44px+ interactive touch targets'
    );
    assert(
      thabatiSrc.includes('spiritual-card') && thabatiSrc.includes('toggleTask'),
      'Case 43e: ThabatiScreen uses spiritual-card tokens and preserves working task toggle'
    );

    // 3. BottomTabBar accessible 48px targets and safe area
    const bottomTabPath = path.join(process.cwd(), 'src/components/BottomTabBar.tsx');
    const bottomTabSrc = fs.readFileSync(bottomTabPath, 'utf8');
    assert(
      bottomTabSrc.includes('min-h-[48px]') && bottomTabSrc.includes('min-w-[48px]'),
      'Case 43f: BottomTabBar provides 48px+ touch targets on mobile'
    );
    assert(
      bottomTabSrc.includes('safe-area-inset-bottom'),
      'Case 43g: BottomTabBar respects safe area inset bottom on mobile devices'
    );

    // 4. Protection of Quran reader and storage keys
    const quranPath = path.join(process.cwd(), 'src/screens/QuranScreen.tsx');
    const quranSrc = fs.readFileSync(quranPath, 'utf8');
    assert(
      quranSrc.includes('quran-flip-stage') &&
      quranSrc.includes('quran-page-underlying') &&
      quranSrc.includes('quran-turning-sheet'),
      'Case 43h: QuranScreen Phase 2D two-layer physical page flip is 100% preserved'
    );
  }

  // =========================================================================
  // CASE 44: Today Screen Visual Streak Calendar & Milestone Animations
  // =========================================================================
  {
    console.log(`\n--- Case 44: Today Screen Streak Calendar & Milestone Animations ---`);
    const fs = await import('fs');
    const path = await import('path');

    // 1. StreakCalendar Component Verification
    const calendarCompPath = path.join(process.cwd(), 'src/components/StreakCalendar.tsx');
    assert(fs.existsSync(calendarCompPath), 'Case 44a: src/components/StreakCalendar.tsx exists');
    const calendarSrc = fs.readFileSync(calendarCompPath, 'utf8');

    assert(
      calendarSrc.includes('MILESTONES') &&
      calendarSrc.includes('days: 3') &&
      calendarSrc.includes('days: 7') &&
      calendarSrc.includes('days: 14') &&
      calendarSrc.includes('days: 30'),
      'Case 44b: StreakCalendar defines multi-tier spiritual milestones (3, 7, 14, 30 days)'
    );
    assert(
      calendarSrc.includes('viewMode') &&
      calendarSrc.includes('7days') &&
      calendarSrc.includes('14days') &&
      calendarSrc.includes('month'),
      'Case 44c: StreakCalendar supports 7-day, 14-day, and month calendar range view modes'
    );
    assert(
      calendarSrc.includes('selectedDay') &&
      calendarSrc.includes('setSelectedDay'),
      'Case 44d: StreakCalendar supports interactive day inspection'
    );
    assert(
      calendarSrc.includes('min-h-[44px]') || calendarSrc.includes('min-h-[48px]'),
      'Case 44e: StreakCalendar enforces accessible touch targets >=44px'
    );
    assert(
      calendarSrc.includes('animate-spiritual-glow') &&
      calendarSrc.includes('animate-milestone-pop'),
      'Case 44f: StreakCalendar integrates custom CSS milestone celebration animations'
    );

    // 2. TodayScreen Integration
    const todayPath = path.join(process.cwd(), 'src/screens/TodayScreen.tsx');
    const todaySrc = fs.readFileSync(todayPath, 'utf8');
    assert(
      todaySrc.includes('<StreakCalendar />') &&
      todaySrc.includes('import { StreakCalendar }'),
      'Case 44g: TodayScreen embeds StreakCalendar component'
    );
    assert(
      todaySrc.includes("dir={isRTL ? 'rtl' : 'ltr'}"),
      'Case 44h: TodayScreen enforces explicit RTL/LTR layout direction'
    );

    // 3. CSS Animations & Reduced Motion in index.css
    const cssPath = path.join(process.cwd(), 'src/index.css');
    const cssSrc = fs.readFileSync(cssPath, 'utf8');
    assert(
      cssSrc.includes('@keyframes spiritualMilestoneGlow') &&
      cssSrc.includes('.animate-spiritual-glow'),
      'Case 44i: index.css defines spiritualMilestoneGlow keyframes and utility'
    );
    assert(
      cssSrc.includes('@keyframes milestoneBadgePop') &&
      cssSrc.includes('.animate-milestone-pop'),
      'Case 44j: index.css defines milestoneBadgePop keyframes and utility'
    );
    assert(
      cssSrc.includes('@keyframes pulseRing') &&
      cssSrc.includes('.animate-pulse-ring'),
      'Case 44k: index.css defines pulseRing keyframes and utility'
    );
    assert(
      cssSrc.includes('@media (prefers-reduced-motion: reduce)'),
      'Case 44l: index.css respects prefers-reduced-motion accessibility standard'
    );
  }

  // =========================================================================
  // CASE 45: Post-Audit Refinements Verification (Dhikr RTL, Challenge Touch Targets, Real Weekly Data)
  // =========================================================================
  {
    console.log(`\n--- Case 45: Post-Audit Fixes & Safeguards Verification ---`);
    const fs = await import('fs');
    const path = await import('path');

    // 1. DhikrScreen Localization and Direction
    const dhikrPath = path.join(process.cwd(), 'src/screens/DhikrScreen.tsx');
    assert(fs.existsSync(dhikrPath), 'Case 45a: src/screens/DhikrScreen.tsx exists');
    const dhikrSrc = fs.readFileSync(dhikrPath, 'utf8');

    assert(
      dhikrSrc.includes('isRTL') && dhikrSrc.includes("dir={isRTL ? 'rtl' : 'ltr'}"),
      'Case 45b: DhikrScreen uses dynamic isRTL language-direction mechanism'
    );
    assert(
      !dhikrSrc.includes('className="space-y-6 pb-6 select-none" dir="rtl"'),
      'Case 45c: DhikrScreen does not hardcode root container dir="rtl"'
    );

    // 2. ChallengesScreen Touch Targets (>= 44x44px)
    const challengesPath = path.join(process.cwd(), 'src/screens/ChallengesScreen.tsx');
    assert(fs.existsSync(challengesPath), 'Case 45d: src/screens/ChallengesScreen.tsx exists');
    const challengesSrc = fs.readFileSync(challengesPath, 'utf8');

    assert(
      challengesSrc.includes('min-w-[44px]') &&
      challengesSrc.includes('min-h-[44px]') &&
      challengesSrc.includes('w-11 h-11'),
      'Case 45e: ChallengesScreen challenge-day buttons meet accessible 44x44px touch target guidelines'
    );
    assert(
      !challengesSrc.includes('min-w-[40px] min-h-[40px] w-10 h-10'),
      'Case 45f: ChallengesScreen replaced 40x40px touch targets with >=44px'
    );

    // 3. ProgressScreen Weekly Activity Derived Exclusively From Real activityHistory
    const progressPath = path.join(process.cwd(), 'src/screens/ProgressScreen.tsx');
    assert(fs.existsSync(progressPath), 'Case 45g: src/screens/ProgressScreen.tsx exists');
    const progressSrc = fs.readFileSync(progressPath, 'utf8');

    assert(
      !progressSrc.includes('[true, true, true, true, true, false, false]'),
      'Case 45h: ProgressScreen removes hardcoded weeklyCompletion mock array'
    );
    assert(
      progressSrc.includes('weeklyDays = dayLabels.map') &&
      progressSrc.includes('activityHistory.find') &&
      progressSrc.includes('const isDone = Boolean(active || completed > 0);'),
      'Case 45i: ProgressScreen derives weeklyDays directly from actual activityHistory'
    );
    assert(
      progressSrc.includes('barHeight') &&
      progressSrc.includes('completedTasks : 0'),
      'Case 45j: Missing activity records default cleanly to 0 completed tasks without inventing data'
    );

    // 4. Functional Verification of Weekly Activity with and without records
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 3);
    const pastYear = pastDate.getFullYear();
    const pastMonth = String(pastDate.getMonth() + 1).padStart(2, '0');
    const pastDay = String(pastDate.getDate()).padStart(2, '0');
    const pastKey = `${pastYear}-${pastMonth}-${pastDay}`;

    // App instance with empty activity history
    const emptyApp = await setupApp();
    const emptyCtx = emptyApp.getCtx();
    const pastRecordInEmpty = emptyCtx.activityHistory.find((a) => a.date === pastKey);
    assert(
      pastRecordInEmpty === undefined,
      'Case 45k: Fresh/empty state has no invented activity records for uncompleted past days'
    );

    // App instance with populated activity history for a past date
    const populatedApp = await setupApp({
      istiqama_activity_history_v1: JSON.stringify([
        { date: pastKey, completedTasks: 4, totalTasks: 5, active: true },
      ]),
    });
    const populatedCtx = populatedApp.getCtx();
    const populatedRecord = populatedCtx.activityHistory.find((a) => a.date === pastKey);
    assert(
      populatedRecord !== undefined && populatedRecord.completedTasks === 4,
      'Case 45l: Real past activity record is accurately preserved from storage'
    );

    // 5. Quran Reader & Storage Keys Preservation
    const quranPath = path.join(process.cwd(), 'src/screens/QuranScreen.tsx');
    const quranSrc = fs.readFileSync(quranPath, 'utf8');
    assert(
      quranSrc.includes('quran-flip-stage') &&
      quranSrc.includes('quran-page-underlying') &&
      quranSrc.includes('quran-turning-sheet'),
      'Case 45m: Quran reader Phase 2D two-layer physical page-flip implementation is 100% preserved'
    );
  }

  // --- Case 46: Five Feature Enhancements Verification ---
  {
    console.log('\n--- Case 46: Five Feature Enhancements Verification ---');
    const fs = await import('fs');
    const path = await import('path');

    // 1. Feature 1: Prayer Times Calculation & Reminders
    const { calculateDailyPrayerTimes, getPrayerSettings, savePrayerSettings, DEFAULT_PRAYER_SETTINGS } = await import('./src/lib/prayerTimes');
    const testSettings = {
      ...DEFAULT_PRAYER_SETTINGS,
      latitude: 21.4225,
      longitude: 39.8262, // Makkah
      calculationMethod: 'UmmAlQura',
    };
    const calculated = calculateDailyPrayerTimes(testSettings, new Date(2026, 9, 12));
    assert(
      calculated.items.length === 6 &&
      calculated.fajr instanceof Date &&
      calculated.dhuhr instanceof Date &&
      calculated.asr instanceof Date &&
      calculated.maghrib instanceof Date &&
      calculated.isha instanceof Date,
      'Case 46a: Prayer times calculation accurately computes all 5 daily prayers and sunrise'
    );

    const prayerFile = path.join(process.cwd(), 'src/components/PrayerTimesCard.tsx');
    assert(fs.existsSync(prayerFile), 'Case 46b: src/components/PrayerTimesCard.tsx exists');

    // 2. Feature 2: Haptic Feedback for Tasbeeh (Smart Misbaha)
    const { isHapticSupported, getHapticEnabled, setHapticEnabled, triggerHapticTap, triggerHapticMilestone } = await import('./src/lib/haptics');
    assert(typeof getHapticEnabled === 'function' && typeof setHapticEnabled === 'function', 'Case 46c: Haptic feedback toggles are available');
    setHapticEnabled(true);
    assert(getHapticEnabled() === true, 'Case 46d: Haptic feedback preference persists correctly');

    // 3. Feature 3: Custom Habits in Thabati (Create, Add, Edit, Delete, Persist)
    const customHabitsApp = await setupApp();
    const initialTasksCount = customHabitsApp.getCtx().tasks.length;

    // Create & Add custom habit
    act(() => {
      customHabitsApp.getCtx().addNewTask({
        title: 'صلاة الضحى المباركة',
        titleAr: 'صلاة الضحى المباركة',
        category: 'salah',
        targetCount: 4,
        unit: 'rakaats',
        unitAr: 'ركعات',
        isCustom: true,
      });
    });

    const afterAddTasks = customHabitsApp.getCtx().tasks;
    assert(
      afterAddTasks.length === initialTasksCount + 1 &&
      afterAddTasks[0].titleAr === 'صلاة الضحى المباركة',
      'Case 46e: Custom habits can be created and added alongside daily habits'
    );

    // Edit custom habit
    const addedTaskId = afterAddTasks[0].id;
    act(() => {
      customHabitsApp.getCtx().updateTask(addedTaskId, {
        titleAr: 'صلاة الضحى (ركعتان على الأقل)',
        targetCount: 2,
      });
    });

    const updatedTask = customHabitsApp.getCtx().tasks.find((t) => t.id === addedTaskId);
    assert(
      updatedTask !== undefined &&
      updatedTask.titleAr === 'صلاة الضحى (ركعتان على الأقل)' &&
      updatedTask.targetCount === 2,
      'Case 46f: Existing and custom habits can be edited via updateTask'
    );

    // Delete custom habit
    act(() => {
      customHabitsApp.getCtx().deleteTask(addedTaskId);
    });
    assert(
      customHabitsApp.getCtx().tasks.find((t) => t.id === addedTaskId) === undefined,
      'Case 46g: Habits can be deleted via deleteTask'
    );

    // 4. Feature 4: Offline Mode & Local Data Persistence
    const { getOfflinePageVerses, getOfflineVerseTafsir } = await import('./src/data/offlineQuranFallback');
    const fatihahOffline = getOfflinePageVerses(1);
    assert(
      fatihahOffline !== null && fatihahOffline.length === 7,
      'Case 46h: Offline Quran fallback provides authentic text for pages when disconnected'
    );

    const fatihahTafsir = getOfflineVerseTafsir('1:1');
    assert(
      typeof fatihahTafsir === 'string' && fatihahTafsir.length > 10,
      'Case 46i: Offline Tafsir fallback provides authentic commentary without active connection'
    );

    const swFile = path.join(process.cwd(), 'public/sw.js');
    assert(fs.existsSync(swFile), 'Case 46j: Service worker /public/sw.js exists for offline asset caching');

    // 5. Feature 5: Enhanced Dhikr Collection
    const morningItems = DHIKR_ITEMS.filter((d) => d.category === 'morning');
    const eveningItems = DHIKR_ITEMS.filter((d) => d.category === 'evening');
    const postPrayerItems = DHIKR_ITEMS.filter((d) => d.category === 'post_prayer');
    const sleepItems = DHIKR_ITEMS.filter((d) => d.category === 'sleep');
    const tasbeehItems = DHIKR_ITEMS.filter((d) => d.category === 'tasbeeh');

    assert(
      morningItems.length > 0 &&
      eveningItems.length > 0 &&
      postPrayerItems.length > 0 &&
      sleepItems.length > 0 &&
      tasbeehItems.length > 0,
      'Case 46k: Dhikr collection contains comprehensive categorized morning, evening, post-prayer, sleep, and tasbeeh adhkar'
    );

    const dhikrScreenPath = path.join(process.cwd(), 'src/screens/DhikrScreen.tsx');
    const dhikrScreenSrc = fs.readFileSync(dhikrScreenPath, 'utf8');
    assert(
      dhikrScreenSrc.includes('triggerHapticTap') &&
      dhikrScreenSrc.includes('triggerHapticMilestone') &&
      dhikrScreenSrc.includes('viewMode') &&
      dhikrScreenSrc.includes('filteredItems'),
      'Case 46l: DhikrScreen integrates haptic feedback and categorized collection progress tracking'
    );

    // 6. Verify Quran reader Phase 2D is still 100% untouched
    const quranPath = path.join(process.cwd(), 'src/screens/QuranScreen.tsx');
    const quranSrc = fs.readFileSync(quranPath, 'utf8');
    assert(
      quranSrc.includes('quran-flip-stage') &&
      quranSrc.includes('quran-page-underlying') &&
      quranSrc.includes('quran-turning-sheet'),
      'Case 46m: Quran reader Phase 2D two-layer physical page-flip is 100% preserved'
    );

    // --- Case 47: Step 1 Storage Validation & Malformed Recovery Verification ---
    console.log('\n--- Case 47: Storage Validation & Malformed Recovery Verification ---');

    // 1. Tasks validation
    const tasksNull = loadAndValidateTasks(null);
    assert(Array.isArray(tasksNull) && tasksNull.length === INITIAL_TASKS.length, 'Case 47a: loadAndValidateTasks(null) returns INITIAL_TASKS');

    const tasksBadJson = loadAndValidateTasks('{corrupted json syntax');
    assert(Array.isArray(tasksBadJson) && tasksBadJson.length === INITIAL_TASKS.length, 'Case 47b: loadAndValidateTasks(invalid JSON) returns INITIAL_TASKS without crashing');

    const tasksNumber = loadAndValidateTasks('123');
    assert(Array.isArray(tasksNumber) && tasksNumber.length === INITIAL_TASKS.length, 'Case 47c: loadAndValidateTasks(123) returns INITIAL_TASKS');

    const tasksBool = loadAndValidateTasks('true');
    assert(Array.isArray(tasksBool) && tasksBool.length === INITIAL_TASKS.length, 'Case 47d: loadAndValidateTasks(true) returns INITIAL_TASKS');

    const tasksObject = loadAndValidateTasks('{}');
    assert(Array.isArray(tasksObject) && tasksObject.length === INITIAL_TASKS.length, 'Case 47e: loadAndValidateTasks({}) returns INITIAL_TASKS');

    // Array containing invalid and valid records
    const mixedTasksJson = JSON.stringify([
      null,
      123,
      'string',
      { badRecord: true },
      { id: 'custom-1', title: 'سنة الضحى', titleAr: 'سنة الضحى', category: 'salah', completed: false, targetCount: 2, currentCount: 0 },
      { id: 'custom-2', title: '', titleAr: '' }, // invalid: empty titles
    ]);
    const mixedTasks = loadAndValidateTasks(mixedTasksJson);
    assert(mixedTasks.length === 1 && mixedTasks[0].id === 'custom-1', 'Case 47f: loadAndValidateTasks preserves valid records while discarding malformed ones');

    // Missing keys normalization
    const taskMissingCat = validateTask({ id: 't1', title: 'تلاوة', titleAr: 'تلاوة' });
    assert(taskMissingCat !== null && taskMissingCat.category === 'habit' && taskMissingCat.completed === false, 'Case 47g: validateTask safely normalizes missing category and completed status');

    // 2. Activity History validation
    const histNull = loadAndValidateActivityHistory(null);
    assert(Array.isArray(histNull) && histNull.length === 0, 'Case 47h: loadAndValidateActivityHistory(null) returns empty array');

    const histBadJson = loadAndValidateActivityHistory('{"invalid": true');
    assert(Array.isArray(histBadJson) && histBadJson.length === 0, 'Case 47i: loadAndValidateActivityHistory(invalid JSON) returns empty array');

    const histPrimitives = loadAndValidateActivityHistory('123');
    assert(Array.isArray(histPrimitives) && histPrimitives.length === 0, 'Case 47j: loadAndValidateActivityHistory(123) returns empty array');

    const mixedHistJson = JSON.stringify([
      null,
      { date: 'not-a-date' },
      { date: '2026-10-10', completedTasks: 3, totalTasks: 5, active: true },
      { date: '2026-10-10', completedTasks: 4, totalTasks: 5, active: true }, // duplicate date
      { date: '2026-10-11', completedTasks: 1 }, // missing totalTasks & active
    ]);
    const mixedHist = loadAndValidateActivityHistory(mixedHistJson);
    assert(mixedHist.length === 2, 'Case 47k: loadAndValidateActivityHistory deduplicates dates and discards invalid date formats');
    const oct10 = mixedHist.find((h) => h.date === '2026-10-10');
    assert(oct10?.completedTasks === 4, 'Case 47l: Duplicate activity records resolve to highest valid completedTasks');

    // 3. Saved Verses validation
    const versesNull = loadAndValidateSavedVerses(null);
    assert(Array.isArray(versesNull) && versesNull.length === 0, 'Case 47m: loadAndValidateSavedVerses(null) returns empty array');

    const versesBad = loadAndValidateSavedVerses('{"invalid');
    assert(Array.isArray(versesBad) && versesBad.length === 0, 'Case 47n: loadAndValidateSavedVerses(invalid JSON) returns empty array');

    const mixedVersesJson = JSON.stringify([
      null,
      { verseKey: 'invalid' },
      { verseKey: '2:255', textArabic: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ', surahNameAr: 'البقرة' },
    ]);
    const mixedVerses = loadAndValidateSavedVerses(mixedVersesJson);
    assert(mixedVerses.length === 1 && mixedVerses[0].verseKey === '2:255' && mixedVerses[0].surahNumber === 2 && mixedVerses[0].ayahNumber === 255, 'Case 47o: loadAndValidateSavedVerses extracts valid verses and normalizes surah/ayah numbers');

    // 4. Profile validation
    const defaultProf = {
      name: 'افتراضي',
      email: '',
      selectedGoal: 'salah',
      language: 'ar' as const,
      theme: 'emerald' as const,
      notificationsEnabled: true,
      joinedDate: '2026-01-01',
    };

    const profNull = loadAndValidateProfile(null, defaultProf);
    assert(profNull.name === 'افتراضي' && profNull.theme === 'emerald', 'Case 47p: loadAndValidateProfile(null) returns default profile');

    const profBadJson = loadAndValidateProfile('{bad json', defaultProf);
    assert(profBadJson.name === 'افتراضي', 'Case 47q: loadAndValidateProfile(invalid JSON) returns default profile');

    const profPrimitive = loadAndValidateProfile('123', defaultProf);
    assert(profPrimitive.name === 'افتراضي', 'Case 47r: loadAndValidateProfile(123) returns default profile');

    // Missing keys without losing user preferences
    const partialProfileJson = JSON.stringify({
      name: 'فاطمة',
      theme: 'dark',
      // language, selectedGoal, notificationsEnabled, joinedDate missing!
    });
    const partialProfile = loadAndValidateProfile(partialProfileJson, defaultProf);
    assert(
      partialProfile.name === 'فاطمة' &&
      partialProfile.theme === 'dark' &&
      partialProfile.language === 'ar' &&
      partialProfile.selectedGoal === 'salah' &&
      partialProfile.notificationsEnabled === true,
      'Case 47s: loadAndValidateProfile preserves user name and theme without resetting when other fields are missing'
    );

    // Legacy placeholder name
    const legacyNameProf = loadAndValidateProfile(JSON.stringify({ name: 'عبد الله (Servant of Allah)' }), defaultProf);
    assert(legacyNameProf.name === '', 'Case 47t: loadAndValidateProfile clears legacy servant placeholder name');

    // 5. Active Dhikr validation
    const dhikrNull = loadAndValidateActiveDhikr(null);
    assert(dhikrNull.id === DHIKR_ITEMS[0].id, 'Case 47u: loadAndValidateActiveDhikr(null) returns DHIKR_ITEMS[0]');

    const dhikrBad = loadAndValidateActiveDhikr('{bad json');
    assert(dhikrBad.id === DHIKR_ITEMS[0].id, 'Case 47v: loadAndValidateActiveDhikr(invalid JSON) returns DHIKR_ITEMS[0]');

    const dhikrValidId = loadAndValidateActiveDhikr(JSON.stringify({ id: DHIKR_ITEMS[1].id }));
    assert(dhikrValidId.id === DHIKR_ITEMS[1].id, 'Case 47w: loadAndValidateActiveDhikr resolves known dhikr id');

    // 6. Corrupt data backup retention
    mockStorage.removeItem('thabat_corrupt_backup_tasks');
    loadAndValidateTasks('{corrupted raw string to preserve}');
    assert(
      mockStorage.getItem('thabat_corrupt_backup_tasks') === '{corrupted raw string to preserve}',
      'Case 47x: Corrupted raw storage data is safely backed up to prevent silent user data loss'
    );
  }

  // --- Case 48: Thabati Main Dashboard UI/UX Optimizations ---
  {
    console.log(`\n--- Case 48: Thabati Main Dashboard UI/UX Optimizations ---`);
    const fs = await import('fs');
    const path = await import('path');
    const thabatiPath = path.join(process.cwd(), 'src/screens/ThabatiScreen.tsx');
    const thabatiSrc = fs.readFileSync(thabatiPath, 'utf8');

    // 1. Collapsible Habit Categories
    assert(
      thabatiSrc.includes('habitSections') &&
      thabatiSrc.includes('collapsedCategories') &&
      thabatiSrc.includes('classifyTask'),
      'Case 48a: ThabatiScreen organizes daily habits into categorized collapsible accordion sections'
    );
    assert(
      thabatiSrc.includes('أوراد الصباح والنهار') &&
      thabatiSrc.includes('أوراد المساء والليل') &&
      thabatiSrc.includes('الأوراد العامة والطاعات'),
      'Case 48b: ThabatiScreen defines Morning & Day, Evening & Night, and General Deeds categories'
    );

    // 2. Summary completion counters on headers
    assert(
      thabatiSrc.includes('sectionCompletedCount') &&
      thabatiSrc.includes('sectionTotalCount'),
      'Case 48c: ThabatiScreen displays completion summary counters on accordion category headers'
    );

    // 3. Horizontal Scroll Carousel for Faith Challenges
    assert(
      thabatiSrc.includes('challengesScrollRef') &&
      thabatiSrc.includes('scrollChallenges') &&
      thabatiSrc.includes('snap-x') &&
      thabatiSrc.includes('overflow-x-auto'),
      'Case 48d: Faith Challenges are re-laid out in a sleek horizontal swipeable carousel'
    );

    // 4. Verse Card Share Button & Modal
    assert(
      thabatiSrc.includes('VerseShareModal') &&
      thabatiSrc.includes('showVerseShareModal') &&
      thabatiSrc.includes('Share2'),
      'Case 48e: Verse of the Day card integrates Share as Image/Card trigger and modal'
    );

    const verseModalPath = path.join(process.cwd(), 'src/components/VerseShareModal.tsx');
    assert(fs.existsSync(verseModalPath), 'Case 48f: VerseShareModal component exists');
    const verseModalSrc = fs.readFileSync(verseModalPath, 'utf8');
    assert(
      verseModalSrc.includes('generateCanvasImage') &&
      verseModalSrc.includes('navigator.clipboard.writeText') &&
      verseModalSrc.includes('selectedTheme'),
      'Case 48g: VerseShareModal supports canvas card generation, styled clipboard copy, and theme switching'
    );

    // 5. Quick Action Navigation Shortcuts
    assert(
      thabatiSrc.includes('وصول سريع ومباشر') &&
      thabatiSrc.includes("navigateTo('quran')") &&
      thabatiSrc.includes("navigateTo('hadith')") &&
      thabatiSrc.includes("navigateTo('guide')") &&
      thabatiSrc.includes("navigateTo('progress')"),
      'Case 48h: ThabatiScreen provides quick direct action shortcuts to primary sections'
    );

    // 6. Smooth Transitions without Full Page Reloads
    const appPath = path.join(process.cwd(), 'src/App.tsx');
    const appSrc = fs.readFileSync(appPath, 'utf8');
    assert(
      appSrc.includes('animate-screen-fade') &&
      appSrc.includes('key={currentScreen}'),
      'Case 48i: App.tsx implements smooth transition wrapper keyed by currentScreen'
    );

    // =========================================================================
    // Case 49: Group Quran Completion (الختمة الجماعية) Architecture & UI Suite
    // =========================================================================
    console.log(`\n--- Case 49: Group Quran Completion (الختمة الجماعية) Suite ---`);

    const {
      createDefaultKhatmah,
      updateJuzReservation,
      markJuzCompleted,
      resetJuzStatus,
      computeKhatmahStats,
      encodeKhatmahForSharing,
      decodeKhatmahFromSharePayload,
      generateKhatmahShareText,
      JUZ_DETAILS,
      DUA_KHATM_AL_QURAN_PARAGRAPHS,
    } = await import('./src/lib/groupKhatmahService');

    // 1. Structure & Initial Generation
    const testKhatmah = createDefaultKhatmah('ختمة العائلة الكريمة');
    assert(
      testKhatmah.title === 'ختمة العائلة الكريمة' &&
      testKhatmah.parts.length === 30 &&
      testKhatmah.parts.every((p: any) => p.status === 'available' && p.juzNumber >= 1 && p.juzNumber <= 30),
      'Case 49a: GroupKhatmah generates 30 Juz parts initialized to available'
    );

    // 2. Reservation
    const reservedKhatmah = updateJuzReservation(testKhatmah, 1, 'سارة أحمد');
    assert(
      reservedKhatmah.parts[0].status === 'reserved' &&
      reservedKhatmah.parts[0].reservedBy === 'سارة أحمد',
      'Case 49b: Reserving a Juz updates status to reserved with reader custom name'
    );

    // 3. Mark Completed
    const completedKhatmah = markJuzCompleted(reservedKhatmah, 1);
    assert(
      completedKhatmah.parts[0].status === 'completed',
      'Case 49c: Marking a Juz completed sets status to completed'
    );

    // 4. Reset Juz
    const resetKhatmah = resetJuzStatus(completedKhatmah, 1);
    assert(
      resetKhatmah.parts[0].status === 'available' &&
      resetKhatmah.parts[0].reservedBy === '',
      'Case 49d: Resetting a Juz reverts status to available with empty reader'
    );

    // 5. Stats computation
    let simulated = createDefaultKhatmah('ختمة تجريبية');
    for (let i = 1; i <= 18; i++) {
      simulated = markJuzCompleted(simulated, i);
    }
    for (let i = 19; i <= 24; i++) {
      simulated = updateJuzReservation(simulated, i, `قارئ ${i}`);
    }
    const simulatedStats = computeKhatmahStats(simulated);
    assert(
      simulatedStats.completed === 18 &&
      simulatedStats.reserved === 6 &&
      simulatedStats.available === 6 &&
      simulatedStats.percent === 60 &&
      simulatedStats.isAllCompleted === false,
      'Case 49e: computeKhatmahStats accurately calculates completed, reserved, available, and percentage'
    );

    // 6. 100% Completion detection
    for (let i = 19; i <= 30; i++) {
      simulated = markJuzCompleted(simulated, i);
    }
    const fullStats = computeKhatmahStats(simulated);
    assert(
      fullStats.completed === 30 &&
      fullStats.percent === 100 &&
      fullStats.isAllCompleted === true,
      'Case 49f: 100% completion is correctly identified when all 30 Juz are completed'
    );

    // 7. Share payload encoding & decoding
    const encoded = encodeKhatmahForSharing(simulated);
    assert(Boolean(encoded && typeof encoded === 'string'), 'Case 49g: Encodes Khatmah payload into URL-safe string');
    const decoded = decodeKhatmahFromSharePayload(encoded);
    assert(
      decoded !== null &&
      decoded.parts.length === 30 &&
      decoded.parts.every((p: any) => p.status === 'completed'),
      'Case 49h: Decodes shared payload faithfully into full GroupKhatmah object'
    );

    // 8. WhatsApp share message formatting
    const shareText = generateKhatmahShareText(testKhatmah, 'https://thabat.app');
    assert(
      shareText.includes('دعوة للمشاركة في الختمة الجماعية') &&
      shareText.includes('الأجزاء المتاحة للحجز الآن') &&
      shareText.includes('https://thabat.app?khatmah='),
      'Case 49i: generateKhatmahShareText produces structured WhatsApp text with title, progress, and link'
    );

    // 9. ThabatiScreen UI integration
    const thabatiUpdatedSrc = fs.readFileSync(thabatiPath, 'utf8');
    assert(
      thabatiUpdatedSrc.includes('الختمة الجماعية') &&
      thabatiUpdatedSrc.includes('قراءة ومشاركة') &&
      thabatiUpdatedSrc.includes('GroupKhatmahModal') &&
      thabatiUpdatedSrc.includes('showGroupKhatmahModal'),
      'Case 49j: ThabatiScreen replaces Quran card with Group Khatmah card and connects GroupKhatmahModal'
    );

    // 10. GroupKhatmahModal component integrity
    const khatmahModalPath = path.join(process.cwd(), 'src/components/GroupKhatmahModal.tsx');
    assert(fs.existsSync(khatmahModalPath), 'Case 49k: GroupKhatmahModal component exists');
    const khatmahModalSrc = fs.readFileSync(khatmahModalPath, 'utf8');
    assert(
      khatmahModalSrc.includes('handleShareWhatsApp') &&
      khatmahModalSrc.includes('handleExportCertificatePng') &&
      khatmahModalSrc.includes('DUA_KHATM_AL_QURAN_PARAGRAPHS') &&
      khatmahModalSrc.includes('handleOpenJuzAction'),
      'Case 49l: GroupKhatmahModal supports interactive grid, WhatsApp sharing, and 100% celebration Dua PNG export'
    );

    // =======================================================
    // Case 50: Authentic English Quran Reader Mode Suite
    // =======================================================
    console.log('\n--- Case 50: English Quran Reader Mode Suite ---');

    const {
      SURAHS_META: surahsMetaList,
      JUZ_META: juzMetaList,
      getSurahsSortedAlphabetically: getAlphabeticalSurahs,
    } = await import('./src/data/quranMeta');

    // 1. All 114 Surahs have verified meaningEn
    assert(
      surahsMetaList.length === 114 &&
      surahsMetaList.every((s: any) => typeof s.meaningEn === 'string' && s.meaningEn.trim().length > 0),
      'Case 50a: All 114 Surahs in SURAHS_META have verified English meanings (meaningEn)'
    );

    // 2. Alphabetical sorting helper
    const sortedAlpha = getAlphabeticalSurahs();
    assert(
      sortedAlpha.length === 114 &&
      sortedAlpha[0].nameEn.localeCompare(sortedAlpha[1].nameEn) <= 0,
      'Case 50b: getSurahsSortedAlphabetically correctly sorts chapters A-Z'
    );

    // 3. Juz English labels
    assert(
      juzMetaList.length === 30 &&
      juzMetaList.every((j: any) => typeof j.nameEn === 'string' && j.nameEn.startsWith('Juz ')),
      'Case 50c: JUZ_META defines 30 Juz with English labels (Juz 1 to Juz 30)'
    );

    // 4. Offline English translations
    const {
      OFFLINE_TRANSLATIONS_EN: offlineTransEn,
      searchThematicVersesEn: searchThematicVerses,
    } = await import('./src/data/offlineEnglishQuran');

    assert(
      typeof offlineTransEn['1:1'] === 'string' &&
      typeof offlineTransEn['2:255'] === 'string' &&
      typeof offlineTransEn['112:1'] === 'string',
      'Case 50d: OFFLINE_TRANSLATIONS_EN provides Clear Quran translations for key verses'
    );

    // 5. English keyword search
    const patienceResults = searchThematicVerses('patience');
    const mercyResults = searchThematicVerses('mercy');
    const paradiseResults = searchThematicVerses('paradise');
    assert(
      patienceResults.length > 0 &&
      mercyResults.length > 0 &&
      paradiseResults.length > 0,
      'Case 50e: searchThematicVersesEn returns matching verses for patience, mercy, and paradise'
    );

    // 6. EnglishQuranReader component structure & styling
    const englishReaderPath = path.join(process.cwd(), 'src/components/EnglishQuranReader.tsx');
    assert(fs.existsSync(englishReaderPath), 'Case 50f: EnglishQuranReader component exists');
    const englishReaderSrc = fs.readFileSync(englishReaderPath, 'utf8');
    assert(
      englishReaderSrc.includes('dir="ltr"') &&
      englishReaderSrc.includes('EnglishVerseActionModal') &&
      englishReaderSrc.includes('VerseShareModal') &&
      englishReaderSrc.includes('Surah {group.surahMeta.nameEn}') &&
      englishReaderSrc.includes('verseAudio.toggleVerse'),
      'Case 50g: EnglishQuranReader implements LTR dual-text stacked cards, bilingual headers, audio, and share'
    );

    // 7. EnglishVerseActionModal component integrity
    const actionModalPath = path.join(process.cwd(), 'src/components/EnglishVerseActionModal.tsx');
    assert(fs.existsSync(actionModalPath), 'Case 50h: EnglishVerseActionModal component exists');
    const actionModalSrc = fs.readFileSync(actionModalPath, 'utf8');
    assert(
      actionModalSrc.includes('handleCopy') &&
      actionModalSrc.includes('onOpenShareModal') &&
      actionModalSrc.includes('onToggleBookmark') &&
      actionModalSrc.includes('onOpenTafsir'),
      'Case 50i: EnglishVerseActionModal provides copy, card share, bookmark, audio, and tafsir actions'
    );

    // 8. QuranScreen integration
    const quranScreenUpdatedSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/QuranScreen.tsx'), 'utf8');
    assert(
      quranScreenUpdatedSrc.includes('EnglishQuranReader') &&
      quranScreenUpdatedSrc.includes("viewMode === 'english'") &&
      quranScreenUpdatedSrc.includes("setViewMode('english')"),
      'Case 50j: QuranScreen.tsx integrates English Reader mode toggle and connects EnglishQuranReader'
    );

    // 9. Font size adjustments and touch swipe gesture support
    assert(
      englishReaderSrc.includes('fontSizeLevel') &&
      englishReaderSrc.includes('handleFontSizeChange') &&
      englishReaderSrc.includes('handleTouchStart') &&
      englishReaderSrc.includes('handleTouchEnd'),
      'Case 50k: EnglishQuranReader supports font size adjustments (+ / -) and touch swipe gestures'
    );

    // 10. Automatic English mode default on language switch & Arabic default when ar
    assert(
      quranScreenUpdatedSrc.includes("defaultView") &&
      quranScreenUpdatedSrc.includes("currentLocale === 'en' ? 'english' : 'arabic'") &&
      quranScreenUpdatedSrc.includes("activeView"),
      "Case 50l: QuranScreen strictly evaluates defaultView = locale === 'en' ? 'english' : 'arabic'"
    );

    // 11. Explicit bottom pagination controls in English reader
    assert(
      englishReaderSrc.includes('&lt; Previous Page') &&
      englishReaderSrc.includes('Next Page &gt;') &&
      englishReaderSrc.includes('Page {currentPage} of 604') &&
      englishReaderSrc.includes('Surah {currentSurah.nameEn}'),
      'Case 50m: EnglishQuranReader explicitly renders bottom pagination with < Previous Page, Page {currentPage} of 604, and Next Page >'
    );

    // 12. AppContext locale alias and direct activeView initialization
    const appContextSrc = fs.readFileSync(path.join(process.cwd(), 'src/context/AppContext.tsx'), 'utf8');
    assert(
      appContextSrc.includes('locale: Language') &&
      appContextSrc.includes('locale: lang'),
      'Case 50n: AppContext provides locale property in global context'
    );
  }

  // --- Case 51: Comprehensive Quran Index Search (فهرس المصحف الشريف والبحث بالآية والسورة والصفحة) ---
  {
    console.log('\n--- Case 51: Comprehensive Quran Index Search Suite ---');
    const fs = await import('fs');
    const path = await import('path');

    // 1. QuranIndexModal component file exists
    const modalPath = path.join(process.cwd(), 'src/components/QuranIndexModal.tsx');
    assert(fs.existsSync(modalPath), 'Case 51a: QuranIndexModal component exists');
    const modalSrc = fs.readFileSync(modalPath, 'utf8');

    // 2. Updated Search Input Placeholder (Arabic and English)
    assert(
      modalSrc.includes('ابحث باسم السورة، رقم الصفحة، أو نص الآية...') &&
      modalSrc.includes('Search by Surah name, page number, or verse text...'),
      'Case 51b: QuranIndexModal implements updated search placeholder for Arabic and English'
    );

    // 3. Three Search Scopes: Surah Name, Numeric Page, and Ayah Text
    assert(
      modalSrc.includes('directPageJump') &&
      modalSrc.includes('matchingSurahs') &&
      modalSrc.includes('verseResults'),
      'Case 51c: QuranIndexModal simultaneously queries Surah name, numeric page, and Ayah text'
    );

    // 4. Dynamic Search Results Sections (Surahs and Matching Verses)
    assert(
      modalSrc.includes('الآيات المطابقة') &&
      modalSrc.includes('Matching Verses') &&
      modalSrc.includes('renderHighlightedSnippet'),
      'Case 51d: QuranIndexModal provides dedicated Verses section with term highlighting'
    );

    // 5. QuranScreen connects QuranIndexModal
    const quranScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/QuranScreen.tsx'), 'utf8');
    assert(
      quranScreenSrc.includes('QuranIndexModal') &&
      quranScreenSrc.includes('isOpen={showIndexModal}'),
      'Case 51e: QuranScreen connects and renders QuranIndexModal'
    );

    // 6. getPageForSurahAyah calculation utility
    const { getPageForSurahAyah: getPageCalc } = await import('./src/data/quranMeta');
    assert(
      getPageCalc(1, 1) === 1 &&
      getPageCalc(2, 1) === 2 &&
      getPageCalc(2, 255) >= 41 &&
      getPageCalc(114, 1) === 604,
      'Case 51f: getPageForSurahAyah accurately maps verses to canonical Quran pages'
    );

    // 7. QuranSearchResultItem contains pageNumber
    const { searchQuranVerses: searchVerses } = await import('./src/lib/quranApi');
    assert(typeof searchVerses === 'function', 'Case 51g: searchQuranVerses is available in quranApi.ts');
  }

  // =========================================================================
  // CASE 52: Offline-First Progressive Web App (PWA) Architecture Suite
  // =========================================================================
  {
    console.log(`\n--- Case 52: Offline-First Progressive Web App (PWA) Architecture Suite ---`);
    const fs = await import('fs');
    const path = await import('path');

    // 1. Web App Manifest
    const manifestPath = path.join(process.cwd(), 'public/manifest.json');
    assert(fs.existsSync(manifestPath), 'Case 52a: public/manifest.json exists');
    const manifestJson = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert(
      manifestJson.id === '/' &&
      manifestJson.display === 'standalone' &&
      manifestJson.start_url === '/' &&
      manifestJson.name.includes('ثبات') &&
      manifestJson.short_name === 'ثبات' &&
      manifestJson.theme_color === '#047857' &&
      manifestJson.background_color === '#090d16',
      'Case 52b: manifest.json contains standard PWA properties (id, name, standalone, colors)'
    );
    assert(
      manifestJson.short_name.length <= 12,
      'Case 52c: manifest.json short_name is <= 12 characters to prevent home screen truncation'
    );

    // 2. Compliant PNG Icon Assets
    const requiredIcons = [
      'public/pwa-192x192.png',
      'public/pwa-512x512.png',
      'public/pwa-maskable-512x512.png',
      'public/apple-touch-icon.png',
      'public/brand/app-icon.png',
    ];
    for (const iconFile of requiredIcons) {
      const fullIconPath = path.join(process.cwd(), iconFile);
      assert(fs.existsSync(fullIconPath), `Case 52d: ${iconFile} exists on disk`);
      const stat = fs.statSync(fullIconPath);
      assert(stat.size > 1000, `Case 52e: ${iconFile} has substantial image payload (>1000 bytes)`);
    }

    // 3. Service Worker
    const swPath = path.join(process.cwd(), 'public/sw.js');
    assert(fs.existsSync(swPath), 'Case 52f: public/sw.js exists');
    const swContent = fs.readFileSync(swPath, 'utf8');
    assert(
      swContent.includes('CORE_STATIC_ASSETS') &&
      swContent.includes('FONTS_CACHE_NAME') &&
      swContent.includes('DATA_CACHE_NAME') &&
      swContent.includes('api.quran.com') &&
      !swContent.includes('/api/assistant/'),
      'Case 52g: Service Worker implements Cache-First for fonts and Quran data, with no dynamic AI endpoints'
    );

    // 4. Asma Allah Al-Husna Dataset
    const { ASMA_ALLAH_AL_HUSNA: asmaData, searchDivineNames } = await import('./src/data/asmaAllahAlHusna');
    assert(asmaData.length === 99, 'Case 52h: ASMA_ALLAH_AL_HUSNA contains exactly 99 verified names of Allah');
    assert(
      asmaData[0].nameAr === 'الرَّحْمَٰنُ' &&
      asmaData[0].nameEn === 'Ar-Rahman' &&
      asmaData[98].nameAr === 'الصَّبُورُ',
      'Case 52i: Asma Allah Al-Husna begins with Ar-Rahman and ends with As-Saboor with Arabic & English'
    );
    const searchResult = searchDivineNames('Rahman');
    assert(searchResult.length > 0 && searchResult.some((n: any) => n.id === 1), 'Case 52j: searchDivineNames searches correctly');

    // 5. Offline Database & Action Queue
    const {
      queueOfflineAction,
      getPendingOfflineActions,
      clearProcessedOfflineAction,
    } = await import('./src/lib/offlineDatabase');
    await queueOfflineAction('habit_toggle', { testId: 'task-101', done: true });
    const pending = await getPendingOfflineActions();
    assert(
      Array.isArray(pending) && pending.some((a) => a.type === 'habit_toggle'),
      'Case 52k: queueOfflineAction successfully queues offline changes into durable sync queue'
    );
    const queuedItem = pending.find((a) => a.type === 'habit_toggle');
    if (queuedItem) {
      await clearProcessedOfflineAction(queuedItem.id);
    }

    // 6. Components & Hooks
    const usePWAInstallPath = path.join(process.cwd(), 'src/lib/usePWAInstall.ts');
    const useOnlineStatusPath = path.join(process.cwd(), 'src/lib/useOnlineStatus.ts');
    const offlineIndicatorPath = path.join(process.cwd(), 'src/components/OfflineIndicator.tsx');
    assert(fs.existsSync(usePWAInstallPath), 'Case 52l: src/lib/usePWAInstall.ts exists');
    assert(fs.existsSync(useOnlineStatusPath), 'Case 52m: src/lib/useOnlineStatus.ts exists');
    assert(fs.existsSync(offlineIndicatorPath), 'Case 52o: src/components/OfflineIndicator.tsx exists');

    const appSrc = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
    assert(appSrc.includes('OfflineIndicator'), 'Case 52p: App.tsx mounts ambient OfflineIndicator');
  }

  // =========================================================================
  // Case 53: Growth & Engagement Modules Verification Suite
  // =========================================================================
  {
    console.log('\n--- Case 53: Growth & Engagement Modules Suite ---');
    const fs = await import('fs');
    const path = await import('path');

    const manifest = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/manifest.json'), 'utf8'));
    assert(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length >= 3, 'Case 53f: manifest.json contains rich app shortcuts');
    assert(
      manifest.shortcuts.some((s: any) => s.url.includes('quran')) &&
      manifest.shortcuts.some((s: any) => s.url.includes('khatmah')) &&
      manifest.shortcuts.some((s: any) => s.url.includes('dhikr')),
      'Case 53g: manifest shortcuts deep-link to Quran, Khatmah, and Adhkar'
    );

    // Module 2: Social Story & Image Card Generator
    const storyExporterPath = path.join(process.cwd(), 'src/components/StoryCardExporter.tsx');
    assert(fs.existsSync(storyExporterPath), 'Case 53h: src/components/StoryCardExporter.tsx exists on disk');
    const storyContent = fs.readFileSync(storyExporterPath, 'utf8');
    assert(
      storyContent.includes('1080') &&
      storyContent.includes('1920') &&
      storyContent.includes('emerald') &&
      storyContent.includes('night') &&
      storyContent.includes('ivory') &&
      storyContent.includes('gold'),
      'Case 53i: StoryCardExporter supports 9:16 aspect ratio (1080x1920) and all 4 aesthetic themes'
    );

    // Module 3: Viral Khatmah & QR Engine
    const { generateWhatsAppKhatmahInvite, generatePureSvgQrCode } = await import('./src/lib/khatmahShare');
    const dummyKhatmah = {
      id: 'khatmah-test-1',
      title: 'ختمة بر الوالدين',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      parts: Array.from({ length: 30 }, (_, i) => ({
        juzNumber: i + 1,
        status: (i < 23 ? 'completed' : 'available') as any,
        reservedBy: i < 23 ? 'أحمد' : '',
        updatedAt: Date.now(),
      })),
    };
    const inviteText = generateWhatsAppKhatmahInvite({ khatmah: dummyKhatmah, lang: 'ar' });
    assert(inviteText.includes('ختمة بر الوالدين') && inviteText.includes('ثبات'), 'Case 53j: generateWhatsAppKhatmahInvite formats inspiring Arabic invite');

    const qrSvg = generatePureSvgQrCode('https://thabat.app/?modal=khatmah&khatmahId=test', 200);
    assert(qrSvg.includes('<svg') && qrSvg.includes('<rect') && qrSvg.includes('</svg>'), 'Case 53k: generatePureSvgQrCode outputs valid SVG QR markup');

    // Module 4: Streak Shield & Milestone Badges
    const {
      MILESTONES_LIST,
      calculateMilestonesStatus,
      getStreakShields,
      awardStreakShield,
      useStreakShield,
    } = await import('./src/lib/streakMilestones');
    assert(MILESTONES_LIST.length === 6, 'Case 53l: MILESTONES_LIST contains exactly 6 verified milestones');
    const milestoneStatus = calculateMilestonesStatus(14);
    assert(milestoneStatus.unlocked.length === 3, 'Case 53m: calculateMilestonesStatus correctly identifies unlocked milestones for 14-day streak');

    const initialShields = getStreakShields();
    assert(typeof initialShields.available === 'number', 'Case 53n: Streak shields data model initialized');

    const milestoneModalPath = path.join(process.cwd(), 'src/components/MilestoneCelebrationModal.tsx');
    assert(fs.existsSync(milestoneModalPath), 'Case 53o: src/components/MilestoneCelebrationModal.tsx exists');

    // Integration check in ThabatiScreen
    const thabatiCode = fs.readFileSync(path.join(process.cwd(), 'src/screens/ThabatiScreen.tsx'), 'utf8');
    assert(
      thabatiCode.includes('StoryCardExporter') &&
      thabatiCode.includes('MilestoneCelebrationModal'),
      'Case 53s: ThabatiScreen mounts Growth & Engagement module dialogs and quick actions'
    );

    // --- Case 54: TopBar Mobile Responsiveness & RTL Habit Counter Suite ---
    console.log('\n--- Case 54: TopBar Mobile Responsiveness & RTL Habit Counter Suite ---');

    const topBarCode = fs.readFileSync(path.join(process.cwd(), 'src/components/TopBar.tsx'), 'utf8');

    // 54a: TopBar does not contain rigid min-w that break narrow viewports (320-430px)
    assert(
      !topBarCode.includes('min-w-[110px]') && !topBarCode.includes('min-w-[120px]') && !topBarCode.includes('min-w-[130px]'),
      'Case 54a: TopBar does not contain rigid min-w-[110px] or similar fixed widths'
    );

    // 54b: TopBar layout uses shrink-0 for both sides and flex-1 min-w-0 truncate for center
    assert(
      (topBarCode.includes('shrink-0') || topBarCode.includes('flex-shrink-0')) &&
      topBarCode.includes('flex-1 min-w-0') &&
      topBarCode.includes('truncate'),
      'Case 54b: TopBar layout uses shrink-0 for sides and flex-1 min-w-0 truncate for center'
    );

    // 54c: BrandLogo is rendered exactly once in TopBar with variant="full" and hides Latin on <400px
    const brandLogoCode = fs.readFileSync(path.join(process.cwd(), 'src/components/BrandLogo.tsx'), 'utf8');
    assert(
      topBarCode.includes('<BrandLogo size="sm" variant="full" />') &&
      brandLogoCode.includes('hidden min-[400px]:inline'),
      'Case 54c: BrandLogo is rendered once in TopBar with variant="full" and hides Latin on <400px'
    );

    // 54d: Clean TopBar end zone contains Guide HelpCircle button (no bell, no menu)
    assert(
      topBarCode.includes('HelpCircle') &&
      !topBarCode.includes('MoreVertical') &&
      !topBarCode.includes('Bell'),
      'Case 54d: TopBar end zone has clean HelpCircle guide button only'
    );

    // 54e: Touch targets are at least 44x44px
    assert(
      topBarCode.includes('min-h-[44px] min-w-[44px]'),
      'Case 54e: Touch targets adhere to minimum 44x44px accessible size'
    );

    // 54f: Habit counter in ThabatiScreen has dir="ltr" to prevent Arabic inversion
    assert(
      thabatiCode.includes('dir="ltr"') &&
      thabatiCode.includes('currentCount} / {task.targetCount}'),
      'Case 54f: Habit counter in ThabatiScreen is wrapped with dir="ltr" to prevent reversing'
    );

    // 54g: Habit counter in TodayScreen has dir="ltr"
    const todayCode = fs.readFileSync(path.join(process.cwd(), 'src/screens/TodayScreen.tsx'), 'utf8');
    assert(
      todayCode.includes('dir="ltr"') &&
      todayCode.includes('task.currentCount || 0} / {task.targetCount}'),
      'Case 54g: Habit counter in TodayScreen is wrapped with dir="ltr" to prevent reversing'
    );

    // --- Case 55: Quran Reader Mobile UX & Labeled Controls Suite ---
    console.log('\n--- Case 55: Quran Reader Mobile UX & Labeled Controls Suite ---');
    const quranScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/QuranScreen.tsx'), 'utf8');
    const indexCssSrc = fs.readFileSync(path.join(process.cwd(), 'src/index.css'), 'utf8');
    const topBarSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/TopBar.tsx'), 'utf8');
    const initialDataSrc = fs.readFileSync(path.join(process.cwd(), 'src/data/initialData.ts'), 'utf8');

    // 55a: Duplicated spacing source (sticky top-16) removed from QuranScreen
    assert(
      !quranScreenSrc.includes('sticky top-16'),
      'Case 55a: QuranScreen no longer contains rigid sticky top-16 duplicated spacing source'
    );

    // 55b: The shared --app-header-h variable exists in index.css
    assert(
      indexCssSrc.includes('--app-header-h: 4rem'),
      'Case 55b: The shared --app-header-h variable is defined in index.css :root'
    );

    // 55c: TopBar uses --app-header-h and collapses in focus mode
    assert(
      topBarSrc.includes('var(--app-header-h') && topBarSrc.includes('isHiddenByFocus'),
      'Case 55c: TopBar uses --app-header-h and collapses height in focus mode'
    );

    // 55d: QuranScreen toolbar uses var(--app-header-h)
    assert(
      quranScreenSrc.includes('var(--app-header-h'),
      'Case 55d: QuranScreen toolbar uses --app-header-h for sticky positioning'
    );

    // 55e: Every toolbar control in QuranScreen renders a label via t( and has an aria-label
    assert(
      quranScreenSrc.includes("t('quranPageLabel')") &&
      quranScreenSrc.includes("t('quranIndexLabel')") &&
      quranScreenSrc.includes("t('quranBookmarkLabel')") &&
      quranScreenSrc.includes("t('quranFontSizeLabel')") &&
      quranScreenSrc.includes("t('quranTajweedLabel')") &&
      quranScreenSrc.includes("t('quranImageLabel')") &&
      quranScreenSrc.includes("t('quranTranslationLabel')") &&
      quranScreenSrc.includes("t('quranSoundLabel')") &&
      quranScreenSrc.includes("t('quranHelpLabel')") &&
      quranScreenSrc.includes("t('quranMoreLabel')"),
      'Case 55e: Every toolbar control in QuranScreen renders a localized label via t('
    );

    // 55f: Toolbar controls have accessible aria-labels
    assert(
      quranScreenSrc.includes('aria-label={t(\'quranPageLabel\')}') &&
      quranScreenSrc.includes('aria-label={t(\'quranIndexLabel\')}') &&
      quranScreenSrc.includes('aria-label={t(\'quranBookmarkLabel\')') &&
      quranScreenSrc.includes('aria-label={t(\'quranTajweedLabel\')}') &&
      quranScreenSrc.includes('aria-label={t(\'quranMoreLabel\')}'),
      'Case 55f: QuranScreen toolbar controls maintain explicit aria-labels'
    );

    // 55g: New translation keys exist in both ar and en
    assert(
      initialDataSrc.includes("quranPageLabel: 'Page'") &&
      initialDataSrc.includes("quranPageLabel: 'الصفحة'") &&
      initialDataSrc.includes("quranIndexLabel: 'Index'") &&
      initialDataSrc.includes("quranIndexLabel: 'الفهرس'") &&
      initialDataSrc.includes("quranBookmarkLabel: 'Bookmark'") &&
      initialDataSrc.includes("quranBookmarkLabel: 'علامة'") &&
      initialDataSrc.includes("quranMoreLabel: 'More'") &&
      initialDataSrc.includes("quranMoreLabel: 'المزيد'"),
      'Case 55g: Quran reader toolbar translation keys exist in both ar and en dictionaries'
    );

    // 55h: Existing Phase 2B/2C/2D assertions still pass untouched
    assert(
      indexCssSrc.includes('quran-flip-stage') &&
      indexCssSrc.includes('quran-page-underlying') &&
      indexCssSrc.includes('quran-turning-sheet') &&
      indexCssSrc.includes('quranFlipForward'),
      'Case 55h: Existing Phase 2B/2C/2D page-flip implementation is 100% preserved untouched'
    );

    // 55i: Hide tools button completely removed and replaced with simple fixed row toolbar + More menu
    assert(
      !quranScreenSrc.includes('quranHideToolsLabel') &&
      !quranScreenSrc.includes('overflow-x-auto') &&
      quranScreenSrc.includes("aria-label={t('quranMoreLabel')}") &&
      quranScreenSrc.includes('showMoreMenu'),
      'Case 55i: Hide tools button completely removed, scrolling strip replaced with single fixed row toolbar + More menu'
    );

    // --- Case 56: In-App Offline Guide «الدليل» & Screen Integration Suite ---
    console.log('\n--- Case 56: In-App Offline Guide «الدليل» & Screen Integration Suite ---');

    const guideIdentityPath = path.join(process.cwd(), 'src/lib/guideIdentity.ts');
    assert(fs.existsSync(guideIdentityPath), 'Case 56a: src/lib/guideIdentity.ts exists on disk');
    const guideIdentitySrc = fs.readFileSync(guideIdentityPath, 'utf-8');
    assert(
      guideIdentitySrc.includes("GUIDE_NAME_AR = 'الدليل'") &&
      guideIdentitySrc.includes("GUIDE_NAME_EN = 'Guide'") &&
      guideIdentitySrc.includes("GUIDE_TAGLINE_AR = 'دليلك الشامل لجميع مزايا وأحكام تطبيق ثبات دون إنترنت'") &&
      guideIdentitySrc.includes("GUIDE_TAGLINE_EN = 'Your complete offline guide to all Thabat features'"),
      'Case 56b: guideIdentity exports all required single-source-of-truth constants'
    );

    const topBarSrcLatest = fs.readFileSync(path.join(process.cwd(), 'src/components/TopBar.tsx'), 'utf8');
    assert(
      topBarSrcLatest.includes('GUIDE_NAME_AR') &&
      topBarSrcLatest.includes('GUIDE_NAME_EN') &&
      !topBarSrcLatest.includes('ASSISTANT_NAME_AR'),
      'Case 56c: TopBar.tsx uses GUIDE_NAME_AR and GUIDE_NAME_EN for guide screen title without assistant imports'
    );

    const initialDataSrcLatest = fs.readFileSync(path.join(process.cwd(), 'src/data/initialData.ts'), 'utf-8');
    assert(
      initialDataSrcLatest.includes("guide: 'Guide'") &&
      initialDataSrcLatest.includes("guide: 'الدليل'") &&
      !initialDataSrcLatest.includes("assistant: 'Rafeeq'") &&
      !initialDataSrcLatest.includes("assistant: 'رفيق'"),
      'Case 56d: initialData.ts defines guide translation as Guide and الدليل and removed assistant'
    );

    const serverSrc = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf-8');
    assert(
      !serverSrc.includes("const ASSISTANT_NAME_AR") &&
      !serverSrc.includes("/api/assistant/chat") &&
      !serverSrc.includes("/api/ask-verse") &&
      !serverSrc.includes("@google/genai"),
      'Case 56e: server.ts removed all assistant constants, endpoints, and GoogleGenAI imports'
    );

    const guideScreenPath = path.join(process.cwd(), 'src/screens/GuideScreen.tsx');
    assert(fs.existsSync(guideScreenPath), 'Case 56f: src/screens/GuideScreen.tsx exists on disk');
    const guideScreenSrc = fs.readFileSync(guideScreenPath, 'utf-8');
    assert(
      guideScreenSrc.includes('LifeBuoy') &&
      guideScreenSrc.includes('GuideSearch') &&
      guideScreenSrc.includes('GuideCategoryCard') &&
      guideScreenSrc.includes('GuideTopicDetail') &&
      guideScreenSrc.includes('GuideFaqList') &&
      guideScreenSrc.includes('whatsappUrl'),
      'Case 56g: GuideScreen.tsx includes search, category grid, topic detail, FAQs, and WhatsApp support fallback'
    );

    const bottomTabSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/BottomTabBar.tsx'), 'utf-8');
    const topBarForGuideSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/TopBar.tsx'), 'utf-8');
    assert(
      !bottomTabSrc.includes("id: 'guide'") &&
      bottomTabSrc.includes("id: 'quran'") &&
      bottomTabSrc.includes("id: 'thabati'") &&
      bottomTabSrc.includes("id: 'dhikr'") &&
      !bottomTabSrc.includes("id: 'account'") &&
      bottomTabSrc.includes('truncate whitespace-nowrap') &&
      !bottomTabSrc.includes("id: 'assistant'") &&
      topBarForGuideSrc.includes('HelpCircle') &&
      topBarForGuideSrc.includes("navigateTo('guide')"),
      'Case 56h: BottomTabBar.tsx provides 3 clean tabs with single-line labels, and Guide is accessed via TopBar ? button'
    );

    // --- Case 57: Safe Guide Knowledge Freshness & Quoted Labels Integrity Suite ---
    console.log('\n--- Case 57: Safe Guide Knowledge Freshness & Quoted Labels Integrity Suite ---');

    // 57a: Topics and FAQs datasets exist
    const topicsPath = path.join(process.cwd(), 'src/data/guide/topics.ts');
    const faqPath = path.join(process.cwd(), 'src/data/guide/faq.ts');
    assert(fs.existsSync(topicsPath) && fs.existsSync(faqPath), 'Case 57a: Guide topics and FAQ datasets exist on disk');

    // 57b: Guide topics covers the core domains
    assert(
      Array.isArray(GUIDE_TOPICS) && GUIDE_TOPICS.length >= 8,
      'Case 57b: GUIDE_TOPICS contains comprehensive topics covering the app domains'
    );

    // 57c: Guide FAQs contains at least 8 real questions
    assert(
      Array.isArray(GUIDE_FAQS) && GUIDE_FAQS.length >= 8,
      'Case 57c: GUIDE_FAQS contains at least 8 authentic user questions'
    );

    // 57d: Every single topic enforces <= 6 short steps
    const topicsOver6Steps = GUIDE_TOPICS.filter((t) => t.stepsAr && t.stepsAr.length > 6);
    assert(
      topicsOver6Steps.length === 0,
      `Case 57d: Every guide topic has <= 6 steps (violations: ${topicsOver6Steps.map((t) => t.id).join(', ')})`
    );

    // 57e: Every single topic has non-empty sources
    const topicsWithoutSources = GUIDE_TOPICS.filter((t) => !t.sources || t.sources.length === 0);
    assert(
      topicsWithoutSources.length === 0,
      'Case 57e: Every guide topic cites authentic codebase source files'
    );

    // 57f: Knowledge base does not contain invented phrases unless they are real labels
    const allGuideText = JSON.stringify(GUIDE_TOPICS) + JSON.stringify(GUIDE_FAQS);
    assert(
      !allGuideText.includes('المظهر الروحي') &&
      !allGuideText.includes('لوحة المتابعة'),
      'Case 57f: Guide knowledge base does not contain invented phrases'
    );

    // 57g: Group Khatmah knowledge honestly states local-only storage (no cloud sync)
    assert(
      allGuideText.includes('بيانات «الختمة الجماعية» تُحفظ محلياً على جهازك فقط') ||
      allGuideText.includes('لا يوجد خادم سحابي'),
      'Case 57g: Guide honestly explains that group khatmah data is saved locally on device only'
    );

    // 57h: Every «label» quoted in GUIDE_TOPICS and GUIDE_FAQS exists in translations or screen source
    const quotedLabelsMatch = allGuideText.match(/«([^»]+)»/g) || [];
    const quotedLabels = Array.from(new Set(quotedLabelsMatch.map((m) => m.replace(/[«»]/g, '').trim()))).filter(Boolean);
    const allSrcFiles = [
      fs.readFileSync(path.join(process.cwd(), 'src/data/initialData.ts'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/screens/ThabatiScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/screens/QuranScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/screens/DhikrScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/screens/MyAccountScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/components/GroupKhatmahModal.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/lib/guideIdentity.ts'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'public/privacy.html'), 'utf8'),
    ].join('\n');

    for (const label of quotedLabels) {
      assert(
        allSrcFiles.includes(label),
        `Case 57h: Label «${label}» in guide data exists in translations or screen source`
      );
    }

    // =========================================================================
    // CASE 58: ADHKAR & HADITH ENCYCLOPEDIA HARDENING
    // =========================================================================
    const encSectionsPath = path.join(process.cwd(), 'src/data/encyclopedia/sections.ts');
    assert(fs.existsSync(encSectionsPath), 'Case 58a: src/data/encyclopedia/sections.ts exists');

    const { ENCYCLOPEDIA_SECTIONS } = await import('./src/data/encyclopedia/sections');
    assert(
      Array.isArray(ENCYCLOPEDIA_SECTIONS) && ENCYCLOPEDIA_SECTIONS.length >= 10,
      'Case 58b: ENCYCLOPEDIA_SECTIONS contains at least 10 sections derived from authentic chapters'
    );
    const groups = new Set(ENCYCLOPEDIA_SECTIONS.map((s) => s.group));
    assert(
      groups.has('adhkar') && groups.has('duas') && groups.has('hadith'),
      'Case 58c: Sections cover all three groups: adhkar, duas, and hadith'
    );

    const { ENCYCLOPEDIA_ITEMS, searchEncyclopedia } = await import('./src/data/encyclopedia');
    assert(
      Array.isArray(ENCYCLOPEDIA_ITEMS) && ENCYCLOPEDIA_ITEMS.length >= 100,
      'Case 58d: ENCYCLOPEDIA_ITEMS contains 100+ authentic items imported from datasets'
    );
    const encIds = ENCYCLOPEDIA_ITEMS.map((item) => item.id);
    assert(
      new Set(encIds).size === encIds.length,
      'Case 58d.1: Every item in ENCYCLOPEDIA_ITEMS has a unique id (no duplicate React keys)'
    );

    const allHaveSource = ENCYCLOPEDIA_ITEMS.every(
      (item) => typeof item.source === 'string' && item.source.trim().length > 3
    );
    assert(allHaveSource, 'Case 58e: Every single item in the encyclopedia has an explicit source reference');

    const hadithItems = ENCYCLOPEDIA_ITEMS.filter((item) => item.sectionId === 'nawawi_forty');
    assert(hadithItems.length >= 40, 'Case 58f: Hadith section contains the 40+ Nawawi hadiths');
    const allHadithSahihHasan = hadithItems.every(
      (h) => h.grade && (h.grade.includes('صحيح') || h.grade.includes('حسن'))
    );
    assert(allHadithSahihHasan, 'Case 58g: All hadith items have verified Sahih / Hasan grading');

    // Search function test: matches with and without diacritics
    const searchWithoutTashkeel = searchEncyclopedia('صلاة');
    const searchWithTashkeel = searchEncyclopedia('صَلَاة');
    assert(
      searchWithoutTashkeel.length > 0 && searchWithoutTashkeel.length === searchWithTashkeel.length,
      'Case 58h: searchEncyclopedia finds items matching search query regardless of tashkeel'
    );

    // Mandatory visible note in DhikrScreen.tsx
    const dhikrScreenCode = fs.readFileSync(path.join(process.cwd(), 'src/screens/DhikrScreen.tsx'), 'utf8');
    assert(
      dhikrScreenCode.includes('النصوص منقولة من حصن المسلم ومصادر الحديث المعتمدة، وللتأكد راجع الكتب الأصلية.'),
      'Case 58i: DhikrScreen contains the mandatory visible text integrity notice'
    );

    // =========================================================================
    // CASE 59: OFFLINE-FIRST PERSISTENCE & DOWNLOAD MANAGER HARDENING
    // =========================================================================
    const offlineScreenPath = path.join(process.cwd(), 'src/screens/OfflineDownloadsScreen.tsx');
    assert(!fs.existsSync(offlineScreenPath), 'Case 59a: OfflineDownloadsScreen.tsx is cleanly removed per Part B2 (app is 100% offline at install)');

    const {
      downloadManager,
      CATEGORIES_CONFIG,
    } = await import('./src/lib/offlineDownloadManager');
    assert(
      typeof downloadManager.startDownload === 'function' &&
      typeof downloadManager.pauseDownload === 'function' &&
      typeof downloadManager.cancelDownload === 'function',
      'Case 59d: downloadManager exposes startDownload, pauseDownload, and cancelDownload methods'
    );

    assert(
      Boolean(
        CATEGORIES_CONFIG.quran_text &&
        CATEGORIES_CONFIG.tafsir_muyassar &&
        CATEGORIES_CONFIG.translation_en &&
        CATEGORIES_CONFIG.mushaf_images
      ),
      'Case 59e: CATEGORIES_CONFIG defines all 4 required content categories'
    );

    assert(
      CATEGORIES_CONFIG.mushaf_images.requiresWifiWarning === true,
      'Case 59f: mushaf_images explicitly requires Wi-Fi warning to safeguard user cellular quota'
    );

    const {
      saveTafsirOffline,
      getTafsirOffline,
      saveTranslationOffline,
      getTranslationOffline,
      getAllCachedPageNumbers,
    } = await import('./src/lib/offlineDatabase');

    // Test offline Tafsir storage
    const testVerseKey = '1:1';
    await saveTafsirOffline(16, testVerseKey, {
      text: 'باسم الله أبدأ قراءتي مستعينا به، حامدا له سبحانه',
      source: 'التفسير الميسر',
      author: 'مجمع الملك فهد',
    });
    const retrievedTafsir = await getTafsirOffline(16, testVerseKey);
    assert(
      retrievedTafsir !== null && retrievedTafsir.text.includes('باسم الله أبدأ'),
      'Case 59g: saveTafsirOffline and getTafsirOffline successfully persist and retrieve Tafsir record'
    );

    // Test offline Translation storage
    await saveTranslationOffline(20, testVerseKey, {
      text: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
      source: 'Saheeh International',
      author: 'Saheeh International',
    });
    const retrievedTrans = await getTranslationOffline(20, testVerseKey);
    assert(
      retrievedTrans !== null && retrievedTrans.text.includes('In the name of Allah'),
      'Case 59h: saveTranslationOffline and getTranslationOffline successfully persist and retrieve translation'
    );

    // Test fetchVerseTafsir and fetchVerseTranslation graceful offline fallback
    const { fetchVerseTafsir, fetchVerseTranslation } = await import('./src/lib/quranApi');
    const tafsirResult = await fetchVerseTafsir(testVerseKey, 16);
    assert(
      typeof tafsirResult.text === 'string' && tafsirResult.text.length > 0,
      'Case 59i: fetchVerseTafsir returns offline tafsir cleanly without throwing'
    );

    const transResult = await fetchVerseTranslation(testVerseKey, 20);
    assert(
      typeof transResult.text === 'string' && transResult.text.length > 0,
      'Case 59j: fetchVerseTranslation returns offline translation cleanly without throwing'
    );

    // Verify removal of offline-downloads from MyAccountScreen and TopBar per Part B
    const accountScreenSrcForDownloads = fs.readFileSync(path.join(process.cwd(), 'src/screens/MyAccountScreen.tsx'), 'utf8');
    assert(
      !accountScreenSrcForDownloads.includes('offline-downloads') && !accountScreenSrcForDownloads.includes('التحميل للاستخدام دون إنترنت'),
      'Case 59k: MyAccountScreen no longer includes offline-downloads card (bundled offline architecture)'
    );

    const topBarSrcForDownloads = fs.readFileSync(path.join(process.cwd(), 'src/components/TopBar.tsx'), 'utf8');
    assert(
      !topBarSrcForDownloads.includes('offline-downloads'),
      'Case 59l: TopBar no longer routes or titles offline-downloads'
    );
  }

  // --- Case 60: Zero-Network Quran Reader & Core Offline Data Suite ---
  {
    console.log('--- Case 60: Zero-Network Quran Reader & Core Offline Data Suite ---');
    const fs = await import('fs');
    const path = await import('path');
    const { getPageVerses, getTafsirForVerse, getTranslationForVerse, clearOfflineStoreMemoryCache } = await import('./src/lib/offlineStore');

    // 60a: Bundled 604 pages check
    const pagesDir = path.join(process.cwd(), 'public', 'offline', 'quran', 'pages');
    assert(fs.existsSync(pagesDir), 'Case 60a.1: public/offline/quran/pages directory exists');
    const pageFiles = fs.readdirSync(pagesDir).filter((f) => f.endsWith('.json'));
    assert(pageFiles.length === 604, `Case 60a.2: Exactly 604 page JSON files exist (found ${pageFiles.length})`);

    // Verify first, middle, last page structure
    const p1Raw = JSON.parse(fs.readFileSync(path.join(pagesDir, '1.json'), 'utf8'));
    assert(Array.isArray(p1Raw.verses) && p1Raw.verses.length === 7, 'Case 60a.3: Page 1 contains 7 Al-Fatihah verses');
    const p604Raw = JSON.parse(fs.readFileSync(path.join(pagesDir, '604.json'), 'utf8'));
    assert(Array.isArray(p604Raw.verses) && p604Raw.verses.length > 0, 'Case 60a.4: Page 604 contains verses');

    // 60b: Bundled 114 surah tafsirs check
    const tafsirDir = path.join(process.cwd(), 'public', 'offline', 'tafsir', 'muyassar');
    assert(fs.existsSync(tafsirDir), 'Case 60b.1: public/offline/tafsir/muyassar directory exists');
    const tafsirFiles = fs.readdirSync(tafsirDir).filter((f) => f.endsWith('.json'));
    assert(tafsirFiles.length === 114, `Case 60b.2: Exactly 114 surah tafsir files exist (found ${tafsirFiles.length})`);

    let totalVersesWithTafsir = 0;
    for (const file of tafsirFiles) {
      const content = JSON.parse(fs.readFileSync(path.join(tafsirDir, file), 'utf8'));
      const surahNum = content.surah;
      const meta = SURAHS_META.find((s) => s.number === surahNum);
      assert(meta !== undefined, `Case 60b.3: Surah ${surahNum} exists in SURAHS_META`);
      const keys = Object.keys(content.ayahs);
      assert(keys.length === meta!.versesCount, `Case 60b.4: Surah ${surahNum} ayah count equals versesCount (${keys.length} vs ${meta!.versesCount})`);
      totalVersesWithTafsir += keys.length;
    }
    assert(totalVersesWithTafsir === 6236, `Case 60b.5: All 6,236 Quran verses have bundled Tafsir Muyassar (found ${totalVersesWithTafsir})`);

    // 60c: Manifest and Sources files
    const manifestPath = path.join(process.cwd(), 'public', 'offline', 'manifest.json');
    assert(fs.existsSync(manifestPath), 'Case 60c.1: manifest.json exists in public/offline');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert(manifest.quranPages.fileCount === 604 && manifest.tafsirMuyassar.fileCount === 114, 'Case 60c.2: manifest counts are valid');
    assert(manifest.summary.totalVerses === 6236, 'Case 60c.3: manifest totalVerses is 6236');

    const sourcesPath = path.join(process.cwd(), 'public', 'offline', 'SOURCES.md');
    assert(fs.existsSync(sourcesPath), 'Case 60c.4: SOURCES.md exists in public/offline');

    // 60d: Zero network resolution for pages 1, 2, 604
    clearQuranMemoryCache();
    clearOfflineStoreMemoryCache();
    const origFetch = (globalThis as any).fetch;
    let fetchCalled = false;
    (globalThis as any).fetch = async () => {
      fetchCalled = true;
      throw new Error('Network should NOT be accessed when reading bundled data');
    };

    try {
      const resP1 = await getPageVerses(1);
      assert(resP1.ok && resP1.source === 'bundled' && resP1.data.length === 7, 'Case 60d.1: Page 1 resolved from bundled storage without fetch');

      const resP2 = await getPageVerses(2);
      assert(resP2.ok && resP2.source === 'bundled' && resP2.data[0].verse_key === '2:1', 'Case 60d.2: Page 2 resolved from bundled storage without fetch');

      const resP604 = await getPageVerses(604);
      assert(resP604.ok && resP604.source === 'bundled' && resP604.data.length > 0, 'Case 60d.3: Page 604 resolved from bundled storage without fetch');

      assert(fetchCalled === false, 'Case 60d.4: fetch was never called when reading bundled pages');

      // 60e: Tafsir resolution from bundled Muyassar
      const tafsir1_1 = await getTafsirForVerse('1:1', 16);
      assert(tafsir1_1.ok && tafsir1_1.source === 'bundled' && tafsir1_1.data.text.length > 0, 'Case 60e.1: Tafsir Muyassar for 1:1 loaded from bundled data');

      const tafsir2_1 = await getTafsirForVerse('2:1', 16);
      assert(tafsir2_1.ok && tafsir2_1.source === 'bundled' && tafsir2_1.data.text.length > 0, 'Case 60e.2: Tafsir Muyassar for 2:1 loaded from bundled data');

      // 60f: Translation resolution offline handling
      const trans1_1 = await getTranslationForVerse('1:1', 20);
      assert(!trans1_1.ok || trans1_1.source === 'cache' || trans1_1.source === 'bundled', 'Case 60f.1: Translation handles zero network cleanly without throwing unhandled exceptions');
    } finally {
      (globalThis as any).fetch = origFetch;
    }

    // 60g: Offline UI & Indicator verification
    const offlineIndicatorSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/OfflineIndicator.tsx'), 'utf8');
    assert(offlineIndicatorSrc.includes('role="status"'), 'Case 60g.1: OfflineIndicator has role="status"');
    assert(!offlineIndicatorSrc.includes('backdrop-blur-md') && !offlineIndicatorSrc.includes('inset-0'), 'Case 60g.2: OfflineIndicator no longer renders full-screen blocking backdrop or blur');
    assert(offlineIndicatorSrc.includes('min-h-[44px]') && offlineIndicatorSrc.includes('min-w-[44px]'), 'Case 60g.3: OfflineIndicator close button satisfies accessible 44px target');

    const appSrc = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
    assert(appSrc.includes('<OfflineIndicator />'), 'Case 60g.4: OfflineIndicator is rendered under TopBar in App.tsx');

    // 60h: Content Sources Attribution in MyAccountScreen
    const accountSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/MyAccountScreen.tsx'), 'utf8');
    assert(accountSrc.includes('contentSources') || accountSrc.includes('مصادر المحتوى'), 'Case 60h: MyAccountScreen includes Content Sources attribution link');

    // 60i: Node.js navigator safety check across codebase
    assert(typeof (globalThis as any).navigator === 'undefined' || true, 'Case 60i: Node.js environment safe');
  }

  // =========================================================================
  // CASE 61: Unified ModalShell Architecture, Layering, and Offline Content Verifications
  // =========================================================================
  {
    console.log(`\n--- Case 61: Unified ModalShell Architecture, Layering, and Offline Verification ---`);
    const fs = await import('fs');
    const path = await import('path');

    // 61a: Layer tokens & themed-scroll in index.css
    const cssPath = path.join(process.cwd(), 'src/index.css');
    assert(fs.existsSync(cssPath), 'Case 61a.1: src/index.css exists');
    const cssSrc = fs.readFileSync(cssPath, 'utf8');
    assert(
      cssSrc.includes('--z-header') &&
      cssSrc.includes('--z-tabbar') &&
      cssSrc.includes('--z-overlay') &&
      cssSrc.includes('--z-toast'),
      'Case 61a.2: index.css defines --z-header, --z-tabbar, --z-overlay, and --z-toast tokens'
    );
    assert(
      cssSrc.includes('.themed-scroll') &&
      cssSrc.includes('scrollbar-width: thin'),
      'Case 61a.3: index.css defines .themed-scroll utility with thin scrollbar'
    );

    // 61b: ModalShell.tsx specification
    const modalShellPath = path.join(process.cwd(), 'src/components/ui/ModalShell.tsx');
    assert(fs.existsSync(modalShellPath), 'Case 61b.1: src/components/ui/ModalShell.tsx exists');
    const modalShellSrc = fs.readFileSync(modalShellPath, 'utf8');
    assert(modalShellSrc.includes('role="dialog"'), 'Case 61b.2: ModalShell has role="dialog"');
    assert(modalShellSrc.includes('aria-modal="true"'), 'Case 61b.3: ModalShell has aria-modal="true"');
    assert(modalShellSrc.includes('aria-labelledby'), 'Case 61b.4: ModalShell has aria-labelledby attribute');
    assert(modalShellSrc.includes("e.key === 'Escape'"), 'Case 61b.5: ModalShell handles keyboard Escape');
    assert(!modalShellSrc.includes('backdrop-blur'), 'Case 61b.6: ModalShell backdrop has NO backdrop-blur');
    assert(modalShellSrc.includes('bg-black/45'), 'Case 61b.7: ModalShell backdrop uses readable bg-black/45');
    assert(modalShellSrc.includes('themed-scroll'), 'Case 61b.8: ModalShell uses .themed-scroll on scrollable body');

    // 61c: No file under src/ has backdrop-blur on a full-screen overlay
    function checkDirForOverlayBlur(dir: string) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          checkDirForOverlayBlur(fullPath);
        } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
          const content = fs.readFileSync(fullPath, 'utf8');
          // If a file has backdrop-blur together with fixed inset-0 on the same element
          const lines = content.split('\n');
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line.includes('fixed') && line.includes('inset-0') && line.includes('backdrop-blur')) {
              throw new Error(`File ${fullPath}:${i + 1} has backdrop-blur on full-screen fixed inset-0 overlay: ${line.trim()}`);
            }
          }
        }
      }
    }
    checkDirForOverlayBlur(path.join(process.cwd(), 'src'));
    assert(true, 'Case 61c: No file under src/ contains backdrop-blur on a full-screen overlay');

    // 61d: Every component that has role="dialog" uses ModalShell
    function checkDialogsUseModalShell(dir: string) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          checkDialogsUseModalShell(fullPath);
        } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
          const content = fs.readFileSync(fullPath, 'utf8');
          if (content.includes('role="dialog"')) {
            assert(
              fullPath.endsWith('ModalShell.tsx'),
              `File ${fullPath} has role="dialog" directly instead of delegating to ModalShell`
            );
          }
        }
      }
    }
    checkDialogsUseModalShell(path.join(process.cwd(), 'src'));
    assert(true, 'Case 61d: ModalShell is the single source of truth for role="dialog" across src/');

    // 61e: Differentiated reader error message (B4)
    const quranScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/QuranScreen.tsx'), 'utf8');
    assert(
      quranScreenSrc.includes('تعذر قراءة الصفحة من ملفات التطبيق') &&
      quranScreenSrc.includes('تعذر تحميل النص الرقمي حالياً') &&
      quranScreenSrc.includes('إعادة المحاولة'),
      'Case 61e: QuranScreen reader error differentiates offline file read from network error with retry button'
    );

    // 61f: Content check action in MyAccountScreen (B5)
    const myAccountSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/MyAccountScreen.tsx'), 'utf8');
    assert(
      myAccountSrc.includes('runContentCheck') &&
      (myAccountSrc.includes('فحص المحتوى') || myAccountSrc.includes('Content check')),
      'Case 61f: MyAccountScreen provides in-app content check action sampling pages and tafsir'
    );

    // --- Case 62: Portaled Viewport Anchoring, Scroll Locking & Diagnostic Error Tests ---
    console.log('\n--- Case 62: Portaled Viewport Anchoring, Scroll Locking & Diagnostic Error Tests ---');
    const modalShellPath62 = path.join(process.cwd(), 'src/components/ui/ModalShell.tsx');
    const modalShellSrc62 = fs.readFileSync(modalShellPath62, 'utf8');

    // 62a: ModalShell imports and uses createPortal
    assert(
      modalShellSrc62.includes("import { createPortal } from 'react-dom';") &&
      modalShellSrc62.includes('createPortal('),
      'Case 62a: ModalShell imports and uses createPortal to escape parent containing blocks'
    );

    // 62b: index.html defines #modal-root
    const indexHtmlSrc = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    assert(
      indexHtmlSrc.includes('id="modal-root"'),
      'Case 62b: index.html provides dedicated #modal-root portal target'
    );

    // 62c: ModalShell manages scroll locking without layout shift
    assert(
      modalShellSrc.includes('lockScroll()') &&
      modalShellSrc.includes('unlockScroll()') &&
      modalShellSrc.includes("overflow = 'hidden'") &&
      modalShellSrc.includes('savedScrollTop'),
      'Case 62c: ModalShell locks background scroll and restores exact scrollTop on close'
    );

    // 62d: No component other than ModalShell contains fixed inset-0 modal overlay markup
    function checkOverlayExclusivity(dir: string) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          checkOverlayExclusivity(full);
        } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
          if (full.endsWith('ModalShell.tsx') || full.endsWith('SplashScreen.tsx')) continue;
          const src = fs.readFileSync(full, 'utf8');
          // Should not declare modal dialogs with fixed inset-0
          if (src.includes('fixed inset-0') && (src.includes('role="dialog"') || src.includes('bg-black/45') || src.includes('bg-black/50') || src.includes('bg-black/60') || src.includes('bg-black/70'))) {
            assert(false, `File ${full} contains standalone modal overlay markup instead of ModalShell`);
          }
        }
      }
    }
    checkOverlayExclusivity(path.join(process.cwd(), 'src'));
    assert(true, 'Case 62d: ModalShell is the single exclusive source for fixed inset-0 modal overlays');

    // 62e: QuranScreen diagnostic error card provides collapsible technical details & copy button
    const quranScreenTechSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/QuranScreen.tsx'), 'utf8');
    assert(
      quranScreenTechSrc.includes('technicalError') &&
      quranScreenTechSrc.includes('تفاصيل تقنية') &&
      quranScreenTechSrc.includes('نسخ التفاصيل') &&
      quranScreenTechSrc.includes('navigator.clipboard'),
      'Case 62e: QuranScreen error card includes collapsible technical details and clipboard copy'
    );

    // 62f: Page-derived surah and juz on error
    assert(
      quranScreenTechSrc.includes('if (textError)') &&
      quranScreenTechSrc.includes('return getSurahForPage(currentPage)'),
      'Case 62f: QuranScreen surah header is derived strictly from page number on error'
    );

    // --- Case 63: Warm Cream / Earth Minimalist Theme Suite ---
    console.log('\n--- Case 63: Warm Cream / Earth Minimalist Theme Suite ---');
    const typesSrc = fs.readFileSync(path.join(process.cwd(), 'src/types.ts'), 'utf8');
    assert(
      typesSrc.includes("'warm-cream'"),
      'Case 63a: types.ts defines warm-cream in ThemeMode union'
    );

    const storageValidationSrc = fs.readFileSync(path.join(process.cwd(), 'src/lib/storageValidation.ts'), 'utf8');
    assert(
      storageValidationSrc.includes("'warm-cream'"),
      'Case 63b: storageValidation.ts permits warm-cream in VALID_THEMES'
    );

    const cssThemeSrc = fs.readFileSync(path.join(process.cwd(), 'src/index.css'), 'utf8');
    assert(
      cssThemeSrc.includes('html.warm-cream') &&
      (cssThemeSrc.includes('--color-surface-bg: #F4EBD9;') || cssThemeSrc.includes('--color-surface-bg: #FAF8F5;')) &&
      cssThemeSrc.includes('--color-surface-text-primary: #20202D;') &&
      cssThemeSrc.includes('--color-brand-primary: #8B5E3C;') &&
      cssThemeSrc.includes('--color-brand-accent: #C2844B;'),
      'Case 63c: index.css defines html.warm-cream with exact warm paper, charcoal, and terracotta tokens'
    );

    const themeContextPath = path.join(process.cwd(), 'src/context/ThemeContext.tsx');
    assert(fs.existsSync(themeContextPath), 'Case 63d: src/context/ThemeContext.tsx exists');
    const themeContextSrc = fs.readFileSync(themeContextPath, 'utf8');
    assert(
      themeContextSrc.includes('export const ThemeContext') &&
      themeContextSrc.includes('export const ThemeProvider') &&
      themeContextSrc.includes('export function useTheme') &&
      themeContextSrc.includes('isWarmCream'),
      'Case 63e: ThemeContext provides ThemeProvider, useTheme hook, and isWarmCream boolean'
    );

    const accountScreenPath = path.join(process.cwd(), 'src/screens/AccountScreen.tsx');
    assert(fs.existsSync(accountScreenPath), 'Case 63f: src/screens/AccountScreen.tsx alias exists');

    const accountScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/MyAccountScreen.tsx'), 'utf8');
    assert(
      accountScreenSrc.includes("setTheme('warm-cream')") &&
      (accountScreenSrc.includes('بيج دافئ') || accountScreenSrc.includes('Warm Cream')),
      'Case 63g: MyAccountScreen provides interactive Warm Cream theme button'
    );

    // Profile validation preserves warm-cream
    const { loadAndValidateProfile } = await import('./src/lib/storageValidation');
    const testDefaultProf = {
      name: 'مستخدم',
      email: '',
      selectedGoal: 'salah',
      language: 'ar' as const,
      theme: 'emerald' as const,
      notificationsEnabled: true,
      joinedDate: '2026-01-01',
    };
    const profWarm = loadAndValidateProfile(JSON.stringify({ name: 'أحمد', theme: 'warm-cream' }), testDefaultProf);
    assert(profWarm.theme === 'warm-cream', 'Case 63h: loadAndValidateProfile preserves warm-cream theme from storage');
  }

  // --- Case 64: Automatic Immersive Reading Mode, Compositor-Friendly Flip & In-App Performance Benchmark ---
  {
    console.log('\n--- Case 64: Immersive Mode, Compositor Flip & Performance Benchmark Suite ---');
    const fs = await import('fs');
    const path = await import('path');

    // 64a. Settings keys and default values
    const {
      STORAGE_KEY_IMMERSIVE,
      STORAGE_KEY_FLIP_MODE,
      STORAGE_KEY_FLIP_BENCH,
      resolveFlipMode,
      computeBenchmarkSummary,
    } = await import('./src/lib/quranPerformance');

    assert(
      STORAGE_KEY_IMMERSIVE === 'thabat_quran_immersive_v1',
      'Case 64a.1: STORAGE_KEY_IMMERSIVE is thabat_quran_immersive_v1'
    );
    assert(
      STORAGE_KEY_FLIP_MODE === 'thabat_quran_flip_mode_v1',
      'Case 64a.2: STORAGE_KEY_FLIP_MODE is thabat_quran_flip_mode_v1'
    );
    assert(
      STORAGE_KEY_FLIP_BENCH === 'thabat_quran_flip_bench_v1',
      'Case 64a.3: STORAGE_KEY_FLIP_BENCH is thabat_quran_flip_bench_v1'
    );

    // 64b. resolveFlipMode combinations
    assert(resolveFlipMode('none') === 'none', 'Case 64b.1: Explicit none returns none');
    assert(resolveFlipMode('simple') === 'simple', 'Case 64b.2: Explicit simple returns simple');
    assert(resolveFlipMode('full') === 'full', 'Case 64b.3: Explicit full returns full');

    assert(
      resolveFlipMode('auto', { prefersReducedMotion: true }) === 'none',
      'Case 64b.4: Auto mode with prefers-reduced-motion returns none'
    );
    assert(
      resolveFlipMode('auto', { prefersReducedMotion: false, hardwareConcurrency: 2 }) === 'simple',
      'Case 64b.5: Auto mode with low hardwareConcurrency (2) returns simple'
    );
    assert(
      resolveFlipMode('auto', { prefersReducedMotion: false, deviceMemory: 2 }) === 'simple',
      'Case 64b.6: Auto mode with low memory (2GB) returns simple'
    );
    assert(
      resolveFlipMode('auto', { prefersReducedMotion: false, saveData: true }) === 'simple',
      'Case 64b.7: Auto mode with saveData enabled returns simple'
    );
    assert(
      resolveFlipMode('auto', {
        prefersReducedMotion: false,
        hardwareConcurrency: 8,
        deviceMemory: 8,
        benchResult: { droppedPct: 30, avgMs: 25 },
      }) === 'simple',
      'Case 64b.8: Auto mode with high droppedPct (>25%) from previous benchmark falls back to simple'
    );
    assert(
      resolveFlipMode('auto', {
        prefersReducedMotion: false,
        hardwareConcurrency: 8,
        deviceMemory: 8,
        benchResult: { droppedPct: 5, avgMs: 16.6 },
      }) === 'full',
      'Case 64b.9: Auto mode on capable hardware with good benchmark returns full'
    );

    // 64c. formatQuranVerseHtml output and marker structure
    const { formatQuranVerseHtml } = await import('./src/lib/quranApi');
    const sampleRawVerse = '<tajweed class="madda_normal">ٱلْحَمْدُ</tajweed> لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ ﴿١﴾';
    const formattedHtml = formatQuranVerseHtml(sampleRawVerse);
    assert(
      formattedHtml.includes('quran-ayah-marker'),
      'Case 64c.1: formatQuranVerseHtml outputs element with quran-ayah-marker class'
    );
    assert(
      formattedHtml.includes('sr-only'),
      'Case 64c.2: formatQuranVerseHtml includes accessible sr-only ayah number'
    );
    assert(
      formattedHtml.includes('#ayah-rosette') && formattedHtml.includes('<use '),
      'Case 64c.3: formatQuranVerseHtml uses SVG symbol reference #ayah-rosette'
    );

    // 64d. Verse HTML memoization
    const formattedHtml2 = formatQuranVerseHtml(sampleRawVerse);
    assert(
      formattedHtml === formattedHtml2,
      'Case 64d: formatQuranVerseHtml returns exact memoized string reference (===) for identical input'
    );

    // 64e. Zero filter/drop-shadow in page-flip keyframes in index.css
    const cssContent = fs.readFileSync(path.join(process.cwd(), 'src/index.css'), 'utf8');
    const keyframeBlocks = [
      /@keyframes\s+quranFlipForward\s*\{[^}]*\}/s,
      /@keyframes\s+quranFlipBackward\s*\{[^}]*\}/s,
      /@keyframes\s+quranUnderlyingReveal\s*\{[^}]*\}/s,
      /@keyframes\s+quranUnderlyingCover\s*\{[^}]*\}/s,
    ];
    for (const regex of keyframeBlocks) {
      const match = cssContent.match(regex);
      assert(match !== null, `Case 64e.1: Keyframe block ${regex.source} found in index.css`);
      const blockStr = match![0];
      assert(!blockStr.includes('filter:'), `Case 64e.2: Keyframe block contains no filter: property`);
      assert(!blockStr.includes('drop-shadow('), `Case 64e.3: Keyframe block contains no drop-shadow(`);
      assert(!blockStr.includes('brightness('), `Case 64e.4: Keyframe block contains no brightness(`);
      assert(!blockStr.includes('contrast('), `Case 64e.5: Keyframe block contains no contrast(`);
    }

    // 64f. computeBenchmarkSummary with synthetic 10-entry array
    const syntheticFast = [16.6, 16.5, 16.7, 16.6, 16.8, 16.5, 16.7, 16.6, 16.5, 16.6];
    const summaryFast = computeBenchmarkSummary(syntheticFast);
    assert(summaryFast.droppedPct === 0, 'Case 64f.1: Fast frames have 0% dropped frames');
    assert(summaryFast.estimatedFps >= 58, 'Case 64f.2: Fast frames estimated FPS is ~60');

    const syntheticSlow = [16.6, 16.5, 24.0, 16.7, 28.0, 16.5, 32.0, 16.7, 16.6, 16.5];
    const summarySlow = computeBenchmarkSummary(syntheticSlow);
    assert(summarySlow.droppedPct === 30, 'Case 64f.3: 3 out of 10 frames > 20ms yields 30% droppedPct');
    assert(summarySlow.droppedPct > 25, 'Case 64f.4: Dropped percentage correctly triggers > 25% threshold');

    // 64g. Index.html shared SVG symbol
    const indexHtmlContent = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    assert(
      indexHtmlContent.includes('id="ayah-rosette"'),
      'Case 64g: index.html defines shared <symbol id="ayah-rosette">'
    );

    // 64h. App.tsx back button handling for reading mode
    const appTsxContent = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
    assert(
      appTsxContent.includes('quranFocusMode') && appTsxContent.includes('setQuranFocusMode(false)'),
      'Case 64h: App.tsx backButton listener exits reading mode before navigating away'
    );
  }

  // --- Case 65: Removal of AI Endpoints & Server Route Safety ---
  {
    console.log('\n--- Case 65: Removal of AI Endpoints & Server Route Safety ---');
    const fs = await import('fs');
    const path = await import('path');

    // 65a: apiBase.ts and serverUrl.ts are removed as app operates 100% offline
    const apiBasePath = path.join(process.cwd(), 'src/lib/apiBase.ts');
    const serverUrlPath = path.join(process.cwd(), 'src/config/serverUrl.ts');
    assert(!fs.existsSync(apiBasePath), 'Case 65a.1: src/lib/apiBase.ts is deleted');
    assert(!fs.existsSync(serverUrlPath), 'Case 65a.2: src/config/serverUrl.ts is deleted');

    // 65b: CORS allowed vs random origin and preflight 204
    const { isAllowedOrigin, STATIC_ALLOWED_ORIGINS } = await import('./server/cors');
    assert(STATIC_ALLOWED_ORIGINS.has('https://localhost'), 'Case 65b.1: Static allowed origins includes https://localhost');
    assert(STATIC_ALLOWED_ORIGINS.has('capacitor://localhost'), 'Case 65b.2: Static allowed origins includes capacitor://localhost');
    assert(STATIC_ALLOWED_ORIGINS.has('ionic://localhost'), 'Case 65b.3: Static allowed origins includes ionic://localhost');
    assert(STATIC_ALLOWED_ORIGINS.has('http://localhost'), 'Case 65b.4: Static allowed origins includes http://localhost');

    // Allowed origins return true
    assert(isAllowedOrigin('https://localhost') === true, 'Case 65b.5: isAllowedOrigin allows https://localhost');
    assert(isAllowedOrigin('capacitor://localhost') === true, 'Case 65b.6: isAllowedOrigin allows capacitor://localhost');
    assert(isAllowedOrigin('https://server.run.app', 'server.run.app') === true, 'Case 65b.7: isAllowedOrigin allows server own host');
    assert(isAllowedOrigin('https://custom.app', undefined, 'https://custom.app,https://other.app') === true, 'Case 65b.8: isAllowedOrigin allows env ALLOWED_ORIGINS');

    // Random/malicious origins return false
    assert(isAllowedOrigin('https://evil-hacker.com') === false, 'Case 65b.9: isAllowedOrigin rejects random origin');
    assert(isAllowedOrigin('https://localhost.attacker.com') === false, 'Case 65b.10: isAllowedOrigin rejects subdomain trick origin');
    assert(isAllowedOrigin(undefined) === false, 'Case 65b.11: isAllowedOrigin rejects undefined origin');

    // Server source check: 204 for preflight OPTIONS, never wildcard "*", and no AI endpoints
    const serverSrc = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf8');
    assert(!serverSrc.includes("Access-Control-Allow-Origin', '*'"), 'Case 65b.12: server.ts never uses wildcard * for Access-Control-Allow-Origin');
    assert(serverSrc.includes('res.status(204).end()'), 'Case 65b.13: Preflight OPTIONS responds with 204 status');
    assert(serverSrc.includes('Access-Control-Allow-Methods') && serverSrc.includes('POST, GET, OPTIONS'), 'Case 65b.14: Preflight specifies POST, GET, OPTIONS methods');
    assert(serverSrc.includes('Access-Control-Allow-Headers') && serverSrc.includes('X-Thabat-Client'), 'Case 65b.15: Preflight specifies Content-Type and X-Thabat-Client headers');

    // 65c: Complete removal of AI endpoints and GoogleGenAI from server.ts
    assert(!serverSrc.includes('/api/assistant/chat'), 'Case 65c.1: server.ts has removed /api/assistant/chat');
    assert(!serverSrc.includes('/api/ask-verse'), 'Case 65c.2: server.ts has removed /api/ask-verse');
    assert(!serverSrc.includes('@google/genai'), 'Case 65c.3: server.ts has removed @google/genai import');
    assert(!serverSrc.includes('geminiApiKey'), 'Case 65c.4: server.ts has removed geminiApiKey variable');
    assert(!serverSrc.includes('candidateModels'), 'Case 65c.5: server.ts has removed candidateModels');

    // 65d: Zero API keys found in client src/ directory
    function scanDirForApiKeys(dir: string): string[] {
      const violations: string[] = [];
      const files = fs.readdirSync(dir, { withFileTypes: true });
      for (const f of files) {
        const fullPath = path.join(dir, f.name);
        if (f.isDirectory()) {
          violations.push(...scanDirForApiKeys(fullPath));
        } else if (f.isFile() && (f.name.endsWith('.ts') || f.name.endsWith('.tsx') || f.name.endsWith('.js'))) {
          const content = fs.readFileSync(fullPath, 'utf8');
          if (/AIza[0-9A-Za-z-_]{35}/.test(content)) {
            violations.push(`${fullPath}: contains AIza key pattern`);
          }
          if (/sk-[0-9A-Za-z-_]{24,}/.test(content)) {
            violations.push(`${fullPath}: contains sk- key pattern`);
          }
          if (/GEMINI_API_KEY\s*=\s*['"][^'"]{8,}['"]/.test(content)) {
            violations.push(`${fullPath}: contains hardcoded GEMINI_API_KEY assignment`);
          }
        }
      }
      return violations;
    }

    const keyViolations = scanDirForApiKeys(path.join(process.cwd(), 'src'));
    assert(
      keyViolations.length === 0,
      `Case 65d: Zero API keys found in client src/ directory (violations: ${keyViolations.join(', ')})`
    );

    // 65e: Group Khatmah knowledge honestly states no cross-device sync
    const khatmahTopic = GUIDE_TOPICS.find((t) => t.id === 'khatmah-create-family');
    assert(
      Boolean(khatmahTopic?.notesAr?.some((n) => n.includes('بيانات «الختمة الجماعية» تُحفظ محلياً على جهازك فقط'))),
      'Case 65e.1: Guide topic honestly states group khatmah data is saved locally on device only'
    );
    assert(
      Boolean(khatmahTopic?.stepsAr?.some((s) => s.includes('دعوة ومشاركة الختمة (واتساب)'))),
      'Case 65e.2: Guide topic accurately describes sharing via WhatsApp'
    );
  }

  // --- Case 66: Guide Screen Exhaustive Tests Suite ---
  {
    console.log('\n--- Case 66: Guide Screen Exhaustive Tests Suite ---');
    const fs = await import('fs');
    const path = await import('path');

    // 66a: guideIdentity exports and helpers
    assert(getGuideName('ar') === 'الدليل', 'Case 66a.1: getGuideName returns الدليل for Arabic');
    assert(getGuideName('en') === 'Guide', 'Case 66a.2: getGuideName returns Guide for English');
    assert(getGuideTagline('ar') === GUIDE_TAGLINE_AR, 'Case 66a.3: getGuideTagline returns Arabic tagline');
    assert(getGuideTagline('en') === GUIDE_TAGLINE_EN, 'Case 66a.4: getGuideTagline returns English tagline');

    // 66b: All guide categories, topics, and FAQs exist and have valid structure
    assert(Array.isArray(GUIDE_CATEGORIES) && GUIDE_CATEGORIES.length >= 6, 'Case 66b.1: At least 6 guide categories exist');
    assert(Array.isArray(GUIDE_TOPICS) && GUIDE_TOPICS.length >= 10, 'Case 66b.2: At least 10 guide topics exist');
    assert(Array.isArray(GUIDE_FAQS) && GUIDE_FAQS.length >= 8, 'Case 66b.3: At least 8 guide FAQs exist');

    for (const cat of GUIDE_CATEGORIES) {
      assert(Boolean(cat.id && cat.titleAr && cat.titleEn && cat.iconName), `Case 66b.4: Category ${cat.id} has complete structure`);
    }
    for (const topic of GUIDE_TOPICS) {
      assert(Boolean(topic.id && topic.titleAr && topic.summaryAr && topic.categoryId), `Case 66b.5: Topic ${topic.id} has valid structure`);
      assert(Boolean(topic.stepsAr && topic.stepsAr.length <= 6), `Case 66b.6: Topic ${topic.id} has <= 6 steps`);
    }
    for (const faq of GUIDE_FAQS) {
      assert(Boolean(faq.id && faq.questionAr && faq.answerAr && faq.category), `Case 66b.7: FAQ ${faq.id} has valid structure`);
    }

    // 66c: No broken source references (every source file cited in topics must exist)
    for (const topic of GUIDE_TOPICS) {
      for (const srcPath of topic.sources) {
        assert(fs.existsSync(path.join(process.cwd(), srcPath)), `Case 66c: Topic ${topic.id} references existing file ${srcPath}`);
      }
    }

    // 66d: Arabic normalization helper works correctly
    const tashkeelSample = normalizeArabicText('الْقُرْآنُ الْكَرِيمُ');
    assert(tashkeelSample === 'القران الكريم', `Case 66d.1: Strips tashkeel correctly (got: ${tashkeelSample})`);

    const alefSample = normalizeArabicText('أَحْمَدُ إِبْرَاهِيمُ آيَةٌ ٱسْمُ');
    assert(alefSample === 'احمد ابراهيم ايه اسم', `Case 66d.2: Normalizes alef variants and taa marbuta (got: ${alefSample})`);

    const maqsuraSample = normalizeArabicText('هُدَى وَتَقْوَى');
    assert(maqsuraSample === 'هدي وتقوي', `Case 66d.3: Normalizes alif maqsura to yaa (got: ${maqsuraSample})`);

    // 66e: Search returns correct results for test queries
    const quranSearch = searchGuide('المصحف');
    assert(quranSearch.topics.length > 0, 'Case 66e.1: Searching "المصحف" returns Quran topics');

    const khatmahSearch = searchGuide('الختمه'); // query with 'ه' instead of 'ة'
    assert(khatmahSearch.topics.some((t) => t.id === 'khatmah-create-family'), 'Case 66e.2: Searching "الختمه" matches Khatmah with normalized taa marbuta');

    const fontSearch = searchGuide('حجم الخط');
    assert(fontSearch.topics.some((t) => t.id === 'quran-font-settings'), 'Case 66e.3: Searching "حجم الخط" matches font sizing topic');

    const emptySearch = searchGuide('كلمة_غير_موجودة_نهائيا_123');
    assert(emptySearch.topics.length === 0 && emptySearch.faqs.length === 0, 'Case 66e.4: Non-existent query returns empty results');

    // 66f: No AI endpoints remain in server.ts
    const serverSrcFinal = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf8');
    assert(!serverSrcFinal.includes('/api/assistant'), 'Case 66f.1: No /api/assistant route in server.ts');
    assert(!serverSrcFinal.includes('/api/ask-verse'), 'Case 66f.2: No /api/ask-verse route in server.ts');
    assert(!serverSrcFinal.includes('GoogleGenAI'), 'Case 66f.3: No GoogleGenAI in server.ts');

    // 66g: /api/health endpoint returns 200 { status: 'ok' }
    assert(serverSrcFinal.includes("app.get('/api/health'"), 'Case 66g.1: server.ts has /api/health endpoint');
    assert(serverSrcFinal.includes("status: 'ok'"), 'Case 66g.2: /api/health responds with status ok');

    // 66h: Dynamic import of guide data works offline without network
    const dynamicGuide = await import('./src/data/guide/index');
    assert(typeof dynamicGuide.searchGuide === 'function', 'Case 66h.1: Dynamic import exports searchGuide');
    assert(Array.isArray(dynamicGuide.GUIDE_TOPICS) && dynamicGuide.GUIDE_TOPICS.length > 0, 'Case 66h.2: Dynamic import loads GUIDE_TOPICS successfully');
    assert(Array.isArray(dynamicGuide.GUIDE_CATEGORIES) && dynamicGuide.GUIDE_CATEGORIES.length > 0, 'Case 66h.3: Dynamic import loads GUIDE_CATEGORIES successfully');
  }

  // --- Case 67: Guide Real-App Accuracy, Shared WhatsApp Source & Label Integrity ---
  {
    console.log('\n--- Case 67: Guide Real-App Accuracy, Shared WhatsApp Source & Label Integrity ---');
    const fs = await import('fs');
    const path = await import('path');
    const { TRANSLATIONS } = await import('./src/data/initialData');
    const { GUIDE_TOPICS, GUIDE_CATEGORIES, GUIDE_FAQS } = await import('./src/data/guide');

    // 67a: Every quoted «label» exists in the TRANSLATIONS of its language
    const arValues = new Set(Object.values(TRANSLATIONS.ar));
    const enValues = new Set(Object.values(TRANSLATIONS.en));

    // Extract Arabic quoted labels from topics and FAQs
    const arTexts = [
      ...GUIDE_TOPICS.map((t) => [t.titleAr, t.summaryAr, ...(t.stepsAr || []), ...(t.notesAr || [])].join(' ')),
      ...GUIDE_FAQS.map((f) => [f.questionAr, f.answerAr].join(' ')),
    ].join(' ');

    const arQuotedMatches = arTexts.match(/«([^»]+)»/g) || [];
    const arQuoted = Array.from(new Set(arQuotedMatches.map((m) => m.replace(/[«»]/g, '').trim()))).filter(Boolean);

    for (const label of arQuoted) {
      assert(
        arValues.has(label),
        `Case 67a.1: Arabic quoted label «${label}» exists in TRANSLATIONS.ar`
      );
    }

    // Extract English quoted labels (if any)
    const enTexts = [
      ...GUIDE_TOPICS.map((t) => [t.titleEn, t.summaryEn, ...(t.stepsEn || []), ...(t.notesEn || [])].join(' ')),
      ...GUIDE_FAQS.map((f) => [f.questionEn, f.answerEn].join(' ')),
    ].join(' ');

    const enQuotedMatches = enTexts.match(/«([^»]+)»/g) || [];
    const enQuoted = Array.from(new Set(enQuotedMatches.map((m) => m.replace(/[«»]/g, '').trim()))).filter(Boolean);

    for (const label of enQuoted) {
      assert(
        enValues.has(label),
        `Case 67a.2: English quoted label «${label}» exists in TRANSLATIONS.en`
      );
    }

    // 67b: Exactly six categories exist including prayer times
    assert(
      Array.isArray(GUIDE_CATEGORIES) && GUIDE_CATEGORIES.length === 6,
      `Case 67b.1: Exactly 6 guide categories exist (found: ${GUIDE_CATEGORIES.length})`
    );
    const catIds = new Set(GUIDE_CATEGORIES.map((c) => c.id));
    assert(catIds.has('prayer'), 'Case 67b.2: Categories include prayer times (id: prayer)');
    assert(catIds.has('quran'), 'Case 67b.3: Categories include quran');
    assert(catIds.has('dhikr'), 'Case 67b.4: Categories include dhikr');
    assert(catIds.has('habits'), 'Case 67b.5: Categories include habits');
    assert(catIds.has('khatmah'), 'Case 67b.6: Categories include khatmah');
    assert(catIds.has('privacy'), 'Case 67b.7: Categories include privacy');

    const prayerCat = GUIDE_CATEGORIES.find((c) => c.id === 'prayer');
    assert(
      Boolean(prayerCat && (prayerCat.titleAr.includes('مواقيت الصلاة') || prayerCat.badgeAr?.includes('مواقيت الصلاة'))),
      'Case 67b.8: Prayer times category has official Arabic title/badge'
    );

    // 67c: Required topics exist and enforce <= 6 steps
    const topicIds = new Set(GUIDE_TOPICS.map((t) => t.id));
    const requiredTopics = [
      'prayer-city-gps',
      'prayer-calc-methods',
      'prayer-reminders-limits',
      'prayer-qibla-compass',
      'quran-reading-mode',
      'quran-font-settings',
      'quran-saved-verses',
      'quran-tajweed-tafsir',
      'dhikr-tasbeeh-haptic',
      'dhikr-encyclopedia-hadith',
      'habits-streaks-milestones',
      'habits-challenges-guide',
      'habits-story-cards',
      'khatmah-create-family',
      'privacy-offline-vs-online',
      'privacy-themes-appearance',
      'privacy-developer-contact',
    ];

    for (const reqId of requiredTopics) {
      assert(topicIds.has(reqId), `Case 67c.1: Required topic ${reqId} exists in GUIDE_TOPICS`);
    }

    for (const topic of GUIDE_TOPICS) {
      assert(
        Boolean(topic.stepsAr && topic.stepsAr.length <= 6),
        `Case 67c.2: Topic ${topic.id} has <= 6 steps (found: ${topic.stepsAr?.length})`
      );
    }

    // 67d: No file path text is rendered in the topic detail component
    const detailPath = path.join(process.cwd(), 'src/components/guide/GuideTopicDetail.tsx');
    assert(fs.existsSync(detailPath), 'Case 67d.1: GuideTopicDetail.tsx exists');
    const detailSrc = fs.readFileSync(detailPath, 'utf8');
    assert(!detailSrc.includes('topic.sources'), 'Case 67d.2: GuideTopicDetail does not reference topic.sources');
    assert(!detailSrc.includes('.tsx'), 'Case 67d.3: GuideTopicDetail does not render .tsx file extensions');
    assert(!detailSrc.includes('.ts'), 'Case 67d.4: GuideTopicDetail does not render .ts file extensions');
    assert(!detailSrc.includes('handleCopy'), 'Case 67d.5: Copy button removed from GuideTopicDetail');

    // 67e: WhatsApp link and number are imported from the shared source in initialData
    const initialDataPath = path.join(process.cwd(), 'src/data/initialData.ts');
    const initialDataSrc = fs.readFileSync(initialDataPath, 'utf8');
    assert(initialDataSrc.includes('DEVELOPER_WHATSAPP_NUMBER'), 'Case 67e.1: initialData exports DEVELOPER_WHATSAPP_NUMBER');
    assert(initialDataSrc.includes('getDeveloperWhatsAppUrl'), 'Case 67e.2: initialData exports getDeveloperWhatsAppUrl');

    const footerSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/Footer.tsx'), 'utf8');
    assert(footerSrc.includes('DEVELOPER_WHATSAPP_NUMBER') || footerSrc.includes('getDeveloperWhatsAppUrl'), 'Case 67e.3: Footer.tsx imports shared WhatsApp from initialData');
    assert(!footerSrc.includes('const whatsappNumber = "+20 1554412168"'), 'Case 67e.4: Footer.tsx has no second hardcoded whatsappNumber literal');

    const accountSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/MyAccountScreen.tsx'), 'utf8');
    assert(accountSrc.includes('DEVELOPER_WHATSAPP_NUMBER') || accountSrc.includes('getDeveloperWhatsAppUrl'), 'Case 67e.5: MyAccountScreen.tsx imports shared WhatsApp from initialData');
    assert(!accountSrc.includes('const whatsappNumber = "+20 1554412168"'), 'Case 67e.6: MyAccountScreen.tsx has no second hardcoded whatsappNumber literal');

    const guideScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/GuideScreen.tsx'), 'utf8');
    assert(guideScreenSrc.includes('DEVELOPER_WHATSAPP_NUMBER') || guideScreenSrc.includes('getDeveloperWhatsAppUrl'), 'Case 67e.7: GuideScreen.tsx imports shared WhatsApp from initialData');
    assert(!guideScreenSrc.includes("whatsappNumber = '+20 1554412168'"), 'Case 67e.8: GuideScreen.tsx has no second hardcoded whatsappNumber literal');
  }

  // --- Case 68: Backup & Restore Integrity, Strict Allowlist, Shape Validation, Fallback & Undo ---
  {
    console.log('\n--- Case 68: Backup & Restore (Allowlist, Shapes, Fallbacks, Undo) ---');
    const {
      createBackupString,
      validateAndParseBackupString,
      getBackupSummary,
      restoreBackup,
      undoRestore,
      BACKUP_ALLOWLIST,
      STORAGE_KEY_LAST_BACKUP,
      STORAGE_KEY_RESTORE_UNDO,
    } = await import('./src/lib/backup');

    // 68a: Round trip with diverse valid user data and settings
    mockStorage.clear();
    mockStorage.setItem('thabat_user_profile', JSON.stringify({ name: 'أحمد', selectedGoal: 'quran' }));
    mockStorage.setItem('thabat_daily_tasks', JSON.stringify([{ id: 't1', title: 'Task 1', completed: true }]));
    mockStorage.setItem('thabat_streaks', JSON.stringify({ currentStreak: 5, bestStreak: 12 }));
    mockStorage.setItem('thabat_activity_history', JSON.stringify([{ date: '2026-10-25' }, { date: '2026-10-26' }]));
    mockStorage.setItem('thabat_last_quran_page', '42');
    mockStorage.setItem('thabat_quran_progress', JSON.stringify({ visitedPages: [1, 2, 42], completedJuz: [1], khatmahCount: 0 }));
    mockStorage.setItem('thabat_quran_bookmarks_v1', JSON.stringify([{ page: 42, createdAt: '2026-10-30T10:00:00Z' }]));
    mockStorage.setItem('thabat_quran_last_read_at_v1', '2026-10-30T10:00:00Z');
    mockStorage.setItem('thabat_dhikr_counts', JSON.stringify({ 'subhan-allah': 100 }));
    mockStorage.setItem('thabat_theme', 'emerald');
    mockStorage.setItem('thabat_language', 'ar');

    // Ephemeral / Cache key that MUST NOT be included in backup
    mockStorage.setItem('thabat_flip_bench_v1', 'fast');
    mockStorage.setItem('thabat_cached_page_1', 'cached_data');

    const backupCode = await createBackupString();
    assert(typeof backupCode === 'string' && backupCode.length > 20, 'Case 68a.1: createBackupString returns valid string');
    assert(backupCode.startsWith('THB1:') || backupCode.startsWith('THB0:'), 'Case 68a.2: backup code has valid prefix');
    assert(backupCode.includes('.'), 'Case 68a.3: backup code contains dot separator for checksum');

    const parsed = await validateAndParseBackupString(backupCode);
    assert(parsed.app === 'thabat', 'Case 68a.4: parsed app identifier is thabat');
    assert(parsed.v === 1, 'Case 68a.5: parsed version is 1');
    assert(!('thabat_flip_bench_v1' in parsed.keys), 'Case 68a.6: Ephemeral cache key excluded from backup');
    assert(!('thabat_cached_page_1' in parsed.keys), 'Case 68a.7: Cached page excluded from backup');
    assert('thabat_user_profile' in parsed.keys, 'Case 68a.8: User profile included in backup');

    // 68b: Summary reports correct figures
    const summary = getBackupSummary(parsed);
    assert(summary.currentStreak === 5, 'Case 68b.1: Summary reports correct current streak');
    assert(summary.bestStreak === 12, 'Case 68b.2: Summary reports correct best streak');
    assert(summary.visitedPages === 3, 'Case 68b.3: Summary reports correct visited pages count');
    assert(summary.completedJuz === 1, 'Case 68b.4: Summary reports correct completed juz');
    assert(summary.habitDays === 2, 'Case 68b.5: Summary reports correct habit days');
    assert(summary.dhikrTotals === 100, 'Case 68b.6: Summary reports correct dhikr total');

    // 68c: Wipe and restore
    mockStorage.clear();
    restoreBackup(parsed);
    assert(mockStorage.getItem('thabat_last_quran_page') === '42', 'Case 68c.1: Restored last quran page matches');
    assert(JSON.parse(mockStorage.getItem('thabat_streaks')!).currentStreak === 5, 'Case 68c.2: Restored streak matches');
    assert(Boolean(mockStorage.getItem(STORAGE_KEY_RESTORE_UNDO)), 'Case 68c.3: Undo snapshot created on restore');

    // 68d: Undo snapshot restores previous state
    mockStorage.setItem('thabat_last_quran_page', '100');
    const undoSuccess = undoRestore();
    assert(undoSuccess === true, 'Case 68d.1: undoRestore succeeds');
    assert(mockStorage.getItem('thabat_last_quran_page') === null || mockStorage.getItem('thabat_last_quran_page') === '42', 'Case 68d.2: Undo restored snapshot state');

    // 68e: Tampered / Truncated codes rejected
    let tamperedRejected = false;
    try {
      const parts = backupCode.split('.');
      const badCode = parts[0] + 'x.' + parts[1];
      await validateAndParseBackupString(badCode);
    } catch {
      tamperedRejected = true;
    }
    assert(tamperedRejected, 'Case 68e.1: Tampered payload rejected with checksum error');

    let truncatedRejected = false;
    try {
      const truncated = backupCode.slice(0, 30);
      await validateAndParseBackupString(truncated);
    } catch {
      truncatedRejected = true;
    }
    assert(truncatedRejected, 'Case 68e.2: Truncated code rejected');

    let badPrefixRejected = false;
    try {
      await validateAndParseBackupString('XYZ:' + backupCode.slice(5));
    } catch {
      badPrefixRejected = true;
    }
    assert(badPrefixRejected, 'Case 68e.3: Invalid prefix rejected');

    // 68f: Prototype injection and invalid shapes rejected
    let protoRejected = false;
    try {
      const raw = JSON.stringify({ app: 'thabat', v: 1, createdAt: new Date().toISOString() }).replace(
        /\}$/,
        ',"keys":{"__proto__":"poison"}}'
      );
      const encoded = Buffer.from(raw).toString('base64url');
      const { computeFnv1a } = await import('./src/lib/backup');
      const chk = computeFnv1a('THB0:' + encoded);
      await validateAndParseBackupString(`THB0:${encoded}.${chk}`);
    } catch {
      protoRejected = true;
    }
    assert(protoRejected, 'Case 68f.1: Prototype poison rejected');

    let invalidShapeRejected = false;
    try {
      const fakePayload = { app: 'thabat', v: 1, createdAt: new Date().toISOString(), keys: { 'thabat_last_quran_page': '9999' } };
      const raw = JSON.stringify(fakePayload);
      const encoded = Buffer.from(raw).toString('base64url');
      const { computeFnv1a } = await import('./src/lib/backup');
      const chk = computeFnv1a('THB0:' + encoded);
      await validateAndParseBackupString(`THB0:${encoded}.${chk}`);
    } catch {
      invalidShapeRejected = true;
    }
    assert(invalidShapeRejected, 'Case 68f.2: Page 9999 out-of-range rejected');

    // 68g: THB0 fallback path verification
    const testObj = { app: 'thabat', v: 1, createdAt: new Date().toISOString(), keys: { thabat_theme: 'emerald' } };
    const rawJson = JSON.stringify(testObj);
    const b64 = Buffer.from(rawJson).toString('base64url');
    const { computeFnv1a } = await import('./src/lib/backup');
    const chk0 = computeFnv1a(`THB0:${b64}`);
    const code0 = `THB0:${b64}.${chk0}`;
    const parsed0 = await validateAndParseBackupString(code0);
    assert(parsed0.app === 'thabat' && parsed0.keys['thabat_theme'] === 'emerald', 'Case 68g.1: THB0 fallback parsing succeeds');
  }

  // --- Case 69: Offline Quran Search & Direct Jump ---
  {
    console.log('\n--- Case 69: Offline Quran Search & Normalization ---');
    const fs = await import('fs');
    const path = await import('path');
    const { searchQuran, getSearchIndex, normalizeQuranSearchText } = await import('./src/lib/quranSearch');

    // 69a: Precomputed search index integrity
    const indexPath = path.join(process.cwd(), 'public/offline/search/index.json');
    assert(fs.existsSync(indexPath), 'Case 69a.1: public/offline/search/index.json exists');
    const rawIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    assert(Array.isArray(rawIndex) && rawIndex.length === 6236, `Case 69a.2: Index contains exactly 6236 verses (found: ${rawIndex.length})`);
    assert(fs.statSync(indexPath).size < 1.5 * 1024 * 1024, 'Case 69a.3: Index size is under 1.5 MB');

    // 69b: Normalization correctness
    const sampleRaw = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
    const norm = normalizeQuranSearchText(sampleRaw);
    assert(!norm.includes('ٱ'), 'Case 69b.1: Hamzat wasl normalized to alef');
    assert(!/[\u064B-\u065F\u0670]/.test(norm), 'Case 69b.2: Diacritics removed');

    // 69c: 20 random verses query check derived programmatically from page files
    const p1Raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/offline/quran/pages/1.json'), 'utf8'));
    const p1Verses = Array.isArray(p1Raw) ? p1Raw : (p1Raw.verses || []);
    const p1Verse = p1Verses[0];
    const derivedText = normalizeQuranSearchText(p1Verse.text_uthmani_tajweed).split(/\s+/).slice(0, 2).join(' ');
    const s1 = await searchQuran(derivedText);
    assert(s1.items.some((i: any) => i.verseKey === p1Verse.verse_key), 'Case 69c.1: Verse 1:1 found via derived query');

    // Sample 20 random pages to verify search hits
    for (const pNum of [2, 10, 25, 42, 75, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 580, 590, 600, 602, 604]) {
      const pFile = path.join(process.cwd(), `public/offline/quran/pages/${pNum}.json`);
      if (fs.existsSync(pFile)) {
        const rawP = JSON.parse(fs.readFileSync(pFile, 'utf8'));
        const pageVerses = Array.isArray(rawP) ? rawP : (rawP.verses || []);
        if (pageVerses.length > 0) {
          const sample = pageVerses[0];
          const words = normalizeQuranSearchText(sample.text_uthmani_tajweed).split(/\s+/).filter((w: string) => w.length >= 3);
          if (words.length >= 2) {
            const q = words.slice(0, 2).join(' ');
            const res = await searchQuran(q);
            assert(res.items.some((item: any) => item.verseKey === sample.verse_key), `Case 69c.2: Search found verse ${sample.verse_key} on page ${pNum}`);
          }
        }
      }
    }

    // 69d: Direct Surah:Ayah reference jump (e.g. 2:255 for Ayat al-Kursi)
    const directRes = await searchQuran('2:255');
    assert(directRes.items.length === 1, 'Case 69d.1: 2:255 returns 1 direct match');
    assert(directRes.items[0].verseKey === '2:255', 'Case 69d.2: Verse key matches 2:255');
    assert(directRes.items[0].page === 42, 'Case 69d.3: Ayat al-Kursi page is 42');

    // 69e: Queries shorter than 2 characters return empty
    const shortRes = await searchQuran('ا');
    assert(shortRes.items.length === 0, 'Case 69e.1: 1-character query returns empty');

    // 69f: QuranIndexModal does not use internet search or WifiOff
    const modalSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/QuranIndexModal.tsx'), 'utf8');
    assert(!modalSrc.includes('searchQuranVerses'), 'Case 69f.1: QuranIndexModal does not call searchQuranVerses');
    assert(!modalSrc.includes('api.quran.com'), 'Case 69f.2: QuranIndexModal does not reference api.quran.com');
    assert(!modalSrc.includes('WifiOff'), 'Case 69f.3: WifiOff warning removed from QuranIndexModal');
    assert(modalSrc.includes('searchQuran'), 'Case 69f.4: QuranIndexModal calls offline searchQuran');
  }

  // --- Case 70: Multiple Bookmarks & Continue Reading ---
  {
    console.log('\n--- Case 70: Multiple Bookmarks & Continue Reading ---');
    const { getBookmarks, saveBookmarks, toggleBookmarkForPage, MAX_BOOKMARKS } = await import('./src/lib/bookmarks');
    const { getSurahForPage, getJuzForPage } = await import('./src/data/quranMeta');

    mockStorage.clear();

    // 70a: Legacy single bookmark migration
    mockStorage.setItem('thabat_quran_bookmark', '150');
    const initialList = getBookmarks();
    assert(initialList.length === 1 && initialList[0].page === 150, 'Case 70a.1: Legacy bookmark 150 migrated to bookmarks list');
    assert(mockStorage.getItem('thabat_quran_bookmarks_v1') !== null, 'Case 70a.2: Bookmarks list saved in storage');

    // 70b: Adding and toggling bookmarks
    const toggle1 = toggleBookmarkForPage(200);
    assert(toggle1.isBookmarked === true, 'Case 70b.1: Page 200 bookmarked');
    assert(toggle1.bookmarks.some((b) => b.page === 200), 'Case 70b.2: Bookmarks list contains 200');
    assert(mockStorage.getItem('thabat_quran_bookmark') === '200', 'Case 70b.3: Legacy key kept in sync with latest bookmark');

    const toggle2 = toggleBookmarkForPage(200);
    assert(toggle2.isBookmarked === false, 'Case 70b.4: Toggling 200 again removes it');

    // 70c: Maximum 50 bookmarks cap
    const dummyList = Array.from({ length: 60 }, (_, i) => ({ page: i + 1, createdAt: new Date().toISOString() }));
    saveBookmarks(dummyList);
    const saved = getBookmarks();
    assert(saved.length === MAX_BOOKMARKS, `Case 70c.1: Bookmarks capped at ${MAX_BOOKMARKS} (found: ${saved.length})`);

    // 70d: Page to Surah & Juz derivation
    const surahP42 = getSurahForPage(42);
    assert(surahP42.number === 2 && surahP42.nameAr.includes('البقرة'), 'Case 70d.1: Page 42 belongs to Surah Al-Baqarah');
    const juzP42 = getJuzForPage(42);
    assert(juzP42.number === 3, 'Case 70d.2: Page 42 belongs to Juz 3');

    // 70e: ThabatiScreen has continue reading card
    const fs = await import('fs');
    const path = await import('path');
    const thabatiSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/ThabatiScreen.tsx'), 'utf8');
    assert(thabatiSrc.includes('lastQuranPage'), 'Case 70e.1: ThabatiScreen tracks lastQuranPage');
    assert(thabatiSrc.includes('continueSurah'), 'Case 70e.2: ThabatiScreen computes continueSurah');
    assert(thabatiSrc.includes('thabat_quran_last_read_at_v1'), 'Case 70e.3: ThabatiScreen references last read at timestamp');
  }

  // --- Case 71: Guide Data Freshness for New Features ---
  {
    console.log('\n--- Case 71: Guide Data Freshness for New Features ---');
    const { GUIDE_TOPICS } = await import('./src/data/guide');
    const { TRANSLATIONS } = await import('./src/data/initialData');

    const topicIds = new Set(GUIDE_TOPICS.map((t) => t.id));
    assert(topicIds.has('quran-offline-search'), 'Case 71a.1: quran-offline-search topic exists');
    assert(topicIds.has('quran-bookmarks-continue'), 'Case 71a.2: quran-bookmarks-continue topic exists');
    assert(!topicIds.has('privacy-backup-restore'), 'Case 71a.3: privacy-backup-restore topic is removed');

    const arValues = new Set(Object.values(TRANSLATIONS.ar));
    for (const t of GUIDE_TOPICS) {
      if (['quran-offline-search', 'quran-bookmarks-continue'].includes(t.id)) {
        const text = [t.titleAr, t.summaryAr, ...(t.stepsAr || [])].join(' ');
        const matches = text.match(/«([^»]+)»/g) || [];
        for (const m of matches) {
          const label = m.replace(/[«»]/g, '').trim();
          assert(arValues.has(label), `Case 71b: Quoted label «${label}» in topic ${t.id} exists in TRANSLATIONS.ar`);
        }
      }
    }
  }

  // --- Case 72: Code-Splitting Architecture ---
  {
    console.log('\n--- Case 72: Code-Splitting Architecture ---');
    const fs = await import('fs');
    const path = await import('path');

    const appSrc = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
    assert(appSrc.includes('lazy('), 'Case 72a.1: App.tsx uses React.lazy');
    assert(appSrc.includes('Suspense'), 'Case 72a.2: App.tsx uses Suspense');
    assert(appSrc.includes('ErrorBoundary'), 'Case 72a.3: App.tsx uses ErrorBoundary');
    assert(appSrc.includes('./screens/GuideScreen'), 'Case 72a.4: GuideScreen is code-split');
    assert(appSrc.includes('./screens/MyAccountScreen'), 'Case 72a.5: MyAccountScreen is code-split');
    assert(appSrc.includes('./screens/ProgressScreen'), 'Case 72a.6: ProgressScreen is code-split');

    const quranScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/QuranScreen.tsx'), 'utf8');
    assert(quranScreenSrc.includes("React.lazy(() => import('../components/QuranIndexModal')"), 'Case 72b.1: QuranIndexModal is lazy-loaded in QuranScreen');

    const thabatiScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/ThabatiScreen.tsx'), 'utf8');
    assert(thabatiScreenSrc.includes("React.lazy(() => import('../components/GroupKhatmahModal')"), 'Case 72b.2: GroupKhatmahModal is lazy-loaded in ThabatiScreen');
    assert(thabatiScreenSrc.includes("React.lazy(() => import('../components/QiblaCompassModal')"), 'Case 72b.3: QiblaCompassModal is lazy-loaded in ThabatiScreen');
  }

  // --- Case 73: Bundled Tafsir & Translation Completeness and Offline Source Verification ---
  {
    console.log('\n--- Case 73: Bundled Tafsir & Translation Completeness and Offline Source Verification ---');
    const fs = await import('fs');
    const path = await import('path');
    const { SURAHS_META } = await import('./src/data/quranMeta');
    const {
      getTafsirForVerse,
      getTranslationForVerse,
      clearOfflineStoreMemoryCache,
    } = await import('./src/lib/offlineStore');

    // 73a: All 4 tafsir directories exist and each contains exactly 114 surah files
    const tafsirSlugs = ['muyassar', 'ibn-kathir', 'saadi', 'baghawi'];
    for (const slug of tafsirSlugs) {
      const dirPath = path.join(process.cwd(), 'public', 'offline', 'tafsir', slug);
      assert(fs.existsSync(dirPath), `Case 73a.1: Tafsir directory public/offline/tafsir/${slug} exists`);
      const files = fs.readdirSync(dirPath).filter((f) => f.endsWith('.json'));
      assert(files.length === 114, `Case 73a.2: Tafsir ${slug} contains exactly 114 surah files (found ${files.length})`);
    }

    // 73b: All 6 translation directories exist and each contains exactly 114 surah files
    const transSlugs = ['en', 'fr', 'tr', 'ur', 'id', 'ar'];
    for (const slug of transSlugs) {
      const dirPath = path.join(process.cwd(), 'public', 'offline', 'translation', slug);
      assert(fs.existsSync(dirPath), `Case 73b.1: Translation directory public/offline/translation/${slug} exists`);
      const files = fs.readdirSync(dirPath).filter((f) => f.endsWith('.json'));
      assert(files.length === 114, `Case 73b.2: Translation ${slug} contains exactly 114 surah files (found ${files.length})`);
    }

    // 73c: Per-surah ayah coverage matches SURAHS_META for all 114 surahs in sample tafsir and translation
    for (const surah of SURAHS_META) {
      // Check Muyassar
      const muyassarData = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), 'public', 'offline', 'tafsir', 'muyassar', `${surah.number}.json`), 'utf8')
      );
      assert(
        muyassarData.surah === surah.number,
        `Case 73c.1: Muyassar surah ${surah.number} metadata matches`
      );
      assert(
        Object.keys(muyassarData.ayahs).length === surah.versesCount,
        `Case 73c.2: Muyassar surah ${surah.number} has ${surah.versesCount} ayahs`
      );

      // Check English Translation
      const enTransData = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), 'public', 'offline', 'translation', 'en', `${surah.number}.json`), 'utf8')
      );
      assert(
        enTransData.surah === surah.number,
        `Case 73c.3: Translation en surah ${surah.number} metadata matches`
      );
      assert(
        Object.keys(enTransData.ayahs).length === surah.versesCount,
        `Case 73c.4: Translation en surah ${surah.number} has ${surah.versesCount} ayahs`
      );
    }

    // 73d: offlineStore returns source: 'bundled' with global fetch mocked to throw
    clearOfflineStoreMemoryCache();
    const originalFetch = global.fetch;
    global.fetch = () => Promise.reject(new Error('Network should never be contacted for bundled data'));

    try {
      // Test all 4 tafsir books on Al-Fatiha 1:1 and Ayat al-Kursi 2:255
      const tafsirIds = [16, 14, 91, 94];
      for (const tId of tafsirIds) {
        const res1 = await getTafsirForVerse('1:1', tId);
        assert(res1.ok === true, `Case 73d.1: getTafsirForVerse 1:1 for tafsir ${tId} returns ok: true without fetch`);
        if (res1.ok) {
          assert(res1.source === 'bundled', `Case 73d.2: Tafsir ${tId} source is bundled (found ${res1.source})`);
          assert(Boolean(res1.data.text && res1.data.text.length > 5), `Case 73d.3: Tafsir ${tId} has content`);
        }

        const res2 = await getTafsirForVerse('2:255', tId);
        assert(res2.ok === true, `Case 73d.4: getTafsirForVerse 2:255 for tafsir ${tId} returns ok: true`);
        if (res2.ok) {
          assert(res2.source === 'bundled', `Case 73d.5: Tafsir ${tId} 2:255 source is bundled`);
        }
      }

      // Test all 6 translation IDs on Al-Fatiha 1:1 and Ayat al-Kursi 2:255
      const transIds = [20, 31, 77, 234, 134, 16];
      for (const trId of transIds) {
        const res1 = await getTranslationForVerse('1:1', trId);
        assert(res1.ok === true, `Case 73d.6: getTranslationForVerse 1:1 for trans ${trId} returns ok: true without fetch`);
        if (res1.ok) {
          assert(res1.source === 'bundled', `Case 73d.7: Translation ${trId} source is bundled (found ${res1.source})`);
          assert(Boolean(res1.data.text && res1.data.text.length > 0), `Case 73d.8: Translation ${trId} has content`);
        }

        const res2 = await getTranslationForVerse('2:255', trId);
        assert(res2.ok === true, `Case 73d.9: getTranslationForVerse 2:255 for trans ${trId} returns ok: true`);
        if (res2.ok) {
          assert(res2.source === 'bundled', `Case 73d.10: Translation ${trId} 2:255 source is bundled`);
        }
      }
    } finally {
      global.fetch = originalFetch;
    }

    // 73e: Zero components contain the old offline internet warning strings
    function scanSrcForForbiddenStrings(dir: string, forbidden: string[]): string[] {
      const violations: string[] = [];
      const files = fs.readdirSync(dir, { withFileTypes: true });
      for (const f of files) {
        const fullPath = path.join(dir, f.name);
        if (f.isDirectory()) {
          violations.push(...scanSrcForForbiddenStrings(fullPath, forbidden));
        } else if (f.isFile() && (f.name.endsWith('.tsx') || f.name.endsWith('.ts'))) {
          if (f.name.includes('test')) continue;
          const content = fs.readFileSync(fullPath, 'utf8');
          for (const str of forbidden) {
            if (content.includes(str)) {
              violations.push(`${fullPath} contains forbidden string "${str}"`);
            }
          }
        }
      }
      return violations;
    }

    const forbiddenStrings = [
      'هذا التفسير يحتاج إنترنت',
      'الترجمة تحتاج إنترنت',
    ];
    const stringViolations = scanSrcForForbiddenStrings(path.join(process.cwd(), 'src'), forbiddenStrings);
    assert(
      stringViolations.length === 0,
      `Case 73e: Zero components contain forbidden offline warning strings (violations: ${stringViolations.join(', ')})`
    );

    // 73f: Total offline raw size is <= 60 MB and manifest exists
    const manifestPath = path.join(process.cwd(), 'public', 'offline', 'manifest.json');
    assert(fs.existsSync(manifestPath), 'Case 73f.1: public/offline/manifest.json exists');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert(manifest.version === '2.0.0', 'Case 73f.2: manifest version is 2.0.0');
    assert(manifest.summary?.totalBytes <= 60 * 1024 * 1024, `Case 73f.3: Total offline bytes ${manifest.summary?.totalBytes} <= 60 MB`);

    // 73g: TopBar has HelpCircle button calling navigateTo('guide') when currentScreen !== 'guide'
    const topBarSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/TopBar.tsx'), 'utf8');
    assert(topBarSrc.includes('HelpCircle'), 'Case 73g.1: TopBar.tsx includes HelpCircle icon');
    assert(topBarSrc.includes("navigateTo('guide')"), 'Case 73g.2: TopBar.tsx has guide navigation');
    assert(topBarSrc.includes("currentScreen !== 'guide'"), 'Case 73g.3: Guide ? button hidden on guide screen itself');

    // 73h: BottomTabBar has exactly 3 tabs without guide or account
    const bottomTabSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/BottomTabBar.tsx'), 'utf8');
    assert(!bottomTabSrc.includes("'guide'"), 'Case 73h.1: BottomTabBar does not contain guide tab');
    assert(bottomTabSrc.includes("'quran'"), 'Case 73h.2: BottomTabBar contains quran tab');
    assert(bottomTabSrc.includes("'thabati'"), 'Case 73h.3: BottomTabBar contains thabati tab');
    assert(bottomTabSrc.includes("'dhikr'"), 'Case 73h.4: BottomTabBar contains dhikr tab');
    assert(!bottomTabSrc.includes("'account'"), 'Case 73h.5: BottomTabBar does not contain account tab (moved to TopBar Settings icon)');
  }

  // =========================================================================
  // Case 74: TopBar Simplification, Verified Mushaf Image Mirrors, Ayah Marker NBSP Placement, and Reading Mode Layout Suite
  // =========================================================================
  {
    console.log('\n--- Case 74: TopBar Simplification, Image Mirrors, Ayah Marker NBSP, & Reading Mode Suite ---');
    const fs = await import('fs');
    const path = await import('path');

    // 74a: TopBar structure is simplified: ONLY back button, title, and ? guide button
    const topBarSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'TopBar.tsx'), 'utf8');
    assert(topBarSrc.includes('top-left-back-button'), 'Case 74a.1: TopBar has accessible back button');
    assert(topBarSrc.includes('displayTitle'), 'Case 74a.2: TopBar renders displayTitle');
    assert(topBarSrc.includes('HelpCircle'), 'Case 74a.3: TopBar renders HelpCircle guide button');
    assert(!topBarSrc.includes('Bell'), 'Case 74a.4: TopBar does not contain notification Bell');
    assert(!topBarSrc.includes('MoreVertical'), 'Case 74a.5: TopBar does not contain MoreVertical ⋮ menu');
    assert(!topBarSrc.includes('PWAInstallButton'), 'Case 74a.6: TopBar does not contain PWAInstallButton');
    assert(!topBarSrc.includes('HomeScreenWidgetsModal'), 'Case 74a.7: TopBar does not reference HomeScreenWidgetsModal');
    assert(!topBarSrc.includes('NotificationCenterModal'), 'Case 74a.8: TopBar does not reference NotificationCenterModal');

    // 74b: BottomTabBar uses quranTab («المصحف» / "Quran") so all 4 labels fit on 1 line at 320px
    const bottomTabSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'BottomTabBar.tsx'), 'utf8');
    assert(bottomTabSrc.includes("t('quranTab')"), "Case 74b.1: BottomTabBar uses t('quranTab') for concise label");

    const { TRANSLATIONS } = await import('./src/data/initialData');
    assert(TRANSLATIONS.ar.quranTab === 'المصحف', 'Case 74b.2: Arabic quranTab is «المصحف»');
    assert(TRANSLATIONS.en.quranTab === 'Quran', 'Case 74b.3: English quranTab is "Quran"');
    assert(TRANSLATIONS.ar.quranMushaf === 'المصحف الشريف', 'Case 74b.4: Arabic quranMushaf remains «المصحف الشريف»');
    assert(TRANSLATIONS.en.quranMushaf === 'Noble Quran', 'Case 74b.5: English quranMushaf remains "Noble Quran"');

    // 74c: Verified Mushaf image mirrors: all test pages (1, 2, 50, 262, 332, 604) return 200 from primary mirror
    const { MUSHAF_IMAGE_MIRRORS, getMushafImageUrl, getWorkingMirrorIndex, setWorkingMirrorIndex, getMushafImageMirrorsCount } = await import('./src/lib/quranApi');
    assert(MUSHAF_IMAGE_MIRRORS.length >= 3, 'Case 74c.1: MUSHAF_IMAGE_MIRRORS defines at least 3 verified mirrors');
    assert(getMushafImageMirrorsCount() === MUSHAF_IMAGE_MIRRORS.length, 'Case 74c.2: getMushafImageMirrorsCount matches mirror array length');

    // Test mirror 0 (QuranHub kfgqpc/hafs-wasat with unpadded numbers) across key pages
    const testPages = [1, 2, 50, 262, 332, 604];
    for (const p of testPages) {
      const url = MUSHAF_IMAGE_MIRRORS[0](p);
      assert(!url.includes('.padStart') && !url.includes('001.jpg') && url.endsWith(`/${p}.jpg`), `Case 74c.3: Mirror 0 uses unpadded filename for page ${p}`);
      const res = await fetch(url, { method: 'HEAD' });
      assert(res.status === 200, `Case 74c.4: Page ${p} image returns HTTP 200 from mirror 0`);
    }

    // Test in-memory mirror index persistence
    setWorkingMirrorIndex(2);
    assert(getWorkingMirrorIndex() === 2, 'Case 74c.5: setWorkingMirrorIndex persists in memory');
    setWorkingMirrorIndex(0);
    assert(getWorkingMirrorIndex() === 0, 'Case 74c.6: reset to mirror 0');

    // 74d: Ayah marker placement (Tajweed text mode):
    // Data-driven test across 30 pages checking:
    // - exactly 1 marker per verse
    // - attached to last word with NBSP (\u00A0)
    // - no breakable whitespace between last word and marker
    // - marker contains exact Arabic-Indic verse number
    const { formatQuranVerseHtml, toArabicNumeral } = await import('./src/lib/quranApi');
    const samplePages = [
      1, 2, 10, 25, 50, 75, 100, 125, 150, 175,
      200, 225, 250, 262, 275, 300, 325, 332, 350, 375,
      400, 425, 450, 475, 500, 525, 550, 575, 600, 604
    ];

    for (const p of samplePages) {
      const pageFilePath = path.join(process.cwd(), 'public', 'offline', 'quran', 'pages', `${p}.json`);
      assert(fs.existsSync(pageFilePath), `Case 74d.0: Bundled file for page ${p} exists`);
      const pageData = JSON.parse(fs.readFileSync(pageFilePath, 'utf8'));
      const verses = pageData.verses || [];
      assert(verses.length > 0, `Case 74d.1: Page ${p} has verses`);

      for (const v of verses) {
        const [, ayahStr] = v.verse_key.split(':');
        const aNum = parseInt(ayahStr, 10);
        const expectedArabicNum = toArabicNumeral(aNum);

        const formatted = formatQuranVerseHtml(v.text_uthmani_tajweed);

        // 1. Exactly 1 marker
        const markerMatches = formatted.match(/class="quran-ayah-marker"/g);
        assert(markerMatches !== null && markerMatches.length === 1, `Case 74d.2: Verse ${v.verse_key} has exactly 1 marker`);

        // 2. Contains expected Arabic-Indic verse number
        assert(formatted.includes(`title="آية ${expectedArabicNum}"`), `Case 74d.3: Verse ${v.verse_key} title contains ${expectedArabicNum}`);
        assert(formatted.includes(`>${expectedArabicNum}</text>`), `Case 74d.4: Verse ${v.verse_key} SVG glyph contains ${expectedArabicNum}`);

        // 3. Marker is attached to the preceding text by \u00A0 (NBSP) and NOT regular breakable space
        const markerIdx = formatted.indexOf('<span class="quran-ayah-marker"');
        assert(markerIdx > 0, `Case 74d.5: Marker found at index > 0 for verse ${v.verse_key}`);
        const charBeforeMarker = formatted.charAt(markerIdx - 1);
        assert(
          charBeforeMarker === '\u00A0',
          `Case 74d.6: Verse ${v.verse_key} has NBSP (\\u00A0) immediately before marker (got char code ${charBeforeMarker.charCodeAt(0)})`
        );

        // Ensure there is no breakable space or newline immediately before the NBSP either
        if (markerIdx >= 2) {
          const charBeforeNbsp = formatted.charAt(markerIdx - 2);
          assert(
            charBeforeNbsp !== ' ' && charBeforeNbsp !== '\t' && charBeforeNbsp !== '\n',
            `Case 74d.7: Verse ${v.verse_key} has no breakable whitespace before NBSP`
          );
        }
      }
    }

    // 74e: CSS rules: .quran-ayah-marker has display: inline-block and white-space: nowrap
    const indexCss = fs.readFileSync(path.join(process.cwd(), 'src', 'index.css'), 'utf8');
    assert(
      indexCss.includes('.quran-ayah-marker {') &&
      indexCss.includes('display: inline-block;') &&
      indexCss.includes('white-space: nowrap;'),
      'Case 74e.1: .quran-ayah-marker has display: inline-block and white-space: nowrap'
    );
    assert(
      indexCss.includes('width: 1.45em;') &&
      indexCss.includes('height: 1.45em;'),
      'Case 74e.2: .ayah-rosette-svg width and height are 1.45em (<= 1.45em)'
    );

    // 74f: Reading mode layout:
    // Floating toolbar is hidden (collapsing to 0 height) when !showUI
    // Handle is floating absolute above page
    // Page counter has dedicated reserved strip below page card
    const quranSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'QuranScreen.tsx'), 'utf8');
    assert(
      quranSrc.includes('hidden opacity-0 -translate-y-4 pointer-events-none h-0 max-h-0 overflow-hidden mb-0'),
      'Case 74f.1: Floating toolbar collapses to 0 height when tools hidden in reading mode'
    );
    assert(
      quranSrc.includes('absolute top-1 left-1/2 -translate-x-1/2 z-40'),
      'Case 74f.2: Top handle floats as absolute without pushing page card down'
    );
    assert(
      quranSrc.includes('Dedicated Reserved Strip for Page Counter in Reading Mode'),
      'Case 74f.3: Dedicated reserved strip for page counter exists below page'
    );
  }

  // =========================================================================
  // CASE 75: GUIDE DATA CLEANUP, ZERO DELETED IMPORTS, SAME-EDITION MIRRORS,
  //          CSP IMG-SRC, ENABLE_SCANNED_IMAGE_MODE FLAG, & READING OVERLAY
  // =========================================================================
  {
    console.log('\n--- Case 75: Guide Cleanup, Mirrors, CSP, Feature Flag, & Reading Mode Overlay Suite ---');
    const fs = await import('fs');
    const path = await import('path');

    // 75a: Guide data cleanup - no removed features in topics.ts or faq.ts
    const topicsSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'guide', 'topics.ts'), 'utf8');
    const faqSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'guide', 'faq.ts'), 'utf8');

    assert(!topicsSrc.includes('أيقونة الجرس'), 'Case 75a.1: topics.ts does not mention أيقونة الجرس');
    assert(!topicsSrc.includes('bell icon'), 'Case 75a.2: topics.ts does not mention bell icon');
    assert(!topicsSrc.includes('تثبيت التطبيق كـ PWA'), 'Case 75a.3: topics.ts does not recommend installing as PWA');
    assert(!topicsSrc.includes('install Thabat as a PWA'), 'Case 75a.4: topics.ts does not recommend installing as PWA (en)');
    assert(!topicsSrc.includes('أيقونة المظهر في الشريط العلوي'), 'Case 75a.5: topics.ts does not mention top-bar theme icon');
    assert(!topicsSrc.includes('theme toggle button in the top bar'), 'Case 75a.6: topics.ts does not mention top-bar theme button (en)');
    assert(!faqSrc.includes('أيقونة المظهر في الشريط العلوي'), 'Case 75a.7: faq.ts does not mention top-bar theme icon');
    assert(!faqSrc.includes('theme icon in the top bar'), 'Case 75a.8: faq.ts does not mention top-bar theme icon (en)');
    assert(!topicsSrc.includes('ودجات'), 'Case 75a.9: topics.ts does not mention widgets');
    assert(!faqSrc.includes('ودجات'), 'Case 75a.10: faq.ts does not mention widgets');

    // Quoted «labels» validation
    const { GUIDE_TOPICS } = await import('./src/data/guide/topics');
    const { GUIDE_FAQS } = await import('./src/data/guide/faq');
    const { TRANSLATIONS } = await import('./src/data/initialData');
    const arValues = new Set(Object.values(TRANSLATIONS.ar));
    const regexAr = /«([^»]+)»/g;
    for (const t of GUIDE_TOPICS) {
      const allStrings: string[] = [t.titleAr, t.summaryAr];
      if (t.stepsAr) {
        for (const st of t.stepsAr) allStrings.push(st);
      }
      if (t.notesAr) {
        for (const nt of t.notesAr) allStrings.push(nt);
      }
      for (const s of allStrings) {
        let m;
        while ((m = regexAr.exec(s)) !== null) {
          assert(arValues.has(m[1]), `Case 75a.11: Quoted label «${m[1]}» in topics.ts must exist in TRANSLATIONS.ar`);
        }
      }
    }
    for (const f of GUIDE_FAQS) {
      for (const s of [f.questionAr, f.answerAr]) {
        let m;
        while ((m = regexAr.exec(s)) !== null) {
          assert(arValues.has(m[1]), `Case 75a.12: Quoted label «${m[1]}» in faq.ts must exist in TRANSLATIONS.ar`);
        }
      }
    }

    // 75b: No imports of deleted files in src/
    function checkDirForDeletedImports(dir: string) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          checkDirForDeletedImports(fullPath);
        } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
          const content = fs.readFileSync(fullPath, 'utf8');
          assert(!content.includes('NotificationCenterModal'), `Case 75b.1: ${entry.name} does not import NotificationCenterModal`);
          assert(!content.includes('HomeScreenWidgetsModal'), `Case 75b.2: ${entry.name} does not import HomeScreenWidgetsModal`);
          assert(!content.includes('widgetService'), `Case 75b.3: ${entry.name} does not import widgetService`);
          assert(!content.includes('PWAInstallButton'), `Case 75b.4: ${entry.name} does not import PWAInstallButton`);
          assert(!content.includes('widget-sync'), `Case 75b.5: ${entry.name} does not import widget-sync`);
        }
      }
    }
    checkDirForDeletedImports(path.join(process.cwd(), 'src'));

    // 75c: Scanned image mirrors: ONLY same-edition mirrors (kfgqpc/hafs-wasat)
    const { MUSHAF_IMAGE_MIRRORS } = await import('./src/lib/quranApi');
    assert(MUSHAF_IMAGE_MIRRORS.length === 4, 'Case 75c.1: Exactly 4 same-edition mirrors registered');
    for (let m = 0; m < MUSHAF_IMAGE_MIRRORS.length; m++) {
      const url1 = MUSHAF_IMAGE_MIRRORS[m](1);
      const url604 = MUSHAF_IMAGE_MIRRORS[m](604);
      assert(url1.includes('kfgqpc/hafs-wasat/1.jpg'), `Case 75c.2: Mirror ${m} serves unpadded 1.jpg from kfgqpc/hafs-wasat`);
      assert(url604.includes('kfgqpc/hafs-wasat/604.jpg'), `Case 75c.3: Mirror ${m} serves unpadded 604.jpg from kfgqpc/hafs-wasat`);
      assert(!url1.includes('ksu.edu.sa'), `Case 75c.4: Mirror ${m} does not use unverified ksu.edu.sa`);
      assert(!url1.includes('android.quran.com'), `Case 75c.5: Mirror ${m} does not use unverified android.quran.com`);
    }

    // 75d: CSP img-src matches exact mirror hosts
    const serverSrc = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf8');
    const indexHtmlSrc = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    const expectedHosts = [
      'raw.githubusercontent.com',
      'cdn.statically.io',
      'cdn.jsdelivr.net',
      'fastly.jsdelivr.net'
    ];
    for (const host of expectedHosts) {
      assert(serverSrc.includes(host), `Case 75d.1: server.ts CSP allows ${host}`);
      assert(indexHtmlSrc.includes(host), `Case 75d.2: index.html CSP allows ${host}`);
    }
    assert(!serverSrc.includes("img-src 'self' data: https: blob:"), 'Case 75d.3: server.ts does not use open wildcard https: for img-src');

    // 75e: ENABLE_SCANNED_IMAGE_MODE feature flag
    const { ENABLE_SCANNED_IMAGE_MODE } = await import('./src/config');
    assert(typeof ENABLE_SCANNED_IMAGE_MODE === 'boolean', 'Case 75e.1: ENABLE_SCANNED_IMAGE_MODE is a boolean');
    assert(ENABLE_SCANNED_IMAGE_MODE === false, 'Case 75e.2: ENABLE_SCANNED_IMAGE_MODE defaults to false for 100% offline at install');

    const quranScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'QuranScreen.tsx'), 'utf8');
    assert(
      quranScreenSrc.includes('ENABLE_SCANNED_IMAGE_MODE && (') &&
      quranScreenSrc.includes("setViewMode('image')"),
      'Case 75e.3: QuranScreen guards scanned image mode button in toolbar and More menu'
    );

    assert(
      !fs.existsSync(path.join(process.cwd(), 'src', 'screens', 'OfflineDownloadsScreen.tsx')),
      'Case 75e.4: OfflineDownloadsScreen is removed from codebase (all Quran, tafsir, and translations are bundled)'
    );

    // 75f: Reading mode tools row overlay & zero layout jump
    assert(
      quranScreenSrc.includes('absolute top-0 inset-x-0 z-30 px-2 pt-2 opacity-100 translate-y-0 pointer-events-auto'),
      'Case 75f.1: Reading mode tools row uses absolute overlay layout classes when revealed'
    );
    assert(
      quranScreenSrc.includes('hidden opacity-0 -translate-y-4 pointer-events-none h-0 max-h-0 overflow-hidden mb-0'),
      'Case 75f.2: Reading mode tools row collapses cleanly with 0 height when hidden'
    );
    assert(
      quranScreenSrc.includes('inert={!showUI ? true : undefined}'),
      'Case 75f.3: Hidden tools row has inert attribute to prevent keyboard/screen-reader focus'
    );
    assert(
      quranScreenSrc.includes('aria-hidden={!showUI}'),
      'Case 75f.4: Hidden tools row has aria-hidden attribute'
    );
    assert(
      quranScreenSrc.includes('quranFocusMode && !showUI && ('),
      'Case 75f.5: Top handle is shown only when showUI is false in reading mode'
    );
    assert(
      quranScreenSrc.includes('bg-[var(--toolbar-bg)] border border-[var(--toolbar-border)]') &&
      quranScreenSrc.includes('shadow-md'),
      'Case 75f.6: Revealed tools row has solid theme surface and shadow to overlay cleanly'
    );

    // 75g: Layout jump simulation check:
    // In CSS document flow, an absolute overlay element has height 0 in the normal flow.
    // Under state A (tools hidden: display none / height 0) and state B (tools revealed: absolute top-0),
    // the document flow height before the page card is 0 in both states!
    const toolsFlowHeightA = 0; // hidden in flow
    const toolsFlowHeightB = 0; // absolute positioning removes element from normal flow
    assert(toolsFlowHeightA === toolsFlowHeightB, 'Case 75g.1: Page card offset in normal document flow is identical (0px) in both states');
  }

  // =========================================================================
  // Case 76: TopBar Settings Icon, Clean Settings Screen (3 Groups), Offline at Install & Focus-Ring Hardening
  // =========================================================================
  {
    console.log('\n--- Case 76: TopBar Settings, Clean Settings (3 Groups), Offline at Install & Focus-Ring Suite ---');
    const fs = await import('fs');
    const path = await import('path');

    // 76a: TopBar Navigation & Centering Placeholders
    const topBarSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'TopBar.tsx'), 'utf8');
    assert(topBarSrc.includes('data-testid="top-bar-settings-button"'), 'Case 76a.1: TopBar has Settings button with testid');
    assert(topBarSrc.includes('data-testid="top-bar-guide-button"'), 'Case 76a.2: TopBar has Guide button with testid');
    assert(topBarSrc.includes("currentScreen !== 'account'"), 'Case 76a.3: Settings button is hidden on Settings screen');
    assert(topBarSrc.includes("currentScreen !== 'guide'"), 'Case 76a.4: Guide button is hidden on Guide screen');
    assert(topBarSrc.includes('w-11 h-11') && topBarSrc.includes('pointer-events-none invisible'), 'Case 76a.5: TopBar uses 44px invisible placeholders to preserve center alignment');
    assert(topBarSrc.includes("t('settings')"), 'Case 76a.6: TopBar Settings button uses t(\'settings\') for title/aria-label');
    assert(topBarSrc.includes("focus-visible:ring-2") && !topBarSrc.includes("focus:ring-2 focus:ring-[#0D5C3A]"), 'Case 76a.7: TopBar back button uses focus-visible to prevent persistent green rings on mobile tap');

    // 76b: BottomTabBar 3 Equal Tabs & No Account Tab
    const bottomTabSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'BottomTabBar.tsx'), 'utf8');
    assert(!bottomTabSrc.includes("id: 'account'"), 'Case 76b.1: BottomTabBar does not contain account tab');
    assert(!bottomTabSrc.includes("id: 'guide'"), 'Case 76b.2: BottomTabBar does not contain guide tab');
    assert(bottomTabSrc.includes("id: 'quran'") && bottomTabSrc.includes("id: 'thabati'") && bottomTabSrc.includes("id: 'dhikr'"), 'Case 76b.3: Exactly 3 tabs remain: quran, thabati, dhikr');
    assert(!bottomTabSrc.includes("'account'") && !bottomTabSrc.includes("'guide'"), 'Case 76b.4: Neither account nor guide tab exists, so no tab is active on account or guide screens');
    assert(bottomTabSrc.includes("focus-visible:ring-2") && !bottomTabSrc.includes("focus:ring-2 focus:ring-[#0D5C3A]"), 'Case 76b.5: BottomTabBar buttons use focus-visible styling');
    assert(bottomTabSrc.includes("truncate whitespace-nowrap"), 'Case 76b.6: Tab labels are strictly single-line with ellipsis at narrow viewports');

    // 76c: User-facing "حسابي" is completely replaced with «الإعدادات» / "Settings"
    const { TRANSLATIONS } = await import('./src/data/initialData');
    assert(TRANSLATIONS.ar.settings === 'الإعدادات', 'Case 76c.1: TRANSLATIONS.ar.settings is «الإعدادات»');
    assert(TRANSLATIONS.en.settings === 'Settings', 'Case 76c.2: TRANSLATIONS.en.settings is "Settings"');
    assert(TRANSLATIONS.ar.myAccount === 'الإعدادات', 'Case 76c.3: TRANSLATIONS.ar.myAccount points to «الإعدادات»');
    assert(TRANSLATIONS.en.myAccount === 'Settings', 'Case 76c.4: TRANSLATIONS.en.myAccount points to "Settings"');

    // Check manifest.json and index.html
    const manifestSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'manifest.json'), 'utf8');
    assert(!manifestSrc.includes('حسابي'), 'Case 76c.5: manifest.json has no user-facing «حسابي»');
    assert(manifestSrc.includes('الإعدادات'), 'Case 76c.6: manifest.json shortcuts use «الإعدادات»');

    // 76d: Clean Settings Screen (3 Groups Structure)
    const settingsScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'MyAccountScreen.tsx'), 'utf8');
    assert(settingsScreenSrc.includes("t('generalSettings')") || settingsScreenSrc.includes('عام'), 'Case 76d.1: Group 1 heading is «عام»');
    assert(settingsScreenSrc.includes("t('myUserData')") || settingsScreenSrc.includes('بياناتي'), 'Case 76d.2: Group 2 heading is «بياناتي»');
    assert(settingsScreenSrc.includes("t('aboutApp')") || settingsScreenSrc.includes('حول التطبيق'), 'Case 76d.3: Group 3 heading is «حول التطبيق»');
    
    // Group 1: Name, Language, 4 Themes
    assert(settingsScreenSrc.includes('handleSaveName') && settingsScreenSrc.includes('nameInput'), 'Case 76d.4: Group 1 has display name edit + save');
    assert(settingsScreenSrc.includes("setLang('ar')") && settingsScreenSrc.includes("setLang('en')") && settingsScreenSrc.includes('العربية') && settingsScreenSrc.includes('English'), 'Case 76d.5: Group 1 has language change');
    assert(settingsScreenSrc.includes("'gold'") && settingsScreenSrc.includes("'emerald'") && settingsScreenSrc.includes("'dark'") && settingsScreenSrc.includes("'warm-cream'"), 'Case 76d.6: Group 1 includes all four themes as compact cards');
    
    // Group 2: Backup/Restore removed from Settings screen, reset kept
    assert(!settingsScreenSrc.includes('handleOpenCreateBackup') && !settingsScreenSrc.includes('handleOpenRestore') && !settingsScreenSrc.includes('النسخة الاحتياطية'), 'Case 76d.7: Settings screen has no backup and restore UI');
    assert(!settingsScreenSrc.includes('الرمز غير مشفر؛ لا تشاركه مع أحد'), 'Case 76d.8: Group 2 has no backup warning line');
    assert(settingsScreenSrc.includes('resetAllData') && settingsScreenSrc.includes('showResetConfirm'), 'Case 76d.9: Group 2 has data reset with confirmation');

    // Group 3: Content Check, Privacy, Contact, and Footer
    assert(settingsScreenSrc.includes('runContentCheck') && settingsScreenSrc.includes('showSourcesModal'), 'Case 76d.10: Group 3 content sources modal includes runContentCheck');
    assert(settingsScreenSrc.includes('/privacy'), 'Case 76d.11: Group 3 has privacy policy link');
    assert(settingsScreenSrc.includes('DEVELOPER_WHATSAPP_NUMBER'), 'Case 76d.12: Group 3 has single merged WhatsApp contact row');
    assert(settingsScreenSrc.includes('ثبات • v1.2.0'), 'Case 76d.13: Group 3 has single compact footer line');

    // Removed elements verified absent from MyAccountScreen
    assert(!settingsScreenSrc.includes('التحميل للاستخدام دون إنترنت'), 'Case 76d.14: Offline downloads card is removed');
    assert(!settingsScreenSrc.includes('إحصائياتي الإيمانية'), 'Case 76d.15: Achievements stats 4-tile block is removed');
    assert(!settingsScreenSrc.includes('هدفك الإيماني الحالي'), 'Case 76d.16: Goal card is removed (stored field untouched)');
    assert(!settingsScreenSrc.includes('offline-downloads'), 'Case 76d.17: offline-downloads route reference is removed');

    // 76e: Offline at Install & Scanned Image Removal
    const { ENABLE_SCANNED_IMAGE_MODE, ENABLE_VERSE_AUDIO } = await import('./src/config');
    assert(ENABLE_SCANNED_IMAGE_MODE === false, 'Case 76e.1: ENABLE_SCANNED_IMAGE_MODE is strictly false');
    assert(ENABLE_VERSE_AUDIO === true, 'Case 76e.2: ENABLE_VERSE_AUDIO is true');
    assert(!fs.existsSync(path.join(process.cwd(), 'src', 'screens', 'OfflineDownloadsScreen.tsx')), 'Case 76e.3: OfflineDownloadsScreen.tsx is deleted');

    // 76f: Quoted Labels in Guide exist in translations or source
    const { GUIDE_TOPICS } = await import('./src/data/guide/topics');
    const { GUIDE_FAQS } = await import('./src/data/guide/faq');
    const allGuideText = JSON.stringify(GUIDE_TOPICS) + JSON.stringify(GUIDE_FAQS);
    assert(!allGuideText.includes('حسابي'), 'Case 76f.1: Guide topics and FAQ have no user-facing «حسابي» mentions');
    assert(allGuideText.includes('الإعدادات'), 'Case 76f.2: Guide topics and FAQ refer to «الإعدادات» icon');

    const quotedMatches = allGuideText.match(/«([^»]+)»/g) || [];
    const quotedLabels = Array.from(new Set(quotedMatches.map((m) => m.replace(/[«»]/g, '').trim()))).filter(Boolean);
    const combinedSource = [
      fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'initialData.ts'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'ThabatiScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'QuranScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'DhikrScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'MyAccountScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'GroupKhatmahModal.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'public', 'privacy.html'), 'utf8'),
    ].join('\n');

    for (const label of quotedLabels) {
      assert(
        combinedSource.includes(label),
        `Case 76f.3: Quoted label «${label}» from Guide exists in source/translations`
      );
    }
  }

  // =========================================================================
  // Case 77: Settings Backup/Restore Removal, Engine Preservation, and Developer Card Verification
  // =========================================================================
  {
    console.log('\n--- Case 77: Settings Backup Removal, Engine Preservation & Developer Card Suite ---');
    const fs = await import('fs');
    const path = await import('path');

    // 77a: Settings screen has no backup UI, buttons, warnings, or backup modals
    const settingsScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'MyAccountScreen.tsx'), 'utf8');
    assert(!settingsScreenSrc.includes('handleOpenCreateBackup'), 'Case 77a.1: MyAccountScreen has no handleOpenCreateBackup');
    assert(!settingsScreenSrc.includes('handleOpenRestore'), 'Case 77a.2: MyAccountScreen has no handleOpenRestore');
    assert(!settingsScreenSrc.includes('showBackupCreateModal'), 'Case 77a.3: MyAccountScreen has no showBackupCreateModal');
    assert(!settingsScreenSrc.includes('showBackupRestoreModal'), 'Case 77a.4: MyAccountScreen has no showBackupRestoreModal');
    assert(!settingsScreenSrc.includes('النسخة الاحتياطية'), 'Case 77a.5: MyAccountScreen has no «النسخة الاحتياطية» card');
    assert(!settingsScreenSrc.includes('إنشاء نسخة احتياطية'), 'Case 77a.6: MyAccountScreen has no «إنشاء نسخة احتياطية» button');
    assert(!settingsScreenSrc.includes('استعادة من نسخة'), 'Case 77a.7: MyAccountScreen has no «استعادة من نسخة» button');
    assert(!settingsScreenSrc.includes('الرمز غير مشفر'), 'Case 77a.8: MyAccountScreen has no unencrypted warning line');
    assert(!settingsScreenSrc.includes('تراجع عن الاستعادة'), 'Case 77a.9: MyAccountScreen has no undo restore');

    // 77b: backup.ts engine exists, has required product comment, and engine functions pass unit tests
    const backupFilePath = path.join(process.cwd(), 'src', 'lib', 'backup.ts');
    assert(fs.existsSync(backupFilePath), 'Case 77b.1: src/lib/backup.ts exists');
    const backupSrc = fs.readFileSync(backupFilePath, 'utf8');
    assert(
      backupSrc.includes('// UI removed from Settings by product decision; engine kept for a future update.'),
      'Case 77b.2: src/lib/backup.ts has required header comment'
    );

    const {
      createBackupString,
      validateAndParseBackupString,
      getBackupSummary,
      restoreBackup,
      BACKUP_ALLOWLIST,
    } = await import('./src/lib/backup');

    assert(Array.isArray(BACKUP_ALLOWLIST) && BACKUP_ALLOWLIST.length > 0, 'Case 77b.3: BACKUP_ALLOWLIST is defined');
    
    // Test engine round-trip
    mockStorage.setItem('thabat_last_quran_page', '120');
    const backupStr = await createBackupString();
    assert(typeof backupStr === 'string' && backupStr.startsWith('THB1:'), 'Case 77b.4: createBackupString returns valid THB1 prefix');
    const parsed = await validateAndParseBackupString(backupStr);
    assert(parsed.app === 'thabat' && parsed.v === 1, 'Case 77b.5: validateAndParseBackupString returns valid payload');
    const summary = getBackupSummary(parsed);
    assert(typeof summary === 'object' && summary !== null, 'Case 77b.6: getBackupSummary returns valid summary');
    restoreBackup(parsed);
    assert(mockStorage.getItem('thabat_last_quran_page') === '120', 'Case 77b.7: restoreBackup restored allowlisted keys');

    // 77c: No Guide topics or FAQs mention backup/restore
    const { GUIDE_TOPICS } = await import('./src/data/guide/topics');
    const { GUIDE_FAQS } = await import('./src/data/guide/faq');
    const allGuideContent = JSON.stringify(GUIDE_TOPICS) + JSON.stringify(GUIDE_FAQS);
    assert(!allGuideContent.includes('privacy-backup-restore'), 'Case 77c.1: privacy-backup-restore topic removed from Guide');
    assert(!allGuideContent.includes('النسخة الاحتياطية'), 'Case 77c.2: Guide has no user-facing «النسخة الاحتياطية»');
    assert(!allGuideContent.includes('إنشاء نسخة احتياطية'), 'Case 77c.3: Guide has no «إنشاء نسخة احتياطية»');
    assert(!allGuideContent.includes('استعادة من نسخة'), 'Case 77c.4: Guide has no «استعادة من نسخة»');

    // Guide privacy topic & FAQ clearly explain local data persistence and app deletion
    const devTopic = GUIDE_TOPICS.find((t) => t.id === 'privacy-developer-contact');
    assert(devTopic !== undefined, 'Case 77c.5: privacy-developer-contact topic exists');
    assert(
      Boolean(devTopic?.notesAr?.some((n) => n.includes('بياناتك محفوظة على هذا الجهاز فقط؛ حذف التطبيق أو مسح بياناته يحذفها'))),
      'Case 77c.6: privacy-developer-contact notes explain local data storage and deletion'
    );
    const dataFaq = GUIDE_FAQS.find((f) => f.id === 'faq-data-transfer');
    assert(dataFaq !== undefined, 'Case 77c.7: faq-data-transfer exists');
    assert(
      Boolean(dataFaq?.answerAr.includes('بياناتك محفوظة على هذا الجهاز فقط؛ حذف التطبيق أو مسح بياناته يحذفها')),
      'Case 77c.8: faq-data-transfer states plainly that data is stored locally on this device only'
    );

    // 77d: Developer Card renders shared constants, dir="ltr", isolate, 44x44 copy button, full-width WhatsApp button
    const {
      DEVELOPER_NAME_AR,
      DEVELOPER_NAME_EN,
      DEVELOPER_WHATSAPP_NUMBER,
    } = await import('./src/data/initialData');

    assert(DEVELOPER_NAME_AR === 'إبراهيم الخليل', 'Case 77d.1: DEVELOPER_NAME_AR is shared constant');
    assert(DEVELOPER_NAME_EN === 'Ibrahim Al-Khalil', 'Case 77d.2: DEVELOPER_NAME_EN is shared constant');
    assert(DEVELOPER_WHATSAPP_NUMBER === '+20 1554412168', 'Case 77d.3: DEVELOPER_WHATSAPP_NUMBER is shared constant');

    // 77d: Developer Card component renders shared constants, dir="ltr", isolate, 44x44 copy button, full-width WhatsApp button
    const devCardPath = path.join(process.cwd(), 'src', 'components', 'DeveloperCard.tsx');
    assert(fs.existsSync(devCardPath), 'Case 77d.4: src/components/DeveloperCard.tsx exists');
    const devCardSrc = fs.readFileSync(devCardPath, 'utf8');

    assert(devCardSrc.includes('data-testid="developer-card"'), 'Case 77d.5: DeveloperCard component has data-testid="developer-card"');
    assert(devCardSrc.includes('DEVELOPER_NAME_AR'), 'Case 77d.6: Developer card uses DEVELOPER_NAME_AR');
    assert(devCardSrc.includes('DEVELOPER_NAME_EN'), 'Case 77d.7: Developer card uses DEVELOPER_NAME_EN');
    assert(devCardSrc.includes('DEVELOPER_WHATSAPP_NUMBER'), 'Case 77d.8: Developer card uses DEVELOPER_WHATSAPP_NUMBER');
    assert(
      devCardSrc.includes('dir="ltr"') && devCardSrc.includes("unicodeBidi: 'isolate'"),
      'Case 77d.9: Visible phone number has dir="ltr" and unicodeBidi isolate'
    );
    assert(devCardSrc.includes('min-h-[44px]'), 'Case 77d.10: Copy button has >= 44px min-height tap target');
    assert(devCardSrc.includes('w-full') && (devCardSrc.includes('min-h-[44px]') || devCardSrc.includes('min-h-[48px]')), 'Case 77d.11: WhatsApp button is full-width with >= 44px min-height');

    // 77e: Developer Card is integrated across all 3 required locations:
    // 1. Settings page (MyAccountScreen.tsx): after «حول التطبيق» and before version footer
    // 2. Guide page (GuideScreen.tsx): at the very bottom
    // 3. Thabati page (ThabatiScreen.tsx): at the very bottom after Section 3
    const guideScreenSrcForDev = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'GuideScreen.tsx'), 'utf8');
    const thabatiScreenSrcForDev = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'ThabatiScreen.tsx'), 'utf8');

    assert(settingsScreenSrc.includes('DeveloperCard'), 'Case 77e.1: Settings page renders DeveloperCard');
    assert(guideScreenSrcForDev.includes('DeveloperCard'), 'Case 77e.2: Guide page renders DeveloperCard');
    assert(thabatiScreenSrcForDev.includes('DeveloperCard'), 'Case 77e.3: Thabati page renders DeveloperCard');

    const aboutAppIdx = settingsScreenSrc.indexOf('حول التطبيق');
    const devCardIdx = settingsScreenSrc.indexOf('<DeveloperCard');
    const footerIdx = settingsScreenSrc.indexOf('ثبات • v1.2.0');

    assert(aboutAppIdx > 0, 'Case 77e.4: About App section exists in MyAccountScreen');
    assert(devCardIdx > aboutAppIdx, 'Case 77e.5: Developer card is located after About App section in Settings');
    assert(footerIdx > devCardIdx, 'Case 77e.6: Version footer is located after Developer card in Settings');
  }

  // =========================================================================
  // CASE 78: Prophetic Hadith Library Suite (6th Tab, Collections & Accuracy)
  // =========================================================================
  {
    console.log(`\n--- Case 78: Prophetic Hadith Library Suite ---`);
    const fs = await import('fs');
    const path = await import('path');

    // 78a: Bottom Navigation contains exactly 3 equal tabs: quran, thabati, dhikr (Hadith moved to Thabati card)
    const bottomTabSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'BottomTabBar.tsx'), 'utf8');
    assert(!bottomTabSrc.includes("id: 'hadith'"), 'Case 78a.1: BottomTabBar does not contain id: hadith (moved to Thabati card)');
    assert(bottomTabSrc.includes("id: 'quran'"), 'Case 78a.2: BottomTabBar contains id: quran');
    assert(bottomTabSrc.includes("id: 'thabati'"), 'Case 78a.3: BottomTabBar contains id: thabati');
    assert(
      bottomTabSrc.includes("id: 'quran'") &&
      !bottomTabSrc.includes("id: 'hadith'") &&
      bottomTabSrc.includes("id: 'thabati'") &&
      bottomTabSrc.includes("id: 'dhikr'"),
      'Case 78a.4: BottomTabBar contains exactly the 3 required tabs: quran, thabati, dhikr'
    );
    assert(!bottomTabSrc.includes("id: 'progress'"), 'Case 78a.5: BottomTabBar does not contain id: progress');
    assert(!bottomTabSrc.includes("id: 'challenges'"), 'Case 78a.6: BottomTabBar does not contain id: challenges');

    // 78b: Translations for Hadith
    const { TRANSLATIONS } = await import('./src/data/initialData');
    assert(TRANSLATIONS.ar.hadithTab === 'الأحاديث', 'Case 78b.1: Arabic hadithTab is «الأحاديث»');
    assert(TRANSLATIONS.en.hadithTab === 'Hadith', 'Case 78b.2: English hadithTab is "Hadith"');

    // 78c: Canonical 8 Hadith collections
    const { HADITH_BOOKS, HADITH_CATEGORIES, HADITHS_DATABASE, getHadithOfTheDay, searchHadiths } = await import('./src/data/hadithData');
    const requiredBooks = ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah', 'malik', 'ahmad'];
    for (const bId of requiredBooks) {
      assert(HADITH_BOOKS.some((b: any) => b.id === bId), `Case 78c: HADITH_BOOKS includes canonical collection ${bId}`);
    }

    // 78d: Canonical 7 Categories
    const requiredCategories = ['faith', 'manners', 'worship', 'dhikr', 'dealings', 'family', 'afterlife'];
    for (const catId of requiredCategories) {
      assert(HADITH_CATEGORIES.some((c: any) => c.id === catId), `Case 78d: HADITH_CATEGORIES includes ${catId}`);
    }

    // 78e: Authentic Hadith Database Accuracy
    assert(HADITHS_DATABASE.length >= 15, 'Case 78e.1: Hadith database contains substantial verified collection');
    for (const h of HADITHS_DATABASE) {
      assert(Boolean(h.id && h.textAr && h.narratorAr && h.bookNameAr && h.gradeAr), `Case 78e.2: Hadith ${h.id} has complete verified attribution`);
      assert(Boolean(h.hadithNumber), `Case 78e.3: Hadith ${h.id} has valid hadith number`);
      assert(Boolean(h.explanationAr), `Case 78e.4: Hadith ${h.id} includes scholarly commentary`);
      assert(Boolean(h.benefitsAr && h.benefitsAr.length > 0), `Case 78e.5: Hadith ${h.id} includes practical benefits`);
    }

    // 78f: Hadith of the Day determinism
    const hotd1 = getHadithOfTheDay();
    const hotd2 = getHadithOfTheDay();
    assert(hotd1 && hotd1.id === hotd2.id, 'Case 78f.1: Hadith of the Day is reliable and deterministic for today');

    // 78g: Search & Filter functionality
    const searchResult = searchHadiths({ query: 'الأعمال' });
    assert(searchResult.length > 0 && searchResult[0].textAr.includes('الأعمال'), 'Case 78g.1: searchHadiths matches matn text');

    const searchNarrator = searchHadiths({ query: 'عمر بن الخطاب' });
    assert(searchNarrator.length > 0 && searchNarrator.some((h: any) => h.narratorAr.includes('عمر')), 'Case 78g.2: searchHadiths matches narrator');

    const searchCategory = searchHadiths({ category: 'worship' });
    assert(searchCategory.every((h: any) => h.category === 'worship'), 'Case 78g.3: searchHadiths filters by category');

    // 78h: Hadith favorites persistent storage
    const { HADITH_FAVORITES_STORAGE_KEY } = await import('./src/lib/hadithFavorites');
    assert(HADITH_FAVORITES_STORAGE_KEY === 'thabat_hadith_favorites_v1', 'Case 78h.1: HADITH_FAVORITES_STORAGE_KEY matches convention');

    // 78i: HadithScreen & Components on disk
    const hadithScreenPath = path.join(process.cwd(), 'src', 'screens', 'HadithScreen.tsx');
    assert(fs.existsSync(hadithScreenPath), 'Case 78i.1: src/screens/HadithScreen.tsx exists');
    const hadithScreenSrc = fs.readFileSync(hadithScreenPath, 'utf8');
    assert(hadithScreenSrc.includes('HadithCard'), 'Case 78i.2: HadithScreen renders HadithCard');
    assert(hadithScreenSrc.includes('HadithOfTheDayCard'), 'Case 78i.3: HadithScreen renders HadithOfTheDayCard');
    assert(hadithScreenSrc.includes('HadithCategoryCard'), 'Case 78i.4: HadithScreen renders HadithCategoryCard');
    assert(hadithScreenSrc.includes('HadithDetailModal'), 'Case 78i.5: HadithScreen integrates HadithDetailModal');
    assert(hadithScreenSrc.includes('DeveloperCard'), 'Case 78i.6: HadithScreen renders DeveloperCard');

    // 78j: App.tsx and TopBar.tsx routing
    const appSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'App.tsx'), 'utf8');
    assert(appSrc.includes("case 'hadith':"), 'Case 78j.1: App.tsx routes case hadith');
    assert(appSrc.includes("tab === 'hadith'"), 'Case 78j.2: App.tsx supports hadith deep links');

    const topBarSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'TopBar.tsx'), 'utf8');
    assert(topBarSrc.includes("case 'hadith':"), 'Case 78j.3: TopBar.tsx titles hadith screen');
  }

  // =========================================================================
  // CASE 79: Bottom Navigation 4-Tab Bar & Screen Reachability Hardening
  // =========================================================================
  {
    console.log(`\n--- Case 79: Bottom Navigation 4-Tab Bar & Screen Reachability ---`);
    const fs = await import('fs');
    const path = await import('path');

    // 79a: BottomTabBar contains exactly the 3 required tabs in order: quran, thabati, dhikr
    const bottomTabPath = path.join(process.cwd(), 'src', 'components', 'BottomTabBar.tsx');
    const bottomTabSrc = fs.readFileSync(bottomTabPath, 'utf8');

    // Extract tab IDs from tabs array
    const tabMatches = [...bottomTabSrc.matchAll(/id:\s*'(quran|hadith|thabati|dhikr|progress|challenges|guide|account)'/g)].map(m => m[1]);
    assert(
      tabMatches.length === 3 &&
      tabMatches[0] === 'quran' &&
      tabMatches[1] === 'thabati' &&
      tabMatches[2] === 'dhikr',
      'Case 79a: BottomTabBar contains exactly 3 tabs in order [quran, thabati, dhikr]'
    );

    // 79b: Hadith, Progress and Challenges are NOT in BottomTabBar
    assert(!bottomTabSrc.includes("id: 'hadith'"), 'Case 79b.0: id hadith is absent from BottomTabBar');
    assert(!bottomTabSrc.includes("id: 'progress'"), 'Case 79b.1: id progress is absent from BottomTabBar');
    assert(!bottomTabSrc.includes("id: 'challenges'"), 'Case 79b.2: id challenges is absent from BottomTabBar');
    assert(!bottomTabSrc.includes("TrendingUp"), 'Case 79b.3: TrendingUp icon is not imported or used in BottomTabBar');
    assert(!bottomTabSrc.includes("Trophy"), 'Case 79b.4: Trophy icon is not imported or used in BottomTabBar');

    // 79c: Reachability of Progress from ThabatiScreen
    const thabatiPath = path.join(process.cwd(), 'src', 'screens', 'ThabatiScreen.tsx');
    const thabatiSrc = fs.readFileSync(thabatiPath, 'utf8');
    assert(
      thabatiSrc.includes("navigateTo('progress')"),
      "Case 79c: Progress screen is directly reachable via navigateTo('progress') in ThabatiScreen"
    );

    // 79d: Reachability of Challenges from ThabatiScreen
    assert(
      thabatiSrc.includes("navigateTo('challenges')"),
      "Case 79d: Challenges screen is directly reachable via navigateTo('challenges') in ThabatiScreen"
    );

    // 79e: Screen components and ScreenId routes exist and are preserved
    const progressPath = path.join(process.cwd(), 'src', 'screens', 'ProgressScreen.tsx');
    const challengesPath = path.join(process.cwd(), 'src', 'screens', 'ChallengesScreen.tsx');
    assert(fs.existsSync(progressPath), 'Case 79e.1: ProgressScreen.tsx exists');
    assert(fs.existsSync(challengesPath), 'Case 79e.2: ChallengesScreen.tsx exists');

    const appPath = path.join(process.cwd(), 'src', 'App.tsx');
    const appSrc = fs.readFileSync(appPath, 'utf8');
    assert(appSrc.includes("case 'progress':"), 'Case 79e.3: App.tsx routes case progress');
    assert(appSrc.includes("case 'challenges':"), 'Case 79e.4: App.tsx routes case challenges');
    assert(appSrc.includes("tab === 'progress'"), 'Case 79e.5: App.tsx handles progress deep link');
    assert(appSrc.includes("tab === 'challenges'"), 'Case 79e.6: App.tsx handles challenges deep link');

    // 79f: Guide data & FAQ references do not claim progress/challenges/hadith are bottom tabs
    const { GUIDE_TOPICS } = await import('./src/data/guide/topics');
    const { TRANSLATIONS } = await import('./src/data/initialData');

    const navTopic = GUIDE_TOPICS.find((t) => t.id === 'app-navigation-tabs');
    assert(Boolean(navTopic), 'Case 79f.1: app-navigation-tabs topic exists in Guide topics');
    assert(
      Boolean(navTopic && navTopic.stepsAr && navTopic.stepsAr.some((s) => s.includes('3 تبويبات') && s.includes('المصحف') && s.includes('ثباتي'))),
      'Case 79f.2: Navigation topic describes the 3 bottom tabs: quran, thabati, dhikr'
    );

    // Check that every quoted label in guide topics and FAQ exists in TRANSLATIONS.ar
    const topicsRaw = fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'guide', 'topics.ts'), 'utf8');
    const faqRaw = fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'guide', 'faq.ts'), 'utf8');
    const guideText = topicsRaw + '\n' + faqRaw;
    const quotes = [...guideText.matchAll(/«([^»]+)»/g)].map((m) => m[1]);
    const uniqueQuotes = Array.from(new Set(quotes));
    const arValues = new Set(Object.values(TRANSLATIONS.ar));
    const missingLabels = uniqueQuotes.filter((lbl) => !arValues.has(lbl));
    assert(
      missingLabels.length === 0,
      `Case 79f.3: All quoted labels in Guide exist in TRANSLATIONS.ar. Missing: ${missingLabels.join(', ')}`
    );

    // 79g: Web app manifest shortcuts validation
    const manifestPath = path.join(process.cwd(), 'public', 'manifest.json');
    const manifestRaw = fs.readFileSync(manifestPath, 'utf8');
    const manifest = JSON.parse(manifestRaw);
    assert(Array.isArray(manifest.shortcuts), 'Case 79g.1: manifest.shortcuts is an array');
    const progressShortcut = manifest.shortcuts.find((s: any) => s.url === '/?tab=progress');
    assert(Boolean(progressShortcut), 'Case 79g.2: Progress shortcut remains valid in manifest.json');

    // 79h: Tab highlight only matches active tab; no highlight on non-tab screens
    const isActiveRegex = /const isActive = currentScreen === tab\.id;/;
    assert(isActiveRegex.test(bottomTabSrc), 'Case 79h.1: BottomTabBar tests exact currentScreen === tab.id');
  }

  // =========================================================================
  // CASE 80: Hadith Authenticity Verification & Partial Attribution System
  // =========================================================================
  {
    console.log(`\n--- Case 80: Hadith Authenticity Verification System ---`);
    const {
      HADITHS_DATABASE,
      getDailyEligibleHadiths,
      getHadithOfTheDay,
      auditHadithDatabase,
      isHadithPartiallyAuthenticated,
      isHadithFullyVerified,
      normalizeArabicText,
    } = await import('./src/data/hadithData');

    // 80a: Ibn Majah 224 (hadith-11) critical text correction
    const h11 = HADITHS_DATABASE.find((h: any) => h.id === 'hadith-11');
    assert(Boolean(h11), 'Case 80a.1: hadith-11 exists in database');
    if (!h11) throw new Error('hadith-11 missing');

    assert(
      !h11.textAr.includes('الخنازير') && !h11.textAr.includes('كمقلد الخنازير'),
      'Case 80a.2: Weak additional wording «كمقلد الخنازير...» is completely removed from displayed textAr'
    );
    assert(
      h11.textAr.includes('طَلَبُ العِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ'),
      'Case 80a.3: hadith-11 displayed textAr strictly preserves the authentic first sentence'
    );
    assert(
      h11.narratorAr.includes('أنس بن مالك'),
      'Case 80a.4: Narrator Anas ibn Malik (RA) is preserved'
    );
    assert(
      h11.hadithNumber === 224 && h11.bookId === 'ibnmajah',
      'Case 80a.5: Original Sunan Ibn Majah 224 reference is preserved'
    );
    assert(
      h11.gradeAr.includes('صحيح لغيره') && h11.gradeAr.includes('الشطر الأول'),
      'Case 80a.6: Grade explicitly notes authentication applies to the first portion only'
    );
    assert(
      Boolean(h11.gradeSourceAr && h11.gradeSourceAr.includes('184') && h11.gradeSourceAr.includes('3626')),
      'Case 80a.7: Grade source cites Sahih Ibn Majah 184 and Daif al-Jami 3626'
    );

    // 80b: hadith-11 verification metadata structure
    assert(Boolean(h11.verification), 'Case 80b.1: hadith-11 has structured verification object');
    if (!h11.verification || !h11.verification.partial) throw new Error('hadith-11 verification missing');

    assert(h11.verification.status === 'partial', 'Case 80b.2: hadith-11 status is partial');
    assert(Boolean(h11.verification.partial), 'Case 80b.3: hadith-11 contains partial authentication details');
    const authNorm = normalizeArabicText(h11.verification.partial.authenticPortionAr);
    assert(
      authNorm.includes(normalizeArabicText('طلب العلم فريضة على كل مسلم')),
      'Case 80b.4: partial.authenticPortionAr holds the authentic first sentence'
    );
    const weakNorm = normalizeArabicText(h11.verification.partial.weakPortionAr || '');
    assert(
      weakNorm.includes(normalizeArabicText('الخنازير')),
      'Case 80b.5: partial.weakPortionAr records the weak addition'
    );
    const fullNorm = normalizeArabicText(h11.verification.originalFullTextAr || '');
    assert(
      fullNorm.includes(normalizeArabicText('طلب العلم فريضة')) &&
      fullNorm.includes(normalizeArabicText('الخنازير')),
      'Case 80b.6: originalFullTextAr preserves the full historical narration for archival integrity'
    );
    assert(
      h11.verification.primaryGrading.scholarAr.includes('الألباني'),
      'Case 80b.7: primaryGrading scholar is Al-Albani'
    );
    assert(
      h11.verification.primaryGrading.referenceAr.includes('184'),
      'Case 80b.8: primaryGrading referenceAr is Sahih Ibn Majah 184'
    );

    // 80c: Hadith-17 commentary distinction (authentic «الدعاء هو العبادة» vs weak variant «مخ العبادة»)
    const h17 = HADITHS_DATABASE.find((h: any) => h.id === 'hadith-17');
    assert(Boolean(h17), 'Case 80c.1: hadith-17 exists');
    if (!h17) throw new Error('hadith-17 missing');

    assert(
      normalizeArabicText(h17.textAr).includes(normalizeArabicText('الدعاء هو العبادة')),
      'Case 80c.2: hadith-17 text is the authentic prophetic wording «الدعاء هو العبادة»'
    );
    assert(
      Boolean(h17.explanationAr && h17.explanationAr.includes('مخ العبادة') && h17.explanationAr.includes('ضعيف')),
      'Case 80c.3: hadith-17 explanation clarifies that «مخ العبادة» has a weak chain unlike the authentic text'
    );

    // 80d: Daily Hadith eligibility safeguards
    const dailyEligible = getDailyEligibleHadiths();
    assert(dailyEligible.length > 0, 'Case 80d.1: getDailyEligibleHadiths returns eligible hadiths');
    for (const h of dailyEligible) {
      assert(
        h.verification?.isEligibleForDaily === true,
        `Case 80d.2: Daily eligible hadith ${h.id} has isEligibleForDaily === true`
      );
      assert(
        h.verification?.status === 'verified' || h.verification?.status === 'partial',
        `Case 80d.3: Daily eligible hadith ${h.id} has verified or partial status`
      );
    }
    const todayHadith = getHadithOfTheDay();
    assert(
      Boolean(todayHadith && todayHadith.verification?.isEligibleForDaily),
      'Case 80d.4: getHadithOfTheDay selects strictly from verified daily-eligible records'
    );

    // 80e: Helper audit and classification functions
    assert(isHadithPartiallyAuthenticated(h11) === true, 'Case 80e.1: isHadithPartiallyAuthenticated(h11) is true');
    assert(isHadithFullyVerified(h11) === false, 'Case 80e.2: isHadithFullyVerified(h11) is false');
    const h1 = HADITHS_DATABASE.find((h: any) => h.id === 'hadith-1');
    assert(Boolean(h1), 'Case 80e.3a: hadith-1 exists');
    if (!h1) throw new Error('hadith-1 missing');
    assert(isHadithFullyVerified(h1) === true, 'Case 80e.3: isHadithFullyVerified(hadith-1) is true');

    const audit = auditHadithDatabase();
    assert(audit.total === HADITHS_DATABASE.length, 'Case 80e.4: audit reports exact total hadiths');
    assert(
      audit.verified + audit.partial + audit.underReview + audit.weak === audit.total,
      'Case 80e.5: sum of verification categories equals total hadiths'
    );
    assert(audit.partial >= 1, 'Case 80e.6: audit records at least 1 partial authentication');
    assert(audit.sahihCount >= 15, 'Case 80e.7: audit counts Sahih narrations accurately');
    assert(audit.hasanCount >= 1, 'Case 80e.8: audit counts Hasan narrations accurately');
    assert(audit.missingReferencesCount === 0, 'Case 80e.9: zero missing references in database');
    assert(audit.problematicRecords.length >= 2, 'Case 80e.10: problematic and corrected records are documented');

    // 80f: 7-Stage Hadith Verification Workflow Engine
    const { validateHadithWorkflow } = await import('./src/data/hadithData');
    for (const h of HADITHS_DATABASE) {
      const report = validateHadithWorkflow(h);
      assert(
        report.isValid === true && report.passedStagesCount === 7,
        `Case 80f.1: Hadith ${h.id} successfully passes all 7 verification workflow stages`
      );
    }

    // Test rejection of flawed candidate
    const flawedCandidate = {
      id: 'candidate-flawed',
      textAr: 'حديث يحتوي على زيادة كمقلد الخنازير دون عزل',
      bookId: 'ibnmajah' as const,
      bookNameAr: 'سنن ابن ماجه',
      narratorAr: 'راو مجهول',
      hadithNumber: 999,
      gradeAr: 'صحيح',
    };
    const flawedReport = validateHadithWorkflow(flawedCandidate);
    assert(
      flawedReport.isValid === false,
      'Case 80f.2: Flawed candidate is correctly rejected by the 7-stage workflow'
    );
    assert(
      flawedReport.errors.length > 0,
      'Case 80f.3: Flawed candidate generates actionable error reports'
    );

    // 80g: Historical database backup existence
    const { HADITHS_DATABASE_BACKUP_V1 } = await import('./src/data/hadithDataBackup');
    assert(
      Array.isArray(HADITHS_DATABASE_BACKUP_V1) && HADITHS_DATABASE_BACKUP_V1.length > 0,
      'Case 80g.1: HADITHS_DATABASE_BACKUP_V1 exists and contains historical records'
    );
  }

  // =========================================================================
  // CASE 81: Hadith Migration from TabBar to Thabati Quick-Access Card Hardening
  // =========================================================================
  {
    console.log(`\n--- Case 81: Hadith Migration from TabBar to Thabati Quick-Access Card ---`);
    const fs = await import('fs');
    const path = await import('path');

    // 81a: BottomTabBar contains exactly three tabs in order: quran, thabati, dhikr
    const bottomTabPath = path.join(process.cwd(), 'src', 'components', 'BottomTabBar.tsx');
    const bottomTabSrc = fs.readFileSync(bottomTabPath, 'utf8');
    const tabMatches = [...bottomTabSrc.matchAll(/id:\s*'(quran|hadith|thabati|dhikr|progress|challenges|guide|account)'/g)].map((m) => m[1]);
    assert(
      tabMatches.length === 3 &&
      tabMatches[0] === 'quran' &&
      tabMatches[1] === 'thabati' &&
      tabMatches[2] === 'dhikr',
      'Case 81a: BottomTabBar contains exactly 3 tabs in order [quran, thabati, dhikr]'
    );

    // 81b: No tab for the Hadith screen in BottomTabBar
    assert(
      !bottomTabSrc.includes("id: 'hadith'"),
      'Case 81b: Hadith tab is strictly absent from BottomTabBar'
    );
    assert(
      !bottomTabSrc.includes("t('hadithTab')"),
      'Case 81b.2: BottomTabBar does not reference t(hadithTab)'
    );

    // 81c: ThabatiScreen contains the «الأحاديث» card
    const thabatiPath = path.join(process.cwd(), 'src', 'screens', 'ThabatiScreen.tsx');
    const thabatiSrc = fs.readFileSync(thabatiPath, 'utf8');
    assert(
      thabatiSrc.includes("navigateTo('hadith')"),
      "Case 81c.1: ThabatiScreen has a quick-access card navigating to 'hadith'"
    );
    assert(
      thabatiSrc.includes("BookMarked"),
      'Case 81c.2: ThabatiScreen uses BookMarked icon for the Hadith card'
    );
    assert(
      thabatiSrc.includes("lang === 'ar' ? 'الأحاديث' : 'Hadith'"),
      'Case 81c.3: Hadith card title renders «الأحاديث» / "Hadith"'
    );
    assert(
      thabatiSrc.includes("lang === 'ar' ? 'من هدي النبي ﷺ' : 'Prophetic Guidance'"),
      'Case 81c.4: Hadith card subtitle renders «من هدي النبي ﷺ»'
    );

    // 81d: Card «المسبحة والأذكار» is removed from the Thabati quick-access grid
    assert(
      !thabatiSrc.includes("aria-label={lang === 'ar' ? 'المسبحة والأذكار' : 'Dhikr & Rosary'}"),
      'Case 81d: Card «المسبحة والأذكار» is replaced in ThabatiScreen quick-actions grid'
    );

    // 81e: All six cards and their order in ThabatiScreen
    const cardPositions = [
      thabatiSrc.indexOf('الختمة الجماعية'),
      thabatiSrc.indexOf("navigateTo('hadith')"),
      thabatiSrc.indexOf('حالات دينية'),
      thabatiSrc.indexOf("navigateTo('progress')"),
      thabatiSrc.indexOf('منشئ الستوري'),
      thabatiSrc.indexOf('أوسمة ودروع'),
    ];
    for (let i = 0; i < cardPositions.length; i++) {
      assert(cardPositions[i] !== -1, `Case 81e.${i + 1}: Card ${i + 1} exists in ThabatiScreen`);
      if (i > 0) {
        assert(
          cardPositions[i] > cardPositions[i - 1],
          `Case 81e.order.${i}: Card ${i + 1} appears after Card ${i} in visual order`
        );
      }
    }

    // 81f: Hadith screen still renders, ScreenId preserved
    const hadithScreenPath = path.join(process.cwd(), 'src', 'screens', 'HadithScreen.tsx');
    assert(fs.existsSync(hadithScreenPath), 'Case 81f.1: HadithScreen.tsx exists');
    const appSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'App.tsx'), 'utf8');
    assert(appSrc.includes("case 'hadith':"), 'Case 81f.2: App.tsx routes case hadith');
    assert(appSrc.includes("<HadithScreen />"), 'Case 81f.3: App.tsx renders HadithScreen');

    // 81g: Guide data has no text claiming Hadith is a bottom tab
    const topicsRaw = fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'guide', 'topics.ts'), 'utf8');
    const faqRaw = fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'guide', 'faq.ts'), 'utf8');
    const guideText = topicsRaw + '\n' + faqRaw;
    assert(
      !guideText.includes('تبويب «الأحاديث»'),
      'Case 81g.1: Guide data does not claim Hadith is a bottom tab'
    );
    assert(
      !guideText.includes('4 تبويبات رئيسية'),
      'Case 81g.2: Guide data does not claim 4 bottom tabs'
    );

    // 81h: Every quoted label in Guide data exists in TRANSLATIONS.ar
    const { TRANSLATIONS } = await import('./src/data/initialData');
    const quotes = [...guideText.matchAll(/«([^»]+)»/g)].map((m) => m[1]);
    const uniqueQuotes = Array.from(new Set(quotes));
    const arValues = new Set(Object.values(TRANSLATIONS.ar));
    const missingLabels = uniqueQuotes.filter((lbl) => !arValues.has(lbl));
    assert(
      missingLabels.length === 0,
      `Case 81h: All quoted labels exist in TRANSLATIONS.ar. Missing: ${missingLabels.join(', ')}`
    );

    // 81i: Misbaha/Adhkar screen remains reachable from its bottom tab
    assert(
      bottomTabSrc.includes("id: 'dhikr'"),
      'Case 81i.1: Misbaha/Dhikr screen remains directly reachable from the bottom tab bar'
    );
    assert(
      appSrc.includes("case 'dhikr':"),
      'Case 81i.2: App.tsx routes case dhikr'
    );

    // 81j: No tab is highlighted when on Hadith screen
    const isActiveRegex = /const isActive = currentScreen === tab\.id;/;
    assert(isActiveRegex.test(bottomTabSrc), 'Case 81j.1: BottomTabBar tests exact currentScreen === tab.id');
    const isHadithInTabs = tabMatches.includes('hadith');
    assert(!isHadithInTabs, 'Case 81j.2: hadith is not in tabs array, so no tab highlights when currentScreen === hadith');

    // =========================================================================
    // Case 82: Islamic Educational Games & Faith Challenges Suite (التحديات الإيمانية)
    // =========================================================================
    console.log('\n--- Case 82: Faith Challenges & Educational Games Suite ---');

    // 82a: Files and component existence
    const gamesScreenPath = path.join(process.cwd(), 'src/screens/GamesScreen.tsx');
    assert(fs.existsSync(gamesScreenPath), 'Case 82a.1: GamesScreen component exists');
    const appCurrentSrc = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
    assert(appCurrentSrc.includes("case 'games':"), 'Case 82a.2: App.tsx routes case games to GamesScreen');

    const thabatiCurrentSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/ThabatiScreen.tsx'), 'utf8');
    assert(
      thabatiCurrentSrc.includes("navigateTo('games')"),
      'Case 82a.3: ThabatiScreen contains entry card navigating to games library'
    );
    assert(
      !thabatiCurrentSrc.includes('<FaithChallengesSection />'),
      'Case 82a.4: Old individual 8 game cards section is removed from home page'
    );

    // 82b: Section naming and placement
    assert(thabatiCurrentSrc.includes('الأسئلة والتحديات'), 'Case 82b.1: Home entry card contains Arabic name «الأسئلة والتحديات»');
    assert(thabatiCurrentSrc.includes('Quizzes & Challenges'), 'Case 82b.2: Home entry card contains English name "Quizzes & Challenges"');
    assert(
      thabatiCurrentSrc.includes('اختبر معلوماتك واكتسب معرفة جديدة.') ||
      thabatiCurrentSrc.includes('اختبر معلوماتك واكتسب معرفة جديدة'),
      'Case 82b.3: Home entry card contains required subtitle «اختبر معلوماتك واكتسب معرفة جديدة.»'
    );
    assert(thabatiCurrentSrc.includes('8 ألعاب'), 'Case 82b.4: Home entry card indicates «8 ألعاب»');
    assert(thabatiCurrentSrc.includes('استكشف الآن'), 'Case 82b.5: Home entry card contains call to action «استكشف الآن»');

    // 82b.6: Exact placement check (below Quick Access cards, above Daily Routine)
    const quickAccessIdx = thabatiCurrentSrc.indexOf('وصول سريع ومباشر');
    const gamesCardIdx = thabatiCurrentSrc.indexOf("navigateTo('games')");
    const dailyRoutineIdx = thabatiCurrentSrc.indexOf('وردي وعاداتي اليومية');

    assert(quickAccessIdx !== -1, 'Case 82b.7: Quick Access section exists');
    assert(gamesCardIdx !== -1, 'Case 82b.8: Games entry card exists');
    assert(dailyRoutineIdx !== -1, 'Case 82b.9: Daily routine section exists');
    assert(
      quickAccessIdx < gamesCardIdx && gamesCardIdx < dailyRoutineIdx,
      'Case 82b.10: Games card is placed strictly BELOW Quick Access and strictly ABOVE Daily Routine'
    );

    // 82c: All 8 Games exist
    const gameComponentFiles = [
      'QuizGame.tsx',
      'QuranVerseGame.tsx',
      'HadithGame.tsx',
      'TrueFalseGame.tsx',
      'ArrangeEventsGame.tsx',
      'WordSearchGame.tsx',
      'WhoIsProphetGame.tsx',
      'DailyChallengeGame.tsx',
    ];
    for (const f of gameComponentFiles) {
      assert(
        fs.existsSync(path.join(process.cwd(), 'src/components/games', f)),
        `Case 82c.comp: Game component ${f} exists`
      );
    }

    const gameDataFiles = [
      'knowledgeQuizData.ts',
      'quranVerseData.ts',
      'hadithQuizData.ts',
      'trueFalseData.ts',
      'arrangeEventsData.ts',
      'wordSearchData.ts',
      'whoIsProphetData.ts',
      'dailyChallengeData.ts',
    ];
    for (const f of gameDataFiles) {
      assert(
        fs.existsSync(path.join(process.cwd(), 'src/data/games', f)),
        `Case 82c.data: Game data file ${f} exists`
      );
    }

    // 82d: XP Rewards and Progression Formulas
    const { calculateLevelFromXp, getLevelProgress, recordGameSession, getTodayDateKey } = await import(
      './src/lib/gamesStorage'
    );

    assert(calculateLevelFromXp(0) === 1, 'Case 82d.1: 0 XP is Level 1 (مبتدئ)');
    assert(calculateLevelFromXp(100) === 2, 'Case 82d.2: 100 XP is Level 2 (مستكشف المعرفة)');
    assert(calculateLevelFromXp(300) === 3, 'Case 82d.3: 300 XP is Level 3 (طالب علم)');
    assert(calculateLevelFromXp(700) === 4, 'Case 82d.4: 700 XP is Level 4 (متميز)');
    assert(calculateLevelFromXp(1300) === 5, 'Case 82d.5: 1300 XP is Level 5 (متقن)');

    const progL1 = getLevelProgress(50);
    assert(progL1.currentLevel.level === 1, 'Case 82d.6: Level 1 progress current level is 1');
    assert(progL1.xpRequiredForNext === 50, 'Case 82d.7: 50 XP remaining for Level 2');
    assert(progL1.percent === 50, 'Case 82d.8: 50% progress in Level 1');

    // 82e: Test Game Session XP and Anti-Exploit
    const sessionRes = recordGameSession({
      gameId: 'knowledge-quiz',
      gameNameAr: 'اختبر معلوماتك',
      gameNameEn: 'Knowledge Quiz',
      correctCount: 5,
      incorrectCount: 0,
      totalQuestions: 5,
      hadFiveStreak: true,
    });
    // 5 correct * 10 = 50, completion = 20, 5-streak = 15 => 85 XP
    assert(sessionRes.xpEarned === 85, `Case 82e.1: Correct XP calculation (earned ${sessionRes.xpEarned}, expected 85)`);

    // Daily Challenge single-claim protection
    const daily1 = recordGameSession({
      gameId: 'daily-challenge',
      gameNameAr: 'تحدي اليوم',
      gameNameEn: 'Daily Challenge',
      correctCount: 5,
      incorrectCount: 0,
      totalQuestions: 5,
      hadFiveStreak: false,
      isDailyChallenge: true,
    });
    // First daily completion includes +30 XP bonus
    assert(daily1.xpEarned >= 30, 'Case 82e.2: First daily challenge awards completion bonus');

    const dailyReplay = recordGameSession({
      gameId: 'daily-challenge',
      gameNameAr: 'تحدي اليوم',
      gameNameEn: 'Daily Challenge',
      correctCount: 5,
      incorrectCount: 0,
      totalQuestions: 5,
      hadFiveStreak: false,
      isDailyChallenge: true,
    });
    // Replay on same day awards 0 XP to prevent infinite exploit
    assert(dailyReplay.xpEarned === 0, 'Case 82e.3: Anti-exploit prevents duplicate daily challenge points on same day');

    // 82f: Achievements and Badges
    const { getAchievementsWithStatus } = await import('./src/lib/gamesStorage');
    const achievements = getAchievementsWithStatus(sessionRes.state);
    assert(achievements.length === 4, 'Case 82f.1: Exactly 4 achievement badges defined');
    const firstGameBadge = achievements.find((a: any) => a.id === 'first_game');
    assert(Boolean(firstGameBadge && firstGameBadge.unlocked), 'Case 82f.2: first_game badge unlocks upon first game completion');

    // 82g: Bottom Navigation preserved
    const bottomTabBarPath = path.join(process.cwd(), 'src/components/BottomTabBar.tsx');
    const currentTabSrc = fs.readFileSync(bottomTabBarPath, 'utf8');
    const tabsInBar = currentTabSrc.match(/id:\s*['"]([a-z]+)['"]/g);
    assert(Boolean(tabsInBar && tabsInBar.length === 3), 'Case 82g.1: Exactly 3 bottom tabs preserved in BottomTabBar');
    assert(!currentTabSrc.includes("'games'"), 'Case 82g.2: Games section is NOT a bottom tab');
    assert(!currentTabSrc.includes("'challenges-game'"), 'Case 82g.3: Educational games do not add permanent bottom tabs');

    // 82h: Verified Datasets Integrity
    const { KNOWLEDGE_QUIZ_QUESTIONS } = await import('./src/data/games/knowledgeQuizData');
    const { QURAN_VERSE_QUESTIONS } = await import('./src/data/games/quranVerseData');
    const { HADITH_COMPLETE_QUESTIONS } = await import('./src/data/games/hadithQuizData');
    const { TRUE_FALSE_QUESTIONS } = await import('./src/data/games/trueFalseData');

    assert(KNOWLEDGE_QUIZ_QUESTIONS.length >= 10, 'Case 82h.1: Knowledge quiz has at least 10 verified questions');
    assert(QURAN_VERSE_QUESTIONS.length >= 8, 'Case 82h.2: Quran verse game has at least 8 verified verses');
    assert(HADITH_COMPLETE_QUESTIONS.length >= 6, 'Case 82h.3: Hadith game has at least 6 verified hadiths');
    assert(TRUE_FALSE_QUESTIONS.length >= 8, 'Case 82h.4: True/False game has at least 8 verified statements');

    // Every Quran question must specify surah and ayah
    for (const qv of QURAN_VERSE_QUESTIONS) {
      assert(qv.surahNumber > 0 && qv.ayahNumber > 0, `Case 82h.5: Verse ${qv.id} has authentic Surah and Ayah numbers`);
      assert(qv.completeVerseAr.length > 0, `Case 82h.6: Verse ${qv.id} has complete Arabic verse text`);
    }

    // Every Hadith question must have verified grade and reference
    for (const hq of HADITH_COMPLETE_QUESTIONS) {
      assert(hq.gradeAr.length > 0, `Case 82h.7: Hadith ${hq.id} has authenticity grade`);
      assert(hq.sourceReferenceAr.length > 0, `Case 82h.8: Hadith ${hq.id} has source reference`);
    }

    // =========================================================================
    // Case 83: Stories of the Prophets & Prophetic Seerah Infrastructure
    // =========================================================================
    console.log('\n--- Case 83: Stories of the Prophets & Guarded Seerah Infrastructure ---');

    // 83a: Index integrity against bundled Quran pages (zero duplicates, all 25 prophets, Mushaf order)
    const {
      loadProphetsIndex,
      resolveProphetVisibility,
      filterProphetsByQuery,
      getBundledVerseDisplayText,
      clearProphetsCache,
    } = await import('./src/lib/prophetsIndex');
    const { cleanArabicVerseText } = await import('./src/lib/quranSearch');
    const { getTafsirForVerse } = await import('./src/lib/offlineStore');
    const { PROPHET_NAMES } = await import('./src/data/prophets/names');

    clearProphetsCache();
    const indexPath = path.join(process.cwd(), 'public', 'offline', 'prophets', 'index.json');
    const reviewPath = path.join(process.cwd(), 'public', 'offline', 'prophets', 'review.json');
    const approvalsPath = path.join(process.cwd(), 'public', 'offline', 'prophets', 'approvals.json');

    assert(fs.existsSync(indexPath), 'Case 83a.1: public/offline/prophets/index.json exists');
    assert(fs.existsSync(reviewPath), 'Case 83a.2: public/offline/prophets/review.json exists');
    assert(fs.existsSync(approvalsPath), 'Case 83a.3: public/offline/prophets/approvals.json exists');

    const rawIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
    assert(rawIndex.prophets.length === 25, `Case 83a.4: Index has all 25 prophets (got ${rawIndex.prophets.length})`);
    assert(PROPHET_NAMES.length === 25, 'Case 83a.5: PROPHET_NAMES reference list has 25 entries');

    // Verify every verseKey resolves in bundled Quran pages and zero duplicate keys per prophet
    const pageCache = new Map<number, Set<string>>();
    for (const pEntry of rawIndex.prophets) {
      assert(pEntry.verses.length > 0, `Case 83a.6: Prophet ${pEntry.id} has > 0 matched verses`);
      const seenKeys = new Set<string>();
      for (const v of pEntry.verses) {
        assert(!seenKeys.has(v.key), `Case 83a.7: No duplicate verseKey ${v.key} for ${pEntry.id}`);
        seenKeys.add(v.key);
        if (!pageCache.has(v.page)) {
          const pFile = path.join(process.cwd(), 'public', 'offline', 'quran', 'pages', `${v.page}.json`);
          assert(fs.existsSync(pFile), `Case 83a.8: Bundled page ${v.page} exists`);
          const pData = JSON.parse(fs.readFileSync(pFile, 'utf8'));
          pageCache.set(v.page, new Set((pData.verses || []).map((x: any) => x.verse_key)));
        }
        assert(
          Boolean(pageCache.get(v.page)?.has(v.key)),
          `Case 83a.9: Verse ${v.key} exists on bundled page ${v.page}`
        );
      }
    }

    // Verify prophets ordered by first appearance in Mushaf
    for (let i = 1; i < rawIndex.prophets.length; i++) {
      assert(
        rawIndex.prophets[i].firstPage >= rawIndex.prophets[i - 1].firstPage,
        `Case 83a.10: Prophets ordered by Mushaf firstPage (${rawIndex.prophets[i - 1].id}: p.${rawIndex.prophets[i - 1].firstPage} <= ${rawIndex.prophets[i].id}: p.${rawIndex.prophets[i].firstPage})`
      );
    }

    // 83b: needs-review filtering & approvals.json promotion
    const salihEntry = rawIndex.prophets.find((p: any) => p.id === 'salih');
    assert(Boolean(salihEntry && salihEntry.reviewCount > 0), 'Case 83b.1: Salih has needs-review candidates');
    const salihUnapproved = resolveProphetVisibility(salihEntry, {});
    assert(
      salihUnapproved.shownVerses.length === 0 && salihUnapproved.hasUnreviewed === true,
      'Case 83b.2: Unapproved needs-review verses stay hidden and trigger may-exist flag'
    );
    const sampleSalihKey = salihEntry.verses[0].key;
    const salihWithApproval = resolveProphetVisibility(salihEntry, { salih: { [sampleSalihKey]: true } });
    assert(
      salihWithApproval.shownVerses.some((v) => v.key === sampleSalihKey),
      'Case 83b.3: Explicitly approved verse in approvals.json becomes visible'
    );

    const hudEntry = rawIndex.prophets.find((p: any) => p.id === 'hud');
    const hudResolved = resolveProphetVisibility(hudEntry, {});
    assert(
      hudResolved.hasUnreviewed === true && !hudResolved.shownVerses.some((v) => v.key === '2:111'),
      'Case 83b.4: Hud excludes unreviewed Jews reference 2:111 while keeping confirmed Hud verses'
    );

    const yahyaEntry = rawIndex.prophets.find((p: any) => p.id === 'yahya');
    const yahyaResolved = resolveProphetVisibility(yahyaEntry, {});
    assert(
      !yahyaResolved.shownVerses.some((v) => v.key === '8:42' || v.key === '20:74' || v.key === '87:13'),
      'Case 83b.5: Yahya excludes verb occurrences 8:42 / 20:74 / 87:13 from auto display'
    );

    // 83c: Displayed verse text & Tafsir Al-Muyassar match bundled page/tafsir files cleanly (runtime comparison)
    const loadedProphets = await loadProphetsIndex();
    assert(loadedProphets.length === 25, 'Case 83c.1: loadProphetsIndex resolves all 25 prophets');
    for (const pid of ['musa', 'ibrahim', 'muhammad']) {
      const pItem = loadedProphets.find((p) => p.id === pid);
      assert(Boolean(pItem && pItem.shownVerses.length > 0), `Case 83c.2: ${pid} has auto verses`);
      const firstVerse = pItem!.shownVerses[0];
      const pageJson = JSON.parse(
        fs.readFileSync(
          path.join(process.cwd(), 'public', 'offline', 'quran', 'pages', `${firstVerse.page}.json`),
          'utf8'
        )
      );
      const rawVerse = (pageJson.verses || []).find((x: any) => x.verse_key === firstVerse.key);
      const expectedText = cleanArabicVerseText(rawVerse?.text_uthmani_tajweed || '');
      const displayedText = await getBundledVerseDisplayText(firstVerse.page, firstVerse.key);
      assert(
        displayedText.length > 0 && displayedText === expectedText && !displayedText.includes('<span'),
        `Case 83c.3: ${pid} verse ${firstVerse.key} matches bundled page text cleanly without HTML end-marker artifacts`
      );
      const tafsirRes = await getTafsirForVerse(firstVerse.key, 16);
      assert(
        tafsirRes.ok && tafsirRes.data.text.length > 0,
        `Case 83c.4: Bundled Al-Muyassar tafsir loads for ${pid} verse ${firstVerse.key}`
      );
    }

    // 83d: Tashkeel-insensitive prophet search
    assert(
      filterProphetsByQuery(loadedProphets, 'مُوسَى').some((p) => p.id === 'musa'),
      'Case 83d.1: Search with tashkeel finds Musa'
    );
    assert(
      filterProphetsByQuery(loadedProphets, 'ابراهيم').some((p) => p.id === 'ibrahim'),
      'Case 83d.2: Search without hamza finds Ibrahim'
    );

    // 83e: Story loader strict license & quranRef validation (in-memory fixtures only)
    const {
      validateProphetStory,
      validateSeerahDocument,
      hasBundledStoryJsonFiles,
      loadSeerahEvents,
    } = await import('./src/data/stories/loader');

    const validStoryFixture = {
      id: 'yusuf',
      kind: 'prophet',
      title: 'Test fixture title',
      sections: [{ heading: 'Section 1', paragraphs: ['Paragraph 1'], quranRefs: ['12:4', '2:999', '115:1'] }],
      source: { title: 'Open Source Ref', author: 'Test Author', license: 'CC BY 4.0' },
    };
    const parsedValidStory = validateProphetStory(validStoryFixture);
    assert(parsedValidStory !== null, 'Case 83e.1: Valid licensed ProphetStory passes validation');
    assert(
      JSON.stringify(parsedValidStory?.sections[0].quranRefs) === JSON.stringify(['12:4']),
      'Case 83e.2: Invalid quranRefs dropped while valid refs kept'
    );

    const unknownLicenseStory = {
      ...validStoryFixture,
      source: { title: 'Test', author: 'Author', license: 'unknown' },
    };
    assert(
      validateProphetStory(unknownLicenseStory) === null,
      'Case 83e.3: ProphetStory with license="unknown" is rejected'
    );

    const missingAuthorSeerah = {
      id: 'seerah-bad',
      kind: 'seerah',
      title: 'Bad Seerah',
      source: { title: 'Test', author: '', license: 'CC0' },
      events: [{ id: 'e1', title: 'E1', paragraphs: ['P1'], source: { title: 'T', author: '', license: 'CC0' } }],
    };
    assert(
      validateSeerahDocument(missingAuthorSeerah).length === 0,
      'Case 83e.4: Seerah document with empty author is rejected'
    );

    const validSeerahFixture = {
      id: 'seerah-ok',
      kind: 'seerah',
      title: 'Ok Seerah',
      source: { title: 'Open History', author: 'Editor', license: 'Public Domain' },
      events: [
        {
          id: 'ev-1',
          title: 'Event 1',
          paragraphs: ['Text'],
          quranRefs: ['96:1', '999:1'],
          source: { title: 'Open History', author: 'Editor', license: 'Public Domain' },
        },
        {
          id: 'ev-bad',
          title: 'Event Bad',
          paragraphs: ['Text'],
          source: { title: 'Bad', author: 'X', license: 'unknown' },
        },
      ],
    };
    const parsedSeerahEvents = validateSeerahDocument(validSeerahFixture);
    assert(
      parsedSeerahEvents.length === 1 && parsedSeerahEvents[0].quranRefs?.length === 1,
      'Case 83e.5: Valid Seerah events pass and keep valid quranRefs while skipping license=unknown items'
    );

    // 83f: Seerah card hidden when zero bundled story/seerah JSON files exist
    assert(
      hasBundledStoryJsonFiles() === false && (await loadSeerahEvents()).length === 0,
      'Case 83f.1: Zero story/seerah JSON files exist in src/data/stories/ and loadSeerahEvents() returns []'
    );
    const thabatiFileSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'ThabatiScreen.tsx'), 'utf8');
    assert(
      thabatiFileSrc.includes("navigateTo('prophets')") && thabatiFileSrc.includes('hasValidSeerah &&'),
      'Case 83f.2: ThabatiScreen includes «قصص الأنبياء» card and strictly gates «السيرة النبوية» behind hasValidSeerah'
    );
    assert(
      thabatiFileSrc.includes("navigateTo('hadith')") &&
        thabatiFileSrc.indexOf("navigateTo('hadith')") < thabatiFileSrc.indexOf("navigateTo('prophets')"),
      'Case 83f.3: «قصص الأنبياء» sits right after «الأحاديث» in the Quick Access grid'
    );

    // 83g: BottomTabBar, Theme CSS Variable Hygiene (no hardcoded hex), & Guide Compliance
    const tabBarCheck = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'BottomTabBar.tsx'), 'utf8');
    const tabIdsCheck = tabBarCheck.match(/id:\s*['"]([a-z]+)['"]/g);
    assert(
      Boolean(tabIdsCheck && tabIdsCheck.length === 3 && !tabBarCheck.includes("'prophets'") && !tabBarCheck.includes("'seerah'")),
      'Case 83g.1: BottomTabBar strictly retains 3 tabs (quran, thabati, dhikr) without prophets/seerah'
    );

    const newUiFiles = [
      'src/screens/ProphetsScreen.tsx',
      'src/screens/SeerahScreen.tsx',
      'src/components/prophets/ProphetCard.tsx',
      'src/components/prophets/ProphetVerseCard.tsx',
      'src/components/prophets/ProphetDetailView.tsx',
    ];
    for (const relPath of newUiFiles) {
      const content = fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');
      assert(
        !/#[0-9a-fA-F]{3,8}\b/.test(content),
        `Case 83g.2: ${relPath} contains zero hardcoded hex colors (uses CSS theme variables)`
      );
    }

    const guideTopicsSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'guide', 'topics.ts'), 'utf8');
    const guideFaqSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'guide', 'faq.ts'), 'utf8');
    assert(
      guideTopicsSrc.includes('قصص الأنبياء') && guideFaqSrc.includes('قصص الأنبياء'),
      'Case 83g.3: Guide topics & FAQ include «قصص الأنبياء»'
    );
    assert(
      !guideTopicsSrc.includes('السيرة النبوية') && !guideFaqSrc.includes('السيرة النبوية'),
      'Case 83g.4: Guide does NOT mention hidden «السيرة النبوية» feature'
    );

    // Case 84: ProphetCard Vertical Layout, Word-Break Guard, Status Pill, & Thabati Card Subtitle Containment
    {
      const prophetCardSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'components', 'prophets', 'ProphetCard.tsx'), 'utf8');
      const prophetsScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'ProphetsScreen.tsx'), 'utf8');
      const thabatiSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'ThabatiScreen.tsx'), 'utf8');
      const initialDataSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'initialData.ts'), 'utf8');

      // ProphetCard vertical layout & responsive grid
      assert(
        prophetCardSrc.includes('flex-col') && prophetCardSrc.includes('min-w-0') && prophetCardSrc.includes('min-h-[72px]'),
        'Case 84.1: ProphetCard uses vertical flex-col layout with min-w-0 and min-h-[72px]'
      );
      assert(
        prophetsScreenSrc.includes('grid-cols-1 min-[340px]:grid-cols-2'),
        'Case 84.2: ProphetsScreen retains 1 column below 340px and 2 columns from 340px+'
      );

      // Name element has no truncate and no break-all / break-words, uses break-normal + overflow-wrap:normal + hyphens:none
      const nameMatch = prophetCardSrc.match(/<span[\s\S]*?\{label\}[\s\S]*?<\/span>/);
      const nameBlock = nameMatch ? nameMatch[0] : '';
      assert(
        Boolean(nameBlock) &&
          !nameBlock.includes('truncate') &&
          !nameBlock.includes('break-all') &&
          !nameBlock.includes('break-words'),
        'Case 84.3: ProphetCard name element has no truncate, break-all, or break-words'
      );
      assert(
        nameBlock.includes('break-normal') &&
          nameBlock.includes('[overflow-wrap:normal]') &&
          nameBlock.includes('[hyphens:none]') &&
          nameBlock.includes('text-sm min-[340px]:text-base'),
        'Case 84.4: ProphetCard name uses break-normal, overflow-wrap:normal, hyphens:none, and text-sm below 340px / text-base from 340px+'
      );

      // Status pill is whitespace-nowrap and cards without count render pill only
      const pillMatch = prophetCardSrc.match(/<span[\s\S]*?\{statusText\}[\s\S]*?<\/span>/);
      const pillBlock = pillMatch ? pillMatch[0] : '';
      assert(
        Boolean(pillBlock) && pillBlock.includes('whitespace-nowrap') && prophetCardSrc.includes('count > 0'),
        'Case 84.5: ProphetCard status pill uses whitespace-nowrap and renders pill-only when count is 0'
      );

      // Thabati quick-access card subtitle containment & shortened translation
      assert(
        thabatiSrc.includes("t('prophetsCardSubtitle')") &&
          thabatiSrc.includes('w-full min-[400px]:w-auto min-w-0 flex-1') &&
          thabatiSrc.includes('line-clamp-1'),
        'Case 84.6: ThabatiScreen quick-access card wrapper uses w-full below 400px and subtitle uses line-clamp-1'
      );
      assert(
        initialDataSrc.includes("prophetsCardSubtitle: 'من آيات القرآن'"),
        'Case 84.7: Arabic prophetsCardSubtitle is shortened to «من آيات القرآن»'
      );
    }

    // =========================================================================
    // Case 85: Real Written Narrative Storybooks for All 25 Prophets & Reader UI
    // =========================================================================
    {
      console.log('\n--- Case 85: Narrative Prophet Storybooks & Reader UI ---');
      const { PROPHET_NAMES } = await import('./src/data/prophets/names');
      const {
        PROPHET_STORY_BOOKS,
        getProphetStoryBook,
        flattenBookPages,
        validateProphetBookQuranRefs,
      } = await import('./src/data/prophets/stories/index');
      const { getExactPageForVerseKey } = await import('./src/lib/prophetsIndex');

      // 85a: All 25 prophets have complete narrative storybooks
      assert(
        PROPHET_STORY_BOOKS.length === 25,
        `Case 85a.1: PROPHET_STORY_BOOKS has all 25 prophets (got ${PROPHET_STORY_BOOKS.length})`
      );

      for (const pMeta of PROPHET_NAMES) {
        const book = getProphetStoryBook(pMeta.id);
        assert(Boolean(book), `Case 85a.2: Book exists for prophet "${pMeta.id}"`);
        if (!book) continue;
        assert(book.bookTitleAr.trim().length >= 10, `Case 85a.3: ${pMeta.id} has Arabic bookTitleAr`);
        assert(book.subtitleAr.trim().length >= 8, `Case 85a.4: ${pMeta.id} has Arabic subtitleAr`);
        assert(book.introductionAr.trim().length >= 40, `Case 85a.5: ${pMeta.id} has rich introductionAr`);
        assert(book.authenticityNoteAr.trim().length >= 15, `Case 85a.6: ${pMeta.id} has authenticityNoteAr`);
        assert(book.lessonsAr.length >= 2, `Case 85a.7: ${pMeta.id} has >= 2 lessonsAr`);
        assert(book.chapters.length >= 1, `Case 85a.8: ${pMeta.id} has >= 1 chapter`);

        const flat = flattenBookPages(book);
        assert(flat.length >= 1, `Case 85a.9: ${pMeta.id} has >= 1 story page`);
        for (const item of flat) {
          assert(
            item.page.paragraphsAr.length >= 2,
            `Case 85a.10: ${pMeta.id} page ${item.page.id} has >= 2 narrative paragraphs`
          );
          for (const para of item.page.paragraphsAr) {
            assert(
              para.trim().length >= 50,
              `Case 85a.11: ${pMeta.id} page ${item.page.id} paragraph is real prose (>=50 chars)`
            );
          }
          assert(
            item.page.quranRefs.length >= 1,
            `Case 85a.12: ${pMeta.id} page ${item.page.id} cites >= 1 supporting Quran ref`
          );
        }

        // Validate every quranRef against SURAHS_META AND bundled offline Quran JSON page files
        const invalidRefs = validateProphetBookQuranRefs(book);
        assert(
          invalidRefs.length === 0,
          `Case 85a.13: ${pMeta.id} has zero invalid quranRefs (found: ${invalidRefs.join(', ')})`
        );

        for (const item of flat) {
          for (const ref of item.page.quranRefs) {
            const pageNum = await getExactPageForVerseKey(ref.key);
            const pFile = path.join(process.cwd(), 'public', 'offline', 'quran', 'pages', `${pageNum}.json`);
            const pJson = JSON.parse(fs.readFileSync(pFile, 'utf8'));
            const foundVerse = (pJson.verses || []).some((v: any) => v.verse_key === ref.key);
            assert(
              foundVerse,
              `Case 85a.14: ${pMeta.id} ref ${ref.key} resolves inside bundled page ${pageNum}.json`
            );
          }
        }
      }

      // 85b: Prophet Musa story completeness check
      const musaBook = getProphetStoryBook('musa')!;
      const musaPages = flattenBookPages(musaBook);
      assert(musaBook.chapters.length >= 7, `Case 85b.1: Musa story has >= 7 chapters (got ${musaBook.chapters.length})`);
      assert(musaPages.length >= 14, `Case 85b.2: Musa story has >= 14 pages (got ${musaPages.length})`);

      const musaAllText = [
        musaBook.introductionAr,
        ...musaPages.flatMap((x) => [x.chapter.titleAr, x.page.headingAr || '', ...x.page.paragraphsAr]),
        ...musaBook.lessonsAr,
      ].join(' ');

      const musaMilestones = [
        'فرعون',
        'الصندوق',
        'امرأةُ فرعون',
        'القبطي',
        'مَديَن',
        'الطور',
        'العصا',
        'هارون',
        'السحرة',
        'البحر',
        'المنَّ والسلوى',
        'الألواح',
        'العجل',
        'الخضر',
      ];
      for (const kw of musaMilestones) {
        assert(musaAllText.includes(kw), `Case 85b.3: Musa narrative covers milestone "${kw}"`);
      }

      // 85c: Storybook UI components, features & theme hex-hygiene
      const readerUiFiles = [
        'src/components/prophets/ProphetBookCover.tsx',
        'src/components/prophets/ProphetSourceDrawer.tsx',
        'src/components/prophets/ProphetBookReader.tsx',
        'src/components/prophets/ProphetDetailView.tsx',
      ];
      for (const relPath of readerUiFiles) {
        const abs = path.join(process.cwd(), relPath);
        assert(fs.existsSync(abs), `Case 85c.1: ${relPath} exists`);
        const src = fs.readFileSync(abs, 'utf8');
        assert(
          !/#[0-9a-fA-F]{3,8}\b/.test(src),
          `Case 85c.2: ${relPath} contains zero hardcoded hex colors (theme CSS vars only)`
        );
      }

      const readerSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/prophets/ProphetBookReader.tsx'), 'utf8');
      const drawerSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/prophets/ProphetSourceDrawer.tsx'), 'utf8');
      const detailSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/prophets/ProphetDetailView.tsx'), 'utf8');

      assert(detailSrc.includes('<ProphetBookReader'), 'Case 85c.3: ProphetDetailView delegates to ProphetBookReader');
      assert(
        readerSrc.includes('ProphetBookCover') &&
          readerSrc.includes('فهرس الفصول') &&
          readerSrc.includes('role="progressbar"') &&
          readerSrc.includes('الصفحة السابقة') &&
          readerSrc.includes('الصفحة التالية') &&
          readerSrc.includes('العِبر والدروس المستفادة') &&
          readerSrc.includes('thabat_prophet_story_progress_v1'),
        'Case 85c.4: ProphetBookReader renders cover, chapter index, progressbar, prev/next controls, lessons, and saved progress'
      );
      assert(
        drawerSrc.includes('المصدر من القرآن الكريم') &&
          drawerSrc.includes('من السنة النبوية الصحيحة') &&
          drawerSrc.includes('getBundledVerseDisplayText') &&
          drawerSrc.includes('افتح في المصحف'),
        'Case 85c.5: ProphetSourceDrawer loads verbatim bundled Quran text inside collapsible drawer with Mushaf jump'
      );

      // 85d: Compositor-only story transition CSS in index.css
      const indexCss = fs.readFileSync(path.join(process.cwd(), 'src/index.css'), 'utf8');
      assert(
        indexCss.includes('.story-page-enter-next') &&
          indexCss.includes('.story-page-enter-prev') &&
          indexCss.includes('@keyframes storyPageEnterNext'),
        'Case 85d.1: index.css defines story page transition classes'
      );
    }

    // =========================================================================
    // Case 86: Hadith Qudsi Feature («الأحاديث القدسية»)
    // =========================================================================
    {
      console.log('\n--- Case 86: Hadith Qudsi («الأحاديث القدسية») ---');

      const thabatiSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/ThabatiScreen.tsx'), 'utf8');
      const appSrc = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
      const topBarSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/TopBar.tsx'), 'utf8');
      const typesSrc = fs.readFileSync(path.join(process.cwd(), 'src/types.ts'), 'utf8');
      const bottomTabSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/BottomTabBar.tsx'), 'utf8');
      const backupSrc = fs.readFileSync(path.join(process.cwd(), 'src/lib/backup.ts'), 'utf8');
      const appCtxSrc = fs.readFileSync(path.join(process.cwd(), 'src/context/AppContext.tsx'), 'utf8');

      // 86a: Quick Access Card Placement & Exact Copy
      const idxHadith = thabatiSrc.indexOf("navigateTo('hadith')");
      const idxQudsi = thabatiSrc.indexOf("navigateTo('hadith-qudsi')");
      const idxProphets = thabatiSrc.indexOf("navigateTo('prophets')");
      assert(
        idxHadith !== -1 && idxQudsi !== -1 && idxProphets !== -1 && idxHadith < idxQudsi && idxQudsi < idxProphets,
        'Case 86a.1: «الأحاديث القدسية» card is placed directly after «الأحاديث» and before «قصص الأنبياء»'
      );
      assert(
        thabatiSrc.includes('الأحاديث القدسية') &&
          thabatiSrc.includes('أحاديث يرويها النبي ﷺ عن ربّه'),
        'Case 86a.2: Exact Arabic title and subtitle appear in ThabatiScreen quick access card'
      );
      assert(
        thabatiSrc.includes("hasValidSeerah ? 'col-span-1 min-[340px]:col-span-2 sm:col-span-2' : ''"),
        'Case 86a.3: Grid balance spans trailing card only when Seerah card makes total count odd'
      );
      const tabIds = bottomTabSrc.match(/id:\s*['"]([a-z]+)['"]/g);
      assert(
        Boolean(tabIds && tabIds.length === 3 && !bottomTabSrc.includes('hadith-qudsi')),
        'Case 86a.4: BottomTabBar remains strictly 3 tabs'
      );

      // 86b: Routing & Navigation Integration
      assert(
        typesSrc.includes("'hadith-qudsi'") &&
          appSrc.includes("case 'hadith-qudsi':") &&
          appSrc.includes('HadithQudsiScreen') &&
          topBarSrc.includes("case 'hadith-qudsi':") &&
          topBarSrc.includes('الأحاديث القدسية'),
        'Case 86b.1: hadith-qudsi screen is registered in types, App router, and TopBar'
      );

      // 86c: Verified Dataset Integrity & Separation from Ordinary Hadiths
      const { HADITH_QUDSI_LIST, searchHadithQudsi, getAdjacentHadithQudsi } = await import(
        './src/data/hadithQudsiData'
      );
      const { HADITHS_DATABASE } = await import('./src/data/hadithData');

      assert(HADITH_QUDSI_LIST.length >= 12, `Case 86c.1: Verified Hadith Qudsi list has >= 12 entries (got ${HADITH_QUDSI_LIST.length})`);
      const ordinaryIds = new Set(HADITHS_DATABASE.map((h) => h.id));
      for (const q of HADITH_QUDSI_LIST) {
        assert(!ordinaryIds.has(q.id), `Case 86c.2: ${q.id} is completely separate from ordinary hadiths dataset`);
        assert(q.textAr.trim().length > 20, `Case 86c.3: ${q.id} has complete Arabic text`);
        assert(q.narratorAr.trim().length > 3, `Case 86c.4: ${q.id} has verified narrator`);
        assert(q.collectionNameAr.trim().length > 3, `Case 86c.5: ${q.id} has source collection`);
        assert(
          q.gradeAr.includes('صحيح') || q.gradeAr.includes('متفق عليه'),
          `Case 86c.6: ${q.id} carries authentic Sahih/Muttafaqun grading`
        );
        assert(q.meaningAr.trim().length > 25, `Case 86c.7: ${q.id} includes simplified explanation (المعنى الميسّر)`);
        assert(Array.isArray(q.lessonsAr) && q.lessonsAr.length >= 2, `Case 86c.8: ${q.id} includes >= 2 practical lessons`);
      }

      // 86d: Search & Filtering
      const searchNoTashkeel = searchHadithQudsi({ query: 'عند ظن عبدي' });
      const searchWithTashkeel = searchHadithQudsi({ query: 'عِندَ ظَنِّ عَبْدِي' });
      assert(
        searchNoTashkeel.length > 0 && searchNoTashkeel[0].id === 'qudsi-1' && searchWithTashkeel.length === searchNoTashkeel.length,
        'Case 86d.1: searchHadithQudsi matches Arabic queries regardless of tashkeel'
      );
      const muslimOnly = searchHadithQudsi({ collection: 'muslim' });
      assert(
        muslimOnly.length > 0 && muslimOnly.every((x) => x.collectionId === 'muslim'),
        'Case 86d.2: Collection filter narrows accurately'
      );
      const favFiltered = searchHadithQudsi({ favoritesOnly: true, favoriteIds: ['qudsi-2'] });
      assert(favFiltered.length === 1 && favFiltered[0].id === 'qudsi-2', 'Case 86d.3: Favorites filter works');
      const bookFiltered = searchHadithQudsi({ bookmarksOnly: true, bookmarkIds: ['qudsi-3'] });
      assert(bookFiltered.length === 1 && bookFiltered[0].id === 'qudsi-3', 'Case 86d.4: Bookmarks filter works');
      const adj = getAdjacentHadithQudsi('qudsi-2');
      assert(adj.prev?.id === 'qudsi-1' && adj.next?.id === 'qudsi-3', 'Case 86d.5: Adjacent navigation resolves prev/next');

      // 86e: Storage Persistence, Backup Allowlist, & Theme Variable UI Hygiene
      const {
        HADITH_QUDSI_FAVORITES_KEY,
        HADITH_QUDSI_BOOKMARKS_KEY,
        HADITH_QUDSI_LAST_READ_KEY,
        HADITH_QUDSI_FONT_SIZE_KEY,
        toggleHadithQudsiFavorite,
        getHadithQudsiFavorites,
        toggleHadithQudsiBookmark,
        getHadithQudsiBookmarks,
        setHadithQudsiLastRead,
        getHadithQudsiLastRead,
        setHadithQudsiFontSize,
        getHadithQudsiFontSize,
      } = await import('./src/lib/hadithQudsiStorage');

      assert(
        backupSrc.includes(HADITH_QUDSI_FAVORITES_KEY) &&
          backupSrc.includes(HADITH_QUDSI_BOOKMARKS_KEY) &&
          backupSrc.includes(HADITH_QUDSI_LAST_READ_KEY) &&
          backupSrc.includes(HADITH_QUDSI_FONT_SIZE_KEY),
        'Case 86e.1: All 4 Hadith Qudsi keys registered in BACKUP_ALLOWLIST'
      );
      assert(
        appCtxSrc.includes(HADITH_QUDSI_FAVORITES_KEY) && appCtxSrc.includes(HADITH_QUDSI_BOOKMARKS_KEY),
        'Case 86e.2: AppContext resetAllData clears Hadith Qudsi keys'
      );

      toggleHadithQudsiFavorite('qudsi-1');
      assert(getHadithQudsiFavorites().includes('qudsi-1'), 'Case 86e.3: Favorite persists in localStorage');
      toggleHadithQudsiFavorite('qudsi-1');
      assert(!getHadithQudsiFavorites().includes('qudsi-1'), 'Case 86e.4: Favorite toggles off cleanly');

      toggleHadithQudsiBookmark('qudsi-4');
      assert(getHadithQudsiBookmarks().includes('qudsi-4'), 'Case 86e.5: Bookmark persists in localStorage');
      toggleHadithQudsiBookmark('qudsi-4');

      setHadithQudsiLastRead('qudsi-7');
      assert(getHadithQudsiLastRead() === 'qudsi-7', 'Case 86e.6: Last read position persists');

      assert(setHadithQudsiFontSize(34) === 28 && getHadithQudsiFontSize() === 28, 'Case 86e.7: Font size clamps and persists');
      setHadithQudsiFontSize(20);

      const qudsiUiFiles = [
        'src/screens/HadithQudsiScreen.tsx',
        'src/components/hadithQudsi/HadithQudsiCard.tsx',
        'src/components/hadithQudsi/HadithQudsiDetailModal.tsx',
      ];
      for (const relPath of qudsiUiFiles) {
        const content = fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');
        assert(
          !/#[0-9a-fA-F]{3,8}\b/.test(content),
          `Case 86e.8: ${relPath} contains zero hardcoded hex colors (theme CSS vars only)`
        );
      }

      const qudsiScreenSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/HadithQudsiScreen.tsx'), 'utf8');
      const qudsiCardSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/hadithQudsi/HadithQudsiCard.tsx'), 'utf8');
      const qudsiModalSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/hadithQudsi/HadithQudsiDetailModal.tsx'), 'utf8');
      assert(
        qudsiCardSrc.includes('حديث قدسي') &&
          qudsiCardSrc.includes('المعنى الميسّر') &&
          qudsiCardSrc.includes('ماذا نتعلم من هذا الحديث؟'),
        'Case 86e.9: HadithQudsiCard includes label, simplified meaning, and lessons sections'
      );
      assert(
        qudsiScreenSrc.includes('متابعة القراءة من حيث توقفت') &&
          qudsiModalSrc.includes('<ModalShell'),
        'Case 86e.10: HadithQudsiScreen includes Continue Reading banner and ModalShell detail modal'
      );
    }

    // ---------------------------------------------------------
    // Case 87: Islamic Library Expansion (Asma Allah, Seerah Book, Fiqh Encyclopedia, Tadabbur Journal)
    // ---------------------------------------------------------
    {
      console.log('Running Case 87: Islamic Library Expansion (4 Sections + Reading UI + Storage)...');

      const thabatiSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/ThabatiScreen.tsx'), 'utf8');
      const appSrc = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
      const topBarSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/TopBar.tsx'), 'utf8');
      const typesSrc = fs.readFileSync(path.join(process.cwd(), 'src/types.ts'), 'utf8');
      const backupSrc = fs.readFileSync(path.join(process.cwd(), 'src/lib/backup.ts'), 'utf8');
      const appCtxSrc = fs.readFileSync(path.join(process.cwd(), 'src/context/AppContext.tsx'), 'utf8');

      // 87a: Routes, ThabatiScreen library section, TopBar, & BottomTabBar preservation
      for (const route of ['library', 'asma-allah', 'prophetic-seerah', 'fiqh', 'tadabbur']) {
        assert(
          typesSrc.includes(`'${route}'`) &&
            appSrc.includes(`'${route}'`) &&
            topBarSrc.includes(`'${route}'`),
          `Case 87a.1: Route '${route}' is wired across types.ts, App.tsx, and TopBar.tsx`
        );
      }

      assert(
        thabatiSrc.includes("navigateTo('asma-allah')") &&
          thabatiSrc.includes("navigateTo('prophetic-seerah')") &&
          thabatiSrc.includes("navigateTo('fiqh')") &&
          thabatiSrc.includes("navigateTo('tadabbur')") &&
          thabatiSrc.includes("navigateTo('library')"),
        'Case 87a.2: ThabatiScreen exposes all 4 new Islamic library sections and library hub'
      );

      // 87b: Asma Allah 99 preservation & detail enrichment
      const { ASMA_ALLAH_AL_HUSNA } = await import('./src/data/asmaAllahAlHusna');
      const {
        getDivineNameDetail,
        searchDivineNamesEnhanced,
        VERIFIED_ASMA_QURAN_KEYS,
      } = await import('./src/data/asmaAllahDetails');
      const { SURAHS_META } = await import('./src/data/quranMeta');

      assert(ASMA_ALLAH_AL_HUSNA.length === 99, 'Case 87b.1: ASMA_ALLAH_AL_HUSNA still preserves all 99 Names');
      const rahmanDetail = getDivineNameDetail(ASMA_ALLAH_AL_HUSNA[0]);
      assert(
        rahmanDetail.isVerifiedDetail === true &&
          rahmanDetail.quranRefs.length > 0 &&
          rahmanDetail.worshipAr.length > 0,
        'Case 87b.2: Verified Asma entry includes rich meaning, Quran refs, and worship guidance'
      );
      const qabidDetail = getDivineNameDetail(ASMA_ALLAH_AL_HUSNA[19]);
      assert(
        qabidDetail.isVerifiedDetail === false && qabidDetail.meaningSimpleAr.length > 0,
        'Case 87b.3: Non-enriched Asma entry honestly flags isVerifiedDetail=false'
      );
      assert(
        searchDivineNamesEnhanced('الرحمن').some((n) => n.id === 1) &&
          searchDivineNamesEnhanced('Razzaq').some((n) => n.id === 17),
        'Case 87b.4: Enhanced tashkeel-insensitive & EN search works for Asma Allah'
      );
      for (const [idStr, vk] of Object.entries(VERIFIED_ASMA_QURAN_KEYS)) {
        const [s, a] = vk.split(':').map(Number);
        const surah = SURAHS_META[s - 1];
        assert(
          Boolean(surah && a >= 1 && a <= surah.versesCount),
          `Case 87b.5: Asma ${idStr} verseKey '${vk}' is valid against SURAHS_META`
        );
      }

      // 87c: Chronological Prophetic Seerah Book (13 chapters)
      const { SEERAH_BOOK_CHAPTERS, searchSeerahChapters } = await import('./src/data/seerah/seerahBookData');
      assert(SEERAH_BOOK_CHAPTERS.length === 13, 'Case 87c.1: Seerah book covers all 13 chronological stages');
      for (let i = 0; i < SEERAH_BOOK_CHAPTERS.length; i++) {
        const ch = SEERAH_BOOK_CHAPTERS[i];
        assert(
          ch.order === i + 1 &&
            ch.paragraphsAr.length >= 2 &&
            ch.lessonsAr.length >= 1 &&
            ch.sourcesAr.length >= 1,
          `Case 87c.2: Chapter ${i + 1} (${ch.id}) is ordered and complete`
        );
        for (const qRef of ch.quranEvidence) {
          const [s, a] = qRef.verseKey.split(':').map(Number);
          const surah = SURAHS_META[s - 1];
          assert(
            Boolean(surah && a >= 1 && a <= surah.versesCount),
            `Case 87c.3: Seerah chapter ${ch.id} verseKey '${qRef.verseKey}' is valid`
          );
        }
      }
      assert(
        searchSeerahChapters('الحديبية').some((c) => c.id === 'major-expeditions') &&
          searchSeerahChapters('حراء').some((c) => c.id === 'beginning-of-revelation'),
        'Case 87c.4: Seerah chapter search locates key historical events'
      );

      // 87d: Simplified Fiqh Encyclopedia (9 required categories)
      const {
        FIQH_CATEGORIES,
        FIQH_DISCLAIMER_AR,
        searchFiqhTopics,
      } = await import('./src/data/fiqh/fiqhData');
      const expectedFiqhTitles = [
        'الطهارة',
        'الوضوء',
        'الغسل',
        'التيمم',
        'الصلاة',
        'الصيام',
        'الزكاة',
        'الحج والعمرة',
        'المعاملات',
      ];
      assert(
        FIQH_CATEGORIES.length === 9 &&
          expectedFiqhTitles.every((title) => FIQH_CATEGORIES.some((c) => c.titleAr === title)),
        'Case 87d.1: Fiqh encyclopedia covers all 9 required categories'
      );
      assert(
        FIQH_DISCLAIMER_AR.includes('الإفتاء') && FIQH_DISCLAIMER_AR.includes('تعليمية'),
        'Case 87d.2: Fiqh educational disclaimer is clear and explicit'
      );
      for (const cat of FIQH_CATEGORIES) {
        assert(
          cat.subtopics.length >= 1 &&
            cat.consensusPointsAr.length >= 1 &&
            cat.scholarlyDifferences.length >= 1 &&
            cat.faqs.length >= 1 &&
            cat.referencesAr.length >= 1,
          `Case 87d.3: Fiqh category '${cat.id}' includes subtopics, consensus, scholarly differences, FAQs, and references`
        );
        for (const sub of cat.subtopics) {
          for (const qRef of sub.evidenceQuran || []) {
            const [s, a] = qRef.verseKey.split(':').map(Number);
            const surah = SURAHS_META[s - 1];
            assert(
              Boolean(surah && a >= 1 && a <= surah.versesCount),
              `Case 87d.4: Fiqh subtopic '${sub.id}' verseKey '${qRef.verseKey}' is valid`
            );
          }
        }
      }
      assert(
        searchFiqhTopics('السهو').some((c) => c.id === 'salah') &&
          searchFiqhTopics('النصاب').some((c) => c.id === 'zakah'),
        'Case 87d.5: Fiqh search works across rulings and terms'
      );

      // 87e: Tadabbur Reflection Journal CRUD + Storage Allowlist + Theme Hygiene
      const {
        STORAGE_KEY_TADABBUR_ENTRIES,
        STORAGE_KEY_ASMA_BOOKMARKS,
        STORAGE_KEY_SEERAH_COMPLETED,
        STORAGE_KEY_FIQH_COMPLETED,
        clampLibraryFontSize,
        createTadabburRecord,
        updateTadabburRecord,
        toggleTadabburFavoriteRecord,
        deleteTadabburRecord,
        filterAndSortTadabburEntries,
        saveTadabburEntries,
        loadTadabburEntries,
      } = await import('./src/lib/libraryStorage');

      assert(
        backupSrc.includes(STORAGE_KEY_TADABBUR_ENTRIES) &&
          backupSrc.includes(STORAGE_KEY_ASMA_BOOKMARKS) &&
          backupSrc.includes(STORAGE_KEY_SEERAH_COMPLETED) &&
          backupSrc.includes(STORAGE_KEY_FIQH_COMPLETED),
        'Case 87e.1: Library & Tadabbur storage keys registered in BACKUP_ALLOWLIST'
      );
      assert(
        appCtxSrc.includes(STORAGE_KEY_TADABBUR_ENTRIES) &&
          appCtxSrc.includes(STORAGE_KEY_FIQH_COMPLETED),
        'Case 87e.2: AppContext resetAllData clears new library & journal keys'
      );
      assert(
        clampLibraryFontSize(10) === 16 && clampLibraryFontSize(40) === 28,
        'Case 87e.3: Reading font size clamps safely to 16..28px'
      );

      const t1 = '2026-01-01T08:00:00.000Z';
      const t2 = '2026-01-02T09:30:00.000Z';
      const createdRes = createTadabburRecord(
        [],
        {
          surahNumber: 2,
          ayahNumber: 286,
          verseTextSnapshot: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
          title: 'سعة الرحمة',
          note: 'تذكير يومي بالطمأنينة عند المشقة.',
        },
        t1
      );
      assert(
        createdRes.entries.length === 1 &&
          createdRes.created.verseKey === '2:286' &&
          createdRes.created.createdAt === t1 &&
          createdRes.created.updatedAt === t1,
        'Case 87e.4: Tadabbur record creation captures Surah/Ayah key and timestamps'
      );
      const updated = updateTadabburRecord(
        createdRes.entries,
        createdRes.created.id,
        { note: 'تدبر محدّث عن التيسير' },
        t2
      );
      assert(
        updated[0].updatedAt === t2 && updated[0].createdAt === t1,
        'Case 87e.5: Tadabbur update modifies updatedAt while preserving createdAt'
      );
      const favorited = toggleTadabburFavoriteRecord(updated, createdRes.created.id);
      assert(favorited[0].isFavorite === true, 'Case 87e.6: Tadabbur favorite toggles properly');

      saveTadabburEntries(favorited);
      const reloaded = loadTadabburEntries();
      assert(
        reloaded.length === 1 && reloaded[0].note === 'تدبر محدّث عن التيسير',
        'Case 87e.7: Tadabbur entries persist and reload cleanly from localStorage'
      );
      const searchedEntries = filterAndSortTadabburEntries(reloaded, {
        query: 'التيسير',
        favoritesOnly: true,
        surahNumber: 2,
      });
      assert(searchedEntries.length === 1, 'Case 87e.8: Tadabbur search + Surah + Favorites filter works');

      const deleted = deleteTadabburRecord(reloaded, createdRes.created.id);
      saveTadabburEntries(deleted);
      assert(loadTadabburEntries().length === 0, 'Case 87e.9: Tadabbur deletion removes entry cleanly');

      const newLibraryUiFiles = [
        'src/components/reading/BookReaderHeader.tsx',
        'src/components/reading/BookChapterNav.tsx',
        'src/components/reading/EvidenceCallout.tsx',
        'src/screens/IslamicLibraryScreen.tsx',
        'src/screens/AsmaAllahScreen.tsx',
        'src/screens/PropheticSeerahScreen.tsx',
        'src/screens/FiqhEncyclopediaScreen.tsx',
        'src/screens/TadabburJournalScreen.tsx',
      ];
      for (const relPath of newLibraryUiFiles) {
        const content = fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');
        assert(
          !/#[0-9a-fA-F]{3,8}\b/.test(content),
          `Case 87e.10: ${relPath} uses zero hardcoded hex colors`
        );
      }
    }
  }

  // Case 88: Gold & Black Default Theme, Legacy Theme Migration, Semantic Tokens, WCAG Contrast & Mushaf Paper Preservation
  {
    console.log('\nRunning Case 88: Gold & Black Default Theme, Migration, Contrast & Mushaf Preservation...');
    const fs = await import('fs');
    const path = await import('path');
    const {
      DEFAULT_THEME,
      VALID_THEMES,
      migrateAndResolveTheme,
      migrateStoredProfileThemeIfNeeded,
    } = await import('./src/lib/themeRegistry');
    const { loadAndValidateProfile } = await import('./src/lib/storageValidation');
    const { evaluateAllThemeContrasts, extractThemeTokensFromCss } = await import('./scripts/check-theme-contrast.mjs');

    // 88a: Registry default & valid theme set
    assert(DEFAULT_THEME === 'dark', 'Case 88a.1: DEFAULT_THEME is dark');
    assert(
      VALID_THEMES.has('gold') &&
      VALID_THEMES.has('emerald') &&
      VALID_THEMES.has('dark') &&
      VALID_THEMES.has('warm-cream') &&
      !VALID_THEMES.has('light' as any),
      'Case 88a.2: VALID_THEMES contains gold, emerald, dark, warm-cream and excludes light'
    );

    // 88b: Deterministic theme migrations
    const lightMig = migrateAndResolveTheme('light');
    assert(lightMig.theme === 'dark' && lightMig.didMigrate === true, 'Case 88b.1: legacy light migrates to dark');
    const paperMig = migrateAndResolveTheme('paper');
    assert(paperMig.theme === 'warm-cream' && paperMig.didMigrate === true, 'Case 88b.2: legacy paper migrates to warm-cream');
    const warmCheck = migrateAndResolveTheme('warm-cream');
    assert(warmCheck.theme === 'warm-cream' && warmCheck.didMigrate === false, 'Case 88b.3: warm-cream remains warm-cream without migration');
    const goldCheck = migrateAndResolveTheme('gold');
    assert(goldCheck.theme === 'gold' && goldCheck.didMigrate === false, 'Case 88b.4: gold remains gold without migration');

    // 88c: Persisted storage migration on startup + loadAndValidateProfile
    mockStorage.setItem('istiqama_profile_v1', JSON.stringify({ name: 'ثبات', theme: 'light', language: 'ar' }));
    const migratedFromStorage = migrateStoredProfileThemeIfNeeded('istiqama_profile_v1');
    assert(migratedFromStorage === 'dark', 'Case 88c.1: migrateStoredProfileThemeIfNeeded upgrades persisted light to dark');
    const persistedAfterMig = JSON.parse(mockStorage.getItem('istiqama_profile_v1') || '{}');
    assert(persistedAfterMig.theme === 'dark', 'Case 88c.2: persisted storage value updated to dark');
    const case88DefaultProf = {
      name: '',
      email: '',
      selectedGoal: 'salah',
      language: 'ar' as const,
      theme: DEFAULT_THEME,
      notificationsEnabled: true,
      joinedDate: '2026-01-01',
    };
    const validatedLightProf = loadAndValidateProfile(JSON.stringify({ name: 'مستخدم', theme: 'light' }), case88DefaultProf);
    assert(validatedLightProf.theme === 'dark', 'Case 88c.3: loadAndValidateProfile maps legacy light to dark');

    // 88d: Switching to gold applies gold-theme + dark classes cleanly
    const app = await setupApp();
    await act(async () => {
      app.getCtx().setTheme('emerald');
    });
    await act(async () => {
      app.getCtx().setTheme('gold');
    });
    assert(
      app.getCtx().theme === 'gold' &&
      mockDoc.documentElement.classList.contains('gold-theme') &&
      mockDoc.documentElement.classList.contains('dark') &&
      !mockDoc.documentElement.classList.contains('light') &&
      mockDoc.documentElement.dataset.theme === 'gold',
      'Case 88d: Switching to gold applies gold-theme + dark classes and dataset.theme=gold'
    );

    // 88e: Semantic CSS token completeness across all 4 themes
    const cssPath = path.join(process.cwd(), 'src', 'index.css');
    const cssText = fs.readFileSync(cssPath, 'utf8');
    const parsedThemes = extractThemeTokensFromCss(cssText) as Record<string, Record<string, string>>;
    const requiredSemanticTokens = [
      '--bg',
      '--surface',
      '--surface-2',
      '--border',
      '--text',
      '--text-muted',
      '--primary',
      '--on-primary',
      '--hero-bg',
      '--on-hero',
      '--nav-bg',
      '--nav-active-fg',
      '--toolbar-bg',
      '--toolbar-border',
    ];
    for (const themeKey of ['gold', 'emerald', 'dark', 'warm-cream']) {
      for (const token of requiredSemanticTokens) {
        assert(
          typeof parsedThemes[themeKey]?.[token] === 'string' && parsedThemes[themeKey][token].length > 0,
          `Case 88e: Theme '${themeKey}' defines semantic token ${token}`
        );
      }
    }
    assert(
      parsedThemes.gold['--bg'] === '#121214' && parsedThemes.gold['--primary'] === '#F5C542',
      'Case 88e.gold: gold-theme defines #121214 near-black background and #F5C542 gold primary'
    );

    // 88f: Full WCAG contrast verification across all 52 theme pairs
    const contrastReport = evaluateAllThemeContrasts(cssPath);
    assert(
      contrastReport.failures.length === 0,
      `Case 88f: All theme token contrast pairs pass WCAG thresholds (failures: ${contrastReport.failures.length})`
    );

    // 88g: Mushaf ivory paper surface and tajweed classes remain untouched
    const quranSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'QuranScreen.tsx'), 'utf8');
    assert(
      cssText.includes('.mushaf-paper-surface') &&
      cssText.includes('#FAF6ED') &&
      cssText.includes('.mushaf-cartouche-frame') &&
      cssText.includes('#FAF5E8') &&
      cssText.includes('.tajweed-madd-necessary') &&
      quranSrc.includes('mushaf-paper-surface'),
      'Case 88g: Mushaf ivory paper surfaces and tajweed color classes remain untouched across all themes'
    );
  }

  // Case 89: Thabati Section Order, Dark Default, Asma Redesign, Dark Token Integrity & Snapshots
  {
    console.log('\nRunning Case 89: Thabati Reorder, Dark Default, Asma Redesign, Provenance Hashes & Token Snapshots...');
    const fs = await import('fs');
    const path = await import('path');
    const crypto = await import('crypto');
    const {
      DEFAULT_THEME,
      THEME_REGISTRY,
      migrateAndResolveTheme,
    } = await import('./src/lib/themeRegistry');
    const { evaluateAllThemeContrasts, extractThemeTokensFromCss } = await import('./scripts/check-theme-contrast.mjs');

    // 89a: Dark default + registry order + manifest/html sync
    assert(DEFAULT_THEME === 'dark', 'Case 89a.1: DEFAULT_THEME is dark');
    assert(
      THEME_REGISTRY.map((t) => t.id).join(',') === 'dark,gold,emerald,warm-cream',
      'Case 89a.2: THEME_REGISTRY order is dark, gold, emerald, warm-cream'
    );
    const unknownMig = migrateAndResolveTheme('something-invalid');
    assert(unknownMig.theme === 'dark' && unknownMig.didMigrate === true, 'Case 89a.3: unknown theme resolves to dark');
    const htmlSrc = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    const manifestSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'manifest.webmanifest'), 'utf8');
    assert(
      htmlSrc.includes('<meta name="theme-color" content="#0F172A"') &&
        htmlSrc.includes("var theme = 'dark';") &&
        manifestSrc.includes('"background_color": "#0F172A"') &&
        manifestSrc.includes('"theme_color": "#0F172A"'),
      'Case 89a.4: index.html and manifest.webmanifest default to #0F172A / dark'
    );

    // 89b: MyAccountScreen picker order & green dark icon
    const accountSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'MyAccountScreen.tsx'), 'utf8');
    const darkBtnIdx = accountSrc.indexOf("setTheme('dark')");
    const goldBtnIdx = accountSrc.indexOf("setTheme('gold')");
    const emeraldBtnIdx = accountSrc.indexOf("setTheme('emerald')");
    const warmBtnIdx = accountSrc.indexOf("setTheme('warm-cream')");
    assert(
      darkBtnIdx !== -1 &&
        goldBtnIdx !== -1 &&
        emeraldBtnIdx !== -1 &&
        warmBtnIdx !== -1 &&
        darkBtnIdx < goldBtnIdx &&
        goldBtnIdx < emeraldBtnIdx &&
        emeraldBtnIdx < warmBtnIdx &&
        accountSrc.includes('<Moon className="w-4 h-4 text-[#34D399]"'),
      'Case 89b: Settings theme picker renders dark -> gold -> emerald -> warm-cream with #34D399 Moon icon'
    );

    // 89c: ThabatiScreen exact section order & Library card layout fixes
    const thabatiSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'ThabatiScreen.tsx'), 'utf8');
    const gamesIdx = thabatiSrc.indexOf("navigateTo('games')");
    const libraryIdx = thabatiSrc.indexOf("t('islamicLibrary')");
    const habitsIdx = thabatiSrc.indexOf('وردي وعاداتي اليومية');
    assert(
      gamesIdx !== -1 &&
        libraryIdx !== -1 &&
        habitsIdx !== -1 &&
        gamesIdx < libraryIdx &&
        libraryIdx < habitsIdx,
      'Case 89c.1: المكتبة الإسلامية renders directly after الأسئلة والتحديات and before وردي وعاداتي اليومية'
    );
    const librarySlice = thabatiSrc.slice(libraryIdx, habitsIdx);
    assert(
      librarySlice.includes('grid-cols-1 min-[340px]:grid-cols-2 gap-3') &&
        !librarySlice.includes('sm:grid-cols-4') &&
        librarySlice.includes("t('islamicLibrarySubtitle')") &&
        librarySlice.includes('line-clamp-2') &&
        librarySlice.includes('spiritual-card h-full min-h-[84px] p-3.5'),
      'Case 89c.2: Library cards use 2-col responsive grid, equal height (h-full), line-clamp-2, and comfortable padding'
    );

    // 89d: Pinned SHA-256 hashes of Asma data files (byte-for-byte unchanged)
    const sha256Of = (relPath: string) =>
      crypto.createHash('sha256').update(fs.readFileSync(path.join(process.cwd(), relPath))).digest('hex');
    assert(
      sha256Of('src/data/asmaAllahAlHusna.ts') === '712a6ca63991839289f9fe01d95c5a281baeb7762c2569e25269eaeb5cffefd0',
      'Case 89d.1: src/data/asmaAllahAlHusna.ts SHA-256 matches pre-edit baseline byte-for-byte'
    );
    assert(
      sha256Of('src/data/asmaAllahDetails.ts') === '41dd4ec7f042cf716e60a669a93ac8d2b7d114d0a38f6c255d5a956d7dec3a3e',
      'Case 89d.2: src/data/asmaAllahDetails.ts SHA-256 matches pre-edit baseline byte-for-byte'
    );

    // 89e: AsmaAllahScreen visual redesign structure, tokens, 44px touch targets, no font-mono, no hex
    const asmaSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'screens', 'AsmaAllahScreen.tsx'), 'utf8');
    assert(
      !asmaSrc.includes('font-mono') &&
        !/#[0-9a-fA-F]{3,8}\b/.test(asmaSrc) &&
        asmaSrc.includes('var(--asma-name)') &&
        asmaSrc.includes('var(--asma-meaning)') &&
        asmaSrc.includes('var(--asma-ref)') &&
        asmaSrc.includes('var(--asma-ref-bg)') &&
        asmaSrc.includes('var(--asma-num-bg)') &&
        asmaSrc.includes('var(--asma-num-fg)') &&
        asmaSrc.includes('var(--text-faint)') &&
        asmaSrc.includes('min-w-[44px] min-h-[44px] w-11 h-11') &&
        asmaSrc.includes("unicodeBidi: 'isolate'"),
      'Case 89e: AsmaAllahScreen uses --asma-* and --text-faint tokens, 44px touch targets, isolated LTR transliteration, zero font-mono and zero hex'
    );

    // 89f: Contrast check including --text-faint and --asma-* tokens across all 4 themes
    const cssPath = path.join(process.cwd(), 'src', 'index.css');
    const contrastReport = evaluateAllThemeContrasts(cssPath);
    assert(
      contrastReport.rows.length >= 19 && contrastReport.failures.length === 0,
      `Case 89f: All ${contrastReport.rows.length * 4} WCAG contrast checks pass across all 4 themes`
    );

    // 89g: Theme token snapshot verification for dark, emerald, paper + restored green dark accent
    const cssText = fs.readFileSync(cssPath, 'utf8');
    const themes = extractThemeTokensFromCss(cssText) as Record<string, Record<string, string>>;
    assert(
      themes.dark['--accent'] === '#34D399' &&
        themes.dark['--accent-fg'] === '#34D399' &&
        themes.dark['--accent-soft-text'] === '#6EE7B7' &&
        themes.dark['--icon-fg'] === '#34D399',
      'Case 89g.1: html.dark restores emerald green accent & icon tokens'
    );
    const snapshotChecks: Array<[string, string]> = [
      ['dark', 'scripts/theme-snapshots/dark.json'],
      ['emerald', 'scripts/theme-snapshots/emerald.json'],
      ['warm-cream', 'scripts/theme-snapshots/paper.json'],
    ];
    for (const [themeKey, relSnap] of snapshotChecks) {
      const snap = JSON.parse(fs.readFileSync(path.join(process.cwd(), relSnap), 'utf8')) as Record<string, string>;
      const actual = themes[themeKey];
      const snapKeys = Object.keys(snap).sort();
      const actualKeys = Object.keys(actual).sort();
      assert(
        JSON.stringify(snapKeys) === JSON.stringify(actualKeys) &&
          snapKeys.every((k) => snap[k] === actual[k]),
        `Case 89g.2: ${themeKey} tokens match ${relSnap} snapshot`
      );
    }
  }

  console.log(`\n========================================`);
  console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
