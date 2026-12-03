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
  pad2,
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

export interface BusinessDayOptions {
  holidays?: readonly DateInput[];
  weekendDays?: readonly number[];
}

export interface CalendarCell {
  date: Date;
  year: number;
  month: number;
  day: number;
  isCurrentMonth: boolean;
  isWeekend: boolean;
  isToday: boolean;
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
  const shifted = utcDayIndex + 3;
  const weeks = Math.floor(shifted / 7);
  const rem = ((shifted % 7) + 7) % 7;
  return weeks * 5 + Math.min(rem, 5);
}

function _toYmdKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function _buildBizMatcher(options?: BusinessDayOptions): {
  weekendSet: Set<number>;
  holidaySet: Set<string>;
} {
  const weekendSet = new Set<number>(
    options?.weekendDays && options.weekendDays.length > 0 ? options.weekendDays : [0, 6]
  );
  const holidaySet = new Set<string>();
  if (options?.holidays) {
    for (let i = 0; i < options.holidays.length; i++) {
      holidaySet.add(_toYmdKey(assertValidDate(options.holidays[i], 'holiday')));
    }
  }
  return { weekendSet, holidaySet };
}

/** Returns true if `date` is a business day (not a weekend or optional holiday). */
export function isBusinessDay(date: DateInput, options?: BusinessDayOptions): boolean {
  const d = assertValidDate(date);
  if (!options || (!options.holidays?.length && !options.weekendDays?.length)) {
    const dow = d.getDay();
    return dow !== 0 && dow !== 6;
  }
  const { weekendSet, holidaySet } = _buildBizMatcher(options);
  return !weekendSet.has(d.getDay()) && !holidaySet.has(_toYmdKey(d));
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

/** Counts business days in `[start, end)` (O(1) for Mon-Fri; supports optional `holidays` and `weekendDays`). */
export function diffBusinessDays(
  start: DateInput,
  end: DateInput,
  options?: BusinessDayOptions
): number {
  const s = assertValidDate(start, 'start');
  const e = assertValidDate(end, 'end');
  if (!options || (!options.holidays?.length && !options.weekendDays?.length)) {
    const sIdx = Math.floor(Date.UTC(s.getFullYear(), s.getMonth(), s.getDate()) / MS_DAY);
    const eIdx = Math.floor(Date.UTC(e.getFullYear(), e.getMonth(), e.getDate()) / MS_DAY);
    return _countWeekdaysFromMondayEpoch(eIdx) - _countWeekdaysFromMondayEpoch(sIdx);
  }

  const { weekendSet, holidaySet } = _buildBizMatcher(options);
  const sMid = buildLocalDate(s.getFullYear(), s.getMonth(), s.getDate());
  const eMid = buildLocalDate(e.getFullYear(), e.getMonth(), e.getDate());
  if (sMid.getTime() === eMid.getTime()) return 0;

  const dir = eMid.getTime() > sMid.getTime() ? 1 : -1;
  const from = dir > 0 ? sMid : eMid;
  const to = dir > 0 ? eMid : sMid;
  let count = 0;
  const cursor = new Date(from.getTime());
  while (cursor.getTime() < to.getTime()) {
    if (!weekendSet.has(cursor.getDay()) && !holidaySet.has(_toYmdKey(cursor))) {
      count++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return dir * count;
}

/** Adds (or subtracts) business days immutably (O(1) for Mon-Fri; supports optional `holidays` and `weekendDays`). */
export function addBusinessDays(
  date: DateInput,
  days: number,
  options?: BusinessDayOptions
): Date {
  const d = assertValidDate(date);
  let remaining = Math.trunc(days);
  if (remaining === 0) return d;

  const dir = remaining > 0 ? 1 : -1;
  if (!options || (!options.holidays?.length && !options.weekendDays?.length)) {
    const dow = d.getDay();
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

  const { weekendSet, holidaySet } = _buildBizMatcher(options);
  if (weekendSet.size >= 7) throw new RangeError('weekendDays cannot exclude all 7 days');
  while (remaining !== 0) {
    d.setDate(d.getDate() + dir);
    if (!weekendSet.has(d.getDay()) && !holidaySet.has(_toYmdKey(d))) {
      remaining -= dir;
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

/** Clamps `interval` within `bounds` (`{ start, end }`), returning fresh Dates. */
export function clampInterval(interval: DateInterval, bounds: DateInterval): NormalizedDateInterval {
  const iLo = Math.min(assertValidDate(interval.start).getTime(), assertValidDate(interval.end).getTime());
  const iHi = Math.max(assertValidDate(interval.start).getTime(), assertValidDate(interval.end).getTime());
  const bLo = Math.min(assertValidDate(bounds.start).getTime(), assertValidDate(bounds.end).getTime());
  const bHi = Math.max(assertValidDate(bounds.start).getTime(), assertValidDate(bounds.end).getTime());
  const clampedStart = Math.max(bLo, Math.min(bHi, iLo));
  const clampedEnd = Math.max(clampedStart, Math.min(bHi, iHi));
  return { start: new Date(clampedStart), end: new Date(clampedEnd) };
}

/** Builds a 42-cell (6x7) UI calendar grid for `(year, month1To12)` starting on Sun (`0`) or Mon (`1`). */
export function getMonthGrid(
  year: number,
  month1To12: number,
  weekStartsOn: 0 | 1 = 0
): CalendarCell[] {
  const y = Math.trunc(year);
  const m = Math.trunc(month1To12);
  if (m < 1 || m > 12) throw new RangeError(`Invalid month (1-12): ${month1To12}`);
  const first = buildLocalDate(y, m - 1, 1);
  const offset = (first.getDay() - weekStartsOn + 7) % 7;
  const cursor = buildLocalDate(y, m - 1, 1 - offset);
  const nowDate = new Date();
  const todayKey = _toYmdKey(nowDate);
  const cells: CalendarCell[] = [];

  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(cursor.getTime());
    const dow = cellDate.getDay();
    cells.push({
      date: cellDate,
      year: cellDate.getFullYear(),
      month: cellDate.getMonth() + 1,
      day: cellDate.getDate(),
      isCurrentMonth: cellDate.getFullYear() === y && cellDate.getMonth() + 1 === m,
      isWeekend: dow === 0 || dow === 6,
      isToday: _toYmdKey(cellDate) === todayKey,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return cells;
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
