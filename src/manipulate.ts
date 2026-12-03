import {
  MS_HOUR,
  MS_MINUTE,
  MS_SECOND,
  assertValidDate,
  buildLocalDate,
  daysInMonthNumber,
  hasOwnKey,
  normalizeUnit,
} from './internal/helpers.ts';
import type { DateInput, TimeUnit } from './internal/helpers.ts';

export interface DurationInput {
  years?: number;
  months?: number;
  weeks?: number;
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
  ms?: number;
  milliseconds?: number;
}

export interface DateParts {
  year?: number;
  month?: number;
  day?: number;
  hour?: number;
  minute?: number;
  second?: number;
  ms?: number;
  millisecond?: number;
}

function _addMonthsClamped(date: Date, totalMonths: number): Date {
  const targetMonthIndex = date.getMonth() + totalMonths;
  const year = date.getFullYear() + Math.floor(targetMonthIndex / 12);
  const month = ((targetMonthIndex % 12) + 12) % 12;
  const maxDay = daysInMonthNumber(year, month + 1);
  const day = Math.min(date.getDate(), maxDay);
  return buildLocalDate(
    year,
    month,
    day,
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getMilliseconds()
  );
}

/** Returns a new Date with `amount` calendar years added (clamps Feb 29 to Feb 28 when needed). */
export function addYears(date: DateInput, amount: number): Date {
  const d = assertValidDate(date);
  return _addMonthsClamped(d, Math.trunc(amount) * 12);
}

/** Returns a new Date with `amount` calendar months added (clamps overflow days to month end). */
export function addMonths(date: DateInput, amount: number): Date {
  const d = assertValidDate(date);
  return _addMonthsClamped(d, Math.trunc(amount));
}

/** Returns a new Date with `amount` calendar weeks added. */
export function addWeeks(date: DateInput, amount: number): Date {
  return addDays(date, Math.trunc(amount) * 7);
}

/** Returns a new Date with `amount` calendar days added (preserves local wall-clock time across DST). */
export function addDays(date: DateInput, amount: number): Date {
  const d = assertValidDate(date);
  d.setDate(d.getDate() + Math.trunc(amount));
  return d;
}

/** Returns a new Date with `amount` hours added. */
export function addHours(date: DateInput, amount: number): Date {
  const d = assertValidDate(date);
  return new Date(d.getTime() + amount * MS_HOUR);
}

/** Returns a new Date with `amount` minutes added. */
export function addMinutes(date: DateInput, amount: number): Date {
  const d = assertValidDate(date);
  return new Date(d.getTime() + amount * MS_MINUTE);
}

/** Returns a new Date with `amount` seconds added. */
export function addSeconds(date: DateInput, amount: number): Date {
  const d = assertValidDate(date);
  return new Date(d.getTime() + amount * MS_SECOND);
}

/** Returns a new Date with `amount` milliseconds added. */
export function addMs(date: DateInput, amount: number): Date {
  const d = assertValidDate(date);
  return new Date(d.getTime() + amount);
}

function _applyDuration(date: DateInput, duration: DurationInput, sign: 1 | -1): Date {
  let d = assertValidDate(date);
  if (!duration || typeof duration !== 'object') return d;
  if (hasOwnKey(duration, 'years') && typeof duration.years === 'number') d = addYears(d, sign * duration.years);
  if (hasOwnKey(duration, 'months') && typeof duration.months === 'number') d = addMonths(d, sign * duration.months);
  if (hasOwnKey(duration, 'weeks') && typeof duration.weeks === 'number') d = addWeeks(d, sign * duration.weeks);
  if (hasOwnKey(duration, 'days') && typeof duration.days === 'number') d = addDays(d, sign * duration.days);
  if (hasOwnKey(duration, 'hours') && typeof duration.hours === 'number') d = addHours(d, sign * duration.hours);
  if (hasOwnKey(duration, 'minutes') && typeof duration.minutes === 'number') d = addMinutes(d, sign * duration.minutes);
  if (hasOwnKey(duration, 'seconds') && typeof duration.seconds === 'number') d = addSeconds(d, sign * duration.seconds);
  const msVal =
    hasOwnKey(duration, 'ms') && typeof duration.ms === 'number'
      ? duration.ms
      : hasOwnKey(duration, 'milliseconds') && typeof duration.milliseconds === 'number'
        ? duration.milliseconds
        : 0;
  if (msVal !== 0) d = addMs(d, sign * msVal);
  return d;
}

/** Returns a new Date with the specified duration units subtracted. */
export function subTime(date: DateInput, duration: DurationInput): Date {
  return _applyDuration(date, duration, -1);
}

/** Returns a new Date set to the start of the specified unit (`year`, `quarter`, `month`, `week`, `isoWeek`, `day`, `hour`, `minute`, `second`). */
export function startOf(date: DateInput, unit: TimeUnit, weekStartsOn: 0 | 1 = 0): Date {
  const d = assertValidDate(date);
  const canonical = normalizeUnit(unit);
  switch (canonical) {
    case 'year':
      return buildLocalDate(d.getFullYear(), 0, 1, 0, 0, 0, 0);
    case 'quarter': {
      const qMonth = Math.floor(d.getMonth() / 3) * 3;
      return buildLocalDate(d.getFullYear(), qMonth, 1, 0, 0, 0, 0);
    }
    case 'month':
      return buildLocalDate(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
    case 'week':
    case 'isoWeek': {
      const startDay = canonical === 'isoWeek' ? 1 : weekStartsOn;
      const diff = (d.getDay() - startDay + 7) % 7;
      d.setDate(d.getDate() - diff);
      d.setHours(0, 0, 0, 0);
      return d;
    }
    case 'day':
      d.setHours(0, 0, 0, 0);
      return d;
    case 'hour':
      d.setMinutes(0, 0, 0);
      return d;
    case 'minute':
      d.setSeconds(0, 0);
      return d;
    case 'second':
      d.setMilliseconds(0);
      return d;
    case 'ms':
      return d;
  }
}

/** Returns a new Date set to the end of the specified unit (`year`, `quarter`, `month`, `week`, `isoWeek`, `day`, `hour`, `minute`, `second`). */
export function endOf(date: DateInput, unit: TimeUnit, weekStartsOn: 0 | 1 = 0): Date {
  const d = assertValidDate(date);
  const canonical = normalizeUnit(unit);
  switch (canonical) {
    case 'year':
      return buildLocalDate(d.getFullYear(), 11, 31, 23, 59, 59, 999);
    case 'quarter': {
      const qEndMonth = Math.floor(d.getMonth() / 3) * 3 + 2;
      const maxDay = daysInMonthNumber(d.getFullYear(), qEndMonth + 1);
      return buildLocalDate(d.getFullYear(), qEndMonth, maxDay, 23, 59, 59, 999);
    }
    case 'month': {
      const maxDay = daysInMonthNumber(d.getFullYear(), d.getMonth() + 1);
      return buildLocalDate(d.getFullYear(), d.getMonth(), maxDay, 23, 59, 59, 999);
    }
    case 'week':
    case 'isoWeek': {
      const startDay = canonical === 'isoWeek' ? 1 : weekStartsOn;
      const diff = (d.getDay() - startDay + 7) % 7;
      d.setDate(d.getDate() + (6 - diff));
      d.setHours(23, 59, 59, 999);
      return d;
    }
    case 'day':
      d.setHours(23, 59, 59, 999);
      return d;
    case 'hour':
      d.setMinutes(59, 59, 999);
      return d;
    case 'minute':
      d.setSeconds(59, 999);
      return d;
    case 'second':
      d.setMilliseconds(999);
      return d;
    case 'ms':
      return d;
  }
}

/** Returns a new Date with selected calendar/time fields updated (1-indexed `month`: 1–12). */
export function setParts(date: DateInput, parts: DateParts): Date {
  const d = assertValidDate(date);
  if (!parts || typeof parts !== 'object') return d;

  const year = hasOwnKey(parts, 'year') && typeof parts.year === 'number' ? Math.trunc(parts.year) : d.getFullYear();
  const month =
    hasOwnKey(parts, 'month') && typeof parts.month === 'number' ? Math.trunc(parts.month) - 1 : d.getMonth();
  const maxDay = daysInMonthNumber(year, (((month % 12) + 12) % 12) + 1);
  const day =
    hasOwnKey(parts, 'day') && typeof parts.day === 'number'
      ? Math.trunc(parts.day)
      : Math.min(d.getDate(), maxDay);
  const hour = hasOwnKey(parts, 'hour') && typeof parts.hour === 'number' ? Math.trunc(parts.hour) : d.getHours();
  const minute =
    hasOwnKey(parts, 'minute') && typeof parts.minute === 'number' ? Math.trunc(parts.minute) : d.getMinutes();
  const second =
    hasOwnKey(parts, 'second') && typeof parts.second === 'number' ? Math.trunc(parts.second) : d.getSeconds();
  const ms =
    hasOwnKey(parts, 'ms') && typeof parts.ms === 'number'
      ? Math.trunc(parts.ms)
      : hasOwnKey(parts, 'millisecond') && typeof parts.millisecond === 'number'
        ? Math.trunc(parts.millisecond)
        : d.getMilliseconds();

  return buildLocalDate(year, month, day, hour, minute, second, ms);
}

/** Clamps `date` between `min` and `max` inclusive, returning a fresh Date. */
export function clampDate(date: DateInput, min: DateInput, max: DateInput): Date {
  const d = assertValidDate(date, 'date');
  const lo = assertValidDate(min, 'min');
  const hi = assertValidDate(max, 'max');
  const minMs = Math.min(lo.getTime(), hi.getTime());
  const maxMs = Math.max(lo.getTime(), hi.getTime());
  const t = d.getTime();
  if (t < minMs) return new Date(minMs);
  if (t > maxMs) return new Date(maxMs);
  return d;
}

/** Subtracts `amount` calendar years (immutable). */
export function subYears(date: DateInput, amount: number): Date {
  return addYears(date, -Math.trunc(amount));
}

/** Subtracts `amount` calendar months (immutable). */
export function subMonths(date: DateInput, amount: number): Date {
  return addMonths(date, -Math.trunc(amount));
}

/** Subtracts `amount` calendar weeks (immutable). */
export function subWeeks(date: DateInput, amount: number): Date {
  return addWeeks(date, -Math.trunc(amount));
}

/** Subtracts `amount` calendar days (immutable). */
export function subDays(date: DateInput, amount: number): Date {
  return addDays(date, -Math.trunc(amount));
}

/** Subtracts `amount` hours (immutable). */
export function subHours(date: DateInput, amount: number): Date {
  return addHours(date, -amount);
}

/** Subtracts `amount` minutes (immutable). */
export function subMinutes(date: DateInput, amount: number): Date {
  return addMinutes(date, -amount);
}

/** Subtracts `amount` seconds (immutable). */
export function subSeconds(date: DateInput, amount: number): Date {
  return addSeconds(date, -amount);
}

/** Subtracts `amount` milliseconds (immutable). */
export function subMs(date: DateInput, amount: number): Date {
  return addMs(date, -amount);
}

/** Returns a new Date with the specified duration units added. */
export function addTime(date: DateInput, duration: DurationInput): Date {
  return _applyDuration(date, duration, 1);
}

/** Enforces an inclusive lower bound (`max(date, min)`), returning a fresh Date. */
export function lowerBound(date: DateInput, min: DateInput): Date {
  const d = assertValidDate(date, 'date');
  const lo = assertValidDate(min, 'min');
  return d.getTime() < lo.getTime() ? lo : d;
}

/** Enforces an inclusive upper bound (`min(date, max)`), returning a fresh Date. */
export function upperBound(date: DateInput, max: DateInput): Date {
  const d = assertValidDate(date, 'date');
  const hi = assertValidDate(max, 'max');
  return d.getTime() > hi.getTime() ? hi : d;
}

/** Shortcut returning today at `00:00:00.000` local time. */
export function startOfToday(): Date {
  return startOf(new Date(), 'day');
}

/** Shortcut returning today at `23:59:59.999` local time. */
export function endOfToday(): Date {
  return endOf(new Date(), 'day');
}

/** Shortcut returning start of week for `date` (defaults to now). */
export function startOfWeek(date: DateInput = new Date(), weekStartsOn: 0 | 1 = 0): Date {
  return startOf(date, 'week', weekStartsOn);
}

/** Shortcut returning end of week for `date` (defaults to now). */
export function endOfWeek(date: DateInput = new Date(), weekStartsOn: 0 | 1 = 0): Date {
  return endOf(date, 'week', weekStartsOn);
}

/** Shortcut returning start of month for `date` (defaults to now). */
export function startOfMonth(date: DateInput = new Date()): Date {
  return startOf(date, 'month');
}

/** Shortcut returning end of month for `date` (defaults to now). */
export function endOfMonth(date: DateInput = new Date()): Date {
  return endOf(date, 'month');
}

/** Shortcut returning start of year for `date` (defaults to now). */
export function startOfYear(date: DateInput = new Date()): Date {
  return startOf(date, 'year');
}

/** Shortcut returning end of year for `date` (defaults to now). */
export function endOfYear(date: DateInput = new Date()): Date {
  return endOf(date, 'year');
}
