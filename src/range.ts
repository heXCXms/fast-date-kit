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
import { parseISODuration, toISODuration } from './parse.ts';
import { humanizeDuration } from './format.ts';
import type { HumanizeDurationOptions } from './format.ts';
import { addDays, addMonths, addTime, startOf, subTime } from './manipulate.ts';
import type { DurationInput } from './manipulate.ts';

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

/** Returns true if `date` matches any calendar day in `holidays`. */
export function isHoliday(date: DateInput, holidays: readonly DateInput[]): boolean {
  const targetKey = _toYmdKey(assertValidDate(date));
  for (let i = 0; i < holidays.length; i++) {
    if (_toYmdKey(assertValidDate(holidays[i], 'holiday')) === targetKey) {
      return true;
    }
  }
  return false;
}

function _stepBusinessDay(date: DateInput, step: 1 | -1, options?: BusinessDayOptions): Date {
  const { weekendSet, holidaySet } = _buildBizMatcher(options);
  let cur = addDays(assertValidDate(date), step);
  for (let guard = 0; guard < 3660; guard++) {
    if (!weekendSet.has(cur.getDay()) && !holidaySet.has(_toYmdKey(cur))) {
      return cur;
    }
    cur = addDays(cur, step);
  }
  throw new RangeError('Unable to find a business day within 10 years.');
}

/** Returns the next business day after `date`, skipping weekends and optional `holidays`. */
export function nextBusinessDay(date: DateInput, options?: BusinessDayOptions): Date {
  return _stepBusinessDay(date, 1, options);
}

/** Returns the previous business day before `date`, skipping weekends and optional `holidays`. */
export function prevBusinessDay(date: DateInput, options?: BusinessDayOptions): Date {
  return _stepBusinessDay(date, -1, options);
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

/** Returns an array of week-start Dates in `[start, end]` inclusive. */
export function eachWeekOfInterval(
  start: DateInput,
  end: DateInput,
  weekStartsOn: 0 | 1 = 0
): Date[] {
  const s = startOf(assertValidDate(start, 'start'), 'week', weekStartsOn);
  const e = startOf(assertValidDate(end, 'end'), 'week', weekStartsOn);
  if (s.getTime() > e.getTime()) {
    throw new RangeError('Invalid interval: start must not be after end');
  }
  const out: Date[] = [];
  let cursor = s;
  while (cursor.getTime() <= e.getTime()) {
    out.push(cursor);
    cursor = addDays(cursor, 7);
  }
  return out;
}

/** Returns an array of hour-start Dates in `[start, end]` inclusive. */
export function eachHourOfInterval(start: DateInput, end: DateInput): Date[] {
  const s = startOf(assertValidDate(start, 'start'), 'hour');
  const e = startOf(assertValidDate(end, 'end'), 'hour');
  if (s.getTime() > e.getTime()) {
    throw new RangeError('Invalid interval: start must not be after end');
  }
  const out: Date[] = [];
  let t = s.getTime();
  const endMs = e.getTime();
  while (t <= endMs) {
    out.push(new Date(t));
    t += MS_HOUR;
  }
  return out;
}

/** Returns all business-day Dates within `(year, month1To12)` respecting optional holidays & weekendDays. */
export function getWeekdaysInMonth(
  year: number,
  month1To12: number,
  options?: BusinessDayOptions
): Date[] {
  const y = Math.trunc(year);
  const m = Math.trunc(month1To12);
  if (m < 1 || m > 12) throw new RangeError(`Invalid month (1-12): ${month1To12}`);
  const total = daysInMonthNumber(y, m);
  const out: Date[] = [];
  for (let day = 1; day <= total; day++) {
    const candidate = buildLocalDate(y, m - 1, day);
    if (isBusinessDay(candidate, options)) out.push(candidate);
  }
  return out;
}

export interface FastDuration {
  readonly years: number;
  readonly months: number;
  readonly weeks: number;
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
  readonly ms: number;
  totalMs(): number;
  as(unit: TimeUnit): number;
  humanize(options?: HumanizeDurationOptions): string;
  toISO(): string;
  addTo(date: DateInput): Date;
  subtractFrom(date: DateInput): Date;
}

/** Creates an immutable duration helper from ms + unit, an object `{ hours, minutes, ... }`, or an ISO-8601 duration string (`'P2DT3H'`). */
export function duration(
  input: number | DurationInput | string,
  unit: TimeUnit = 'ms'
): FastDuration {
  let parts: DurationInput = {};
  if (typeof input === 'string') {
    const parsed = parseISODuration(input);
    const sign = parsed.negative ? -1 : 1;
    parts = {
      years: sign * parsed.years,
      months: sign * parsed.months,
      weeks: sign * parsed.weeks,
      days: sign * parsed.days,
      hours: sign * parsed.hours,
      minutes: sign * parsed.minutes,
      seconds: sign * parsed.seconds,
      ms: sign * parsed.ms,
    };
  } else if (typeof input === 'number') {
    const canonical = normalizeUnit(unit);
    switch (canonical) {
      case 'year': parts = { years: input }; break;
      case 'quarter': parts = { months: input * 3 }; break;
      case 'month': parts = { months: input }; break;
      case 'week':
      case 'isoWeek': parts = { weeks: input }; break;
      case 'day': parts = { days: input }; break;
      case 'hour': parts = { hours: input }; break;
      case 'minute': parts = { minutes: input }; break;
      case 'second': parts = { seconds: input }; break;
      case 'ms': parts = { ms: input }; break;
    }
  } else if (input && typeof input === 'object') {
    parts = { ...input };
  }

  const years = parts.years ?? 0;
  const months = parts.months ?? 0;
  const weeks = parts.weeks ?? 0;
  const days = parts.days ?? 0;
  const hours = parts.hours ?? 0;
  const minutes = parts.minutes ?? 0;
  const seconds = parts.seconds ?? 0;
  const ms = parts.ms ?? parts.milliseconds ?? 0;

  const totalMilliseconds =
    years * 365.2425 * MS_DAY +
    months * 30.436875 * MS_DAY +
    weeks * MS_WEEK +
    days * MS_DAY +
    hours * MS_HOUR +
    minutes * MS_MINUTE +
    seconds * MS_SECOND +
    ms;

  const asUnit = (target: TimeUnit): number => {
    switch (normalizeUnit(target)) {
      case 'ms': return totalMilliseconds;
      case 'second': return totalMilliseconds / MS_SECOND;
      case 'minute': return totalMilliseconds / MS_MINUTE;
      case 'hour': return totalMilliseconds / MS_HOUR;
      case 'day': return totalMilliseconds / MS_DAY;
      case 'week':
      case 'isoWeek': return totalMilliseconds / MS_WEEK;
      case 'month': return totalMilliseconds / (30.436875 * MS_DAY);
      case 'quarter': return totalMilliseconds / (3 * 30.436875 * MS_DAY);
      case 'year': return totalMilliseconds / (365.2425 * MS_DAY);
    }
  };

  return {
    years,
    months,
    weeks,
    days,
    hours,
    minutes,
    seconds,
    ms,
    totalMs: () => totalMilliseconds,
    as: asUnit,
    humanize: (opts) => humanizeDuration(totalMilliseconds, opts),
    toISO: () => toISODuration({ years, months, weeks, days, hours, minutes, seconds, ms }),
    addTo: (date) => addTime(date, parts),
    subtractFrom: (date) => subTime(date, parts),
  };
}
