import fs from 'fs';
import path from 'path';

export function parseColorToRgba(raw) {
  const value = String(raw).trim();
  if (value.startsWith('#')) {
    let hex = value.slice(1);
    if (hex.length === 3) {
      hex = hex.split('').map((c) => c + c).join('');
    }
    if (hex.length === 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
        1,
      ];
    }
  }
  const rgbaMatch = value.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (rgbaMatch) {
    return [
      Number(rgbaMatch[1]),
      Number(rgbaMatch[2]),
      Number(rgbaMatch[3]),
      rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1,
    ];
  }
  throw new Error(`Unsupported color format in check-theme-contrast: ${raw}`);
}

export function compositeOver(fg, bg) {
  const alpha = fg[3] ?? 1;
  if (alpha >= 1) return [fg[0], fg[1], fg[2], 1];
  return [
    Math.round(fg[0] * alpha + bg[0] * (1 - alpha)),
    Math.round(fg[1] * alpha + bg[1] * (1 - alpha)),
    Math.round(fg[2] * alpha + bg[2] * (1 - alpha)),
    1,
  ];
}

export function relativeLuminance([r, g, b]) {
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function contrastRatio(fgRaw, bgRaw) {
  const bg = parseColorToRgba(bgRaw);
  const fg = compositeOver(parseColorToRgba(fgRaw), bg);
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function extractThemeTokensFromCss(cssText) {
  const blockMarkers = {
    gold: 'html.gold-theme,\n[data-theme="gold"] {',
    emerald: 'html.emerald,\nhtml.emerald-theme,\n[data-theme="emerald"] {',
    dark: 'html.dark,\n[data-theme="dark"] {',
    'warm-cream': 'html.warm-cream,\nhtml.paper-theme,\n[data-theme="warm-cream"] {',
  };

  const result = {};
  for (const [themeId, marker] of Object.entries(blockMarkers)) {
    const startIdx = cssText.indexOf(marker);
    if (startIdx === -1) {
      throw new Error(`Theme block not found for "${themeId}" in src/index.css`);
    }
    const openBrace = cssText.indexOf('{', startIdx);
    const closeBrace = cssText.indexOf('}', openBrace);
    const blockBody = cssText.slice(openBrace + 1, closeBrace);
    const vars = {};
    const regex = /(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g;
    let m;
    while ((m = regex.exec(blockBody)) !== null) {
      vars[m[1]] = m[2].trim();
    }
    result[themeId] = vars;
  }
  return result;
}

export const REQUIRED_CONTRAST_PAIRS = [
  ['text / bg', '--text', '--bg', 4.5],
  ['text / surface', '--text', '--surface', 4.5],
  ['text / surface-2', '--text', '--surface-2', 4.5],
  ['text-muted / bg', '--text-muted', '--bg', 4.5],
  ['text-muted / surface', '--text-muted', '--surface', 4.5],
  ['on-primary / primary', '--on-primary', '--primary', 4.5],
  ['on-hero / hero-via', '--on-hero', '--hero-via', 4.5],
  ['on-hero / hero-end', '--on-hero', '--hero-end', 4.5],
  ['nav-active-fg / nav-bg', '--nav-active-fg', '--nav-bg', 4.5],
  ['danger / surface', '--danger', '--surface', 4.5],
  ['success / surface', '--success', '--surface', 4.5],
  ['accent / bg', '--accent', '--bg', 3.0],
  ['focus-ring / bg', '--focus-ring', '--bg', 3.0],
  ['text-faint / surface', '--text-faint', '--surface', 4.5],
  ['asma-name / surface', '--asma-name', '--surface', 4.5],
  ['asma-meaning / surface', '--asma-meaning', '--surface', 4.5],
  ['asma-ref / surface', '--asma-ref', '--surface', 4.5],
  ['asma-ref / asma-ref-bg', '--asma-ref', '--asma-ref-bg', 4.5],
  ['asma-num-fg / asma-num-bg', '--asma-num-fg', '--asma-num-bg', 3.0],
];

export function evaluateAllThemeContrasts(cssPath = path.join(process.cwd(), 'src', 'index.css')) {
  const cssText = fs.readFileSync(cssPath, 'utf8');
  const themes = extractThemeTokensFromCss(cssText);
  const failures = [];
  const rows = [];

  for (const [label, fgVar, bgVar, minRatio] of REQUIRED_CONTRAST_PAIRS) {
    const row = { label, minRatio, scores: {} };
    for (const themeId of ['gold', 'emerald', 'dark', 'warm-cream']) {
      const vars = themes[themeId];
      const ratio = contrastRatio(vars[fgVar], vars[bgVar]);
      const pass = ratio >= minRatio;
      row.scores[themeId] = { ratio, pass };
      if (!pass) {
        failures.push({ themeId, label, ratio, minRatio, fg: vars[fgVar], bg: vars[bgVar] });
      }
    }
    rows.push(row);
  }

  return { rows, failures };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const { rows, failures } = evaluateAllThemeContrasts();
  console.log('Pair                     | Min | Gold    | Emerald | Dark    | WarmCream');
  console.log('-------------------------|-----|---------|---------|---------|----------');
  for (const r of rows) {
    const fmt = (id) => {
      const s = r.scores[id];
      return `${s.ratio.toFixed(2).padStart(5)} ${s.pass ? '✓' : '✗'}`;
    };
    console.log(
      `${r.label.padEnd(24)} | ${r.minRatio.toFixed(1)} | ${fmt('gold')} | ${fmt('emerald')} | ${fmt('dark')} | ${fmt('warm-cream')}`
    );
  }
  if (failures.length > 0) {
    console.error('\nContrast failures:', failures);
    process.exit(1);
  }
  console.log(`\nAll ${rows.length * 4} contrast pairs across 4 themes PASS WCAG thresholds.`);
}
