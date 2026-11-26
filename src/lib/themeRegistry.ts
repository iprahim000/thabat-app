import type { ThemeMode } from '../types';

export const DEFAULT_THEME: ThemeMode = 'dark';

export interface ThemeMeta {
  id: ThemeMode;
  classes: readonly string[];
  labelKey: 'gold' | 'emerald' | 'dark' | 'warmCream';
  iconName: 'Crown' | 'Sparkles' | 'Moon' | 'Coffee';
  previewDots: readonly [string, string, string]; // [bg, primary, accent]
  metaThemeColor: string;
}

export const THEME_REGISTRY: readonly ThemeMeta[] = [
  {
    id: 'dark',
    classes: ['dark'],
    labelKey: 'dark',
    iconName: 'Moon',
    previewDots: ['#0F172A', '#10B981', '#34D399'],
    metaThemeColor: '#0F172A',
  },
  {
    id: 'gold',
    classes: ['gold-theme', 'dark'],
    labelKey: 'gold',
    iconName: 'Crown',
    previewDots: ['#121214', '#F5C542', '#D9A736'],
    metaThemeColor: '#121214',
  },
  {
    id: 'emerald',
    classes: ['emerald', 'emerald-theme'],
    labelKey: 'emerald',
    iconName: 'Sparkles',
    previewDots: ['#E8F5E9', '#047857', '#D8BD7B'],
    metaThemeColor: '#123F35',
  },
  {
    id: 'warm-cream',
    classes: ['warm-cream', 'paper-theme'],
    labelKey: 'warmCream',
    iconName: 'Coffee',
    previewDots: ['#F4EBD9', '#8B5E3C', '#C2844B'],
    metaThemeColor: '#F4EBD9',
  },
] as const;

export const VALID_THEMES: ReadonlySet<ThemeMode> = new Set(
  THEME_REGISTRY.map((t) => t.id)
);

export const ALL_THEME_CLASSES = [
  'gold-theme',
  'dark',
  'emerald',
  'emerald-theme',
  'warm-cream',
  'paper-theme',
  'light',
] as const;

const THEME_META_BY_ID: Record<ThemeMode, ThemeMeta> = THEME_REGISTRY.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ThemeMode, ThemeMeta>
);

export function getThemeMeta(theme: ThemeMode): ThemeMeta {
  return THEME_META_BY_ID[theme] ?? THEME_META_BY_ID[DEFAULT_THEME];
}

/**
 * Resolves and migrates a raw theme string from storage or user config.
 * Legacy `'light'` or `'paper'` aliases migrate deterministically without throwing.
 */
export function migrateAndResolveTheme(
  raw: unknown,
  fallback: ThemeMode = DEFAULT_THEME
): { theme: ThemeMode; didMigrate: boolean } {
  if (typeof raw !== 'string') {
    return { theme: fallback, didMigrate: raw !== undefined && raw !== null };
  }
  const normalized = raw.trim();
  if (VALID_THEMES.has(normalized as ThemeMode)) {
    return { theme: normalized as ThemeMode, didMigrate: false };
  }
  if (normalized === 'light') {
    return { theme: DEFAULT_THEME, didMigrate: true };
  }
  if (normalized === 'paper') {
    return { theme: 'warm-cream', didMigrate: true };
  }
  return { theme: fallback, didMigrate: true };
}

/**
 * Migrates stored `istiqama_profile_v1` in localStorage on startup if its
 * persisted theme was removed (`'light'`) or unrecognized.
 */
export function migrateStoredProfileThemeIfNeeded(
  storageKey: string = 'istiqama_profile_v1'
): ThemeMode | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    if (obj.theme === undefined) return null;
    const { theme, didMigrate } = migrateAndResolveTheme(obj.theme, DEFAULT_THEME);
    if (didMigrate) {
      localStorage.setItem(storageKey, JSON.stringify({ ...obj, theme }));
    }
    return theme;
  } catch {
    return null;
  }
}

/**
 * Single DOM applier for theme classes, `data-theme`, and `<meta name="theme-color">`.
 */
export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;

  const meta = getThemeMeta(theme);
  const root = document.documentElement;
  const body = document.body;

  ALL_THEME_CLASSES.forEach((cls) => {
    root.classList.remove(cls);
    if (body) body.classList.remove(cls);
  });

  meta.classes.forEach((cls) => {
    root.classList.add(cls);
    if (body) body.classList.add(cls);
  });

  root.dataset.theme = meta.id;
  if (body) body.dataset.theme = meta.id;

  if (typeof document.querySelectorAll === 'function') {
    const metas = document.querySelectorAll('meta[name="theme-color"]');
    metas.forEach((el) => {
      el.setAttribute('content', meta.metaThemeColor);
    });
  }
}
