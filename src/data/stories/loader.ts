import { SURAHS_META } from '../quranMeta';
import type { ProphetStory, SeerahData, SeerahEvent, StorySource } from './types';

// Lazy glob of local bundled story/seerah JSON files (zero network fetches)
const storyModules: Record<string, () => Promise<unknown>> =
  typeof (import.meta as any).glob === 'function'
    ? (import.meta as any).glob('./*.json')
    : {};

/**
 * Validates that a source object has non-empty title, author, and non-'unknown' license.
 */
export function isValidStorySource(source: unknown): source is StorySource {
  if (!source || typeof source !== 'object') return false;
  const s = source as Partial<StorySource>;
  const title = typeof s.title === 'string' ? s.title.trim() : '';
  const author = typeof s.author === 'string' ? s.author.trim() : '';
  const license = typeof s.license === 'string' ? s.license.trim() : '';
  if (!title || !author || !license) return false;
  if (license.toLowerCase() === 'unknown') return false;
  return true;
}

/**
 * Validates a verseKey (e.g. "2:255") against canonical SURAHS_META bounds.
 */
export function isValidQuranRef(verseKey: unknown): verseKey is string {
  if (typeof verseKey !== 'string') return false;
  const match = verseKey.trim().match(/^(\d{1,3}):(\d{1,3})$/);
  if (!match) return false;
  const surahNum = parseInt(match[1], 10);
  const ayahNum = parseInt(match[2], 10);
  if (surahNum < 1 || surahNum > 114) return false;
  const meta = SURAHS_META[surahNum - 1];
  if (!meta) return false;
  return ayahNum >= 1 && ayahNum <= meta.versesCount;
}

export function sanitizeQuranRefs(refs: unknown): string[] {
  if (!Array.isArray(refs)) return [];
  const valid: string[] = [];
  for (const ref of refs) {
    if (isValidQuranRef(ref)) {
      valid.push(ref.trim());
    } else {
      console.warn('[stories/loader] Dropping out-of-range or invalid quranRef:', ref);
    }
  }
  return valid;
}

/**
 * Validates a ProphetStory object strictly before displaying in UI.
 */
export function validateProphetStory(raw: unknown): ProphetStory | null {
  if (!raw || typeof raw !== 'object') {
    console.warn('[stories/loader] Invalid prophet story payload (not an object)');
    return null;
  }
  const doc = raw as Partial<ProphetStory>;
  if (doc.kind !== 'prophet' || typeof doc.id !== 'string' || !doc.id.trim()) {
    return null;
  }
  if (typeof doc.title !== 'string' || !doc.title.trim()) {
    console.warn(`[stories/loader] Skipping prophet story "${doc.id}": missing title`);
    return null;
  }
  if (!isValidStorySource(doc.source)) {
    console.warn(`[stories/loader] Skipping prophet story "${doc.id}": invalid or missing source/license attribution`);
    return null;
  }
  if (!Array.isArray(doc.sections) || doc.sections.length === 0) {
    console.warn(`[stories/loader] Skipping prophet story "${doc.id}": empty sections`);
    return null;
  }

  const validSections = doc.sections
    .filter(
      (sec) =>
        sec &&
        typeof sec.heading === 'string' &&
        sec.heading.trim().length > 0 &&
        Array.isArray(sec.paragraphs) &&
        sec.paragraphs.some((p) => typeof p === 'string' && p.trim().length > 0)
    )
    .map((sec) => ({
      heading: sec.heading.trim(),
      paragraphs: sec.paragraphs.filter((p) => typeof p === 'string' && p.trim().length > 0),
      ...(Array.isArray(sec.quranRefs) ? { quranRefs: sanitizeQuranRefs(sec.quranRefs) } : {}),
    }));

  if (validSections.length === 0) {
    console.warn(`[stories/loader] Skipping prophet story "${doc.id}": no valid sections`);
    return null;
  }

  return {
    id: doc.id.trim(),
    kind: 'prophet',
    title: doc.title.trim(),
    ...(typeof doc.summary === 'string' && doc.summary.trim() ? { summary: doc.summary.trim() } : {}),
    sections: validSections,
    source: doc.source,
    ...(doc.reviewed ? { reviewed: doc.reviewed } : {}),
  };
}

/**
 * Validates an array of SeerahEvent records strictly.
 */
export function validateSeerahEvents(
  rawEvents: unknown,
  fallbackSource?: StorySource
): SeerahEvent[] {
  if (!Array.isArray(rawEvents)) return [];
  const valid: SeerahEvent[] = [];
  for (const item of rawEvents) {
    if (!item || typeof item !== 'object') {
      console.warn('[stories/loader] Skipping malformed seerah event');
      continue;
    }
    const ev = item as Partial<SeerahEvent>;
    const hasExplicitSource = ev.source !== undefined && ev.source !== null;
    const effectiveSource = hasExplicitSource
      ? isValidStorySource(ev.source)
        ? ev.source
        : null
      : isValidStorySource(fallbackSource)
      ? fallbackSource
      : null;

    if (!effectiveSource) {
      console.warn(`[stories/loader] Skipping seerah event "${ev.id ?? 'unknown'}": invalid source/license`);
      continue;
    }
    if (
      typeof ev.id !== 'string' ||
      !ev.id.trim() ||
      typeof ev.title !== 'string' ||
      !ev.title.trim() ||
      !Array.isArray(ev.paragraphs) ||
      !ev.paragraphs.some((p) => typeof p === 'string' && p.trim().length > 0)
    ) {
      console.warn(`[stories/loader] Skipping seerah event "${ev.id ?? 'unknown'}": missing required fields`);
      continue;
    }

    valid.push({
      id: ev.id.trim(),
      title: ev.title.trim(),
      ...(typeof ev.hijriDate === 'string' && ev.hijriDate.trim() ? { hijriDate: ev.hijriDate.trim() } : {}),
      ...(typeof ev.gregorianYear === 'string' && ev.gregorianYear.trim()
        ? { gregorianYear: ev.gregorianYear.trim() }
        : {}),
      paragraphs: ev.paragraphs.filter((p) => typeof p === 'string' && p.trim().length > 0),
      ...(Array.isArray(ev.quranRefs) ? { quranRefs: sanitizeQuranRefs(ev.quranRefs) } : {}),
      source: effectiveSource,
      ...(ev.reviewed ? { reviewed: ev.reviewed } : {}),
    });
  }
  return valid;
}

/**
 * Validates a SeerahData document (or standalone array of valid SeerahEvent entries).
 */
export function validateSeerahDocument(raw: unknown): SeerahEvent[] {
  if (!raw || typeof raw !== 'object') return [];
  const doc = raw as Partial<SeerahData>;
  if (doc.kind === 'seerah') {
    if (!isValidStorySource(doc.source)) {
      console.warn('[stories/loader] Skipping seerah document: invalid source/license');
      return [];
    }
    return validateSeerahEvents(doc.events, doc.source);
  }
  return [];
}

/**
 * Fast synchronous hint whether any story/seerah JSON files exist in bundle.
 */
export function hasBundledStoryJsonFiles(): boolean {
  return Object.keys(storyModules).length > 0;
}

/**
 * Lazy-loads and validates an optional Prophet story JSON by prophet id.
 * Returns null if no valid story exists for that prophet.
 */
export async function loadProphetStory(
  prophetId: string,
  injectedDocs?: unknown[]
): Promise<ProphetStory | null> {
  if (!prophetId) return null;

  if (Array.isArray(injectedDocs)) {
    for (const raw of injectedDocs) {
      const validated = validateProphetStory(raw);
      if (validated && validated.id === prophetId) {
        return validated;
      }
    }
    return null;
  }

  for (const [, loaderFn] of Object.entries(storyModules)) {
    try {
      const mod = (await loaderFn()) as { default?: unknown } | unknown;
      const raw = mod && typeof mod === 'object' && 'default' in mod ? (mod as any).default : mod;
      const validated = validateProphetStory(raw);
      if (validated && validated.id === prophetId) {
        return validated;
      }
    } catch (err) {
      console.warn('[stories/loader] Failed loading story chunk:', err);
    }
  }
  return null;
}

/**
 * Lazy-loads and validates all Seerah events from local JSON files.
 * Returns [] if none exist or none pass strict source/license validation.
 */
export async function loadSeerahEvents(injectedDocs?: unknown[]): Promise<SeerahEvent[]> {
  const docs = Array.isArray(injectedDocs) ? injectedDocs : [];

  if (!Array.isArray(injectedDocs)) {
    for (const [, loaderFn] of Object.entries(storyModules)) {
      try {
        const mod = (await loaderFn()) as { default?: unknown } | unknown;
        const raw = mod && typeof mod === 'object' && 'default' in mod ? (mod as any).default : mod;
        docs.push(raw);
      } catch (err) {
        console.warn('[stories/loader] Failed loading seerah chunk:', err);
      }
    }
  }

  const allEvents: SeerahEvent[] = [];
  for (const raw of docs) {
    allEvents.push(...validateSeerahDocument(raw));
  }
  return allEvents;
}
