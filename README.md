# FastDateKit (`fast-date-kit`)

[![npm version](https://img.shields.io/npm/v/fast-date-kit.svg?style=flat-square&color=00c853)](https://www.npmjs.com/package/fast-date-kit)
[![TypeScript](https://img.shields.io/badge/TypeScript-First-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://github.com/heXCXms/fast-date-kit)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-00c853?style=flat-square)](https://www.npmjs.com/package/fast-date-kit)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](./LICENSE)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-msuthar-FFDD00?style=flat-square&logo=buy-me-a-coffee&logoColor=000000)](https://www.buymeacoffee.com/msuthar)

**Zero-dependency, ultra-lightweight (~11.1 KB gzipped), TypeScript-first immutable Date, Time, UTC, IANA Timezone, Country Code, Shortcut, and Live-Formatting utility library** powered by modern Browser & Node.js native `Intl` APIs — with zero bloated locale or country tables.

> **Interactive Retro CRT Developer Console & Playground:** [https://fast-date-kit-docs.web.app/](https://fast-date-kit-docs.web.app/)

---

## Key Features

- **0 Runtime & 0 Dev Dependencies:** Pure TypeScript source compiled directly with Node's native `stripTypeScriptTypes` and tested with `node --test`.
- **All IANA Timezones + ISO Country Codes Live:** `getTimezones()`, `getCountryTimezones()`, `getTimezoneCountry()`, `getTimezoneInfo()`, `listTimezones()`, `listCountries()`, and `liveTimezoneList()` powered dynamically by `Intl.supportedValuesOf`, `Intl.Locale`, and `Intl.DisplayNames`.
- **Complete Date Shortcuts:** `diffDays`/`diffHours`/`diffMonths`/`diffYears`, `subDays`/`subHours`/`subMonths`/`subYears`, `lowerBound`/`upperBound`/`clampDate`, `isSameOrBefore`/`isSameOrAfter`/`compareDates`/`sortDates`/`closestDate`, `formatDate`/`formatTime`/`formatDateTime`/`formatShort`/`formatLong`, and `startOfToday`/`startOfWeek`/`startOfMonth`/`startOfYear`.
- **Native `Intl` + Optional `Temporal` Interop:** Uses cached `Intl.DateTimeFormat`, `Intl.RelativeTimeFormat`, `Date.UTC`, `performance.now()`, and seamlessly accepts `Temporal` objects (`Instant`, `ZonedDateTime`, `PlainDateTime`, `PlainDate`) where supported.
- **100% Immutable & Safe:** Never mutates input `Date` objects; zero `eval` / `new Function()`; prototype-pollution guarded.

---

## Installation & CDN

```bash
npm install fast-date-kit
```

### Hosted Firebase CDN

- **Browser IIFE (`window.FastDateKit` / `window.fdk`):**
  ```html
  <script src="https://fast-date-kit-docs.web.app/cdn/fast-date-kit.min.js"></script>
  ```
- **Browser Native ESM:**
  ```html
  <script type="module">
    import { formatInZone, liveTimezoneList } from 'https://fast-date-kit-docs.web.app/cdn/fast-date-kit.esm.js';
  </script>
  ```

---

## Usage Examples

### 1. Formatting, Shortcuts & Live Clocks (`fast-date-kit/format`)

```ts
import {
  format,
  formatInZone,
  formatDate,
  formatTime,
  formatShort,
  liveClock,
  liveTimezoneList,
  countdown,
} from 'fast-date-kit';

const d = new Date('2026-07-15T14:30:00Z');

console.log(format(d, 'dddd, MMM DD YYYY HH:mm [UTC]Z', 'en-US'));
console.log(formatInZone(d, 'America/New_York', 'YYYY-MM-DD hh:mm A Z')); // "2026-07-15 10:30 AM -04:00"
console.log(formatDate(d, 'UTC')); // "2026-07-15"
console.log(formatTime(d, 'UTC')); // "14:30:00"
console.log(formatShort(d, 'en-US'));

const stopClock = liveClock((txt) => console.log('Tokyo:', txt), {
  timeZone: 'Asia/Tokyo',
  pattern: 'HH:mm:ss',
  intervalMs: 1000,
});
// stopClock();

const stopTzFeed = liveTimezoneList(
  (rows) => console.log(rows.map((r) => `${r.countryCode} ${r.timeZone} ${r.formatted}`)),
  { timeZones: ['UTC', 'Asia/Kolkata', 'America/New_York'], intervalMs: 1000 }
);
// stopTzFeed();

console.log(countdown('2027-01-01T00:00:00Z').formatted);
```

### 2. All IANA Timezones & Country Codes (`fast-date-kit/timezone`)

```ts
import {
  getTimezones,
  getCountryTimezones,
  getTimezoneCountry,
  getTimezoneInfo,
  listTimezones,
  listCountries,
  isDST,
} from 'fast-date-kit/timezone';

console.log(getTimezones().length); // 400+ runtime IANA timezones
console.log(getCountryTimezones('US')); // ['America/New_York', ...]
console.log(getTimezoneCountry('Asia/Kolkata')); // { countryCode: 'IN', countryName: 'India' }
console.log(getTimezoneInfo('Europe/London')); // offset, countryCode: 'GB', isDST, formatted, ...
console.log(listCountries('en').slice(0, 5));
console.log(isDST('2026-07-15T12:00:00Z', 'America/New_York')); // true
```

### 3. Diffs, Lower/Upper Bounds, Comparisons & Business Days

```ts
import { subDays, addDays, lowerBound, upperBound, startOfMonth } from 'fast-date-kit/manipulate';
import { isSameOrBefore, sortDates, closestDate, isLeapYear } from 'fast-date-kit/compare';
import { diffDays, diffHours, age, addBusinessDays, diffBusinessDays } from 'fast-date-kit/range';

const base = new Date('2026-12-03T12:00:00Z');
const prevWeek = subDays(base, 7);
const nextWeek = addDays(base, 7);

console.log(diffDays(nextWeek, prevWeek)); // 14
console.log(diffHours(nextWeek, base)); // 168
console.log(isSameOrBefore(prevWeek, base, 'day')); // true
console.log(lowerBound('2026-01-01', '2026-06-01')); // 2026-06-01
console.log(upperBound('2026-12-31', '2026-06-01')); // 2026-06-01
console.log(sortDates([nextWeek, base, prevWeek], 'asc'));
console.log(closestDate(base, [prevWeek, nextWeek]));
console.log(startOfMonth(base), isLeapYear(2024));
console.log(age('1998-05-14', '2026-12-03')); // { years: 28, months: 6, days: 19 }
console.log(diffBusinessDays('2026-12-04', addBusinessDays('2026-12-04', 5))); // 5
```

### 4. CommonJS

```js
const { formatUTC, subDays, getTimezoneCountry } = require('fast-date-kit');

console.log(formatUTC(subDays('2026-12-03T00:00:00Z', 3), 'YYYY-MM-DD'));
console.log(getTimezoneCountry('Asia/Tokyo')); // { countryCode: 'JP', countryName: 'Japan' }
```

---

## Bundle Size & Subpaths

| Subpath / Artifact | Minified | Gzip (level 9) |
| :--- | ---: | ---: |
| `fast-date-kit/parse` | 2,971 B | 1,065 B |
| `fast-date-kit/timezone` | 7,662 B | 2,326 B |
| `fast-date-kit/format` | 8,602 B | 2,564 B |
| `fast-date-kit/manipulate` | 7,483 B | 1,582 B |
| `fast-date-kit/compare` | 5,793 B | 1,529 B |
| `fast-date-kit/range` | 6,363 B | 1,867 B |
| **Full Bundle (`dist/fast-date-kit.min.js`)** | **44.78 KB** | **11.15 KB** |

---

## Benchmarks (Node.js v26.13.1 via `npm run bench`)

| Operation | Throughput |
| :--- | ---: |
| `isLeapYear(2024)` | ~128,000,000 ops/sec |
| `parseDate(Date)` | ~10,570,000 ops/sec |
| `isSameDay(a, b)` | ~5,810,000 ops/sec |
| `addDays(date, 14)` | ~4,700,000 ops/sec |
| `startOf(date, 'month')` | ~3,630,000 ops/sec |
| `addBusinessDays(date, 30)` | ~3,560,000 ops/sec |
| `diffBusinessDays(a, b)` | ~3,280,000 ops/sec |
| `fromISO(isoString)` | ~870,000 ops/sec |
| `formatUTC(date, pattern)` | ~685,000 ops/sec |
| `relativeTime(a, b, 'en-US')` | ~630,000 ops/sec |
| `format(date, numericPattern)` | ~615,000 ops/sec |
| `format(date, 'ddd, MMM DD YYYY', 'en-US')` | ~185,000 ops/sec |
| `formatInZone(date, 'America/New_York', ...)` | ~56,000 ops/sec |

---

## Complete API Reference (124 Utilities + `VERSION`)

### Parsing & Creation (`fast-date-kit/parse`)
`now`, `utcNow`, `parseDate`, `fromUnix`, `fromUnixMs`, `toUnix`, `toUnixMs`, `fromISO`, `toISO`, `cloneDate`, `isValidDate`, `today`, `tomorrow`, `yesterday`

### Custom, Shortcut & Live Formatting (`fast-date-kit/format`)
`format`, `formatUTC`, `formatInZone`, `formatIntl`, `formatDate`, `formatTime`, `formatDateTime`, `formatShort`, `formatLong`, `relativeTime`, `humanizeDuration`, `countdown`, `liveRelativeTime`, `liveClock`, `liveTimezoneList`

### UTC, IANA Timezones & Country Codes (`fast-date-kit/timezone`)
`toUTC`, `fromUTC`, `convertZone`, `getOffsetMinutes`, `getOffsetString`, `getLocalTimezone`, `isDST`, `startOfDayUTC`, `endOfDayUTC`, `getTimezones`, `getCountryTimezones`, `getTimezoneCountry`, `getTimezoneInfo`, `listTimezones`, `listCountries`

### Immutable Manipulation & Bounds (`fast-date-kit/manipulate`)
`addYears`, `addMonths`, `addWeeks`, `addDays`, `addHours`, `addMinutes`, `addSeconds`, `addMs`, `addTime`, `subYears`, `subMonths`, `subWeeks`, `subDays`, `subHours`, `subMinutes`, `subSeconds`, `subMs`, `subTime`, `startOf`, `endOf`, `startOfToday`, `endOfToday`, `startOfWeek`, `endOfWeek`, `startOfMonth`, `endOfMonth`, `startOfYear`, `endOfYear`, `setParts`, `clampDate`, `lowerBound`, `upperBound`

### Comparison, Sorting & Calendar Queries (`fast-date-kit/compare`)
`isBefore`, `isAfter`, `isSame`, `isSameOrBefore`, `isSameOrAfter`, `isSameDay`, `isSameMonth`, `isSameYear`, `isBetween`, `compareDates`, `sortDates`, `closestDate`, `isPast`, `isFuture`, `isToday`, `isYesterday`, `isTomorrow`, `isThisWeek`, `isThisMonth`, `isThisYear`, `isWeekend`, `isWeekday`, `isLeapYear`, `daysInYear`, `daysInMonth`, `dayOfYear`, `weekOfYear`, `quarterOfYear`, `minDate`, `maxDate`

### Diffs, Ranges & Business Days (`fast-date-kit/range`)
`diffMs`, `diffIn`, `diffYears`, `diffMonths`, `diffWeeks`, `diffDays`, `diffHours`, `diffMinutes`, `diffSeconds`, `elapsedMs`, `age`, `diffBusinessDays`, `addBusinessDays`, `nextWeekday`, `eachDayOfInterval`, `eachMonthOfInterval`, `intervalsOverlap`, `mergeIntervals`

---

## Development & Verification

```bash
npm test      # Build ESM/CJS/Browser/CDN bundles, verify TS types/security, run node --test
npm run size  # Print per-module raw/min/gzip report
npm run bench # Run performance.now() hot-path benchmarks
npm run example # Launch local Retro CRT Developer Console at http://localhost:4173/
```

---

## Support

If `fast-date-kit` saves you time and bundle bytes, consider supporting development:

<a href="https://www.buymeacoffee.com/msuthar" target="_blank" rel="noopener noreferrer"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="44"></a>

Created by **[heXCXms](https://github.com/heXCXms)** · [GitHub Repository](https://github.com/heXCXms/fast-date-kit) · Licensed under **MIT**.
