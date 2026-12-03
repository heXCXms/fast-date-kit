import {
  MS_DAY,
  MS_HOUR,
  MS_MINUTE,
  MS_SECOND,
  MS_WEEK,
  assertValidDate,
  buildLocalDate,
  daysInMonthNumber,
  normalizeUnit,
} from './internal/helpers.ts';
import type { DateInput, TimeUnit } from './internal/helpers.ts';
import { addDays, addMonths } from './manipulate.ts';

export interface AgeResult {
  years: number;
  months: number;
  days: number;
}

export interface DateInterval {
  start: DateInput;
  end: DateInput;
}

export interface NormalizedDateInterval {
  start: Date;
  end: Date;
}

function _calendarMonthDiff(a: Date, b: Date): number {
  const months = (a.getFullYear() - b.getFullYear()) * 12 + (a.getMonth() - b.getMonth());
  const anchor = addMonths(b, months);
  if (a.getTime() - anchor.getTime() < 0) {
    const prev = addMonths(b, months - 1);
    return months - (anchor.getTime() - a.getTime()) / (anchor.getTime() - prev.getTime());
  }
  const next = addMonths(b, months + 1);
  return months + (a.getTime() - anchor.getTime()) / (next.getTime() - anchor.getTime());
}

function _countWeekdaysFromMondayEpoch(utcDayIndex: number): number {
  // 1970-01-01 was Thursday (day index 0 -> weekday 4). Shift so Monday = 0:
  const shifted = utcDayIndex + 3;
  const weeks = Math.floor(shifted / 7);
  const rem = ((shifted % 7) + 7) % 7;
  return weeks * 5 + Math.min(rem, 5);
}

/** Returns the signed difference in milliseconds (`a - b`). */
export function diffMs(a: DateInput, b: DateInput): number {
  return assertValidDate(a).getTime() - assertValidDate(b).getTime();
}

/** Returns the difference between `a` and `b` (`a - b`) in the requested unit (truncated unless `precise = true`). */
export function diffIn(a: DateInput, b: DateInput, unit: TimeUnit, precise = false): number {
  const da = assertValidDate(a);
  const db = assertValidDate(b);
  const delta = da.getTime() - db.getTime();
  const canonical = normalizeUnit(unit);

  let raw: number;
  switch (canonical) {
    case 'ms':
      raw = delta;
      break;
    case 'second':
      raw = delta / MS_SECOND;
      break;
    case 'minute':
      raw = delta / MS_MINUTE;
      break;
    case 'hour':
      raw = delta / MS_HOUR;
      break;
    case 'day':
      raw = delta / MS_DAY;
      break;
    case 'week':
    case 'isoWeek':
      raw = delta / MS_WEEK;
      break;
    case 'month':
      raw = _calendarMonthDiff(da, db);
      break;
    case 'quarter':
      raw = _calendarMonthDiff(da, db) / 3;
      break;
    case 'year':
      raw = _calendarMonthDiff(da, db) / 12;
      break;
  }
  if (precise) return raw;
  const truncated = Math.trunc(raw);
  return truncated === 0 ? 0 : truncated;
}

/** Computes exact calendar age `{ years, months, days }` from `birthDate` to `refDate`. */
export function age(birthDate: DateInput, refDate: DateInput = new Date()): AgeResult {
  const birth = assertValidDate(birthDate, 'birthDate');
  const ref = assertValidDate(refDate, 'refDate');
  if (birth.getTime() >= ref.getTime()) {
    return { years: 0, months: 0, days: 0 };
  }

  let years = ref.getFullYear() - birth.getFullYear();
  let months = ref.getMonth() - birth.getMonth();
  let days = ref.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthYear = ref.getMonth() === 0 ? ref.getFullYear() - 1 : ref.getFullYear();
    const prevMonth1To12 = ref.getMonth() === 0 ? 12 : ref.getMonth();
    days += daysInMonthNumber(prevMonthYear, prevMonth1To12);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

/** Counts Mon–Fri business days in `[start, end)` in O(1) time (negative if `start > end`). */
export function diffBusinessDays(start: DateInput, end: DateInput): number {
  const s = assertValidDate(start, 'start');
  const e = assertValidDate(end, 'end');
  const sIdx = Math.floor(Date.UTC(s.getFullYear(), s.getMonth(), s.getDate()) / MS_DAY);
  const eIdx = Math.floor(Date.UTC(e.getFullYear(), e.getMonth(), e.getDate()) / MS_DAY);
  return _countWeekdaysFromMondayEpoch(eIdx) - _countWeekdaysFromMondayEpoch(sIdx);
}

/** Adds (or subtracts) `days` Mon–Fri business days without mutating `date` (O(1) time). */
export function addBusinessDays(date: DateInput, days: number): Date {
  const d = assertValidDate(date);
  let remaining = Math.trunc(days);
  if (remaining === 0) return d;

  const dir = remaining > 0 ? 1 : -1;
  const dow = d.getDay();

  // If starting on a weekend, step onto the first business day in `dir`.
  if (dow === 0 || dow === 6) {
    const shift = dir > 0 ? (dow === 6 ? 2 : 1) : (dow === 6 ? -1 : -2);
    d.setDate(d.getDate() + shift);
    remaining -= dir;
  }

  if (remaining !== 0) {
    const fullWeeks = Math.trunc(remaining / 5);
    if (fullWeeks !== 0) {
      d.setDate(d.getDate() + fullWeeks * 7);
      remaining -= fullWeeks * 5;
    }
    while (remaining !== 0) {
      d.setDate(d.getDate() + dir);
      const day = d.getDay();
      if (day !== 0 && day !== 6) {
        remaining -= dir;
      }
    }
  }
  return d;
}

/** Returns the next occurrence strictly after `date` matching `weekday` (`0 = Sun .. 6 = Sat`). */
export function nextWeekday(date: DateInput, weekday: number): Date {
  const d = assertValidDate(date);
  const target = ((Math.trunc(weekday) % 7) + 7) % 7;
  const delta = ((target - d.getDay() + 7) % 7) || 7;
  d.setDate(d.getDate() + delta);
  return d;
}

/** Returns an array of Dates (local midnight) for each calendar day in `[start, end]` inclusive. */
export function eachDayOfInterval(start: DateInput, end: DateInput): Date[] {
  const s = assertValidDate(start, 'start');
  const e = assertValidDate(end, 'end');
  const startDay = buildLocalDate(s.getFullYear(), s.getMonth(), s.getDate());
  const endDay = buildLocalDate(e.getFullYear(), e.getMonth(), e.getDate());
  if (startDay.getTime() > endDay.getTime()) {
    throw new RangeError('Invalid interval: start must not be after end');
  }
  const out: Date[] = [];
  let cursor = startDay;
  while (cursor.getTime() <= endDay.getTime()) {
    out.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return out;
}

/** Returns an array of Dates (1st of each month at 00:00:00) in `[start, end]` inclusive. */
export function eachMonthOfInterval(start: DateInput, end: DateInput): Date[] {
  const s = assertValidDate(start, 'start');
  const e = assertValidDate(end, 'end');
  const startMonth = buildLocalDate(s.getFullYear(), s.getMonth(), 1);
  const endMonth = buildLocalDate(e.getFullYear(), e.getMonth(), 1);
  if (startMonth.getTime() > endMonth.getTime()) {
    throw new RangeError('Invalid interval: start must not be after end');
  }
  const out: Date[] = [];
  let cursor = startMonth;
  while (cursor.getTime() <= endMonth.getTime()) {
    out.push(cursor);
    cursor = buildLocalDate(cursor.getFullYear(), cursor.getMonth() + 1, 1);
  }
  return out;
}

/** Returns true if two date intervals overlap (`inclusive = true` treats touching endpoints as overlapping). */
export function intervalsOverlap(a: DateInterval, b: DateInterval, inclusive = false): boolean {
  const aStart = assertValidDate(a.start, 'a.start').getTime();
  const aEnd = assertValidDate(a.end, 'a.end').getTime();
  const bStart = assertValidDate(b.start, 'b.start').getTime();
  const bEnd = assertValidDate(b.end, 'b.end').getTime();
  const aLo = Math.min(aStart, aEnd);
  const aHi = Math.max(aStart, aEnd);
  const bLo = Math.min(bStart, bEnd);
  const bHi = Math.max(bStart, bEnd);
  return inclusive ? aLo <= bHi && bLo <= aHi : aLo < bHi && bLo < aHi;
}

/** Sorts and merges overlapping or touching intervals into fresh `{ start: Date, end: Date }` objects. */
export function mergeIntervals(intervals: readonly DateInterval[]): NormalizedDateInterval[] {
  if (!Array.isArray(intervals) || intervals.length === 0) return [];
  const normalized: Array<[number, number]> = [];
  for (let i = 0; i < intervals.length; i++) {
    const item = intervals[i];
    const s = assertValidDate(item.start, 'interval.start').getTime();
    const e = assertValidDate(item.end, 'interval.end').getTime();
    normalized.push(s <= e ? [s, e] : [e, s]);
  }
  normalized.sort((x, y) => x[0] - y[0] || x[1] - y[1]);

  const merged: NormalizedDateInterval[] = [
    { start: new Date(normalized[0][0]), end: new Date(normalized[0][1]) },
  ];
  for (let i = 1; i < normalized.length; i++) {
    const [curStart, curEnd] = normalized[i];
    const prev = merged[merged.length - 1];
    if (curStart <= prev.end.getTime()) {
      if (curEnd > prev.end.getTime()) {
        prev.end = new Date(curEnd);
      }
    } else {
      merged.push({ start: new Date(curStart), end: new Date(curEnd) });
    }
  }
  return merged;
}

/** Shortcut diff in whole (or precise) years (`a - b`). */
export function diffYears(a: DateInput, b: DateInput, precise = false): number {
  return diffIn(a, b, 'year', precise);
}

/** Shortcut diff in whole (or precise) months (`a - b`). */
export function diffMonths(a: DateInput, b: DateInput, precise = false): number {
  return diffIn(a, b, 'month', precise);
}

/** Shortcut diff in whole (or precise) weeks (`a - b`). */
export function diffWeeks(a: DateInput, b: DateInput, precise = false): number {
  return diffIn(a, b, 'week', precise);
}

/** Shortcut diff in whole (or precise) days (`a - b`). */
export function diffDays(a: DateInput, b: DateInput, precise = false): number {
  return diffIn(a, b, 'day', precise);
}

/** Shortcut diff in whole (or precise) hours (`a - b`). */
export function diffHours(a: DateInput, b: DateInput, precise = false): number {
  return diffIn(a, b, 'hour', precise);
}

/** Shortcut diff in whole (or precise) minutes (`a - b`). */
export function diffMinutes(a: DateInput, b: DateInput, precise = false): number {
  return diffIn(a, b, 'minute', precise);
}

/** Shortcut diff in whole (or precise) seconds (`a - b`). */
export function diffSeconds(a: DateInput, b: DateInput, precise = false): number {
  return diffIn(a, b, 'second', precise);
}

/** Returns non-negative elapsed milliseconds from `start` to `end` (defaults to now). */
export function elapsedMs(start: DateInput, end: DateInput = new Date()): number {
  return Math.max(0, diffMs(end, start));
}
