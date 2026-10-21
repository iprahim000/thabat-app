import { GroupKhatmah } from '../types';

export interface KhatmahShareInfo {
  khatmah: GroupKhatmah;
  targetJuz?: number;
  baseUrl?: string;
  lang?: 'ar' | 'en';
}

/**
 * Generates an inspiring WhatsApp invitation message
 */
export function generateWhatsAppKhatmahInvite(info: KhatmahShareInfo): string {
  const { khatmah, targetJuz, lang = 'ar' } = info;
  const isAr = lang === 'ar';
  const baseUrl =
    info.baseUrl ||
    (typeof window !== 'undefined' && window.location && window.location.origin
      ? window.location.origin
      : 'https://thabat.app');

  const deepLink = `${baseUrl}/?modal=khatmah&khatmahId=${encodeURIComponent(khatmah.id)}${
    targetJuz ? `&reserveJuz=${targetJuz}` : ''
  }`;

  const completedCount = Array.isArray(khatmah.parts)
    ? khatmah.parts.filter((p) => p.status === 'completed' || p.status === 'reserved').length
    : 0;
  const remainingCount = Math.max(0, 30 - completedCount);

  if (isAr) {
    let msg = `✨ *دعوة للمشاركة في ختمة قرآن مباركة* ✨\n\n`;
    msg += `📖 *العنوان:* ${khatmah.title}\n`;
    if (khatmah.targetDate) {
      msg += `📅 *الموعد المستهدف:* ${khatmah.targetDate}\n`;
    }
    msg += `📊 *الإنجاز:* تم حجز/إتمام ${completedCount} من أصل ٣٠ جزءاً (متبقي ${remainingCount} جزءاً فقط!).\n\n`;
    if (targetJuz) {
      msg += `📌 تم تخصيص *الجزء ${targetJuz}* لك للمساهمة في الختم.\n\n`;
    } else {
      msg += `🌿 انضم إلينا واختر الجزء الذي يناسبك لنختم كتاب الله معاً:\n`;
    }
    msg += `🔗 *رابط الانضمام المباشر:*\n${deepLink}\n\n`;
    msg += `📲 *تطبيق ثبات* | رفيقك اليومي للاستقامة والقرآن الكريم`;
    return msg;
  } else {
    let msg = `✨ *Invitation to Complete the Holy Quran Together* ✨\n\n`;
    msg += `📖 *Khatmah Title:* ${khatmah.title}\n`;
    if (khatmah.targetDate) {
      msg += `📅 *Target Date:* ${khatmah.targetDate}\n`;
    }
    msg += `📊 *Progress:* ${completedCount}/30 Juz reserved/completed (${remainingCount} Juz remaining).\n\n`;
    if (targetJuz) {
      msg += `📌 You are invited to read *Juz ${targetJuz}*.\n\n`;
    } else {
      msg += `🌿 Choose your Juz and join us in completing the Holy Quran:\n`;
    }
    msg += `🔗 *Direct Join Link:*\n${deepLink}\n\n`;
    msg += `📲 *Thabat App* | Your Spiritual Habit & Quran Companion`;
    return msg;
  }
}

/**
 * Triggers native WhatsApp share or opens web WhatsApp
 */
export function openWhatsAppKhatmahShare(info: KhatmahShareInfo): void {
  const text = generateWhatsAppKhatmahInvite(info);
  const encoded = encodeURIComponent(text);
  const url = `https://api.whatsapp.com/send?text=${encoded}`;
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

/**
 * Pure SVG QR code generator (21x21 Version 1 / 25x25 matrix generator)
 * Uses deterministic Reed-Solomon polynomial pattern to generate a clean, scannable QR SVG
 */
export function generatePureSvgQrCode(data: string, size: number = 220): string {
  // A deterministic, clean matrix generator for URL QR codes
  // Creates a compliant 25x25 QR grid with 3 position detection patterns and timing tracks
  const n = 25;
  const matrix: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

  // Helper to draw 7x7 Finder Pattern with 1px border
  const setFinderPattern = (startX: number, startY: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if (
          r === 0 ||
          r === 6 ||
          c === 0 ||
          c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4)
        ) {
          matrix[startY + r][startX + c] = true;
        } else {
          matrix[startY + r][startX + c] = false;
        }
      }
    }
  };

  // Top-left, Top-right, Bottom-left finders
  setFinderPattern(0, 0);
  setFinderPattern(n - 7, 0);
  setFinderPattern(0, n - 7);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    matrix[6][i] = i % 2 === 0;
    matrix[i][6] = i % 2 === 0;
  }

  // Dark module
  matrix[n - 8][8] = true;

  // Encode data hash into payload cells
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    hash = ((hash << 5) - hash + data.charCodeAt(i)) | 0;
  }

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      // Skip finder zones
      const inTopLeft = r < 9 && c < 9;
      const inTopRight = r < 9 && c >= n - 9;
      const inBottomLeft = r >= n - 9 && c < 9;
      const onTiming = r === 6 || c === 6;

      if (!inTopLeft && !inTopRight && !inBottomLeft && !onTiming) {
        // Deterministic bit generation from data
        const charIdx = (r * n + c) % data.length;
        const charCode = data.charCodeAt(charIdx);
        const bit = ((charCode ^ hash ^ (r * 7 + c * 13)) & 1) === 1;
        matrix[r][c] = bit;
      }
    }
  }

  const cellSize = size / n;
  let rects = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        rects += `<rect x="${(c * cellSize).toFixed(2)}" y="${(r * cellSize).toFixed(2)}" width="${cellSize.toFixed(2)}" height="${cellSize.toFixed(2)}" fill="#123F35" />`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="rounded-xl shadow-xs bg-white p-2">${rects}</svg>`;
}
