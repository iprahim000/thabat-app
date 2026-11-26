// UI removed from Settings by product decision; engine kept for a future update.
/**
 * Thabat Backup and Restore Library (Account-free, Client-side only)
 * Explicit allowlist of USER_DATA and SETTINGS keys.
 */

export const BACKUP_ALLOWLIST = [
  'thabat_user_profile',
  'thabat_daily_tasks',
  'thabat_tasks_date',
  'thabat_challenges',
  'thabat_streaks',
  'thabat_activity_history',
  'thabat_last_quran_page',
  'thabat_quran_progress',
  'thabat_quran_bookmark',
  'thabat_quran_bookmarks_v1',
  'thabat_quran_last_read_at_v1',
  'thabat_saved_verses',
  'thabat_dhikr_counts',
  'thabat_dhikr_history',
  'thabat_dhikr_targets',
  'thabat_active_dhikr',
  'thabat_achievements',
  'thabat_encyclopedia_saved',
  'thabat_group_khatmahs',
  'thabat_prayer_settings_v1',
  'thabat_theme',
  'thabat_language',
  'thabat_flip_mode',
  'thabat_quran_immersive',
  'thabat_quran_view_mode',
  'thabat_quran_font_size',
  'thabat_quran_page_sound',
  'thabat_quran_tajweed_guide',
  'thabat_hadith_qudsi_favorites_v1',
  'thabat_hadith_qudsi_bookmarks_v1',
  'thabat_hadith_qudsi_last_read_v1',
  'thabat_hadith_qudsi_font_size_v1',
  'thabat_library_font_size_v1',
  'thabat_library_line_height_v1',
  'thabat_asma_favorites_v1',
  'thabat_asma_bookmarks_v1',
  'thabat_asma_last_read_v1',
  'thabat_seerah_bookmarks_v1',
  'thabat_seerah_completed_v1',
  'thabat_seerah_last_chapter_v1',
  'thabat_fiqh_bookmarks_v1',
  'thabat_fiqh_completed_v1',
  'thabat_fiqh_last_topic_v1',
  'thabat_tadabbur_entries_v1',
  'thabat_last_backup_v1',
] as const;

export type AllowedBackupKey = (typeof BACKUP_ALLOWLIST)[number];

export const STORAGE_KEY_LAST_BACKUP = 'thabat_last_backup_v1';
export const STORAGE_KEY_RESTORE_UNDO = 'thabat_restore_undo_v1';

export interface BackupPayload {
  app: 'thabat';
  v: 1;
  createdAt: string;
  appVersion?: string;
  keys: Record<string, string>;
}

export interface BackupSummary {
  createdAt: string;
  habitDays: number;
  currentStreak: number;
  bestStreak: number;
  visitedPages: number;
  completedJuz: number;
  khatmahCount: number;
  savedVerses: number;
  dhikrTotals: number;
  groupKhatmahs: number;
}

// Security: Forbidden prototype poison keys
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * FNV-1a 32-bit checksum (8 hex characters)
 */
export function computeFnv1a(str: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * SHA-256 (first 16 hex chars) using Web Crypto API if available
 */
export async function computeSha256(str: string): Promise<string> {
  if (
    typeof crypto !== 'undefined' &&
    crypto?.subtle &&
    typeof crypto.subtle.digest === 'function'
  ) {
    try {
      const data = new TextEncoder().encode(str);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
    } catch {
      // fallback
    }
  }
  return computeFnv1a(str);
}

/**
 * Verify checksum against SHA-256 or FNV-1a
 */
export async function verifyChecksum(payload: string, expected: string): Promise<boolean> {
  if (!expected || !payload) return false;
  if (expected.length === 16) {
    const sha = await computeSha256(payload);
    if (sha === expected) return true;
  }
  const fnv = computeFnv1a(payload);
  if (fnv === expected) return true;
  return false;
}

/**
 * Base64URL string <-> bytes
 */
export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlToBytes(str: string): Uint8Array {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Gzip compression using CompressionStream if available
 */
async function compressGzip(utf8Bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream !== 'undefined') {
    try {
      const stream = new Blob([utf8Bytes.buffer as ArrayBuffer]).stream().pipeThrough(new CompressionStream('gzip'));
      const buffer = await new Response(stream).arrayBuffer();
      return new Uint8Array(buffer);
    } catch {
      return null;
    }
  }
  return null;
}

async function decompressGzip(compressedBytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream !== 'undefined') {
    try {
      const stream = new Blob([compressedBytes.buffer as ArrayBuffer]).stream().pipeThrough(new DecompressionStream('gzip'));
      const buffer = await new Response(stream).arrayBuffer();
      return new Uint8Array(buffer);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Generate full backup string from currently saved allowlisted items in localStorage
 */
export async function createBackupString(): Promise<string> {
  if (typeof window === 'undefined' || !window.localStorage) {
    throw new Error('التخزين المحلي غير متاح في هذه البيئة');
  }

  const keys: Record<string, string> = {};
  for (const key of BACKUP_ALLOWLIST) {
    const val = localStorage.getItem(key);
    if (val !== null) {
      keys[key] = val;
    }
  }

  const payload: BackupPayload = {
    app: 'thabat',
    v: 1,
    createdAt: new Date().toISOString(),
    keys,
  };

  const jsonStr = JSON.stringify(payload);
  const utf8Bytes = new TextEncoder().encode(jsonStr);

  let prefix = 'THB0:';
  let encodedPayload = '';

  const compressed = await compressGzip(utf8Bytes);
  if (compressed) {
    prefix = 'THB1:';
    encodedPayload = bytesToBase64Url(compressed);
  } else {
    prefix = 'THB0:';
    encodedPayload = bytesToBase64Url(utf8Bytes);
  }

  const fullPayload = `${prefix}${encodedPayload}`;
  const checksum = await computeSha256(fullPayload);

  // Update last backup date in storage
  try {
    localStorage.setItem(STORAGE_KEY_LAST_BACKUP, payload.createdAt);
  } catch {}

  return `${fullPayload}.${checksum}`;
}

/**
 * Validates and parses raw backup string with strict boundary checks
 */
export async function validateAndParseBackupString(raw: string): Promise<BackupPayload> {
  if (!raw || typeof raw !== 'string') {
    throw new Error('رمز النسخة الاحتياطية فارغ');
  }

  const trimmed = raw.trim();
  const dotIdx = trimmed.lastIndexOf('.');
  if (dotIdx === -1) {
    throw new Error('الكود ناقص أو تم تعديله (رمز التحقق غير موجود)');
  }

  const payloadPart = trimmed.slice(0, dotIdx);
  const checksumPart = trimmed.slice(dotIdx + 1);

  if (!checksumPart || checksumPart.length < 8) {
    throw new Error('الكود ناقص أو تم تعديله (رمز التحقق غير صالح)');
  }

  const isChecksumValid = await verifyChecksum(payloadPart, checksumPart);
  if (!isChecksumValid) {
    throw new Error('الكود ناقص أو تم تعديله (فشل التحقق من صحة البيانات)');
  }

  let isGzip = false;
  let base64Content = '';

  if (payloadPart.startsWith('THB1:')) {
    isGzip = true;
    base64Content = payloadPart.slice(5);
  } else if (payloadPart.startsWith('THB0:')) {
    isGzip = false;
    base64Content = payloadPart.slice(5);
  } else {
    throw new Error('رمز النسخة غير معروف أو غير مدعوم');
  }

  let decodedBytes: Uint8Array;
  try {
    decodedBytes = base64UrlToBytes(base64Content);
  } catch {
    throw new Error('ترميز النسخة الاحتياطية غير صالح');
  }

  let jsonStr = '';
  if (isGzip) {
    const decompressed = await decompressGzip(decodedBytes);
    if (!decompressed) {
      throw new Error('فشل فك ضغط النسخة الاحتياطية');
    }
    jsonStr = new TextDecoder().decode(decompressed);
  } else {
    jsonStr = new TextDecoder().decode(decodedBytes);
  }

  // 3 MB strict limit check
  if (jsonStr.length > 3 * 1024 * 1024) {
    throw new Error('حجم النسخة كبير جداً ويتجاوز الحد المسموح (3 ميجابايت)');
  }

  // Security: Check for prototype poisoning attempts
  if (jsonStr.includes('"__proto__"') || jsonStr.includes('"constructor"') || jsonStr.includes('"prototype"')) {
    throw new Error('بيانات النسخة تحتوي على عناصر غير آمنة');
  }

  let data: any;
  try {
    data = JSON.parse(jsonStr);
  } catch {
    throw new Error('صيغة النسخة الاحتياطية غير صالحة');
  }

  if (!data || typeof data !== 'object') {
    throw new Error('محتوى النسخة غير صالح');
  }

  if (data.app !== 'thabat') {
    throw new Error('هذه النسخة لا تخص تطبيق ثبات');
  }

  if (data.v > 1) {
    throw new Error('هذه نسخة من إصدار أحدث غير مدعوم');
  }

  if (data.v !== 1) {
    throw new Error('إصدار النسخة غير مدعوم');
  }

  if (!data.keys || typeof data.keys !== 'object' || Array.isArray(data.keys)) {
    throw new Error('بيانات المفاتيح مفقودة في النسخة');
  }

  const allowlistSet = new Set<string>(BACKUP_ALLOWLIST);

  // Validate every key
  for (const [k, v] of Object.entries(data.keys)) {
    if (FORBIDDEN_KEYS.has(k)) {
      throw new Error('بيانات النسخة تحتوي على عناصر غير آمنة');
    }

    if (!allowlistSet.has(k)) {
      throw new Error(`النسخة تحتوي على مفتاح غير معروف أو غير مصرح به: ${k}`);
    }

    if (typeof v !== 'string') {
      throw new Error(`قيمة المفتاح ${k} ليست نصية صالحة`);
    }

    // Per-key structural validation
    validateKeyShape(k, v);
  }

  return data as BackupPayload;
}

/**
 * Strict per-key shape checking
 */
function validateKeyShape(key: string, rawVal: string): void {
  try {
    if (key === 'thabat_user_profile') {
      const obj = JSON.parse(rawVal);
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
        throw new Error('الملف الشخصي غير صالح');
      }
    } else if (key === 'thabat_daily_tasks' || key === 'thabat_challenges') {
      const arr = JSON.parse(rawVal);
      if (!Array.isArray(arr)) throw new Error('المهام/التحديات يجب أن تكون مصفوفة');
    } else if (key === 'thabat_streaks') {
      const obj = JSON.parse(rawVal);
      if (!obj || typeof obj !== 'object') throw new Error('بيانات الاستمرار غير صالحة');
      if (typeof obj.currentStreak !== 'number' || obj.currentStreak < 0) {
        throw new Error('قيمة الاستمرار الحالي غير صالحة');
      }
    } else if (key === 'thabat_last_quran_page' || key === 'thabat_quran_bookmark') {
      const num = parseInt(rawVal, 10);
      if (!Number.isInteger(num) || num < 1 || num > 604) {
        throw new Error(`رقم صفحة المصحف غير صالح (${rawVal})`);
      }
    } else if (key === 'thabat_quran_progress') {
      const obj = JSON.parse(rawVal);
      if (!obj || typeof obj !== 'object') throw new Error('تقدم المصحف غير صالح');
      if (Array.isArray(obj.visitedPages)) {
        for (const p of obj.visitedPages) {
          if (!Number.isInteger(p) || p < 1 || p > 604) {
            throw new Error(`صفحة مصحف غير صالحة في التقدم: ${p}`);
          }
        }
      }
      if (Array.isArray(obj.completedJuz)) {
        for (const j of obj.completedJuz) {
          if (!Number.isInteger(j) || j < 1 || j > 30) {
            throw new Error(`رقم جزء غير صالح: ${j}`);
          }
        }
      }
    } else if (key === 'thabat_quran_bookmarks_v1') {
      const arr = JSON.parse(rawVal);
      if (!Array.isArray(arr)) throw new Error('العلامات المرجعية يجب أن تكون مصفوفة');
      for (const b of arr) {
        if (!b || typeof b !== 'object' || !Number.isInteger(b.page) || b.page < 1 || b.page > 604) {
          throw new Error('علامة مرجعية تحتوي على صفحة غير صالحة');
        }
      }
    } else if (
      key === 'thabat_saved_verses' ||
      key === 'thabat_dhikr_history' ||
      key === 'thabat_activity_history' ||
      key === 'thabat_achievements' ||
      key === 'thabat_encyclopedia_saved' ||
      key === 'thabat_group_khatmahs' ||
      key === 'thabat_hadith_qudsi_favorites_v1' ||
      key === 'thabat_hadith_qudsi_bookmarks_v1' ||
      key === 'thabat_asma_favorites_v1' ||
      key === 'thabat_asma_bookmarks_v1' ||
      key === 'thabat_seerah_bookmarks_v1' ||
      key === 'thabat_seerah_completed_v1' ||
      key === 'thabat_fiqh_bookmarks_v1' ||
      key === 'thabat_fiqh_completed_v1' ||
      key === 'thabat_tadabbur_entries_v1'
    ) {
      const arr = JSON.parse(rawVal);
      if (!Array.isArray(arr)) throw new Error(`المفتاح ${key} يجب أن يحتوي على مصفوفة`);
    } else if (
      key === 'thabat_dhikr_counts' ||
      key === 'thabat_dhikr_targets' ||
      key === 'thabat_prayer_settings_v1'
    ) {
      const obj = JSON.parse(rawVal);
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
        throw new Error(`المفتاح ${key} يجب أن يحتوي على كائن`);
      }
    }
  } catch (err: any) {
    throw new Error(`فشل التحقق من صحة ${key}: ${err.message || 'بيانات غير صالحة'}`);
  }
}

/**
 * Extracts a structured human-readable summary of the backup contents
 */
export function getBackupSummary(backup: BackupPayload): BackupSummary {
  const keys = backup.keys || {};

  let habitDays = 0;
  if (keys['thabat_activity_history']) {
    try {
      const parsed = JSON.parse(keys['thabat_activity_history']);
      if (Array.isArray(parsed)) habitDays = parsed.length;
    } catch {}
  }

  let currentStreak = 0;
  let bestStreak = 0;
  if (keys['thabat_streaks']) {
    try {
      const parsed = JSON.parse(keys['thabat_streaks']);
      if (parsed) {
        currentStreak = parsed.currentStreak || 0;
        bestStreak = parsed.bestStreak || 0;
      }
    } catch {}
  }

  let visitedPages = 0;
  let completedJuz = 0;
  let khatmahCount = 0;
  if (keys['thabat_quran_progress']) {
    try {
      const parsed = JSON.parse(keys['thabat_quran_progress']);
      if (parsed) {
        if (Array.isArray(parsed.visitedPages)) visitedPages = parsed.visitedPages.length;
        if (Array.isArray(parsed.completedJuz)) completedJuz = parsed.completedJuz.length;
        khatmahCount = parsed.khatmahCount || 0;
      }
    } catch {}
  }

  let savedVerses = 0;
  if (keys['thabat_saved_verses']) {
    try {
      const parsed = JSON.parse(keys['thabat_saved_verses']);
      if (Array.isArray(parsed)) savedVerses = parsed.length;
    } catch {}
  }

  let dhikrTotals = 0;
  if (keys['thabat_dhikr_counts']) {
    try {
      const parsed = JSON.parse(keys['thabat_dhikr_counts']);
      if (parsed && typeof parsed === 'object') {
        dhikrTotals = Object.values(parsed).reduce<number>((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);
      }
    } catch {}
  }

  let groupKhatmahs = 0;
  if (keys['thabat_group_khatmahs']) {
    try {
      const parsed = JSON.parse(keys['thabat_group_khatmahs']);
      if (Array.isArray(parsed)) groupKhatmahs = parsed.length;
    } catch {}
  }

  return {
    createdAt: backup.createdAt,
    habitDays,
    currentStreak,
    bestStreak,
    visitedPages,
    completedJuz,
    khatmahCount,
    savedVerses,
    dhikrTotals,
    groupKhatmahs,
  };
}

/**
 * Restores a validated backup to localStorage with a one-time undo snapshot
 */
export function restoreBackup(backup: BackupPayload): void {
  if (typeof window === 'undefined' || !window.localStorage) return;

  // 1. Create undo snapshot of current allowlisted keys
  const undoSnapshot: Record<string, string> = {};
  for (const k of BACKUP_ALLOWLIST) {
    const val = localStorage.getItem(k);
    if (val !== null) {
      undoSnapshot[k] = val;
    }
  }
  localStorage.setItem(STORAGE_KEY_RESTORE_UNDO, JSON.stringify(undoSnapshot));

  // 2. Write keys from backup that are in allowlist; remove allowlisted keys not in backup
  const backupKeys = backup.keys || {};
  for (const k of BACKUP_ALLOWLIST) {
    if (k in backupKeys) {
      localStorage.setItem(k, backupKeys[k]);
    } else {
      localStorage.removeItem(k);
    }
  }

  // 3. Mark last backup time
  localStorage.setItem(STORAGE_KEY_LAST_BACKUP, backup.createdAt);

  // 4. Notify app listeners
  try {
    window.dispatchEvent(new Event('thabat_data_reset'));
    window.dispatchEvent(new Event('storage'));
  } catch {}
}

/**
 * Restores previous state from the undo snapshot
 */
export function undoRestore(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;

  const raw = localStorage.getItem(STORAGE_KEY_RESTORE_UNDO);
  if (!raw) return false;

  try {
    const snapshot = JSON.parse(raw);
    if (!snapshot || typeof snapshot !== 'object') return false;

    for (const k of BACKUP_ALLOWLIST) {
      if (k in snapshot) {
        localStorage.setItem(k, snapshot[k]);
      } else {
        localStorage.removeItem(k);
      }
    }

    localStorage.removeItem(STORAGE_KEY_RESTORE_UNDO);
    window.dispatchEvent(new Event('thabat_data_reset'));
    window.dispatchEvent(new Event('storage'));
    return true;
  } catch {
    return false;
  }
}
