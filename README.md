# FastDateKit (`fast-date-kit`)

[![npm version](https://img.shields.io/npm/v/fast-date-kit.svg?style=flat-square&color=00c853)](https://www.npmjs.com/package/fast-date-kit)
[![TypeScript](https://img.shields.io/badge/TypeScript-First-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://github.com/heXCXms/fast-date-kit)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-00c853?style=flat-square)](https://www.npmjs.com/package/fast-date-kit)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/fast-date-kit?style=flat-square&color=6d4aff)](https://bundlephobia.com/package/fast-date-kit)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](./LICENSE)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-msuthar-FFDD00?style=flat-square&logo=buy-me-a-coffee&logoColor=000000)](https://www.buymeacoffee.com/msuthar)

**Zero-dependency, TypeScript-first, immutable JavaScript & TypeScript Date, Time, UTC, IANA Timezone, DST Transition, Sticky `.tz()` Chaining, Duration, Country Code, and Live-Formatting utility library** — built on native Browser & Node.js `Intl` APIs with zero bloated locale or timezone tables.

> **Interactive Playground, What's New & All-Timezone Console:** [https://fast-date-kit-docs.web.app/](https://fast-date-kit-docs.web.app/)

---

## Why `fast-date-kit`?

- **0 Runtime & 0 Dev Dependencies:** Pure TypeScript compiled via Node's built-in `stripTypeScriptTypes` and tested with `node --test`.
- **157 Utilities + Sticky `.tz()` / `.utc()` Chaining (`dk` / `chain`):** Zero plugin setup required — import tree-shakable subpaths (`1.6–4.3 KB` gzip) or write `dk(date).tz('America/New_York').add(1, 'day').startOf('day').format('YYYY-MM-DD HH:mm Z')`.
- **Host-Independent DST & IANA Timezone Engine:** Full DST gap/fold disambiguation (`'compatible' | 'earlier' | 'later' | 'reject'`), `parseInZone`, `addInZone`, `subInZone`, `startOfInZone`, `endOfInZone`, `isSameInZone`, `getDSTTransitions`, `getMeetingOverlap`, and 12-month `isDST`.
- **All 418+ IANA Timezones + ISO Country Codes Live:** `getTimezones()`, `getCountryTimezones()`, `getTimezoneCountry()`, `getTimezoneInfo()`, `listTimezones()`, `listCountries()`, and `liveTimezoneList()`.
- **Localized Custom Pattern Parsing, `duration()` & `Temporal` Interop:** `dk('25/12/2026 04:30 PM', 'DD/MM/YYYY hh:mm A')`, localized `parseFormat(..., 'fr-FR')`, fluent `duration({ hours: 2, minutes: 30 })`, `formatDuration()`, strict `fromISO` rollover rejection, and seamless `Temporal` interop (`toTemporalInstant()`).
- **Business Days (with Holidays), Calendar Grid & Intervals:** `O(1)` `diffBusinessDays` & `addBusinessDays` (plus optional `holidays` & `weekendDays`), `nextBusinessDay`, `prevBusinessDay`, `isHoliday`, `getWeekdaysInMonth`, `isBusinessDay`, `getMonthGrid` (42-cell UI picker grid), `age`, `eachWeekOfInterval`, `eachHourOfInterval`, `mergeIntervals`, `clampInterval`.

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
    import { dk, formatInZone, getDSTTransitions } from 'https://fast-date-kit-docs.web.app/cdn/fast-date-kit.esm.js';
  </script>
  ```

---

## Usage Examples

### 1. Sticky `.tz()` / `.utc()` / `.locale()` Chaining & DST (`fast-date-kit/chain`)

```ts
import { dk, duration, parseInZone, getDSTTransitions } from 'fast-date-kit';

// Sticky .tz() remembers zone & locale across every chained call (23h spring-forward safe!)
const ny = dk('2026-03-07T14:00:00Z')
  .tz('America/New_York')
  .add(1, 'day')
  .startOf('day')
  .format('YYYY-MM-DD HH:mm Z z');
// -> "2026-03-08 00:00 -05:00 EST"

// Parse directly in constructor + keepLocalTime timezone shift
const tokyo = dk('25/12/2026 04:30 PM', 'DD/MM/YYYY hh:mm A')
  .tz('Asia/Tokyo', true)
  .format('YYYY-MM-DD HH:mm Z');
// -> "2026-12-25 16:30 +09:00"

// Fluent duration helper
const d = duration({ hours: 2, minutes: 30 });
console.log(d.as('minutes'), d.toISO(), d.humanize({ short: true })); // 150, "PT2H30M", "2h 30m"

// Exact DST Fall-Back disambiguation ('earlier' EDT vs 'later' EST)
const foldLater = parseInZone('2026-11-01 01:30:00', 'America/New_York', 'later');
console.log(getDSTTransitions(2026, 'America/New_York'));
```

### 2. Localized Custom Parsing, Range Formatting & Live Tickers

```ts
import { parseFormat, parseISODuration, toISODuration } from 'fast-date-kit/parse';
import { format, formatRange, formatDuration, calendarTime, liveClock } from 'fast-date-kit/format';

const frDate = parseFormat('15 juillet 2026', 'D MMMM YYYY', 'UTC', 'compatible', 'fr-FR');
console.log(format(frDate, 'Do MMMM YYYY, Q [Qtr], W [Wk]', 'en-US'));
console.log(formatRange('2026-07-15T00:00:00Z', '2026-07-20T00:00:00Z', { dateStyle: 'medium', timeZone: 'UTC' }, 'en-US'));
console.log(formatDuration({ hours: 2, minutes: 30 }, { locale: 'en-US' }));
console.log(calendarTime('2026-07-15T14:30:00Z', '2026-07-15T08:00:00Z', 'en-US', 'UTC'));

const dur = parseISODuration('P2DT3H30M');
console.log(toISODuration(dur)); // "P2DT3H30M"

const stop = liveClock((t) => console.log(t), { timeZone: 'Asia/Tokyo', pattern: 'HH:mm:ss' });
// stop();
```

### 3. All Timezones, Country Codes, Business Days & UI Month Grid

```ts
import { getTimezoneCountry, getCountryTimezones, listTimezones } from 'fast-date-kit/timezone';
import { addBusinessDays, diffBusinessDays, getMonthGrid, getWeekdaysInMonth, age } from 'fast-date-kit/range';

console.log(getTimezoneCountry('Asia/Kolkata')); // { countryCode: 'IN', countryName: 'India' }
console.log(getCountryTimezones('US')); // ['America/New_York', ...]
console.log(listTimezones().length); // 418+ live zone objects

const holidays = ['2026-12-25'];
const due = addBusinessDays('2026-12-24', 1, { holidays }); // skips Dec 25 & weekend -> Dec 28
console.log(diffBusinessDays('2026-12-24', '2026-12-29', { holidays })); // 2
console.log(getWeekdaysInMonth(2026, 12, { holidays }).length); // 22
console.log(getMonthGrid(2026, 12, 1)); // 42-cell Monday-start calendar matrix
console.log(age('1998-05-14', '2026-12-03')); // { years: 28, months: 6, days: 19 }
```

### 4. CommonJS

```js
const { dk, duration, formatUTC } = require('fast-date-kit');

console.log(dk.utc('2026-12-03T00:00:00Z').add(7, 'days').format('YYYY-MM-DD'));
console.log(duration(90, 'minutes').humanize());
```

---

## Bundle Size & Subpaths

| Subpath / Artifact | Minified | Gzip (level 9) |
| :--- | ---: | ---: |
| `fast-date-kit/parse` | 9,051 B | 2,992 B |
| `fast-date-kit/timezone` | 13,514 B | 3,869 B |
| `fast-date-kit/format` | 12,901 B | 3,739 B |
| `fast-date-kit/manipulate` | 7,483 B | 1,582 B |
| `fast-date-kit/compare` | 6,525 B | 1,628 B |
| `fast-date-kit/range` | 13,072 B | 3,456 B |
| `fast-date-kit/chain` | 12,085 B | 3,123 B |
| **Full Bundle (`dist/fast-date-kit.min.js`)** | **80.37 KB** | **18.96 KB** |

---

## Benchmarks (Node.js v26.13.1 via `npm run bench`)

| Operation | Throughput |
| :--- | ---: |
| `isLeapYear(2024)` | ~130,380,000 ops/sec |
| `parseDate(Date)` | ~9,910,000 ops/sec |
| `isSameDay(a, b)` | ~5,540,000 ops/sec |
| `addDays(date, 14)` | ~4,810,000 ops/sec |
| `startOf(date, 'month')` | ~3,180,000 ops/sec |
| `diffBusinessDays(a, b)` | ~3,130,000 ops/sec |
| `addBusinessDays(date, 30)` | ~2,910,000 ops/sec |
| `fromISO(isoString)` | ~1,110,000 ops/sec |
| `format(date, numericPattern)` | ~671,000 ops/sec |
| `formatUTC(date, pattern)` | ~614,000 ops/sec |
| `relativeTime(a, b, 'en-US')` | ~588,000 ops/sec |
| `format(date, 'ddd, MMM DD YYYY', 'en-US')` | ~219,000 ops/sec |
| `formatInZone(date, 'America/New_York', ...)` | ~50,600 ops/sec |

---

## Complete API Reference (152 Utilities + `VERSION`)

- **`fast-date-kit/parse` (17):** `now`, `utcNow`, `parseDate`, `fromUnix`, `fromUnixMs`, `toUnix`, `toUnixMs`, `fromISO`, `toISO`, `parseFormat`, `parseISODuration`, `toISODuration`, `cloneDate`, `isValidDate`, `today`, `tomorrow`, `yesterday`
- **`fast-date-kit/format` (20):** `format`, `formatUTC`, `formatInZone`, `formatIntl`, `formatDate`, `formatTime`, `formatDateTime`, `formatShort`, `formatLong`, `relativeTime`, `humanizeDuration`, `formatDuration`, `countdown`, `liveRelativeTime`, `liveClock`, `liveTimezoneList`, `formatRange`, `calendarTime`, `fromNow`, `toNow`
- **`fast-date-kit/timezone` (22):** `toUTC`, `fromUTC`, `convertZone`, `parseInZone`, `getOffsetMinutes`, `getOffsetString`, `getLocalTimezone`, `isDST`, `getDSTTransitions`, `addInZone`, `subInZone`, `startOfInZone`, `endOfInZone`, `isSameInZone`, `startOfDayUTC`, `endOfDayUTC`, `getTimezones`, `getCountryTimezones`, `getTimezoneCountry`, `getTimezoneInfo`, `listTimezones`, `listCountries`
- **`fast-date-kit/manipulate` (32):** `addYears`, `addMonths`, `addWeeks`, `addDays`, `addHours`, `addMinutes`, `addSeconds`, `addMs`, `addTime`, `subYears`, `subMonths`, `subWeeks`, `subDays`, `subHours`, `subMinutes`, `subSeconds`, `subMs`, `subTime`, `startOf`, `endOf`, `startOfToday`, `endOfToday`, `startOfWeek`, `endOfWeek`, `startOfMonth`, `endOfMonth`, `startOfYear`, `endOfYear`, `setParts`, `clampDate`, `lowerBound`, `upperBound`
- **`fast-date-kit/compare` (34):** `isBefore`, `isAfter`, `isSame`, `isSameOrBefore`, `isSameOrAfter`, `isSameDay`, `isSameWeek`, `isSameMonth`, `isSameQuarter`, `isSameYear`, `isBetween`, `compareDates`, `sortDates`, `closestDate`, `isPast`, `isFuture`, `isToday`, `isYesterday`, `isTomorrow`, `isThisWeek`, `isThisMonth`, `isThisYear`, `isWeekend`, `isWeekday`, `isFirstDayOfMonth`, `isLastDayOfMonth`, `isLeapYear`, `daysInYear`, `daysInMonth`, `dayOfYear`, `weekOfYear`, `quarterOfYear`, `minDate`, `maxDate`
- **`fast-date-kit/range` (25):** `isBusinessDay`, `diffMs`, `diffIn`, `diffYears`, `diffMonths`, `diffWeeks`, `diffDays`, `diffHours`, `diffMinutes`, `diffSeconds`, `elapsedMs`, `age`, `diffBusinessDays`, `addBusinessDays`, `nextWeekday`, `eachDayOfInterval`, `eachWeekOfInterval`, `eachMonthOfInterval`, `eachHourOfInterval`, `intervalsOverlap`, `mergeIntervals`, `clampInterval`, `getMonthGrid`, `getWeekdaysInMonth`, `duration`
- **`fast-date-kit/chain` (2):** `chain`, `dk` (with `.tz()`, `.utc()`, `.unix()`, `.fromFormat()`)

---

## Support

If `fast-date-kit` saves you time and bundle bytes, consider supporting development:

<a href="https://www.buymeacoffee.com/msuthar" target="_blank" rel="noopener noreferrer"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="44"></a>

Created by **[heXCXms](https://github.com/heXCXms)** · [GitHub Repository](https://github.com/heXCXms/fast-date-kit) · Licensed under **MIT**.
