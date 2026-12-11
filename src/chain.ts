import {
  getZoneParts,
  isUtcZoneName,
  isValidRawDate,
  normalizeUnit,
  resolveWallClockToUTC,
  toDate,
} from './internal/helpers.ts';
import type { DateInput, DstDisambiguation, TimeUnit } from './internal/helpers.ts';
import { fromUnix, parseFormat, toISO, toTemporalInstant, toUnix, toUnixMs } from './parse.ts';
import {
  calendarTime,
  format,
  formatDate,
  formatDateTime,
  formatInZone,
  formatLong,
  formatShort,
  formatTime,
  formatUTC,
  fromNow,
  relativeTime,
  toNow,
} from './format.ts';
import {
  addInZone,
  convertZone,
  endOfInZone,
  fromUTC,
  getLocalTimezone,
  getOffsetMinutes,
  getOffsetString,
  isDST,
  isSameInZone,
  parseInZone,
  startOfInZone,
  subInZone,
  toUTC,
} from './timezone.ts';
import {
  addDays,
  addHours,
  addMinutes,
  addMonths,
  addMs,
  addSeconds,
  addTime,
  addWeeks,
  addYears,
  clampDate,
  endOf,
  lowerBound,
  setParts,
  startOf,
  subDays,
  subHours,
  subMinutes,
  subMonths,
  subMs,
  subSeconds,
  subTime,
  subWeeks,
  subYears,
  upperBound,
} from './manipulate.ts';
import type { DateParts, DurationInput } from './manipulate.ts';
import {
  dayOfYear,
  daysInMonth,
  isAfter,
  isBefore,
  isBetween,
  isFirstDayOfMonth,
  isLastDayOfMonth,
  isLeapYear,
  isSame,
  isSameDay,
  isSameMonth,
  isSameQuarter,
  isSameWeek,
  isSameYear,
  isToday,
  isTomorrow,
  isWeekday,
  isWeekend,
  isYesterday,
  quarterOfYear,
  weekOfYear,
} from './compare.ts';
import type { BetweenInclusivity } from './compare.ts';
import { addBusinessDays, age, diffBusinessDays, diffDays, diffIn, isHoliday, nextBusinessDay, prevBusinessDay } from './range.ts';
import type { AgeResult, BusinessDayOptions } from './range.ts';

export interface ChainInitOptions {
  format?: string;
  timeZone?: string;
  locale?: string;
  disambiguation?: DstDisambiguation;
}

export interface FastDateChain {
  readonly value: Date;
  toDate(): Date;
  valueOf(): number;
  toJSON(): string;
  toString(): string;
  clone(): FastDateChain;
  isValid(): boolean;
  toISO(): string;
  toUnix(): number;
  toUnixMs(): number;
  timeZone(): string;
  locale(): string | undefined;
  locale(newLocale: string): FastDateChain;
  tz(timeZone: string, keepLocalTime?: boolean): FastDateChain;
  utc(keepLocalTime?: boolean): FastDateChain;
  local(): FastDateChain;
  offsetMinutes(): number;
  offsetString(compact?: boolean): string;
  year(): number;
  month(): number;
  date(): number;
  day(): number;
  hour(): number;
  minute(): number;
  second(): number;
  millisecond(): number;
  get(unit: TimeUnit): number;
  format(pattern?: string, locale?: string): string;
  formatUTC(pattern?: string, locale?: string): string;
  formatInZone(
    timeZone: string,
    patternOrIntlOpts?: string | Intl.DateTimeFormatOptions,
    locale?: string
  ): string;
  formatDate(timeZone?: string): string;
  formatTime(timeZone?: string): string;
  formatDateTime(timeZone?: string): string;
  formatShort(locale?: string): string;
  formatLong(locale?: string): string;
  relativeTime(baseDate?: DateInput | FastDateChain, locale?: string): string;
  calendarTime(refDate?: DateInput | FastDateChain, locale?: string, timeZone?: string): string;
  fromNow(locale?: string): string;
  toNow(locale?: string): string;
  add(amount: number, unit: TimeUnit): FastDateChain;
  sub(amount: number, unit: TimeUnit): FastDateChain;
  subtract(amount: number, unit: TimeUnit): FastDateChain;
  addTime(duration: DurationInput): FastDateChain;
  subTime(duration: DurationInput): FastDateChain;
  addYears(amount: number): FastDateChain;
  addMonths(amount: number): FastDateChain;
  addWeeks(amount: number): FastDateChain;
  addDays(amount: number): FastDateChain;
  addHours(amount: number): FastDateChain;
  addMinutes(amount: number): FastDateChain;
  addSeconds(amount: number): FastDateChain;
  addMs(amount: number): FastDateChain;
  subYears(amount: number): FastDateChain;
  subMonths(amount: number): FastDateChain;
  subWeeks(amount: number): FastDateChain;
  subDays(amount: number): FastDateChain;
  subHours(amount: number): FastDateChain;
  subMinutes(amount: number): FastDateChain;
  subSeconds(amount: number): FastDateChain;
  subMs(amount: number): FastDateChain;
  addInZone(amount: number, unit: TimeUnit, timeZone: string): FastDateChain;
  subInZone(amount: number, unit: TimeUnit, timeZone: string): FastDateChain;
  addBusinessDays(days: number, options?: BusinessDayOptions): FastDateChain;
  startOf(unit: TimeUnit, weekStartsOn?: 0 | 1): FastDateChain;
  endOf(unit: TimeUnit, weekStartsOn?: 0 | 1): FastDateChain;
  startOfInZone(unit: TimeUnit, timeZone: string, weekStartsOn?: 0 | 1): FastDateChain;
  endOfInZone(unit: TimeUnit, timeZone: string, weekStartsOn?: 0 | 1): FastDateChain;
  set(partsOrUnit: DateParts | TimeUnit, value?: number): FastDateChain;
  clamp(min: DateInput | FastDateChain, max: DateInput | FastDateChain): FastDateChain;
  lowerBound(min: DateInput | FastDateChain): FastDateChain;
  upperBound(max: DateInput | FastDateChain): FastDateChain;
  toUTC(fromTimeZone?: string, disambiguation?: DstDisambiguation): FastDateChain;
  fromUTC(timeZone?: string): FastDateChain;
  convertZone(fromTimeZone: string, toTimeZone: string, disambiguation?: DstDisambiguation): FastDateChain;
  isBefore(other: DateInput | FastDateChain, unit?: TimeUnit): boolean;
  isAfter(other: DateInput | FastDateChain, unit?: TimeUnit): boolean;
  isSame(other: DateInput | FastDateChain, unit?: TimeUnit): boolean;
  isSameOrBefore(other: DateInput | FastDateChain, unit?: TimeUnit): boolean;
  isSameOrAfter(other: DateInput | FastDateChain, unit?: TimeUnit): boolean;
  isSameDay(other: DateInput | FastDateChain): boolean;
  isSameWeek(other: DateInput | FastDateChain, weekStartsOn?: 0 | 1): boolean;
  isSameMonth(other: DateInput | FastDateChain): boolean;
  isSameQuarter(other: DateInput | FastDateChain): boolean;
  isSameYear(other: DateInput | FastDateChain): boolean;
  isSameInZone(other: DateInput | FastDateChain, unit: TimeUnit, timeZone: string): boolean;
  isBetween(
    start: DateInput | FastDateChain,
    end: DateInput | FastDateChain,
    inclusivity?: BetweenInclusivity
  ): boolean;
  isDST(timeZone?: string): boolean;
  isToday(): boolean;
  isYesterday(): boolean;
  isTomorrow(): boolean;
  isWeekend(): boolean;
  isWeekday(): boolean;
  isFirstDayOfMonth(): boolean;
  isLastDayOfMonth(): boolean;
  isLeapYear(): boolean;
  daysInMonth(): number;
  dayOfYear(): number;
  weekOfYear(): number;
  quarterOfYear(): number;
  diff(other: DateInput | FastDateChain, unit?: TimeUnit, precise?: boolean): number;
  diffDays(other: DateInput | FastDateChain, precise?: boolean): number;
  diffBusinessDays(other: DateInput | FastDateChain, options?: BusinessDayOptions): number;
  isHoliday(holidays: readonly DateInput[]): boolean;
  nextBusinessDay(options?: BusinessDayOptions): FastDateChain;
  prevBusinessDay(options?: BusinessDayOptions): FastDateChain;
  toTemporalInstant(): unknown;
  age(refDate?: DateInput | FastDateChain): AgeResult;
}

export interface FastDateChainFactory {
  (
    input?: DateInput | FastDateChain,
    patternOrOptions?: string | ChainInitOptions,
    locale?: string
  ): FastDateChain;
  tz(wallOrInput: DateInput | FastDateChain, timeZone: string, disambiguation?: DstDisambiguation): FastDateChain;
  utc(input?: DateInput | FastDateChain, pattern?: string): FastDateChain;
  unix(seconds: number): FastDateChain;
  fromFormat(input: string, pattern: string, timeZone?: string, locale?: string): FastDateChain;
}

function _addByUnit(d: Date, amount: number, unit: TimeUnit, tz?: string): Date {
  if (tz) return addInZone(d, amount, unit, tz);
  switch (normalizeUnit(unit)) {
    case 'year': return addYears(d, amount);
    case 'quarter': return addMonths(d, amount * 3);
    case 'month': return addMonths(d, amount);
    case 'week':
    case 'isoWeek': return addWeeks(d, amount);
    case 'day': return addDays(d, amount);
    case 'hour': return addHours(d, amount);
    case 'minute': return addMinutes(d, amount);
    case 'second': return addSeconds(d, amount);
    case 'ms': return addMs(d, amount);
  }
}

function _unwrapInput(val: DateInput | FastDateChain): DateInput {
  if (val !== null && typeof val === 'object' && 'value' in val && val.value instanceof Date) {
    return val.value;
  }
  return val as DateInput;
}

function _getChainWallParts(d: Date, tz?: string): {
  year: number;
  month: number;
  day: number;
  weekday: number;
  hour: number;
  minute: number;
  second: number;
  ms: number;
} {
  if (!tz) {
    return {
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      day: d.getDate(),
      weekday: d.getDay(),
      hour: d.getHours(),
      minute: d.getMinutes(),
      second: d.getSeconds(),
      ms: d.getMilliseconds(),
    };
  }
  if (isUtcZoneName(tz)) {
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
      weekday: d.getUTCDay(),
      hour: d.getUTCHours(),
      minute: d.getUTCMinutes(),
      second: d.getUTCSeconds(),
      ms: d.getUTCMilliseconds(),
    };
  }
  const zp = getZoneParts(d, tz);
  return { ...zp, ms: d.getMilliseconds() };
}

function _makeChain(dateObj: Date, tz?: string, loc?: string): FastDateChain {
  const d = new Date(dateObj.getTime());

  const compareAtUnit = (other: DateInput | FastDateChain, unit?: TimeUnit): [number, number] => {
    const o = toDate(_unwrapInput(other));
    if (!unit) return [d.getTime(), o.getTime()];
    if (tz) {
      return [startOfInZone(d, unit, tz).getTime(), startOfInZone(o, unit, tz).getTime()];
    }
    return [startOf(d, unit).getTime(), startOf(o, unit).getTime()];
  };

  const applyParts = (partsOrUnit: DateParts | TimeUnit, value?: number): Date => {
    let parts: DateParts;
    if (typeof partsOrUnit === 'string') {
      const canonical = normalizeUnit(partsOrUnit);
      const val = value ?? 0;
      parts = {};
      if (canonical === 'year') parts.year = val;
      else if (canonical === 'month') parts.month = val;
      else if (canonical === 'day') parts.day = val;
      else if (canonical === 'hour') parts.hour = val;
      else if (canonical === 'minute') parts.minute = val;
      else if (canonical === 'second') parts.second = val;
      else if (canonical === 'ms') parts.ms = val;
    } else {
      parts = partsOrUnit;
    }
    if (!tz) return setParts(d, parts);
    const cur = _getChainWallParts(d, tz);
    return resolveWallClockToUTC(
      parts.year ?? cur.year,
      parts.month ?? cur.month,
      parts.day ?? cur.day,
      parts.hour ?? cur.hour,
      parts.minute ?? cur.minute,
      parts.second ?? cur.second,
      parts.ms ?? parts.millisecond ?? cur.ms,
      tz,
      'compatible'
    );
  };

  const fmtInCurrent = (pattern?: string, overrideLoc?: string): string => {
    const effectiveLoc = overrideLoc ?? loc;
    if (!tz) return format(d, pattern, effectiveLoc);
    if (isUtcZoneName(tz)) return formatUTC(d, pattern, effectiveLoc);
    return formatInZone(d, tz, pattern || 'YYYY-MM-DD HH:mm:ss Z', effectiveLoc);
  };

  const api: FastDateChain = {
    get value(): Date {
      return new Date(d.getTime());
    },
    toDate: () => new Date(d.getTime()),
    valueOf: () => d.getTime(),
    toJSON: () => toISO(d),
    toString: () => (tz ? fmtInCurrent() : d.toString()),
    clone: () => _makeChain(d, tz, loc),
    isValid: () => isValidRawDate(d),
    toISO: () => toISO(d),
    toUnix: () => toUnix(d),
    toUnixMs: () => toUnixMs(d),
    timeZone: () => tz || getLocalTimezone(),
    locale: ((newLocale?: string) => {
      if (newLocale === undefined) return loc;
      return _makeChain(d, tz, newLocale);
    }) as FastDateChain['locale'],
    tz: (timeZone, keepLocalTime = false) => {
      if (!keepLocalTime) return _makeChain(d, timeZone, loc);
      const cur = _getChainWallParts(d, tz);
      const nextDate = resolveWallClockToUTC(
        cur.year,
        cur.month,
        cur.day,
        cur.hour,
        cur.minute,
        cur.second,
        cur.ms,
        timeZone,
        'compatible'
      );
      return _makeChain(nextDate, timeZone, loc);
    },
    utc: (keepLocalTime = false) => api.tz('UTC', keepLocalTime),
    local: () => _makeChain(d, undefined, loc),
    offsetMinutes: () => getOffsetMinutes(d, tz),
    offsetString: (compact) => getOffsetString(d, tz, compact),
    year: () => _getChainWallParts(d, tz).year,
    month: () => _getChainWallParts(d, tz).month,
    date: () => _getChainWallParts(d, tz).day,
    day: () => _getChainWallParts(d, tz).weekday,
    hour: () => _getChainWallParts(d, tz).hour,
    minute: () => _getChainWallParts(d, tz).minute,
    second: () => _getChainWallParts(d, tz).second,
    millisecond: () => _getChainWallParts(d, tz).ms,
    get: (unit) => {
      const p = _getChainWallParts(d, tz);
      switch (normalizeUnit(unit)) {
        case 'year': return p.year;
        case 'quarter': return Math.floor((p.month - 1) / 3) + 1;
        case 'month': return p.month;
        case 'day': return p.day;
        case 'hour': return p.hour;
        case 'minute': return p.minute;
        case 'second': return p.second;
        case 'ms': return p.ms;
        case 'week':
        case 'isoWeek': return weekOfYear(d);
      }
    },
    format: fmtInCurrent,
    formatUTC: (pattern, overrideLoc) => formatUTC(d, pattern, overrideLoc ?? loc),
    formatInZone: (zone, opts, overrideLoc) => formatInZone(d, zone, opts, overrideLoc ?? loc),
    formatDate: (zone) => formatDate(d, zone ?? tz),
    formatTime: (zone) => formatTime(d, zone ?? tz),
    formatDateTime: (zone) => formatDateTime(d, zone ?? tz),
    formatShort: (overrideLoc) => formatShort(d, overrideLoc ?? loc),
    formatLong: (overrideLoc) => formatLong(d, overrideLoc ?? loc),
    relativeTime: (base, overrideLoc) =>
      relativeTime(d, base ? _unwrapInput(base) : new Date(), overrideLoc ?? loc),
    calendarTime: (ref, overrideLoc, zone) =>
      calendarTime(d, ref ? _unwrapInput(ref) : new Date(), overrideLoc ?? loc, zone ?? tz),
    fromNow: (overrideLoc) => fromNow(d, overrideLoc ?? loc),
    toNow: (overrideLoc) => toNow(d, overrideLoc ?? loc),
    add: (amount, unit) => _makeChain(_addByUnit(d, amount, unit, tz), tz, loc),
    sub: (amount, unit) => _makeChain(_addByUnit(d, -amount, unit, tz), tz, loc),
    subtract: (amount, unit) => _makeChain(_addByUnit(d, -amount, unit, tz), tz, loc),
    addTime: (dur) => _makeChain(addTime(d, dur), tz, loc),
    subTime: (dur) => _makeChain(subTime(d, dur), tz, loc),
    addYears: (n) => _makeChain(_addByUnit(d, n, 'year', tz), tz, loc),
    addMonths: (n) => _makeChain(_addByUnit(d, n, 'month', tz), tz, loc),
    addWeeks: (n) => _makeChain(_addByUnit(d, n, 'week', tz), tz, loc),
    addDays: (n) => _makeChain(_addByUnit(d, n, 'day', tz), tz, loc),
    addHours: (n) => _makeChain(_addByUnit(d, n, 'hour', tz), tz, loc),
    addMinutes: (n) => _makeChain(_addByUnit(d, n, 'minute', tz), tz, loc),
    addSeconds: (n) => _makeChain(_addByUnit(d, n, 'second', tz), tz, loc),
    addMs: (n) => _makeChain(_addByUnit(d, n, 'ms', tz), tz, loc),
    subYears: (n) => _makeChain(_addByUnit(d, -n, 'year', tz), tz, loc),
    subMonths: (n) => _makeChain(_addByUnit(d, -n, 'month', tz), tz, loc),
    subWeeks: (n) => _makeChain(_addByUnit(d, -n, 'week', tz), tz, loc),
    subDays: (n) => _makeChain(_addByUnit(d, -n, 'day', tz), tz, loc),
    subHours: (n) => _makeChain(_addByUnit(d, -n, 'hour', tz), tz, loc),
    subMinutes: (n) => _makeChain(_addByUnit(d, -n, 'minute', tz), tz, loc),
    subSeconds: (n) => _makeChain(_addByUnit(d, -n, 'second', tz), tz, loc),
    subMs: (n) => _makeChain(_addByUnit(d, -n, 'ms', tz), tz, loc),
    addInZone: (n, unit, zone) => _makeChain(addInZone(d, n, unit, zone), tz, loc),
    subInZone: (n, unit, zone) => _makeChain(subInZone(d, n, unit, zone), tz, loc),
    addBusinessDays: (n, opts) => _makeChain(addBusinessDays(d, n, opts), tz, loc),
    startOf: (unit, weekStartsOn) =>
      _makeChain(tz ? startOfInZone(d, unit, tz, weekStartsOn) : startOf(d, unit, weekStartsOn), tz, loc),
    endOf: (unit, weekStartsOn) =>
      _makeChain(tz ? endOfInZone(d, unit, tz, weekStartsOn) : endOf(d, unit, weekStartsOn), tz, loc),
    startOfInZone: (unit, zone, weekStartsOn) =>
      _makeChain(startOfInZone(d, unit, zone, weekStartsOn), tz, loc),
    endOfInZone: (unit, zone, weekStartsOn) =>
      _makeChain(endOfInZone(d, unit, zone, weekStartsOn), tz, loc),
    set: (partsOrUnit, value) => _makeChain(applyParts(partsOrUnit, value), tz, loc),
    clamp: (min, max) => _makeChain(clampDate(d, _unwrapInput(min), _unwrapInput(max)), tz, loc),
    lowerBound: (min) => _makeChain(lowerBound(d, _unwrapInput(min)), tz, loc),
    upperBound: (max) => _makeChain(upperBound(d, _unwrapInput(max)), tz, loc),
    toUTC: (zone, disambig) => _makeChain(toUTC(d, zone ?? tz, disambig), 'UTC', loc),
    fromUTC: (zone) => _makeChain(fromUTC(d, zone), undefined, loc),
    convertZone: (fromTz, toTz, disambig) => _makeChain(convertZone(d, fromTz, toTz, disambig), undefined, loc),
    isBefore: (other, unit) => {
      const [ta, tb] = compareAtUnit(other, unit);
      return ta < tb;
    },
    isAfter: (other, unit) => {
      const [ta, tb] = compareAtUnit(other, unit);
      return ta > tb;
    },
    isSame: (other, unit) => {
      const [ta, tb] = compareAtUnit(other, unit);
      return !Number.isNaN(ta) && ta === tb;
    },
    isSameOrBefore: (other, unit) => {
      const [ta, tb] = compareAtUnit(other, unit);
      return !Number.isNaN(ta) && ta <= tb;
    },
    isSameOrAfter: (other, unit) => {
      const [ta, tb] = compareAtUnit(other, unit);
      return !Number.isNaN(ta) && ta >= tb;
    },
    isSameDay: (other) =>
      tz ? isSameInZone(d, _unwrapInput(other), 'day', tz) : isSameDay(d, _unwrapInput(other)),
    isSameWeek: (other, weekStartsOn) => isSameWeek(d, _unwrapInput(other), weekStartsOn),
    isSameMonth: (other) =>
      tz ? isSameInZone(d, _unwrapInput(other), 'month', tz) : isSameMonth(d, _unwrapInput(other)),
    isSameQuarter: (other) => isSameQuarter(d, _unwrapInput(other)),
    isSameYear: (other) =>
      tz ? isSameInZone(d, _unwrapInput(other), 'year', tz) : isSameYear(d, _unwrapInput(other)),
    isSameInZone: (other, unit, zone) => isSameInZone(d, _unwrapInput(other), unit, zone),
    isBetween: (start, end, inc) => isBetween(d, _unwrapInput(start), _unwrapInput(end), inc),
    isDST: (zone) => isDST(d, zone ?? tz),
    isToday: () => isToday(d),
    isYesterday: () => isYesterday(d),
    isTomorrow: () => isTomorrow(d),
    isWeekend: () => isWeekend(d),
    isWeekday: () => isWeekday(d),
    isFirstDayOfMonth: () => isFirstDayOfMonth(d),
    isLastDayOfMonth: () => isLastDayOfMonth(d),
    isLeapYear: () => isLeapYear(d),
    daysInMonth: () => daysInMonth(d),
    dayOfYear: () => dayOfYear(d),
    weekOfYear: () => weekOfYear(d),
    quarterOfYear: () => quarterOfYear(d),
    diff: (other, unit = 'ms', precise = false) => diffIn(d, _unwrapInput(other), unit, precise),
    diffDays: (other, precise = false) => diffDays(d, _unwrapInput(other), precise),
    diffBusinessDays: (other, opts) => diffBusinessDays(d, _unwrapInput(other), opts),
    isHoliday: (holidays) => isHoliday(d, holidays),
    nextBusinessDay: (opts) => _makeChain(nextBusinessDay(d, opts), tz, loc),
    prevBusinessDay: (opts) => _makeChain(prevBusinessDay(d, opts), tz, loc),
    toTemporalInstant: () => toTemporalInstant(d),
    age: (ref) => age(d, ref ? _unwrapInput(ref) : new Date()),
  };

  return api;
}

function _createChain(
  input: DateInput | FastDateChain = new Date(),
  patternOrOptions?: string | ChainInitOptions,
  locale?: string
): FastDateChain {
  if (typeof patternOrOptions === 'string' && typeof input === 'string') {
    const parsed = parseFormat(input, patternOrOptions, undefined, 'compatible', locale);
    return _makeChain(parsed, undefined, locale);
  }
  if (patternOrOptions && typeof patternOrOptions === 'object') {
    const opts = patternOrOptions;
    const base =
      opts.format && typeof input === 'string'
        ? parseFormat(input, opts.format, opts.timeZone, opts.disambiguation ?? 'compatible', opts.locale ?? locale)
        : toDate(_unwrapInput(input));
    return _makeChain(base, opts.timeZone, opts.locale ?? locale);
  }
  return _makeChain(toDate(_unwrapInput(input)), undefined, locale);
}

function _attachChainStatics(fn: ((...args: never[]) => FastDateChain) & Partial<FastDateChainFactory>): FastDateChainFactory {
  fn.tz = (wallOrInput, timeZone, disambiguation = 'compatible') => {
    if (typeof wallOrInput === 'string' && !/[Zz]$|[+-]\d{2}:?\d{2}$/.test(wallOrInput.trim())) {
      return _makeChain(parseInZone(wallOrInput, timeZone, disambiguation), timeZone);
    }
    return _makeChain(toDate(_unwrapInput(wallOrInput)), timeZone);
  };
  fn.utc = (input = new Date(), pattern) => {
    if (pattern && typeof input === 'string') {
      return _makeChain(parseFormat(input, pattern, 'UTC'), 'UTC');
    }
    return _makeChain(toDate(_unwrapInput(input)), 'UTC');
  };
  fn.unix = (seconds) => _makeChain(fromUnix(seconds));
  fn.fromFormat = (input, pattern, timeZone, locale) =>
    _makeChain(parseFormat(input, pattern, timeZone, 'compatible', locale), timeZone, locale);
  return fn as FastDateChainFactory;
}

/** Creates a Day.js-grade immutable, sticky-timezone fluent chain (`chain(date).tz('America/New_York').addDays(1).format()`). */
export function chain(
  input: DateInput | FastDateChain = new Date(),
  patternOrOptions?: string | ChainInitOptions,
  locale?: string
): FastDateChain {
  return _createChain(input, patternOrOptions, locale);
}
_attachChainStatics(chain as unknown as ((...args: never[]) => FastDateChain));

/** Concise alias for `chain(...)` with `.tz()`, `.utc()`, `.unix()`, `.fromFormat()` helpers attached. */
export function dk(
  input: DateInput | FastDateChain = new Date(),
  patternOrOptions?: string | ChainInitOptions,
  locale?: string
): FastDateChain {
  return _createChain(input, patternOrOptions, locale);
}
_attachChainStatics(dk as unknown as ((...args: never[]) => FastDateChain));
