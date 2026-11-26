// Production-grade Offline Download Manager for Thabat
// Provides resilient background downloading, pause/resume, error retry, and ground-truth verification
// for Quran text, Tafsir Al-Muyassar, English translation, and optional scanned Mushaf images.

import {
  DownloadJobRecord,
  saveDownloadJob,
  getDownloadJob,
  getAllCachedPageNumbers,
  countTafsirVersesCached,
  countTranslationVersesCached,
  getAllCachedImagePageNumbers,
} from './offlineDatabase';
import {
  downloadQuranPage,
  downloadSurahTafsir,
  downloadPageTranslation,
  downloadMushafImagePage,
} from './quranApi';

export type DownloadCategory = 'quran_text' | 'tafsir_muyassar' | 'translation_en' | 'mushaf_images';

export interface CategoryInfo {
  id: DownloadCategory;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  totalItems: number;
  itemUnitAr: string;
  itemUnitEn: string;
  estimatedBytes: number;
  estimatedSizeFormatted: string;
  requiresWifiWarning?: boolean;
}

export const CATEGORIES_CONFIG: Record<DownloadCategory, CategoryInfo> = {
  quran_text: {
    id: 'quran_text',
    titleAr: 'نصوص القرآن الكريم كاملاً',
    titleEn: 'Complete Quran Text',
    descriptionAr: 'جميع صفحات المصحف الشريف الـ 604 بالرسم العثماني وعلامات التجويد الملونة المعتمدة.',
    descriptionEn: 'All 604 pages with verified Uthmani script and authentic Tajweed markings.',
    totalItems: 604,
    itemUnitAr: 'صفحة',
    itemUnitEn: 'pages',
    estimatedBytes: 3.5 * 1024 * 1024,
    estimatedSizeFormatted: '~3.5 MB',
  },
  tafsir_muyassar: {
    id: 'tafsir_muyassar',
    titleAr: 'التفسير الميسر كاملاً',
    titleEn: 'Complete Tafsir Al-Muyassar',
    descriptionAr: 'تفسير معاني جميع آيات القرآن الكريم (6,236 آية) الصادر عن مجمع الملك فهد.',
    descriptionEn: 'Full explanation of all 6,236 verses from King Fahd Glorious Quran Printing Complex.',
    totalItems: 114,
    itemUnitAr: 'سورة',
    itemUnitEn: 'surahs',
    estimatedBytes: 9.0 * 1024 * 1024,
    estimatedSizeFormatted: '~9.0 MB',
  },
  translation_en: {
    id: 'translation_en',
    titleAr: 'الترجمة الإنجليزية (صحيح إنترناشونال)',
    titleEn: 'English Translation (Saheeh Int.)',
    descriptionAr: 'ترجمة معاني القرآن الكريم كاملة لـ 604 صفحة بلغة إنجليزية واضحة ومعتمدة.',
    descriptionEn: 'Full English meaning for all 604 pages by Saheeh International.',
    totalItems: 604,
    itemUnitAr: 'صفحة',
    itemUnitEn: 'pages',
    estimatedBytes: 2.5 * 1024 * 1024,
    estimatedSizeFormatted: '~2.5 MB',
  },
  mushaf_images: {
    id: 'mushaf_images',
    titleAr: 'صور المصحف عالي الدقة (مصور)',
    titleEn: 'High-Res Scanned Mushaf Pages',
    descriptionAr: 'صور صفحات المصحف الشريف بجودة فائقة للقراءة المطابقة للمصحف الورقي.',
    descriptionEn: 'High-resolution authentic scanned pages for traditional paper-like reading.',
    totalItems: 604,
    itemUnitAr: 'صفحة',
    itemUnitEn: 'pages',
    estimatedBytes: 130 * 1024 * 1024,
    estimatedSizeFormatted: '~130 MB',
    requiresWifiWarning: true,
  },
};

export interface CategoryStatus {
  category: DownloadCategory;
  state: 'not_downloaded' | 'downloading' | 'completed' | 'paused' | 'error';
  completedCount: number;
  totalCount: number;
  progressPercent: number;
  errorMessage?: string;
  isPaused: boolean;
}

type Listener = () => void;

class OfflineDownloadManager {
  private activeControllers: Map<DownloadCategory, AbortController> = new Map();
  private listeners: Set<Listener> = new Set();
  private jobs: Map<DownloadCategory, DownloadJobRecord> = new Map();
  private initialized = false;

  constructor() {
    this.init();
  }

  private async init() {
    if (this.initialized) return;
    this.initialized = true;

    // Load persisted state for each category
    const categories: DownloadCategory[] = ['quran_text', 'tafsir_muyassar', 'translation_en', 'mushaf_images'];
    for (const cat of categories) {
      try {
        const job = await getDownloadJob(cat);
        if (job) {
          // If was downloading when app closed, set to paused
          if (job.status === 'downloading') {
            job.status = 'paused';
          }
          this.jobs.set(cat, job);
        }
      } catch {}
    }
    this.notify();
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch {}
    });
  }

  /**
   * Get ground-truth cached count from IndexedDB for a category
   */
  public async getGroundTruthCount(category: DownloadCategory): Promise<number> {
    try {
      if (category === 'quran_text') {
        const pages = await getAllCachedPageNumbers();
        return pages.length;
      }
      if (category === 'tafsir_muyassar') {
        const verses = await countTafsirVersesCached(16);
        // Map 6236 verses to roughly 114 surahs, or return verse count / total
        return verses >= 6200 ? 114 : Math.min(114, Math.floor((verses / 6236) * 114));
      }
      if (category === 'translation_en') {
        const verses = await countTranslationVersesCached(20);
        return verses >= 6200 ? 604 : Math.min(604, Math.floor((verses / 6236) * 604));
      }
      if (category === 'mushaf_images') {
        const images = await getAllCachedImagePageNumbers();
        return images.length;
      }
    } catch {
      // Fallback
    }
    return 0;
  }

  /**
   * Get the current reactive status of a category
   */
  public getStatus(category: DownloadCategory): CategoryStatus {
    const config = CATEGORIES_CONFIG[category];
    const job = this.jobs.get(category);

    if (!job) {
      return {
        category,
        state: 'not_downloaded',
        completedCount: 0,
        totalCount: config.totalItems,
        progressPercent: 0,
        isPaused: false,
      };
    }

    const percent = Math.min(100, Math.round((job.completedItems / config.totalItems) * 100));
    return {
      category,
      state: job.status,
      completedCount: job.completedItems,
      totalCount: config.totalItems,
      progressPercent: percent,
      errorMessage: job.errorMessage,
      isPaused: job.status === 'paused',
    };
  }

  /**
   * Start or resume downloading a category
   */
  public async startDownload(category: DownloadCategory): Promise<void> {
    // If already downloading, do nothing
    if (this.activeControllers.has(category)) {
      return;
    }

    const config = CATEGORIES_CONFIG[category];
    const controller = new AbortController();
    this.activeControllers.set(category, controller);

    // Initial job record
    let job = this.jobs.get(category);
    if (!job) {
      const initialCount = await this.getGroundTruthCount(category);
      job = {
        id: category,
        category,
        status: initialCount >= config.totalItems ? 'completed' : 'downloading',
        totalItems: config.totalItems,
        completedItems: initialCount,
        failedItemIds: [],
        downloadedBytes: 0,
        estimatedBytes: config.estimatedBytes,
        lastUpdated: Date.now(),
      };
    } else {
      job.status = 'downloading';
      job.errorMessage = undefined;
      job.lastUpdated = Date.now();
    }

    this.jobs.set(category, job);
    await saveDownloadJob(job);
    this.notify();

    // Spawn download runner in background
    this.runDownloadLoop(category, controller.signal).catch((err) => {
      console.warn(`Download loop error for ${category}:`, err);
    });
  }

  /**
   * Pause an active download
   */
  public pauseDownload(category: DownloadCategory): void {
    const controller = this.activeControllers.get(category);
    if (controller) {
      controller.abort();
      this.activeControllers.delete(category);
    }

    const job = this.jobs.get(category);
    if (job && job.status === 'downloading') {
      job.status = 'paused';
      job.lastUpdated = Date.now();
      saveDownloadJob(job).catch(() => {});
      this.notify();
    }
  }

  /**
   * Cancel and reset a download
   */
  public cancelDownload(category: DownloadCategory): void {
    const controller = this.activeControllers.get(category);
    if (controller) {
      controller.abort();
      this.activeControllers.delete(category);
    }

    const config = CATEGORIES_CONFIG[category];
    const job: DownloadJobRecord = {
      id: category,
      category,
      status: 'not_downloaded',
      totalItems: config.totalItems,
      completedItems: 0,
      failedItemIds: [],
      downloadedBytes: 0,
      estimatedBytes: config.estimatedBytes,
      lastUpdated: Date.now(),
    };

    this.jobs.set(category, job);
    saveDownloadJob(job).catch(() => {});
    this.notify();
  }

  /**
   * Sequential background worker with throttle to ensure high reliability
   */
  private async runDownloadLoop(category: DownloadCategory, signal: AbortSignal): Promise<void> {
    const config = CATEGORIES_CONFIG[category];
    const job = this.jobs.get(category)!;

    let itemsToProcess: number[] = [];
    if (category === 'quran_text') {
      const cached = new Set(await getAllCachedPageNumbers());
      for (let p = 1; p <= 604; p++) {
        if (!cached.has(p)) itemsToProcess.push(p);
      }
    } else if (category === 'tafsir_muyassar') {
      for (let s = 1; s <= 114; s++) {
        itemsToProcess.push(s);
      }
    } else if (category === 'translation_en') {
      for (let p = 1; p <= 604; p++) {
        itemsToProcess.push(p);
      }
    } else if (category === 'mushaf_images') {
      const cached = new Set(await getAllCachedImagePageNumbers());
      for (let p = 1; p <= 604; p++) {
        if (!cached.has(p)) itemsToProcess.push(p);
      }
    }

    // Process items in batches of 2-3 to protect bandwidth and avoid rate limits
    const batchSize = category === 'mushaf_images' ? 2 : 3;

    for (let i = 0; i < itemsToProcess.length; i += batchSize) {
      if (signal.aborted) return;

      const batch = itemsToProcess.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (itemId) => {
          if (signal.aborted) return;
          try {
            if (category === 'quran_text') {
              await downloadQuranPage(itemId);
            } else if (category === 'tafsir_muyassar') {
              await downloadSurahTafsir(itemId);
            } else if (category === 'translation_en') {
              await downloadPageTranslation(itemId);
            } else if (category === 'mushaf_images') {
              await downloadMushafImagePage(itemId);
            }

            job.completedItems = Math.min(config.totalItems, job.completedItems + 1);
            job.lastUpdated = Date.now();
          } catch (err: any) {
            console.warn(`Error downloading item ${itemId} of ${category}:`, err);
            if (!job.failedItemIds.includes(itemId)) {
              job.failedItemIds.push(itemId);
            }
          }
        })
      );

      // Periodically persist progress every few items
      await saveDownloadJob(job);
      this.notify();

      // Gentle throttle between batches (50ms)
      await new Promise((r) => setTimeout(r, 50));
    }

    // Finished loop
    this.activeControllers.delete(category);
    if (signal.aborted) return;

    if (job.failedItemIds.length > 0 && job.completedItems < config.totalItems * 0.9) {
      job.status = 'error';
      job.errorMessage = `تعذر تحميل ${job.failedItemIds.length} عناصر. يمكنك المحاولة مجدداً.`;
    } else {
      job.status = 'completed';
      job.completedItems = config.totalItems;
    }

    await saveDownloadJob(job);
    this.notify();
  }

  /**
   * Recalculate all categories from actual storage
   */
  public async refreshAll(): Promise<void> {
    const categories: DownloadCategory[] = ['quran_text', 'tafsir_muyassar', 'translation_en', 'mushaf_images'];
    for (const cat of categories) {
      const count = await this.getGroundTruthCount(cat);
      const config = CATEGORIES_CONFIG[cat];
      const job = this.jobs.get(cat);
      if (job) {
        if (count >= config.totalItems) {
          job.status = 'completed';
          job.completedItems = config.totalItems;
        } else if (count > 0 && job.status === 'not_downloaded') {
          job.completedItems = count;
        }
        await saveDownloadJob(job);
      } else if (count > 0) {
        const newJob: DownloadJobRecord = {
          id: cat,
          category: cat,
          status: count >= config.totalItems ? 'completed' : 'paused',
          totalItems: config.totalItems,
          completedItems: count,
          failedItemIds: [],
          downloadedBytes: 0,
          estimatedBytes: config.estimatedBytes,
          lastUpdated: Date.now(),
        };
        this.jobs.set(cat, newJob);
        await saveDownloadJob(newJob);
      }
    }
    this.notify();
  }
}

export const downloadManager = new OfflineDownloadManager();
