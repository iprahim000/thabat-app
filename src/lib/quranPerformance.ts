/**
 * Quran Performance & Animation Infrastructure (Parts B & C)
 * Provides compositor-friendly flip mode resolution, frame time benchmarking,
 * and persistent performance diagnostics.
 */

export const STORAGE_KEY_IMMERSIVE = 'thabat_quran_immersive_v1';
export const STORAGE_KEY_IMMERSIVE_HINT = 'thabat_quran_immersive_hint_v1';
export const STORAGE_KEY_FLIP_MODE = 'thabat_quran_flip_mode_v1';
export const STORAGE_KEY_FLIP_BENCH = 'thabat_quran_flip_bench_v1';

export type FlipModeSetting = 'auto' | 'full' | 'simple' | 'none';
export type EffectiveFlipMode = 'full' | 'simple' | 'none';

export interface BenchmarkRecord {
  date: string;
  mode: EffectiveFlipMode;
  avgMs: number;
  p95Ms: number;
  droppedPct: number;
  estimatedFps?: number;
  triggerLatencyMs?: number;
}

export interface FrameBenchmarkSummary {
  avgMs: number;
  p95Ms: number;
  droppedPct: number;
  estimatedFps: number;
}

/**
 * Resolves effective flip mode according to device capabilities,
 * stored benchmark results, and prefers-reduced-motion.
 */
export function resolveFlipMode(
  setting: FlipModeSetting = 'auto',
  options?: {
    prefersReducedMotion?: boolean;
    hardwareConcurrency?: number;
    deviceMemory?: number;
    saveData?: boolean;
    isMobile?: boolean;
    benchResult?: { droppedPct?: number; avgMs?: number } | null;
  }
): EffectiveFlipMode {
  if (setting !== 'auto') {
    return setting;
  }

  // 1. Accessibility: reduced motion prefers none/instant
  const reducedMotion =
    options?.prefersReducedMotion !== undefined
      ? options.prefersReducedMotion
      : typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion) {
    return 'none';
  }

  // 2. Data saver / network constraint preference
  const isSaveData =
    options?.saveData !== undefined
      ? options.saveData
      : typeof navigator !== 'undefined' &&
        !!(navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData;

  if (isSaveData) {
    return 'simple';
  }

  // 3. Stored benchmark override: if previous benchmark showed dropped frames
  let bench = options?.benchResult;
  if (bench === undefined && typeof localStorage !== 'undefined') {
    try {
      const savedBench = localStorage.getItem(STORAGE_KEY_FLIP_BENCH);
      if (savedBench) {
        bench = JSON.parse(savedBench);
      }
    } catch {
      // Ignore parse failure
    }
  }

  if (bench && ((bench.droppedPct ?? 0) > 25 || (bench.avgMs ?? 0) > 22)) {
    return 'simple';
  }

  // 4. Hardware concurrency check (<= 2 cores or low-tier device)
  const concurrency =
    options?.hardwareConcurrency !== undefined
      ? options.hardwareConcurrency
      : typeof navigator !== 'undefined'
      ? (navigator as unknown as { hardwareConcurrency?: number }).hardwareConcurrency
      : undefined;

  if (typeof concurrency === 'number' && concurrency <= 4) {
    return 'simple';
  }

  // 5. Device memory check (<= 4GB RAM)
  const memory =
    options?.deviceMemory !== undefined
      ? options.deviceMemory
      : typeof navigator !== 'undefined'
      ? (navigator as unknown as { deviceMemory?: number }).deviceMemory
      : undefined;

  if (typeof memory === 'number' && memory <= 4) {
    return 'simple';
  }

  return 'full';
}

/**
 * Computes average, p95, percentage of frames over 20ms, and estimated FPS
 * from an array of requestAnimationFrame delta timestamps (in ms).
 */
export function computeBenchmarkSummary(frameDeltas: number[]): FrameBenchmarkSummary {
  if (!frameDeltas || frameDeltas.length === 0) {
    return { avgMs: 16.6, p95Ms: 16.6, droppedPct: 0, estimatedFps: 60 };
  }

  const sum = frameDeltas.reduce((acc, val) => acc + val, 0);
  const avg = sum / frameDeltas.length;

  const sorted = [...frameDeltas].sort((a, b) => a - b);
  const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  const p95 = sorted[p95Idx];

  const droppedCount = frameDeltas.filter((d) => d > 20).length;
  const droppedPct = (droppedCount / frameDeltas.length) * 100;

  const estimatedFps = avg > 0 ? Math.round(1000 / avg) : 60;

  return {
    avgMs: Number(avg.toFixed(1)),
    p95Ms: Number(p95.toFixed(1)),
    droppedPct: Number(droppedPct.toFixed(1)),
    estimatedFps,
  };
}

/**
 * Device diagnostic summary for results display
 */
export function getDeviceSummary(): {
  shortUserAgent: string;
  hardwareConcurrency: number | string;
  deviceMemory: number | string;
  devicePixelRatio: number;
  screenSize: string;
} {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';
  let shortUserAgent = ua;
  if (ua.includes('Android')) {
    const match = ua.match(/Android\s([0-9.]+)(?:;\s([^;]+))?/);
    shortUserAgent = match ? `Android ${match[1]}${match[2] ? ' (' + match[2] + ')' : ''}` : 'Android';
  } else if (ua.includes('iPhone') || ua.includes('iPad')) {
    shortUserAgent = 'iOS / Safari';
  } else if (ua.includes('Chrome')) {
    shortUserAgent = 'Chromium / Desktop';
  } else if (ua.includes('Firefox')) {
    shortUserAgent = 'Firefox';
  }

  const nav = typeof navigator !== 'undefined' ? (navigator as unknown as { hardwareConcurrency?: number; deviceMemory?: number }) : {};
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const w = typeof window !== 'undefined' ? window.innerWidth : 390;
  const h = typeof window !== 'undefined' ? window.innerHeight : 844;

  return {
    shortUserAgent,
    hardwareConcurrency: nav.hardwareConcurrency ?? 'N/A',
    deviceMemory: nav.deviceMemory ? `${nav.deviceMemory} GB` : 'N/A',
    devicePixelRatio: dpr,
    screenSize: `${w} × ${h}`,
  };
}
