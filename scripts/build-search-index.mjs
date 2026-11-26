import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { normalizeQuranSearchText } from '../src/lib/quranNormalize.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const pagesDir = path.join(rootDir, 'public/offline/quran/pages');
const searchDir = path.join(rootDir, 'public/offline/search');
const outIndexFile = path.join(searchDir, 'index.json');
const manifestFile = path.join(rootDir, 'public/offline/manifest.json');

if (!fs.existsSync(searchDir)) {
  fs.mkdirSync(searchDir, { recursive: true });
}

console.log('[build-search-index] Scanning Quran pages from 1 to 604...');

const indexEntries = [];
let totalVerses = 0;

for (let p = 1; p <= 604; p++) {
  const filePath = path.join(pagesDir, `${p}.json`);
  if (!fs.existsSync(filePath)) {
    console.warn(`[build-search-index] Warning: page ${p}.json not found!`);
    continue;
  }
  const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const verses = content.verses || [];
  for (const v of verses) {
    const norm = normalizeQuranSearchText(v.text_uthmani_tajweed || '');
    indexEntries.push([v.verse_key, p, norm]);
    totalVerses++;
  }
}

console.log(`[build-search-index] Processed ${totalVerses} verses across 604 pages.`);

const jsonOutput = JSON.stringify(indexEntries);
fs.writeFileSync(outIndexFile, jsonOutput, 'utf8');

const stats = fs.statSync(outIndexFile);
const hash = crypto.createHash('sha256').update(jsonOutput).digest('hex');

console.log(`[build-search-index] Output index written to: ${outIndexFile}`);
console.log(`[build-search-index] Size: ${stats.size} bytes (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
console.log(`[build-search-index] SHA-256: ${hash}`);

// Update public/offline/manifest.json
if (fs.existsSync(manifestFile)) {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
    manifest.searchIndex = {
      file: 'search/index.json',
      totalVerses,
      totalBytes: stats.size,
      sha256: hash,
    };
    fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2), 'utf8');
    console.log('[build-search-index] Updated public/offline/manifest.json with searchIndex.');
  } catch (err) {
    console.warn('[build-search-index] Failed to update manifest.json:', err);
  }
}

console.log('[build-search-index] Done successfully.');
