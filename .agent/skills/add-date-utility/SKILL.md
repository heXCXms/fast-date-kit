---
name: add-date-utility
description: >-
  Use when adding a new date, time, UTC, timezone, manipulation, comparison,
  or formatting utility to fast-date-kit across src/, types/, test/, and docs/.
---

# Add a Date Utility to `fast-date-kit`

1. **Choose the right module in `src/`:**
   - `src/parse.ts` — creation, parsing, epoch/ISO conversion, validation
   - `src/format.ts` — custom tokens, `Intl` formatting, relative time, duration, countdown, live tickers
   - `src/timezone.ts` — UTC conversions, IANA zone math, offsets, DST, UTC boundaries
   - `src/manipulate.ts` — immutable additions, subtractions, `startOf`/`endOf`, clamping
   - `src/compare.ts` — comparisons, calendar predicates, week/day/quarter queries, min/max
   - `src/range.ts` — diffs, age, business days, interval iteration, overlaps, merging

2. **Implement cleanly in erasable TypeScript:**
   - Reuse shared helpers in `src/internal/helpers.ts` (`parseInput`, `getDtf`, `getRtf`, `getZoneParts`, `isSafeKey`).
   - Never mutate input `Date` objects or use `eval()`/`new Function()`.
   - Re-export the new symbol from `src/index.ts`.

3. **Add strict TypeScript signatures:**
   - Export the typed function signature in `types/index.d.ts` and include it on the `FastDateKit` default-export interface.

4. **Update tests, playground, and docs:**
   - Add unit tests in `test/fast-date-kit.test.mjs` (covering UTC/DST, leap years, immutability, invalid inputs).
   - Register the function preset in `docs/index.html` (and sync `examples/index.html`) and document it in `README.md`.

5. **Verify:**
   - Run `npm.cmd test` and `npm.cmd run size`.
