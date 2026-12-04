import {
  MS_DAY,
  assertValidDate,
  daysInMonthNumber,
  isValidRawDate,
  normalizeUnit,
  toDate,
} from './internal/helpers.ts';
import type { DateInput, TimeUnit } from './internal/helpers.ts';
import { startOf } from './manipulate.ts';

export type BetweenInclusivity = '[]' | '[)' | '(]' | '()';

function _compareTime(a: DateInput, b: DateInput, unit?: TimeUnit): [number, number] {
  const da = toDate(a);
  const db = toDate(b);
  if (!isValidRawDate(da) || !isValidRawDate(db)) return [NaN, NaN];
  if (!unit) return [da.getTime(), db.getTime()];
  const canonical = normalizeUnit(unit);
  return [startOf(da, canonical).getTime(), startOf(db, canonical).getTime()];
}

function _isLeapYearNum(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Returns true if `a` is strictly before `b` (optionally truncated to `unit`). */
export function isBefore(a: DateInput, b: DateInput, unit?: TimeUnit): boolean {
  const [ta, tb] = _compareTime(a, b, unit);
  return ta < tb;
}

/** Returns true if `a` is strictly after `b` (optionally truncated to `unit`). */
export function isAfter(a: DateInput, b: DateInput, unit?: TimeUnit): boolean {
  const [ta, tb] = _compareTime(a, b, unit);
  return ta > tb;
}

/** Returns true if `a` and `b` represent the same instant or same calendar `unit`. */
export function isSame(a: DateInput, b: DateInput, unit?: TimeUnit): boolean {
  const [ta, tb] = _compareTime(a, b, unit);
  return !Number.isNaN(ta) && ta === tb;
}

/** Returns true if `a` and `b` fall on the same local calendar day. */
export function isSameDay(a: DateInput, b: DateInput): boolean {
  const da = toDate(a);
  const db = toDate(b);
  return (
    isValidRawDate(da) &&
    isValidRawDate(db) &&
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

/** Returns true if `a` and `b` fall in the same local calendar month and year. */
export function isSameMonth(a: DateInput, b: DateInput): boolean {
  const da = toDate(a);
  const db = toDate(b);
  return (
    isValidRawDate(da) &&
    isValidRawDate(db) &&
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth()
  );
}

/** Returns true if `a` and `b` fall in the same local calendar year. */
export function isSameYear(a: DateInput, b: DateInput): boolean {
  const da = toDate(a);
  const db = toDate(b);
  return isValidRawDate(da) && isValidRawDate(db) && da.getFullYear() === db.getFullYear();
}

/** Returns true if `date` lies between `start` and `end` with configurable boundary inclusivity. */
export function isBetween(
  date: DateInput,
  start: DateInput,
  end: DateInput,
  inclusivity: BetweenInclusivity = '[]'
): boolean {
  const d = toDate(date);
  const s = toDate(start);
  const e = toDate(end);
  if (!isValidRawDate(d) || !isValidRawDate(s) || !isValidRawDate(e)) return false;

  const t = d.getTime();
  const lo = Math.min(s.getTime(), e.getTime());
  const hi = Math.max(s.getTime(), e.getTime());
  const leftInc = inclusivity[0] !== '(';
  const rightInc = inclusivity[1] !== ')';

  const leftOk = leftInc ? t >= lo : t > lo;
  const rightOk = rightInc ? t <= hi : t < hi;
  return leftOk && rightOk;
}

/** Returns true if `date` is on today's local calendar day. */
export function isToday(date: DateInput): boolean {
  return isSameDay(date, new Date());
}

/** Returns true if `date` is on yesterday's local calendar day. */
export function isYesterday(date: DateInput): boolean {
  const y = new Date();
  y.setDate(y.getDate() - 1);
  return isSameDay(date, y);
}

/** Returns true if `date` is on tomorrow's local calendar day. */
export function isTomorrow(date: DateInput): boolean {
  const t = new Date();
  t.setDate(t.getDate() + 1);
  return isSameDay(date, t);
}

/** Returns true if `date` falls on Saturday or Sunday (local calendar). */
export function isWeekend(date: DateInput): boolean {
  const d = toDate(date);
  if (!isValidRawDate(d)) return false;
  const day = d.getDay();
  return day === 0 || day === 6;
}

/** Returns true if `date` falls on Monday through Friday (local calendar). */
export function isWeekday(date: DateInput): boolean {
  const d = toDate(date);
  if (!isValidRawDate(d)) return false;
  const day = d.getDay();
  return day >= 1 && day <= 5;
}

/** Returns true if the given year number or date's year is a leap year. */
export function isLeapYear(input: DateInput | number): boolean {
  if (typeof input === 'number' && Number.isInteger(input) && Math.abs(input) <= 99999) {
    return _isLeapYearNum(input);
  }
  const d = assertValidDate(input);
  return _isLeapYearNum(d.getFullYear());
}

/** Returns the number of days in the month for a DateInput or `(year, month1To12)`. */
export function daysInMonth(input: DateInput | number, month?: number): number {
  if (typeof input === 'number' && typeof month === 'number') {
    return daysInMonthNumber(Math.trunc(input), Math.trunc(month));
  }
  const d = assertValidDate(input);
  return daysInMonthNumber(d.getFullYear(), d.getMonth() + 1);
}

/** Returns the 1-based day of the year (1–366) in local calendar. */
export function dayOfYear(date: DateInput): number {
  const d = assertValidDate(date);
  const start = Date.UTC(d.getFullYear(), 0, 0);
  const curr = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((curr - start) / MS_DAY);
}

/** Returns the ISO-8601 week number (1–53) for `date`. */
export function weekOfYear(date: DateInput): number {
  const d = assertValidDate(date);
  const utc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  if (d.getFullYear() >= 0 && d.getFullYear() < 100) utc.setUTCFullYear(d.getFullYear());
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  if (utc.getUTCFullYear() >= 0 && utc.getUTCFullYear() < 100) yearStart.setUTCFullYear(utc.getUTCFullYear());
  return Math.ceil(((utc.getTime() - yearStart.getTime()) / MS_DAY + 1) / 7);
}

/** Returns the calendar quarter (1–4) for `date`. */
export function quarterOfYear(date: DateInput): number {
  const d = assertValidDate(date);
  return Math.floor(d.getMonth() / 3) + 1;
}

/** Returns a fresh Date equal to the earliest date among the arguments. */
export function minDate(...dates: DateInput[]): Date {
  if (dates.length === 0) throw new RangeError('minDate requires at least one date');
  let best = assertValidDate(dates[0]);
  for (let i = 1; i < dates.length; i++) {
    const candidate = assertValidDate(dates[i]);
    if (candidate.getTime() < best.getTime()) best = candidate;
  }
  return best;
}

/** Returns a fresh Date equal to the latest date among the arguments. */
export function maxDate(...dates: DateInput[]): Date {
  if (dates.length === 0) throw new RangeError('maxDate requires at least one date');
  let best = assertValidDate(dates[0]);
  for (let i = 1; i < dates.length; i++) {
    const candidate = assertValidDate(dates[i]);
    if (candidate.getTime() > best.getTime()) best = candidate;
  }
  return best;
}

/** Returns true if `a` is before or equal to `b` (optionally truncated to `unit`). */
export function isSameOrBefore(a: DateInput, b: DateInput, unit?: TimeUnit): boolean {
  const [ta, tb] = _compareTime(a, b, unit);
  return !Number.isNaN(ta) && ta <= tb;
}

/** Returns true if `a` is after or equal to `b` (optionally truncated to `unit`). */
export function isSameOrAfter(a: DateInput, b: DateInput, unit?: TimeUnit): boolean {
  const [ta, tb] = _compareTime(a, b, unit);
  return !Number.isNaN(ta) && ta >= tb;
}

/** Comparator returning `-1`, `0`, or `1` for sorting dates chronologically. */
export function compareDates(a: DateInput, b: DateInput): -1 | 0 | 1 {
  const ta = assertValidDate(a, 'a').getTime();
  const tb = assertValidDate(b, 'b').getTime();
  return ta < tb ? -1 : ta > tb ? 1 : 0;
}

/** Immutably sorts an array of DateInputs in `'asc'` (default) or `'desc'` chronological order. */
export function sortDates(dates: readonly DateInput[], order: 'asc' | 'desc' = 'asc'): Date[] {
  const parsed = dates.map((d) => assertValidDate(d));
  const dir = order === 'desc' ? -1 : 1;
  return parsed.sort((a, b) => (a.getTime() - b.getTime()) * dir);
}

/** Finds and returns a fresh clone of the date in `dates` closest to `target` (or `null` if empty). */
export function closestDate(target: DateInput, dates: readonly DateInput[]): Date | null {
  if (!Array.isArray(dates) || dates.length === 0) return null;
  const targetMs = assertValidDate(target, 'target').getTime();
  let best = assertValidDate(dates[0]);
  let bestDist = Math.abs(best.getTime() - targetMs);
  for (let i = 1; i < dates.length; i++) {
    const cur = assertValidDate(dates[i]);
    const dist = Math.abs(cur.getTime() - targetMs);
    if (dist < bestDist) {
      best = cur;
      bestDist = dist;
    }
  }
  return best;
}

/** Returns true if `date` is strictly in the past relative to `nowDate`. */
export function isPast(date: DateInput, nowDate: DateInput = new Date()): boolean {
  return isBefore(date, nowDate);
}

/** Returns true if `date` is strictly in the future relative to `nowDate`. */
export function isFuture(date: DateInput, nowDate: DateInput = new Date()): boolean {
  return isAfter(date, nowDate);
}

/** Returns true if `date` falls within the current local week. */
export function isThisWeek(date: DateInput): boolean {
  return isSame(date, new Date(), 'week');
}

/** Returns true if `date` falls within the current local month. */
export function isThisMonth(date: DateInput): boolean {
  return isSameMonth(date, new Date());
}

/** Returns true if `date` falls within the current local year. */
export function isThisYear(date: DateInput): boolean {
  return isSameYear(date, new Date());
}

/** Returns `366` for leap years and `365` for common years. */
export function daysInYear(input: DateInput | number): number {
  return isLeapYear(input) ? 366 : 365;
}

/** Returns true if `date` falls on the 1st day of its calendar month. */
export function isFirstDayOfMonth(date: DateInput): boolean {
  const d = toDate(date);
  return isValidRawDate(d) && d.getDate() === 1;
}

/** Returns true if `date` falls on the last day of its calendar month. */
export function isLastDayOfMonth(date: DateInput): boolean {
  const d = toDate(date);
  return isValidRawDate(d) && d.getDate() === daysInMonthNumber(d.getFullYear(), d.getMonth() + 1);
}

/** Returns true if `a` and `b` fall within the same local calendar week. */
export function isSameWeek(a: DateInput, b: DateInput, weekStartsOn: 0 | 1 = 0): boolean {
  const da = toDate(a);
  const db = toDate(b);
  if (!isValidRawDate(da) || !isValidRawDate(db)) return false;
  return startOf(da, 'week', weekStartsOn).getTime() === startOf(db, 'week', weekStartsOn).getTime();
}

/** Returns true if `a` and `b` fall within the same calendar quarter and year. */
export function isSameQuarter(a: DateInput, b: DateInput): boolean {
  const da = toDate(a);
  const db = toDate(b);
  return (
    isValidRawDate(da) &&
    isValidRawDate(db) &&
    da.getFullYear() === db.getFullYear() &&
    Math.floor(da.getMonth() / 3) === Math.floor(db.getMonth() / 3)
  );
}
