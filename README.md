# FastDateKit (`fast-date-kit`)

[![npm version](https://img.shields.io/npm/v/fast-date-kit.svg?style=flat-square&color=00c853)](https://www.npmjs.com/package/fast-date-kit)
[![TypeScript](https://img.shields.io/badge/TypeScript-First-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://github.com/heXCXms/fast-date-kit)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-00c853?style=flat-square)](https://www.npmjs.com/package/fast-date-kit)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](./LICENSE)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-msuthar-FFDD00?style=flat-square&logo=buy-me-a-coffee&logoColor=000000)](https://www.buymeacoffee.com/msuthar)

**Zero-dependency, TypeScript-first, immutable JavaScript & TypeScript Date, Time, UTC, IANA Timezone, DST Transition, Fluent Chaining, Country Code, and Live-Formatting utility library** — built on native Browser & Node.js `Intl` APIs with zero bloated locale or timezone tables.

> **Interactive Playground & All-Timezone Console:** [https://fast-date-kit-docs.web.app/](https://fast-date-kit-docs.web.app/)

---

## Why `fast-date-kit`?

- **0 Runtime & 0 Dev Dependencies:** Pure TypeScript compiled via Node's built-in `stripTypeScriptTypes` and tested with `node --test`.
- **143 Utilities + Fluent Chaining (`dk` / `chain`) Out of the Box:** No plugin setup required — import individual tree-shakable subpaths (`1.5–3.8 KB` gzip) or use `dk(date).addInZone(...).formatInZone(...)` fluent immutable chaining.
- **Host-Independent DST & IANA Timezone Engine:** Full DST spring-forward gap & fall-back fold disambiguation (`'compatible' | 'earlier' | 'later' | 'reject'`), `parseInZone`, `addInZone`, `subInZone`, `startOfInZone`, `endOfInZone`, `isSameInZone`, `getDSTTransitions`, and 12-month `isDST`.
- **All 418+ IANA Timezones + ISO Country Codes Live:** `getTimezones()`, `getCountryTimezones()`, `getTimezoneCountry()`, `getTimezoneInfo()`, `listTimezones()`, `listCountries()`, and `liveTimezoneList()`.
- **Custom Pattern Parsing, ISO Durations & `Temporal` Interop:** `parseFormat('25/12/2026 04:30 PM', 'DD/MM/YYYY hh:mm A')`, strict `fromISO` rollover rejection, `parseISODuration` / `toISODuration`, and seamless `Temporal` interop.
- **Business Days (with Holidays), Calendar Grid & Intervals:** `O(1)` `diffBusinessDays` & `addBusinessDays` (plus optional `holidays` & `weekendDays`), `isBusinessDay`, `getMonthGrid` (42-cell UI picker grid), `age`, `mergeIntervals`, `clampInterval`.
- **Live Tickers & Shortcuts:** `liveClock`, `liveRelativeTime`, `liveTimezoneList`, `countdown`, `calendarTime`, `formatRange`, `subDays`, `diffDays`, `lowerBound`, `upperBound`, `sortDates`, `closestDate`.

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

### 1. Fluent Immutable Chaining & Host-Independent DST (`dk` / `chain`)

```ts
import { dk, parseInZone, getDSTTransitions } from 'fast-date-kit';

// Wall-clock preserved across US Spring Forward (2026-03-08): 23 real hours elapsed!
const nextMorning = dk('2026-03-07T14:00:00Z')
  .addInZone(1, 'day', 'America/New_York')
  .startOfInZone('day', 'America/New_York')
  .formatInZone('America/New_York', 'YYYY-MM-DD HH:mm Z z');
// -> "2026-03-08 00:00 -05:00 EST"

// Exact DST Fall-Back disambiguation ('earlier' EDT vs 'later' EST)
const foldLater = parseInZone('2026-11-01 01:30:00', 'America/New_York', 'later');
console.log(getDSTTransitions(2026, 'America/New_York'));
```

### 2. Custom Pattern Parsing, Range Formatting & Calendar Time

```ts
import { parseFormat, parseISODuration, toISODuration } from 'fast-date-kit/parse';
import { format, formatRange, calendarTime, liveClock } from 'fast-date-kit/format';

const parsed = parseFormat('25/12/2026 04:30 PM', 'DD/MM/YYYY hh:mm A', 'UTC');
console.log(format(parsed, 'Do MMMM YYYY, Q [Qtr], W [Wk]', 'en-US'));
console.log(formatRange('2026-07-15T00:00:00Z', '2026-07-20T00:00:00Z', { dateStyle: 'medium', timeZone: 'UTC' }, 'en-US'));
console.log(calendarTime('2026-07-15T14:30:00Z', '2026-07-15T08:00:00Z', 'en-US', 'UTC'));

const dur = parseISODuration('P2DT3H30M');
console.log(toISODuration(dur)); // "P2DT3H30M"

const stop = liveClock((t) => console.log(t), { timeZone: 'Asia/Tokyo', pattern: 'HH:mm:ss' });
// stop();
```

### 3. All Timezones, Country Codes, Business Days & UI Month Grid

```ts
import { getTimezoneCountry, getCountryTimezones, listTimezones } from 'fast-date-kit/timezone';
import { addBusinessDays, diffBusinessDays, getMonthGrid, age } from 'fast-date-kit/range';

console.log(getTimezoneCountry('Asia/Kolkata')); // { countryCode: 'IN', countryName: 'India' }
console.log(getCountryTimezones('US')); // ['America/New_York', ...]
console.log(listTimezones().length); // 418+ live zone objects

const holidays = ['2026-12-25'];
const due = addBusinessDays('2026-12-24', 1, { holidays }); // skips Dec 25 & weekend -> Dec 28
console.log(diffBusinessDays('2026-12-24', '2026-12-29', { holidays })); // 2
console.log(getMonthGrid(2026, 12, 1)); // 42-cell Monday-start calendar matrix
console.log(age('1998-05-14', '2026-12-03')); // { years: 28, months: 6, days: 19 }
```

### 4. CommonJS

```js
const { dk, parseInZone, formatUTC } = require('fast-date-kit');

console.log(dk('2026-12-03T00:00:00Z').addDays(7).formatUTC('YYYY-MM-DD'));
```

---

## Bundle Size & Subpaths

| Subpath / Artifact | Minified | Gzip (level 9) |
| :--- | ---: | ---: |
| `fast-date-kit/parse` | 8,875 B | 2,918 B |
| `fast-date-kit/timezone` | 13,514 B | 3,869 B |
| `fast-date-kit/format` | 11,877 B | 3,449 B |
| `fast-date-kit/manipulate` | 7,483 B | 1,582 B |
| `fast-date-kit/compare` | 5,793 B | 1,529 B |
| `fast-date-kit/range` | 9,604 B | 2,644 B |
| `fast-date-kit/chain` | 5,672 B | 1,661 B |
| **Full Bundle (`dist/fast-date-kit.min.js`)** | **68.90 KB** | **16.61 KB** |

---

## Benchmarks (Node.js v26.13.1 via `npm run bench`)

| Operation | Throughput |
| :--- | ---: |
| `isLeapYear(2024)` | ~158,360,000 ops/sec |
| `parseDate(Date)` | ~11,820,000 ops/sec |
| `isSameDay(a, b)` | ~5,710,000 ops/sec |
| `addDays(date, 14)` | ~5,140,000 ops/sec |
| `addBusinessDays(date, 30)` | ~3,610,000 ops/sec |
| `diffBusinessDays(a, b)` | ~3,390,000 ops/sec |
| `startOf(date, 'month')` | ~3,030,000 ops/sec |
| `fromISO(isoString)` | ~1,040,000 ops/sec |
| `format(date, numericPattern)` | ~780,000 ops/sec |
| `formatUTC(date, pattern)` | ~698,000 ops/sec |
| `relativeTime(a, b, 'en-US')` | ~672,000 ops/sec |
| `format(date, 'ddd, MMM DD YYYY', 'en-US')` | ~226,000 ops/sec |
| `formatInZone(date, 'America/New_York', ...)` | ~56,900 ops/sec |

---

## Format Tokens

| Token | Output | Description |
| :--- | :--- | :--- |
| `YYYY` / `YY` | `2026` / `26` | 4-digit / 2-digit year |
| `MMMM` / `MMM` | `December` / `Dec` | Localized full / short month (`Intl`) |
| `MM` / `M` | `12` / `12` | 2-digit / 1-digit month (`01`–`12`) |
| `DD` / `D` / `Do` | `03` / `3` / `3rd` | Day of month / ordinal day |
| `DDD` / `W` / `WW` / `Q` | `337` / `49` / `49` / `4` | Day of year, ISO week, Quarter |
| `dddd` / `ddd` / `dd` | `Thursday` / `Thu` / `Th` | Localized weekday (`Intl`) |
| `HH` / `H` / `hh` / `h` | `14` / `14` / `02` / `2` | 24-hour / 12-hour clock |
| `mm` / `m` / `ss` / `s` / `SSS` | `05` / `5` / `09` / `9` / `042` | Minutes, seconds, milliseconds |
| `A` / `a` | `PM` / `pm` | Meridiem |
| `Z` / `ZZ` / `z` / `zzz` | `+05:30` / `+0530` / `IST` / ... | UTC offset & zone name |
| `X` / `x` | `1796313600` / `1796313600000` | Unix seconds / milliseconds |
| `[literal]` | `UTC` | Escaped literal text |

---

## Complete API Reference (143 Utilities + `VERSION`)

- **`fast-date-kit/parse` (17):** `now`, `utcNow`, `parseDate`, `fromUnix`, `fromUnixMs`, `toUnix`, `toUnixMs`, `fromISO`, `toISO`, `parseFormat`, `parseISODuration`, `toISODuration`, `cloneDate`, `isValidDate`, `today`, `tomorrow`, `yesterday`
- **`fast-date-kit/format` (19):** `format`, `formatUTC`, `formatInZone`, `formatIntl`, `formatDate`, `formatTime`, `formatDateTime`, `formatShort`, `formatLong`, `relativeTime`, `humanizeDuration`, `countdown`, `liveRelativeTime`, `liveClock`, `liveTimezoneList`, `formatRange`, `calendarTime`, `fromNow`, `toNow`
- **`fast-date-kit/timezone` (22):** `toUTC`, `fromUTC`, `convertZone`, `parseInZone`, `getOffsetMinutes`, `getOffsetString`, `getLocalTimezone`, `isDST`, `getDSTTransitions`, `addInZone`, `subInZone`, `startOfInZone`, `endOfInZone`, `isSameInZone`, `startOfDayUTC`, `endOfDayUTC`, `getTimezones`, `getCountryTimezones`, `getTimezoneCountry`, `getTimezoneInfo`, `listTimezones`, `listCountries`
- **`fast-date-kit/manipulate` (32):** `addYears`, `addMonths`, `addWeeks`, `addDays`, `addHours`, `addMinutes`, `addSeconds`, `addMs`, `addTime`, `subYears`, `subMonths`, `subWeeks`, `subDays`, `subHours`, `subMinutes`, `subSeconds`, `subMs`, `subTime`, `startOf`, `endOf`, `startOfToday`, `endOfToday`, `startOfWeek`, `endOfWeek`, `startOfMonth`, `endOfMonth`, `startOfYear`, `endOfYear`, `setParts`, `clampDate`, `lowerBound`, `upperBound`
- **`fast-date-kit/compare` (30):** `isBefore`, `isAfter`, `isSame`, `isSameOrBefore`, `isSameOrAfter`, `isSameDay`, `isSameMonth`, `isSameYear`, `isBetween`, `compareDates`, `sortDates`, `closestDate`, `isPast`, `isFuture`, `isToday`, `isYesterday`, `isTomorrow`, `isThisWeek`, `isThisMonth`, `isThisYear`, `isWeekend`, `isWeekday`, `isLeapYear`, `daysInYear`, `daysInMonth`, `dayOfYear`, `weekOfYear`, `quarterOfYear`, `minDate`, `maxDate`
- **`fast-date-kit/range` (21):** `isBusinessDay`, `diffMs`, `diffIn`, `diffYears`, `diffMonths`, `diffWeeks`, `diffDays`, `diffHours`, `diffMinutes`, `diffSeconds`, `elapsedMs`, `age`, `diffBusinessDays`, `addBusinessDays`, `nextWeekday`, `eachDayOfInterval`, `eachMonthOfInterval`, `intervalsOverlap`, `mergeIntervals`, `clampInterval`, `getMonthGrid`
- **`fast-date-kit/chain` (2):** `chain`, `dk`

---

## Support

If `fast-date-kit` saves you time and bundle bytes, consider supporting development:

<a href="https://www.buymeacoffee.com/msuthar" target="_blank" rel="noopener noreferrer"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="44"></a>

Created by **[heXCXms](https://github.com/heXCXms)** · [GitHub Repository](https://github.com/heXCXms/fast-date-kit) · Licensed under **MIT**.
