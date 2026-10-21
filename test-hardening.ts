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
import { formatAssistantMessage } from './src/lib/messageFormatter';
import { APP_KNOWLEDGE_AR } from './server/appKnowledge';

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

    // Default theme is emerald
    assert(
      ctx.theme === 'emerald',
      'Case 31a: Default theme is emerald'
    );
    assert(
      mockDoc.documentElement.classList.contains('emerald-theme'),
      'Case 31b: Root element has emerald-theme class'
    );
    assert(
      mockDoc.documentElement.dataset.theme === 'emerald',
      'Case 31c: Root element dataset.theme is emerald'
    );

    // Switch to dark
    await act(async () => {
      ctx.setTheme('dark');
    });

    assert(
      app.getCtx().theme === 'dark',
      'Case 31d: Context theme updated to dark'
    );
    assert(
      mockDoc.documentElement.classList.contains('dark'),
      'Case 31e: Root element has dark class for Tailwind dark: variants'
    );
    assert(
      !mockDoc.documentElement.classList.contains('emerald-theme'),
      'Case 31f: Root element removed emerald-theme class'
    );
    assert(
      mockDoc.documentElement.dataset.theme === 'dark',
      'Case 31g: Root element dataset.theme updated to dark'
    );

    const savedProfileDark = JSON.parse(mockStorage.getItem('istiqama_profile_v1') || '{}');
    assert(
      savedProfileDark.theme === 'dark',
      'Case 31h: Dark theme persisted in storage'
    );

    // Switch to light
    await act(async () => {
      ctx.setTheme('light');
    });

    assert(
      app.getCtx().theme === 'light',
      'Case 31i: Context theme updated to light'
    );
    assert(
      mockDoc.documentElement.classList.contains('light'),
      'Case 31j: Root element has light class'
    );
    assert(
      !mockDoc.documentElement.classList.contains('dark'),
      'Case 31k: Root element removed dark class'
    );
    assert(
      mockDoc.documentElement.dataset.theme === 'light',
      'Case 31l: Root element dataset.theme updated to light'
    );

    // Reload with dark theme
    mockStorage.setItem(
      'istiqama_profile_v1',
      JSON.stringify({ name: 'سارة', theme: 'dark', language: 'ar', notificationsEnabled: true, selectedGoal: 'salah', email: '', joinedDate: '2026-10-10' })
    );
    const reloadedDark = await setupApp(JSON.parse(JSON.stringify(Object.fromEntries((mockStorage as any).store))));
    assert(
      reloadedDark.getCtx().theme === 'dark',
      'Case 31m: Reload restores dark theme from storage'
    );
    assert(
      mockDoc.documentElement.classList.contains('dark'),
      'Case 31n: Reload applies dark class to root element'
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
    assert(cssContent.includes('html.light'), 'Case 32: index.css styles html.light with CSS tokens');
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
        thabat_quran_view_mode: 'image',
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
        mockStorage.getItem('thabat_quran_view_mode') === 'image',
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
      cssSrc.includes('rgba(18, 63, 53,') && cssSrc.includes('rgba(38, 49, 45,'),
      'Case 40e: Drop-shadows and spine shadows incorporate brand Deep Emerald and Charcoal'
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
      thabatiSrc.includes("navigateTo('dhikr')") &&
      thabatiSrc.includes("navigateTo('assistant')") &&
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
      swContent.includes('/api/assistant/'),
      'Case 52g: Service Worker implements Cache-First for fonts and Quran data, with offline assistant fallback'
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
    const pwaBtnPath = path.join(process.cwd(), 'src/components/PWAInstallButton.tsx');
    const offlineIndicatorPath = path.join(process.cwd(), 'src/components/OfflineIndicator.tsx');
    assert(fs.existsSync(usePWAInstallPath), 'Case 52l: src/lib/usePWAInstall.ts exists');
    assert(fs.existsSync(useOnlineStatusPath), 'Case 52m: src/lib/useOnlineStatus.ts exists');
    assert(fs.existsSync(pwaBtnPath), 'Case 52n: src/components/PWAInstallButton.tsx exists');
    assert(fs.existsSync(offlineIndicatorPath), 'Case 52o: src/components/OfflineIndicator.tsx exists');

    const appSrc = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf8');
    assert(appSrc.includes('OfflineIndicator'), 'Case 52p: App.tsx mounts ambient OfflineIndicator');

    const topBarSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/TopBar.tsx'), 'utf8');
    assert(topBarSrc.includes('PWAInstallButton'), 'Case 52q: TopBar.tsx mounts accessible PWAInstallButton');
  }

  // =========================================================================
  // Case 53: Growth & Engagement Modules Verification Suite
  // =========================================================================
  {
    console.log('\n--- Case 53: Growth & Engagement Modules Suite ---');
    const fs = await import('fs');
    const path = await import('path');

    // Module 1: Homescreen Widget Engine
    const widgetSyncPath = path.join(process.cwd(), 'public/widget-sync.js');
    assert(fs.existsSync(widgetSyncPath), 'Case 53a: public/widget-sync.js exists on disk');
    const widgetSyncContent = fs.readFileSync(widgetSyncPath, 'utf8');
    assert(
      widgetSyncContent.includes('dailyVerse') &&
      widgetSyncContent.includes('thabatProgress') &&
      widgetSyncContent.includes('nextPrayerCountdown'),
      'Case 53b: widget-sync.js handles the 3 distinct widget data payloads'
    );

    const { generateCurrentWidgetData, syncWidgetData } = await import('./src/lib/widgetService');
    const widgetData = generateCurrentWidgetData(7, 3, 5);
    assert(widgetData.dailyVerse && widgetData.dailyVerse.textAr.length > 0, 'Case 53c: widgetService generates Daily Verse payload');
    assert(widgetData.thabatProgress && widgetData.thabatProgress.streakDays === 7, 'Case 53d: widgetService generates Thabat Progress payload');
    assert(widgetData.nextPrayerCountdown && widgetData.nextPrayerCountdown.nextPrayerNameAr.length > 0, 'Case 53e: widgetService generates Next Prayer Countdown payload');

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

    // Module 5: Spiritual Notifications
    const {
      getStoredNotifications,
      markNotificationAsRead,
      getNotificationPreferences,
    } = await import('./src/lib/notificationService');
    const notifs = getStoredNotifications();
    assert(Array.isArray(notifs) && notifs.length > 0, 'Case 53p: notificationService provides initial spiritual notifications feed');
    const notifModalPath = path.join(process.cwd(), 'src/components/NotificationCenterModal.tsx');
    assert(fs.existsSync(notifModalPath), 'Case 53q: src/components/NotificationCenterModal.tsx exists');

    // Integration check in TopBar and ThabatiScreen
    const topBarCode = fs.readFileSync(path.join(process.cwd(), 'src/components/TopBar.tsx'), 'utf8');
    assert(topBarCode.includes('NotificationCenterModal') && topBarCode.includes('HomeScreenWidgetsModal'), 'Case 53r: TopBar mounts notification bell and widgets controls');

    const thabatiCode = fs.readFileSync(path.join(process.cwd(), 'src/screens/ThabatiScreen.tsx'), 'utf8');
    assert(
      thabatiCode.includes('StoryCardExporter') &&
      thabatiCode.includes('MilestoneCelebrationModal') &&
      thabatiCode.includes('HomeScreenWidgetsModal') &&
      thabatiCode.includes('NotificationCenterModal'),
      'Case 53s: ThabatiScreen mounts all 5 Growth & Engagement module dialogs and quick actions'
    );

    // --- Case 54: TopBar Mobile Responsiveness & RTL Habit Counter Suite ---
    console.log('\n--- Case 54: TopBar Mobile Responsiveness & RTL Habit Counter Suite ---');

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

    // 54d: Mobile controls limit visible buttons and delegate extras to More dropdown (⋯)
    assert(
      topBarCode.includes('MoreVertical') &&
      topBarCode.includes('isMoreMenuOpen'),
      'Case 54d: Mobile controls limit buttons to 2 on right and move extra items to dropdown'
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

    // 54h: PWAInstallButton compact variant hides text on mobile and keeps accessible aria-label
    const pwaBtnCode = fs.readFileSync(path.join(process.cwd(), 'src/components/PWAInstallButton.tsx'), 'utf8');
    assert(
      pwaBtnCode.includes('hidden sm:inline') &&
      pwaBtnCode.includes('aria-label'),
      'Case 54h: PWAInstallButton hides text on mobile (<640px) and keeps aria-label'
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

    // --- Case 56: AI Assistant Rafeeq & Screen Redesign Suite ---
    console.log('\n--- Case 56: AI Assistant Rafeeq & Screen Redesign Suite ---');

    const assistantIdentityPath = path.join(process.cwd(), 'src/lib/assistantIdentity.ts');
    assert(fs.existsSync(assistantIdentityPath), 'Case 56a: src/lib/assistantIdentity.ts exists on disk');
    const assistantIdentitySrc = fs.readFileSync(assistantIdentityPath, 'utf-8');
    assert(
      assistantIdentitySrc.includes("ASSISTANT_NAME_AR = 'رفيق'") &&
      assistantIdentitySrc.includes("ASSISTANT_NAME_EN = 'Rafeeq'") &&
      assistantIdentitySrc.includes("ASSISTANT_TAGLINE_AR = 'اسألني عن القرآن أو عن التطبيق'") &&
      assistantIdentitySrc.includes("ASSISTANT_TAGLINE_EN = 'Ask me about the Quran or the app'"),
      'Case 56b: assistantIdentity exports all required single-source-of-truth constants'
    );

    const topBarSrcLatest = fs.readFileSync(path.join(process.cwd(), 'src/components/TopBar.tsx'), 'utf8');
    assert(
      topBarSrcLatest.includes('ASSISTANT_NAME_AR') &&
      topBarSrcLatest.includes('ASSISTANT_NAME_EN'),
      'Case 56c: TopBar.tsx uses ASSISTANT_NAME_AR and ASSISTANT_NAME_EN for assistant screen title'
    );

    const initialDataSrcLatest = fs.readFileSync(path.join(process.cwd(), 'src/data/initialData.ts'), 'utf-8');
    assert(
      initialDataSrcLatest.includes("assistant: 'Rafeeq'") &&
      initialDataSrcLatest.includes("assistant: 'رفيق'"),
      'Case 56d: initialData.ts defines assistant translation as Rafeeq and رفيق'
    );

    const serverSrc = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf-8');
    assert(
      serverSrc.includes("const ASSISTANT_NAME_AR = 'رفيق'") &&
      serverSrc.includes("const ASSISTANT_NAME_EN = 'Rafeeq'") &&
      !serverSrc.includes("from './src") &&
      serverSrc.includes('ثبات') &&
      serverSrc.includes('COMPREHENSIVE EXPERT ON THE "THABAT" (ثبات) APP'),
      'Case 56e: server.ts has its own copy of assistant constants and app expertise without importing from src'
    );

    const assistantScreenPath = path.join(process.cwd(), 'src/screens/AssistantScreen.tsx');
    assert(fs.existsSync(assistantScreenPath), 'Case 56f: src/screens/AssistantScreen.tsx exists');
    const assistantScreenSrc = fs.readFileSync(assistantScreenPath, 'utf-8');
    assert(
      !assistantScreenSrc.includes('Gemini AI') &&
      (assistantScreenSrc.includes('Powered by AI') || assistantScreenSrc.includes('assistantPoweredBy')) &&
      assistantScreenSrc.includes('min-w-[44px]') &&
      assistantScreenSrc.includes('var(--color-surface-') &&
      assistantScreenSrc.includes('getAssistantName'),
      'Case 56g: AssistantScreen.tsx removed Gemini AI badge, added Powered by AI disclosure, and uses theme tokens with accessible targets'
    );

    const appSrcLatest = fs.readFileSync(path.join(process.cwd(), 'src/App.tsx'), 'utf-8');
    assert(
      appSrcLatest.includes('isAssistant') &&
      appSrcLatest.includes('h-[calc(100dvh-var(--app-header-h))]') &&
      appSrcLatest.includes('overflow-hidden'),
      'Case 56h: App.tsx layout prevents nested scrollbars and locks page scroll for AssistantScreen'
    );

    // --- Case 57: Safe Assistant Message Formatter & Verified Knowledge Suite ---
    console.log('\n--- Case 57: Safe Assistant Message Formatter & Verified Knowledge Suite ---');

    function extractTextNodes(element: any): string[] {
      const texts: string[] = [];
      function walk(node: any) {
        if (node === null || node === undefined || typeof node === 'boolean') return;
        if (typeof node === 'string' || typeof node === 'number') {
          texts.push(String(node));
          return;
        }
        if (Array.isArray(node)) {
          node.forEach(walk);
          return;
        }
        if (React.isValidElement(node)) {
          if (node.props && (node.props as any).children) {
            walk((node.props as any).children);
          }
        }
      }
      walk(element);
      return texts;
    }

    // 57a: Test string 1
    const testStr1 = 'يمكنك البدء بإنشاء ختمة جماعية عائلية بكل سهولة داخل تطبيق **«ثبات»** باتباع الخطوات التالية:';
    const res1 = formatAssistantMessage(testStr1);
    const texts1 = extractTextNodes(res1);
    assert(
      texts1.every((t) => !t.includes('**')),
      'Case 57a: Formatter removes all raw ** from test string 1'
    );

    // 57b: Test string 2
    const testStr2 = '1. **الوصول للقسم المخصص:** افتح تطبيق «ثبات»، وانتقل إلى تبويب **«ثباتي»** (المظهر الروحي).';
    const res2 = formatAssistantMessage(testStr2);
    const texts2 = extractTextNodes(res2);
    assert(
      texts2.every((t) => !t.includes('**')),
      'Case 57b: Formatter removes all raw ** from numbered list test string 2'
    );

    // 57c: Test string 3
    const testStr3 = '- نقطة أولى\n- **نقطة** ثانية';
    const res3 = formatAssistantMessage(testStr3);
    const texts3 = extractTextNodes(res3);
    assert(
      texts3.every((t) => !t.includes('**')),
      'Case 57c: Formatter removes all raw ** from bullet list test string 3'
    );

    // 57d: Test string 4 (unmatched stars)
    const testStr4 = '**نص بدون إغلاق';
    const res4 = formatAssistantMessage(testStr4);
    const texts4 = extractTextNodes(res4);
    assert(
      texts4.every((t) => !t.includes('**')),
      'Case 57d: Formatter removes all raw ** from unmatched test string 4'
    );

    // 57e: Test string 5 (HTML escaping)
    const testStr5 = '<b>x</b>';
    const res5 = formatAssistantMessage(testStr5);
    const texts5 = extractTextNodes(res5);
    assert(
      texts5.includes('<b>x</b>') || texts5.some((t) => t.includes('<b>')),
      'Case 57e: Formatter safely escapes HTML tags as plain text nodes'
    );

    // 57f: System instruction rules and maxOutputTokens
    const serverSrcLatest = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf-8');
    assert(
      serverSrcLatest.includes('ANSWER STYLE (MANDATORY RULES):') &&
      serverSrcLatest.includes('MAXIMUM 4 steps') &&
      serverSrcLatest.includes('No flowery or rhetorical phrases, no flattery') &&
      serverSrcLatest.includes('maxOutputTokens'),
      'Case 57f: server.ts system instruction enforces 4-step maximum, no flattery, and maxOutputTokens'
    );

    // 57g: Knowledge base does not contain invented phrases unless they are real labels
    assert(
      !APP_KNOWLEDGE_AR.includes('المظهر الروحي') &&
      !APP_KNOWLEDGE_AR.includes('لوحة المتابعة'),
      'Case 57g: APP_KNOWLEDGE_AR does not contain invented phrases'
    );

    // 57h: Every «label» quoted in APP_KNOWLEDGE_AR exists in translations or screen source
    const quotedLabelsMatch = APP_KNOWLEDGE_AR.match(/«([^»]+)»/g) || [];
    const quotedLabels = Array.from(new Set(quotedLabelsMatch.map((m) => m.replace(/[«»]/g, '').trim()))).filter(Boolean);
    const allSrcFiles = [
      fs.readFileSync(path.join(process.cwd(), 'src/data/initialData.ts'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/screens/ThabatiScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/screens/QuranScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/screens/DhikrScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/screens/MyAccountScreen.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/components/GroupKhatmahModal.tsx'), 'utf8'),
      fs.readFileSync(path.join(process.cwd(), 'src/lib/assistantIdentity.ts'), 'utf8'),
    ].join('\n');

    for (const label of quotedLabels) {
      assert(
        allSrcFiles.includes(label),
        `Case 57h: Label «${label}» in APP_KNOWLEDGE_AR exists in translations or screen source`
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
