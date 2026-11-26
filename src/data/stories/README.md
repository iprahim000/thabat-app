# Story & Seerah Content Directory (`src/data/stories/`)

This directory holds the TypeScript schema (`types.ts`) and runtime validator/loader (`loader.ts`) for **Prophet Stories** (`kind: 'prophet'`) and **Prophetic Seerah Timeline Events** (`kind: 'seerah'`).

> **Zero religious prose is authored here by the developer or AI.**  
> Every `.json` file added to this directory in the future must be **imported verbatim** from a verified, openly licensed or written-permission source.

---

## Mandatory Content Rules

1. **Verbatim Import Only** — Do not summarize, paraphrase, translate, or alter religious texts or historical narrations from memory.
2. **Written License Required** — Every story/event document MUST specify:
   - `source.title` (non-empty)
   - `source.author` (non-empty)
   - `source.license` (non-empty and NOT `'unknown'`, e.g., `'CC BY 4.0'`, `'CC0'`, `'Public Domain'`, or a documented written permission reference)
   - Optional `source.url` and `source.licenseUrl`
3. **Human Scholarly Review** — Include `reviewed: { by, date }` recording who verified the text before publishing.
4. **Verse Reference Integrity** — Any `quranRefs` entry (e.g., `"2:255"`) is validated against canonical Surah/Ayah bounds; invalid or out-of-range references are dropped automatically by `loader.ts`.

---

## Schema Reference

### Prophet Story (`*.json` with `kind: 'prophet'`)

```json
{
  "id": "yusuf",
  "kind": "prophet",
  "title": "قصة نبي الله يوسف عليه السلام",
  "summary": "اختياري: نص مقتبس حرفياً من المصدر المرخص",
  "sections": [
    {
      "heading": "عنوان القسم كما ورد في المصدر",
      "paragraphs": ["فقرة منقولة حرفياً..."],
      "quranRefs": ["12:4", "12:100"]
    }
  ],
  "source": {
    "title": "عنوان الكتاب أو الموسوعة",
    "author": "اسم المؤلف أو الجهة",
    "url": "https://...",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "reviewed": {
    "by": "اسم المراجع",
    "date": "2026-01-15"
  }
}
```

### Seerah Timeline (`*.json` with `kind: 'seerah'`)

```json
{
  "id": "seerah-main",
  "kind": "seerah",
  "title": "السيرة النبوية",
  "summary": "اختياري: مقدمة منقولة حرفياً من المصدر",
  "source": {
    "title": "عنوان المصدر",
    "author": "المؤلف",
    "url": "https://...",
    "license": "Public Domain",
    "licenseUrl": "https://..."
  },
  "reviewed": {
    "by": "اسم المراجع",
    "date": "2026-01-15"
  },
  "events": [
    {
      "id": "birth",
      "title": "عنوان الحدث كما في المصدر",
      "hijriDate": "اختياري",
      "gregorianYear": "اختياري",
      "paragraphs": ["نص منقول حرفياً..."],
      "quranRefs": [],
      "source": {
        "title": "عنوان المصدر",
        "author": "المؤلف",
        "license": "Public Domain"
      }
    }
  ]
}
```

Any file or event failing `isValidStorySource` is skipped automatically by `loadProphetStory` and `loadSeerahEvents`. When zero valid seerah events are present, the «السيرة النبوية» card remains hidden on Thabati.
