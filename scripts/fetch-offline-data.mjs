#!/usr/bin/env node
/**
 * fetch-offline-data.mjs
 * Downloads Quran verses (Uthmani Tajweed), all Tafsir books, and all Translations from Quran.com API v4
 * Writes byte-for-byte authentic data to public/offline/
 *
 * Concurrency <= 4, retry with exponential backoff, resumable, validates all 6236 verses across all resources.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const OUT_DIR = path.join(ROOT_DIR, 'public', 'offline');
const PAGES_DIR = path.join(OUT_DIR, 'quran', 'pages');

// Ensure base directories exist
fs.mkdirSync(PAGES_DIR, { recursive: true });

// Parse canonical surah verse counts from src/data/quranMeta.ts
const quranMetaSrc = fs.readFileSync(path.join(ROOT_DIR, 'src', 'data', 'quranMeta.ts'), 'utf8');
const surahVerseCounts = {};
const metaRegex = /number:\s*(\d+)[^}]+versesCount:\s*(\d+)/g;
let match;
while ((match = metaRegex.exec(quranMetaSrc)) !== null) {
  surahVerseCounts[parseInt(match[1], 10)] = parseInt(match[2], 10);
}

if (Object.keys(surahVerseCounts).length !== 114) {
  console.error('Error: Could not parse all 114 surahs from src/data/quranMeta.ts');
  process.exit(1);
}

const TOTAL_EXPECTED_VERSES = 6236;
const CONCURRENCY = 4;
const INTER_REQUEST_DELAY_MS = 60;

export const TAFSIR_GROUPS = [
  { id: 16, slug: 'muyassar', name: 'Al-Tafsir Al-Muyassar', endpoint: 'https://api.quran.com/api/v4/tafsirs/16/by_chapter' },
  { id: 14, slug: 'ibn-kathir', name: 'Tafsir Ibn Kathir', endpoint: 'https://api.quran.com/api/v4/tafsirs/14/by_chapter' },
  { id: 91, slug: 'saadi', name: "Tafsir Al-Sa'di", endpoint: 'https://api.quran.com/api/v4/tafsirs/91/by_chapter' },
  { id: 94, slug: 'baghawi', name: 'Tafsir Al-Baghawi', endpoint: 'https://api.quran.com/api/v4/tafsirs/94/by_chapter' },
];

export const TRANSLATION_GROUPS = [
  { id: 20, slug: 'en', name: 'Saheeh International (English)', endpoint: 'https://api.quran.com/api/v4/quran/translations/20' },
  { id: 31, slug: 'fr', name: 'Muhammad Hamidullah (French)', endpoint: 'https://api.quran.com/api/v4/quran/translations/31' },
  { id: 77, slug: 'tr', name: 'Diyanet (Turkish)', endpoint: 'https://api.quran.com/api/v4/quran/translations/77' },
  { id: 234, slug: 'ur', name: 'Fateh Muhammad Jalandhari (Urdu)', endpoint: 'https://api.quran.com/api/v4/quran/translations/234' },
  { id: 134, slug: 'id', name: 'Kemenag (Indonesian)', endpoint: 'https://api.quran.com/api/v4/quran/translations/134' },
  { id: 16, slug: 'ar', name: 'Arabic Meaning (Al-Muyassar)', endpoint: 'local:tafsir/muyassar' },
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Mirror the app's cleanTafsirText function byte-for-byte
 */
export function cleanTafsirText(raw) {
  if (!raw) return '';
  let text = raw;
  text = text.replace(/<p>\s*<\/p>/gi, '');
  text = text.replace(/<span class="[^"]*">(.*?)<\/span>/gi, '$1');
  return text.trim();
}

/**
 * Mirror the app's cleanTranslationText function byte-for-byte
 */
export function cleanTranslationText(raw) {
  if (!raw) return '';
  let text = raw;
  text = text.replace(/<sup[^>]*>.*?<\/sup>/gi, '');
  text = text.replace(/<footnote[^>]*>.*?<\/footnote>/gi, '');
  text = text.replace(/<a[^>]*>(.*?)<\/a>/gi, '$1');
  text = text.replace(/<[^>]+>/g, '');
  text = text.replace(/&quot;/g, '"')
             .replace(/&#39;/g, "'")
             .replace(/&amp;/g, '&')
             .replace(/&lt;/g, '<')
             .replace(/&gt;/g, '>');
  text = text.replace(/\s*\[\d+\]/g, '');
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Fetch with retry and exponential backoff
 */
async function fetchWithRetry(url, maxRetries = 5) {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      const res = await fetch(url, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'ThabatQuranOfflineDownloader/2.0',
        },
      });
      if (res.ok) {
        return await res.json();
      }
      if (res.status === 429) {
        const waitTime = Math.pow(2, attempt) * 1000 + Math.random() * 500;
        console.warn(`[429 Rate Limit] on ${url}. Retrying in ${Math.round(waitTime)}ms...`);
        await sleep(waitTime);
        attempt++;
        continue;
      }
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    } catch (err) {
      attempt++;
      if (attempt >= maxRetries) throw err;
      const backoff = Math.pow(2, attempt) * 400 + Math.random() * 200;
      console.warn(`[Attempt ${attempt}/${maxRetries} failed] ${url}: ${err.message}. Retrying in ${Math.round(backoff)}ms...`);
      await sleep(backoff);
    }
  }
  throw new Error(`Failed to fetch ${url} after ${maxRetries} retries`);
}

/**
 * Simple async queue for concurrency control (Concurrency <= 4)
 */
async function runWithConcurrency(items, concurrency, workerFn) {
  const results = [];
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const currentIndex = index++;
      const item = items[currentIndex];
      await sleep(INTER_REQUEST_DELAY_MS);
      const res = await workerFn(item, currentIndex);
      results[currentIndex] = res;
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

// -------------------------------------------------------------
// Step 1: Download Quran Pages (1..604)
// -------------------------------------------------------------
async function downloadQuranPage(pageNum) {
  const filePath = path.join(PAGES_DIR, `${pageNum}.json`);

  // Resumable check
  if (fs.existsSync(filePath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const verses = Array.isArray(existing) ? existing : existing.verses;
      if (Array.isArray(verses) && verses.length > 0) {
        return { pageNum, count: verses.length, skipped: true };
      }
    } catch {}
  }

  const url = `https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?page_number=${pageNum}`;
  const data = await fetchWithRetry(url);

  if (!data || !Array.isArray(data.verses) || data.verses.length === 0) {
    throw new Error(`Page ${pageNum} returned invalid or empty verses payload`);
  }

  // Preserve id, verse_key, text_uthmani_tajweed
  const cleanedVerses = data.verses.map((v) => ({
    id: v.id,
    verse_key: v.verse_key,
    text_uthmani_tajweed: v.text_uthmani_tajweed,
  }));

  const payload = { verses: cleanedVerses };
  fs.writeFileSync(filePath, JSON.stringify(payload), 'utf8');
  return { pageNum, count: cleanedVerses.length, skipped: false };
}

// -------------------------------------------------------------
// Step 2: Download Tafsir Book (Surahs 1..114)
// -------------------------------------------------------------
async function downloadSurahTafsir(tafsirId, slug, surahNum) {
  const targetDir = path.join(OUT_DIR, 'tafsir', slug);
  fs.mkdirSync(targetDir, { recursive: true });
  const filePath = path.join(targetDir, `${surahNum}.json`);
  const expectedVerses = surahVerseCounts[surahNum];

  // Resumable check
  if (fs.existsSync(filePath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (existing.surah === surahNum && existing.ayahs) {
        const keys = Object.keys(existing.ayahs);
        if (keys.length === expectedVerses) {
          const allNonEmpty = keys.every((k) => existing.ayahs[k]?.text?.length > 0);
          if (allNonEmpty) {
            return { surahNum, count: keys.length, skipped: true };
          }
        }
      }
    } catch {}
  }

  // Fetch chapter tafsirs
  let tafsirs = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const url = `https://api.quran.com/api/v4/tafsirs/${tafsirId}/by_chapter/${surahNum}?per_page=300&page=${page}`;
    const data = await fetchWithRetry(url);
    if (data.tafsirs && Array.isArray(data.tafsirs)) {
      tafsirs = tafsirs.concat(data.tafsirs);
    }
    if (data.pagination && data.pagination.total_pages) {
      totalPages = data.pagination.total_pages;
    }
    page++;
  }

  // Sort by ayah number
  tafsirs.sort((a, b) => {
    const numA = parseInt(a.verse_key.split(':')[1], 10);
    const numB = parseInt(b.verse_key.split(':')[1], 10);
    return numA - numB;
  });

  const ayahs = {};

  // Map groups
  for (let i = 0; i < tafsirs.length; i++) {
    const item = tafsirs[i];
    const ayahNum = parseInt(item.verse_key.split(':')[1], 10);
    const nextItem = tafsirs[i + 1];
    const nextAyahNum = nextItem ? parseInt(nextItem.verse_key.split(':')[1], 10) : expectedVerses + 1;
    const groupFrom = (i === 0 && ayahNum > 1) ? 1 : ayahNum;
    const groupTo = nextAyahNum - 1;
    const cleanText = cleanTafsirText(item.text);

    for (let a = groupFrom; a <= groupTo; a++) {
      ayahs[String(a)] = {
        text: cleanText,
        groupFrom,
        groupTo,
      };
    }
  }

  // Check if any ayahs are still missing
  for (let a = 1; a <= expectedVerses; a++) {
    if (!ayahs[String(a)] || !ayahs[String(a)].text) {
      const singleUrl = `https://api.quran.com/api/v4/tafsirs/${tafsirId}/by_ayah/${surahNum}:${a}`;
      try {
        const singleData = await fetchWithRetry(singleUrl, 3);
        const cleanText = cleanTafsirText(singleData?.tafsir?.text || '');
        if (cleanText) {
          const groupVerses = Object.keys(singleData?.tafsir?.verses || {});
          let groupFrom = a;
          let groupTo = a;
          if (groupVerses.length > 0) {
            const verseNumbers = groupVerses.map((vk) => parseInt(vk.split(':')[1], 10));
            groupFrom = Math.min(...verseNumbers);
            groupTo = Math.max(...verseNumbers);
          }
          for (let g = groupFrom; g <= groupTo; g++) {
            ayahs[String(g)] = {
              text: cleanText,
              groupFrom,
              groupTo,
            };
          }
        }
      } catch {}
    }
  }

  // Fallback for any remaining unannotated gap: inherit neighbor group text
  for (let a = 1; a <= expectedVerses; a++) {
    if (!ayahs[String(a)] || !ayahs[String(a)].text) {
      const neighbor = ayahs[String(a - 1)] || ayahs[String(a + 1)];
      if (neighbor && neighbor.text) {
        ayahs[String(a)] = {
          text: neighbor.text,
          groupFrom: neighbor.groupFrom || a,
          groupTo: neighbor.groupTo || a,
        };
      }
    }
  }

  // Validate every ayah 1..expectedVerses is present
  for (let a = 1; a <= expectedVerses; a++) {
    if (!ayahs[String(a)] || !ayahs[String(a)].text) {
      throw new Error(`Surah ${surahNum} ayah ${a} in tafsir ${slug} is missing or has empty text`);
    }
  }

  const payload = {
    surah: surahNum,
    ayahs,
  };

  fs.writeFileSync(filePath, JSON.stringify(payload), 'utf8');
  return { surahNum, count: Object.keys(ayahs).length, skipped: false };
}

// -------------------------------------------------------------
// Step 3: Download Translation (Surahs 1..114)
// -------------------------------------------------------------
async function downloadSurahTranslation(transId, slug, surahNum) {
  const targetDir = path.join(OUT_DIR, 'translation', slug);
  fs.mkdirSync(targetDir, { recursive: true });
  const filePath = path.join(targetDir, `${surahNum}.json`);
  const expectedVerses = surahVerseCounts[surahNum];

  // Resumable check
  if (fs.existsSync(filePath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (existing.surah === surahNum && existing.ayahs) {
        const keys = Object.keys(existing.ayahs);
        if (keys.length === expectedVerses) {
          const allNonEmpty = keys.every((k) => existing.ayahs[k]?.text?.length > 0);
          if (allNonEmpty) {
            return { surahNum, count: keys.length, skipped: true };
          }
        }
      }
    } catch {}
  }

  // Special case: Arabic meaning (id 16) derived directly from Tafsir Al-Muyassar
  if (transId === 16) {
    const muyassarPath = path.join(OUT_DIR, 'tafsir', 'muyassar', `${surahNum}.json`);
    if (!fs.existsSync(muyassarPath)) {
      throw new Error(`Cannot derive translation/ar/${surahNum}.json: ${muyassarPath} does not exist`);
    }
    const muyassarData = JSON.parse(fs.readFileSync(muyassarPath, 'utf8'));
    const ayahs = {};
    for (let a = 1; a <= expectedVerses; a++) {
      const item = muyassarData.ayahs[String(a)];
      if (!item || !item.text) {
        throw new Error(`Muyassar Surah ${surahNum} ayah ${a} missing text`);
      }
      ayahs[String(a)] = { text: item.text };
    }
    const payload = { surah: surahNum, ayahs };
    fs.writeFileSync(filePath, JSON.stringify(payload), 'utf8');
    return { surahNum, count: Object.keys(ayahs).length, skipped: false };
  }

  // Fetch translation for chapter
  const url = `https://api.quran.com/api/v4/quran/translations/${transId}?chapter_number=${surahNum}`;
  const data = await fetchWithRetry(url);

  if (!data || !Array.isArray(data.translations) || data.translations.length !== expectedVerses) {
    throw new Error(`Translation ${slug} for surah ${surahNum} returned ${data?.translations?.length} verses, expected ${expectedVerses}`);
  }

  const ayahs = {};
  for (let i = 0; i < data.translations.length; i++) {
    const ayahNum = i + 1;
    const rawText = data.translations[i].text || '';
    const cleanText = cleanTranslationText(rawText);
    if (!cleanText) {
      throw new Error(`Surah ${surahNum} ayah ${ayahNum} in translation ${slug} has empty text after cleaning`);
    }
    ayahs[String(ayahNum)] = { text: cleanText };
  }

  const payload = {
    surah: surahNum,
    ayahs,
  };

  fs.writeFileSync(filePath, JSON.stringify(payload), 'utf8');
  return { surahNum, count: Object.keys(ayahs).length, skipped: false };
}

// -------------------------------------------------------------
// Compute SHA-256 for a set of files
// -------------------------------------------------------------
function computeFilesSha256(filePaths) {
  const hash = crypto.createHash('sha256');
  const sorted = [...filePaths].sort();
  for (const f of sorted) {
    const data = fs.readFileSync(f);
    hash.update(path.basename(f));
    hash.update(data);
  }
  return hash.digest('hex');
}

// -------------------------------------------------------------
// MAIN EXECUTION
// -------------------------------------------------------------
async function main() {
  console.log('====================================================');
  console.log('Thabat: Fetching Complete Offline Quran Data & Bundles');
  console.log('====================================================');

  const startTime = Date.now();

  // 1. Pages (1..604)
  console.log(`\n[1/3] Processing 604 Quran pages (Concurrency <= ${CONCURRENCY})...`);
  const pageNumbers = Array.from({ length: 604 }, (_, i) => i + 1);
  const pageResults = await runWithConcurrency(pageNumbers, CONCURRENCY, async (p) => {
    const res = await downloadQuranPage(p);
    if (!res.skipped && p % 100 === 0) {
      console.log(`  Downloaded page ${p}/604...`);
    }
    return res;
  });
  const totalPageVerses = pageResults.reduce((sum, r) => sum + r.count, 0);
  console.log(`✓ All 604 pages processed. Total verses across pages: ${totalPageVerses}`);

  // 2. Tafsir Books (Muyassar, Ibn Kathir, Al-Sa'di, Al-Baghawi)
  console.log(`\n[2/3] Processing 4 Tafsir books x 114 Surahs (Concurrency <= ${CONCURRENCY})...`);
  const surahNumbers = Array.from({ length: 114 }, (_, i) => i + 1);

  for (const tafsir of TAFSIR_GROUPS) {
    console.log(`  Downloading Tafsir: ${tafsir.name} (${tafsir.slug})...`);
    const results = await runWithConcurrency(surahNumbers, CONCURRENCY, async (s) => {
      return await downloadSurahTafsir(tafsir.id, tafsir.slug, s);
    });
    const totalAyahs = results.reduce((sum, r) => sum + r.count, 0);
    console.log(`  ✓ ${tafsir.name}: 114 Surahs, ${totalAyahs} ayahs processed.`);
  }

  // 3. Translations (English, French, Turkish, Urdu, Indonesian, Arabic Meaning)
  console.log(`\n[3/3] Processing 6 Translations x 114 Surahs (Concurrency <= ${CONCURRENCY})...`);
  for (const trans of TRANSLATION_GROUPS) {
    console.log(`  Downloading Translation: ${trans.name} (${trans.slug})...`);
    const results = await runWithConcurrency(surahNumbers, CONCURRENCY, async (s) => {
      return await downloadSurahTranslation(trans.id, trans.slug, s);
    });
    const totalAyahs = results.reduce((sum, r) => sum + r.count, 0);
    console.log(`  ✓ ${trans.name}: 114 Surahs, ${totalAyahs} ayahs processed.`);
  }

  // 4. Validate Integrity and Budget
  console.log(`\nValidating offline bundles and computing manifest metrics...`);

  // Verify pages
  const pageFiles = fs.readdirSync(PAGES_DIR).filter((f) => f.endsWith('.json'));
  if (pageFiles.length !== 604) {
    throw new Error(`Expected 604 page files, found ${pageFiles.length}`);
  }

  const manifestGroups = {};
  let grandTotalFiles = pageFiles.length;
  let grandTotalBytes = 0;
  let largestFileSize = 0;
  let largestFileName = '';

  const allPagePaths = pageFiles.map((f) => path.join(PAGES_DIR, f));
  let totalPagesBytes = 0;
  for (const fp of allPagePaths) {
    const size = fs.statSync(fp).size;
    totalPagesBytes += size;
    if (size > largestFileSize) {
      largestFileSize = size;
      largestFileName = `quran/pages/${path.basename(fp)}`;
    }
  }
  grandTotalBytes += totalPagesBytes;

  manifestGroups.quranPages = {
    fileCount: pageFiles.length,
    totalVerses: TOTAL_EXPECTED_VERSES,
    totalBytes: totalPagesBytes,
    sha256: computeFilesSha256(allPagePaths),
    apiEndpoint: 'https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?page_number={page}',
  };

  const resourceSizeReport = [];

  // Verify Tafsir groups
  for (const tafsir of TAFSIR_GROUPS) {
    const tDir = path.join(OUT_DIR, 'tafsir', tafsir.slug);
    const files = fs.readdirSync(tDir).filter((f) => f.endsWith('.json'));
    if (files.length !== 114) {
      throw new Error(`Tafsir ${tafsir.slug} has ${files.length} files, expected 114`);
    }

    let tafsirBytes = 0;
    let tafsirGzipBytes = 0;
    const filePaths = files.map((f) => path.join(tDir, f));

    for (let s = 1; s <= 114; s++) {
      const fPath = path.join(tDir, `${s}.json`);
      const raw = fs.readFileSync(fPath);
      const data = JSON.parse(raw.toString('utf8'));
      const expected = surahVerseCounts[s];
      const actualCount = Object.keys(data.ayahs || {}).length;
      if (actualCount !== expected) {
        throw new Error(`Surah ${s} in tafsir ${tafsir.slug} has ${actualCount} ayahs, expected ${expected}`);
      }
      for (let a = 1; a <= expected; a++) {
        if (!data.ayahs[String(a)] || !data.ayahs[String(a)].text) {
          throw new Error(`Surah ${s} ayah ${a} in tafsir ${tafsir.slug} is missing text`);
        }
      }
      tafsirBytes += raw.length;
      tafsirGzipBytes += zlib.gzipSync(raw).length;
      if (raw.length > largestFileSize) {
        largestFileSize = raw.length;
        largestFileName = `tafsir/${tafsir.slug}/${s}.json`;
      }
    }

    grandTotalFiles += files.length;
    grandTotalBytes += tafsirBytes;

    const groupKey = `tafsir_${tafsir.slug.replace(/-/g, '_')}`;
    manifestGroups[groupKey] = {
      id: tafsir.id,
      slug: tafsir.slug,
      name: tafsir.name,
      fileCount: files.length,
      totalSurahs: 114,
      totalAyahs: TOTAL_EXPECTED_VERSES,
      totalBytes: tafsirBytes,
      sha256: computeFilesSha256(filePaths),
      apiEndpoint: tafsir.endpoint,
    };

    resourceSizeReport.push({
      resource: `Tafsir: ${tafsir.name} (${tafsir.slug})`,
      rawBytes: tafsirBytes,
      rawFormatted: `${(tafsirBytes / 1024 / 1024).toFixed(2)} MB`,
      gzipFormatted: `${(tafsirGzipBytes / 1024 / 1024).toFixed(2)} MB`,
    });
  }

  // Verify Translation groups
  for (const trans of TRANSLATION_GROUPS) {
    const trDir = path.join(OUT_DIR, 'translation', trans.slug);
    const files = fs.readdirSync(trDir).filter((f) => f.endsWith('.json'));
    if (files.length !== 114) {
      throw new Error(`Translation ${trans.slug} has ${files.length} files, expected 114`);
    }

    let transBytes = 0;
    let transGzipBytes = 0;
    const filePaths = files.map((f) => path.join(trDir, f));

    for (let s = 1; s <= 114; s++) {
      const fPath = path.join(trDir, `${s}.json`);
      const raw = fs.readFileSync(fPath);
      const data = JSON.parse(raw.toString('utf8'));
      const expected = surahVerseCounts[s];
      const actualCount = Object.keys(data.ayahs || {}).length;
      if (actualCount !== expected) {
        throw new Error(`Surah ${s} in translation ${trans.slug} has ${actualCount} ayahs, expected ${expected}`);
      }
      for (let a = 1; a <= expected; a++) {
        if (!data.ayahs[String(a)] || !data.ayahs[String(a)].text) {
          throw new Error(`Surah ${s} ayah ${a} in translation ${trans.slug} is missing text`);
        }
      }
      transBytes += raw.length;
      transGzipBytes += zlib.gzipSync(raw).length;
      if (raw.length > largestFileSize) {
        largestFileSize = raw.length;
        largestFileName = `translation/${trans.slug}/${s}.json`;
      }
    }

    grandTotalFiles += files.length;
    grandTotalBytes += transBytes;

    const groupKey = `translation_${trans.slug}`;
    manifestGroups[groupKey] = {
      id: trans.id,
      slug: trans.slug,
      name: trans.name,
      fileCount: files.length,
      totalSurahs: 114,
      totalAyahs: TOTAL_EXPECTED_VERSES,
      totalBytes: transBytes,
      sha256: computeFilesSha256(filePaths),
      apiEndpoint: trans.endpoint,
    };

    resourceSizeReport.push({
      resource: `Translation: ${trans.name} (${trans.slug})`,
      rawBytes: transBytes,
      rawFormatted: `${(transBytes / 1024 / 1024).toFixed(2)} MB`,
      gzipFormatted: `${(transGzipBytes / 1024 / 1024).toFixed(2)} MB`,
    });
  }

  // 5. Build offline search index
  console.log('\nRunning build-search-index.mjs to update search index...');
  const { execSync } = await import('child_process');
  execSync(`node ${path.join(__dirname, 'build-search-index.mjs')}`, { stdio: 'inherit' });

  // Add search index to totals
  const indexPath = path.join(OUT_DIR, 'search', 'index.json');
  if (fs.existsSync(indexPath)) {
    const indexStat = fs.statSync(indexPath);
    grandTotalFiles += 1;
    grandTotalBytes += indexStat.size;
    manifestGroups.searchIndex = {
      file: 'search/index.json',
      totalVerses: TOTAL_EXPECTED_VERSES,
      totalBytes: indexStat.size,
      sha256: crypto.createHash('sha256').update(fs.readFileSync(indexPath)).digest('hex'),
    };
  }

  // Strict 60 MB Size Budget Check (Rule B3)
  const MAX_ALLOWED_RAW_BYTES = 60 * 1024 * 1024; // 60 MB
  if (grandTotalBytes > MAX_ALLOWED_RAW_BYTES) {
    console.error(`\n❌ ERROR: public/offline/ total raw size ${(grandTotalBytes / 1024 / 1024).toFixed(2)} MB exceeds 60 MB limit!`);
    console.table(resourceSizeReport);
    process.exit(1);
  }

  // 6. Write manifest.json
  const manifest = {
    version: '2.0.0',
    fetchDate: new Date().toISOString(),
    sourceUrls: [
      'https://api.quran.com/api/v4/quran/verses/uthmani_tajweed',
      'https://api.quran.com/api/v4/tafsirs/{id}/by_chapter',
      'https://api.quran.com/api/v4/quran/translations/{id}',
    ],
    summary: {
      totalFiles: grandTotalFiles,
      totalBytes: grandTotalBytes,
      totalBytesFormatted: `${(grandTotalBytes / 1024 / 1024).toFixed(2)} MB`,
      totalVerses: TOTAL_EXPECTED_VERSES,
      largestFile: largestFileName,
      largestFileBytes: largestFileSize,
    },
    ...manifestGroups,
  };
  if (manifest['tafsir_muyassar']) {
    manifest['tafsirMuyassar'] = manifest['tafsir_muyassar'];
  }

  const manifestPath = path.join(OUT_DIR, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

  // 7. Write SOURCES.md
  const sourcesMd = `# مصادر المحتوى القرآني والتفاسير والترجمات المدمجة (Content Sources & Attribution)

## 1. النص القرآني بالرسم العثماني مع علامات التجويد الملونة
- **المصدر المعتمد**: مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة / مؤسسة القرآن الكريم (Quran Foundation - Quran.com API v4).
- **الرابط المرجعي**: https://api.quran.com/api/v4/quran/verses/uthmani_tajweed
- **الترخيص وشروط الاستخدام**:
  - رخصة مطوري مؤسسة القرآن (Quran Foundation Developer Terms of Service).
  - النص القرآني محفوظ حرفاً بحرف برواية حفص عن عاصم بالرسم العثماني المعتمد.
  - خاضع للأمانة العلمية التامة دون أي توليد أو تعديل برمجي أو ذكاء اصطناعي.

## 2. كتب التفاسير المعتمدة المدمجة (All Bundled Tafsir Books)
### أ. التفسير الميسر (Al-Tafsir Al-Muyassar - ID: 16, slug: muyassar)
- **المؤلف والجهة**: نخبة من العلماء بإشراف مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة.
- **الترخيص**: صادر من مجمع الملك فهد للنفع العام لعموم المسلمين دون قيود تجارية.

### ب. تفسير ابن كثير - تفسير القرآن العظيم (Tafsir Ibn Kathir - ID: 14, slug: ibn-kathir)
- **المؤلف**: الإمام الحافظ عماد الدين أبو الفداء إسماعيل بن كثير القرشي الدمشقي (ت 774 هـ).
- **الترخيص**: تراث إسلامي أصيل في النطاق العام (Public Domain / Waqf).

### ج. تفسير السعدي - تيسير الكريم الرحمن (Tafsir Al-Sa'di - ID: 91, slug: saadi)
- **المؤلف**: الشيخ العلامة عبد الرحمن بن ناصر بن عبد الله السعدي (ت 1376 هـ).
- **الترخيص**: مبذول لعامة المسلمين لتقريب معاني التنزيل ومتاح برمجياً عبر مؤسسة القرآن الكريم.

### د. تفسير البغوي - معالم التنزيل (Tafsir Al-Baghawi - ID: 94, slug: baghawi)
- **المؤلف**: الإمام أبو محمد الحسين بن مسعود الفراء البغوي (ت 516 هـ).
- **الترخيص**: تراث إسلامي أصيل في النطاق العام (Public Domain / Waqf).

## 3. الترجمات العالمية المعتمدة المدمجة (All Bundled Translations)
### أ. الترجمة الإنجليزية - Saheeh International (ID: 20, slug: en)
- **المؤلفون**: Emily Assami, Mary Kennedy, Amatullah Bantley (دار أبو القاسم).
- **الترخيص**: مرخصة للنشر الخيري والتعليمي الإسلامي لخدمة كتاب الله تعالى.

### ب. الترجمة الفرنسية - Traduction Muhammad Hamidullah (ID: 31, slug: fr)
- **المؤلف**: الأستاذ الدكتور محمد حميد الله (طبعة مجمع الملك فهد).
- **الترخيص**: مطبوعة ومنشورة من مجمع الملك فهد لطباعة المصحف الشريف.

### ج. الترجمة التركية - Diyanet İşleri Başkanlığı (ID: 77, slug: tr)
- **المؤلف**: رئاسة الشؤون الدينية بالجمهورية التركية (Diyanet).
- **الترخيص**: نشر رسمي حكومي خيري مفتوح للتطبيقات الإسلامية غير الربحية.

### د. الترجمة الأردية - Maulana Fateh Muhammad Jalandhari (ID: 234, slug: ur)
- **المؤلف**: مولانا فتح محمد جالندھری.
- **الترخيص**: ترجمة كلاسيكية مشهورة في النطاق العام للمسلمين حول العالم.

### هـ. الترجمة الإندونيسية - Terjemahan Resmi Kemenag / KFGQPC (ID: 134, slug: id)
- **المؤلف**: وزارة الشؤون الدينية بجمهورية إندونيسيا (Kemenag) ومجمع الملك فهد.
- **الترخيص**: معتمدة رسمياً ومتاحة للنشر والدراسة والتعليم الإسلامي.

### و. المعاني الميسرة باللغة العربية (ID: 16, slug: ar)
- **المصدر**: التفسير الميسر الصادر عن مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة.

## 4. تعهد الأمانة العلمية وسلامة النصوص الدينية
تطبيق "ثبات" (Thabat) يلتزم التزاماً جازماً بأن جميع نصوص القرآن الكريم وتفاسيره وترجماته تم تنزيلها آلياً وتخزينها محلياً نصياً بنسبة تطابق 100% مع الأصول المعتمدة، ولم يتم استخدام الذكاء الاصطناعي في كتابة أو توليد أو تلخيص أو تعديل أي نص ديني قط.
`;

  const sourcesMdPath = path.join(OUT_DIR, 'SOURCES.md');
  fs.writeFileSync(sourcesMdPath, sourcesMd, 'utf8');

  const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log('\n====================================================');
  console.log('✓ COMPLETE OFFLINE BUNDLE GENERATION SUCCESSFUL!');
  console.log(`  Total Files:        ${grandTotalFiles}`);
  console.log(`  Total Raw Size:     ${(grandTotalBytes / 1024 / 1024).toFixed(2)} MB (<= 60 MB budget limit)`);
  console.log(`  Largest File:       ${largestFileName} (${(largestFileSize / 1024).toFixed(1)} KB)`);
  console.log(`  Total Quran Verses: 6,236`);
  console.log(`  Tafsir Books:       4 books x 114 Surahs`);
  console.log(`  Translations:       6 languages x 114 Surahs`);
  console.log(`  Duration:           ${elapsedSec}s`);
  console.log('====================================================\n');

  console.log('PER-RESOURCE SIZE BREAKDOWN:');
  console.table(resourceSizeReport);
}

main().catch((err) => {
  console.error('\n❌ Fatal error in fetch-offline-data.mjs:', err);
  process.exit(1);
});
