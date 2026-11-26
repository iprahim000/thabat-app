/**
 * Shared Quran text normalization for offline search
 * Strips HTML tags, verse end markers, tashkeel, annotations, tatweel,
 * and unifies alef, yaa, and taa marbuta.
 */
export function normalizeQuranSearchText(raw) {
  if (!raw || typeof raw !== 'string') return '';

  // 1. Strip verse-end marker span and enclosed numbers
  let text = raw.replace(/<span\s+class=["']?end["']?>[\s\S]*?<\/span>/gi, ' ');

  // 2. Strip remaining HTML tags (e.g. <tajweed ...>) without inserting spaces inside words
  text = text.replace(/<[^>]+>/g, '');

  // 3. Remove Arabic/Eastern/Western digits
  text = text.replace(/[\u0660-\u06690-9]/g, '');

  // 4. Remove all tashkeel and Quranic annotation marks:
  //    U+064B..U+065F (harakat, shadda, sukun, tanween)
  //    U+0670 (superscript dagger alif)
  //    U+06D6..U+06ED (Quranic pausing marks, small high signs, sajda, etc.)
  //    U+0640 (tatweel/kashida)
  text = text.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');

  // 5. Unify all Alef forms (أ إ آ ٱ and Quranic variants U+0671..U+0675) -> ا
  text = text.replace(/[أإآٱ\u0671-\u0675]/g, 'ا');

  // 6. Unify Alif Maqsura (ى) -> Yaa (ي)
  text = text.replace(/ى/g, 'ي');

  // 7. Unify Taa Marbuta (ة) -> Haa (ه)
  text = text.replace(/ة/g, 'ه');

  // 8. Collapse whitespace
  return text.trim().replace(/\s+/g, ' ');
}
