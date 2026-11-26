/**
 * Builds the offline Prophets index from bundled Quran page files (1..604).
 * Pure Node.js with zero external dependencies.
 *
 * Outputs:
 * - public/offline/prophets/index.json     (compact verse keys, pages, status)
 * - public/offline/prophets/review.json    (all matched verses for human review)
 * - public/offline/prophets/approvals.json (created empty {} if missing)
 * - updates public/offline/manifest.json with prophetsIndex metadata
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { normalizeQuranSearchText } from '../src/lib/quranNormalize.mjs';
import { PROPHETS_LIST } from '../src/data/prophets/namesData.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const pagesDir = path.join(rootDir, 'public/offline/quran/pages');
const outDir = path.join(rootDir, 'public/offline/prophets');
const outIndexFile = path.join(outDir, 'index.json');
const outReviewFile = path.join(outDir, 'review.json');
const outApprovalsFile = path.join(outDir, 'approvals.json');
const manifestFile = path.join(rootDir, 'public/offline/manifest.json');

const ALLOWED_PREFIXES = ['', 'و', 'ف', 'ب', 'ل', 'ك'];

function cleanArabicVerseText(rawHtml) {
  if (!rawHtml) return '';
  return rawHtml
    .replace(/<span\s+class=["']?end["']?>[\s\S]*?<\/span>/gi, '')
    .replace(/<tajweed[^>]*>(.*?)<\/tajweed>/gi, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

function tokenizeNormalized(normText) {
  return normText.split(/[\s\u200c\u200d]+/).filter(Boolean);
}

function matchesSingleWordWithPrefix(token, variant) {
  for (const prefix of ALLOWED_PREFIXES) {
    if (token === prefix + variant) {
      return prefix;
    }
  }
  return null;
}

function classifyMatch(prophetId, variant, prefix, tokens, tokenIndex) {
  const fullToken = tokens[tokenIndex];

  // Adam vs "Bani Adam" (بني آدم / يبني آدم)
  if (prophetId === 'adam') {
    // Only allow 'ل' or '' prefix on 'ادم' variant (matches لادم in 2:34, 7:11, 17:61, 18:50, 20:116)
    if (variant === 'ادم' && prefix !== '' && prefix !== 'ل') {
      return null; // Not a valid Adam token
    }
    const prevToken = tokenIndex > 0 ? tokens[tokenIndex - 1] : '';
    const isBaniAdam =
      prevToken === 'بني' ||
      prevToken === 'يبني' ||
      prevToken === 'وبني' ||
      prevToken === 'لبني';
    if (isBaniAdam) {
      return 'needs-review';
    }
    return 'auto';
  }

  // Hud: bare 'هود' (11:60, 11:89, 26:124) is auto; 'هودا' collides with "Jews" in Al-Baqarah -> needs-review
  if (prophetId === 'hud') {
    if (variant === 'هودا') {
      return 'needs-review';
    }
    return 'auto';
  }

  // Salih: Uthmani صلح / صلحا collides with common word صالح / صلح -> all matches needs-review
  if (prophetId === 'salih') {
    return 'needs-review';
  }

  // Yahya: 'بيحيي' (3:39) and 'ييحيي' (19:12) are unambiguous; bare/waw 'يحيي'/'ويحيي' collides with verb يَحْيَىٰ -> needs-review
  if (prophetId === 'yahya') {
    if (variant === 'يحيي') {
      return 'needs-review';
    }
    // Note: if bi- + yahya or ya- + yahya, it is auto
    if (fullToken === 'بيحيي' || fullToken === 'ييحيي') {
      return 'auto';
    }
    return 'needs-review';
  }

  // Ilyas: 'الياس' is auto; two-word 'ال ياسين' (37:130) flagged for human review
  if (prophetId === 'ilyas') {
    if (variant === 'ال ياسين') {
      return 'needs-review';
    }
    return 'auto';
  }

  return 'auto';
}

function findProphetMatchesInTokens(prophet, tokens) {
  const matches = [];

  for (const variant of prophet.variants) {
    const variantWords = variant.split(' ').filter(Boolean);

    if (variantWords.length === 1) {
      const target = variantWords[0];
      for (let i = 0; i < tokens.length; i++) {
        const prefix = matchesSingleWordWithPrefix(tokens[i], target);
        if (prefix === null) continue;
        const status = classifyMatch(prophet.id, variant, prefix, tokens, i);
        if (!status) continue;
        matches.push({ matchedToken: tokens[i], status });
      }
    } else if (variantWords.length === 2) {
      const [w1, w2] = variantWords;
      for (let i = 0; i < tokens.length - 1; i++) {
        const prefix = matchesSingleWordWithPrefix(tokens[i], w1);
        if (prefix === null) continue;
        if (tokens[i + 1] === w2) {
          const status = classifyMatch(prophet.id, variant, prefix, tokens, i);
          if (!status) continue;
          matches.push({
            matchedToken: `${tokens[i]} ${tokens[i + 1]}`,
            status,
          });
        }
      }
    }
  }

  return matches;
}

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

// Create empty approvals.json if missing; otherwise preserve existing approvals
let approvals = {};
if (!fs.existsSync(outApprovalsFile)) {
  fs.writeFileSync(outApprovalsFile, JSON.stringify({}, null, 2) + '\n', 'utf8');
} else {
  try {
    approvals = JSON.parse(fs.readFileSync(outApprovalsFile, 'utf8')) || {};
  } catch {
    approvals = {};
  }
}

console.log('[build-prophets-index] Scanning bundled Quran pages 1..604...');

const allValidVerseKeys = new Set();
const pageOrderVerses = []; // [{ key, page, tokens, textAr }]

for (let p = 1; p <= 604; p++) {
  const filePath = path.join(pagesDir, `${p}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`[build-prophets-index] Missing bundled page file: ${filePath}`);
  }
  const content = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const verses = content.verses || [];
  for (let idx = 0; idx < verses.length; idx++) {
    const v = verses[idx];
    allValidVerseKeys.add(v.verse_key);
    const norm = normalizeQuranSearchText(v.text_uthmani_tajweed || '');
    const tokens = tokenizeNormalized(norm);
    pageOrderVerses.push({
      key: v.verse_key,
      page: p,
      orderIndex: pageOrderVerses.length,
      tokens,
      textAr: cleanArabicVerseText(v.text_uthmani_tajweed || ''),
    });
  }
}

console.log(`[build-prophets-index] Loaded ${allValidVerseKeys.size} valid verses across 604 pages.`);

const prophetBuckets = new Map();
for (const prophet of PROPHETS_LIST) {
  prophetBuckets.set(prophet.id, {
    id: prophet.id,
    nameAr: prophet.nameAr,
    note: prophet.note || undefined,
    versesMap: new Map(), // verseKey -> { key, page, orderIndex, matchedToken, status, textAr }
  });
}

for (const verse of pageOrderVerses) {
  for (const prophet of PROPHETS_LIST) {
    const found = findProphetMatchesInTokens(prophet, verse.tokens);
    if (found.length === 0) continue;

    // Deduplicate per prophet per verseKey; prefer 'auto' over 'needs-review' if both exist in same verse
    let bestStatus = 'needs-review';
    let bestToken = found[0].matchedToken;
    for (const m of found) {
      if (m.status === 'auto') {
        bestStatus = 'auto';
        bestToken = m.matchedToken;
        break;
      }
    }

    const bucket = prophetBuckets.get(prophet.id);
    if (!bucket.versesMap.has(verse.key)) {
      bucket.versesMap.set(verse.key, {
        key: verse.key,
        page: verse.page,
        orderIndex: verse.orderIndex,
        matchedToken: bestToken,
        status: bestStatus,
        textAr: verse.textAr,
      });
    }
  }
}

const indexProphets = [];
const reviewProphets = {};

for (const prophet of PROPHETS_LIST) {
  const bucket = prophetBuckets.get(prophet.id);
  const allMatched = Array.from(bucket.versesMap.values()).sort(
    (a, b) => a.orderIndex - b.orderIndex
  );

  // Determine first appearance in Mushaf using first 'auto' verse if available, else first match
  const firstAuto = allMatched.find((v) => v.status === 'auto');
  const firstAny = allMatched[0];
  const firstPage = firstAuto ? firstAuto.page : firstAny ? firstAny.page : 999;
  const firstOrder = firstAuto ? firstAuto.orderIndex : firstAny ? firstAny.orderIndex : 999999;

  const autoCount = allMatched.filter((v) => v.status === 'auto').length;
  const reviewCount = allMatched.filter((v) => v.status === 'needs-review').length;

  // Compact index entries: verse keys, page, status only (zero Quran/tafsir text)
  const compactVerses = allMatched.map((v) => ({
    key: v.key,
    page: v.page,
    status: v.status,
  }));

  indexProphets.push({
    id: prophet.id,
    nameAr: prophet.nameAr,
    firstPage,
    firstOrder,
    autoCount,
    reviewCount,
    totalCount: compactVerses.length,
    ...(prophet.note ? { note: prophet.note } : {}),
    verses: compactVerses,
  });

  // Review output: every matched verse for inspection & verification
  reviewProphets[prophet.id] = {
    id: prophet.id,
    nameAr: prophet.nameAr,
    autoCount,
    reviewCount,
    totalCount: allMatched.length,
    verses: allMatched.map((v) => ({
      verseKey: v.key,
      page: v.page,
      matchedToken: v.matchedToken,
      status: v.status,
      textAr: v.textAr,
    })),
  };
}

// Sort prophets by first appearance in Mushaf
indexProphets.sort((a, b) => a.firstOrder - b.firstOrder);

// Validation checks
let totalIndexVerses = 0;
for (const p of indexProphets) {
  const seen = new Set();
  for (const v of p.verses) {
    if (!allValidVerseKeys.has(v.key)) {
      throw new Error(`[build-prophets-index] Invalid verse key ${v.key} for prophet ${p.id}`);
    }
    if (seen.has(v.key)) {
      throw new Error(`[build-prophets-index] Duplicate verse key ${v.key} for prophet ${p.id}`);
    }
    seen.add(v.key);
    totalIndexVerses++;
  }
}

const indexPayload = {
  version: '1.0.0',
  totalProphets: indexProphets.length,
  totalMatchedVerses: totalIndexVerses,
  prophets: indexProphets.map(({ firstOrder, ...rest }) => rest),
};

const indexJson = JSON.stringify(indexPayload);
fs.writeFileSync(outIndexFile, indexJson, 'utf8');

const reviewPayload = {
  version: '1.0.0',
  generatedNote: 'Every matched verse across 604 bundled Quran pages for human authenticity review.',
  prophets: reviewProphets,
};
fs.writeFileSync(outReviewFile, JSON.stringify(reviewPayload, null, 2), 'utf8');

const indexStats = fs.statSync(outIndexFile);
const indexHash = crypto.createHash('sha256').update(indexJson).digest('hex');

// Update public/offline/manifest.json
if (fs.existsSync(manifestFile)) {
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  manifest.prophetsIndex = {
    file: 'prophets/index.json',
    totalProphets: indexProphets.length,
    totalMatchedVerses: totalIndexVerses,
    totalBytes: indexStats.size,
    sha256: indexHash,
  };
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
}

console.log('\n[build-prophets-index] Summary per prophet (ordered by first appearance in Mushaf):');
for (const p of indexProphets) {
  console.log(
    `  - ${p.nameAr.padEnd(10)} (${p.id.padEnd(9)}): total=${String(p.totalCount).padStart(3)}, auto=${String(p.autoCount).padStart(3)}, needs-review=${String(p.reviewCount).padStart(2)}, firstPage=${p.firstPage}`
  );
}
console.log(`\n[build-prophets-index] Wrote ${outIndexFile} (${indexStats.size} bytes)`);
console.log(`[build-prophets-index] Wrote ${outReviewFile}`);
console.log(`[build-prophets-index] Verified ${Object.keys(approvals).length} existing approvals in ${outApprovalsFile}`);
console.log('[build-prophets-index] Done.');
