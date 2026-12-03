import { isValidRawDate, normalizeUnit, toDate } from './internal/helpers.ts';
import type { DateInput, DstDisambiguation, TimeUnit } from './internal/helpers.ts';
import { toISO, toUnix, toUnixMs } from './parse.ts';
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
  isDST,
  isSameInZone,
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
  isLeapYear,
  isSame,
  isSameDay,
  isSameMonth,
  isSameOrAfter,
  isSameOrBefore,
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
import { addBusinessDays, age, diffBusinessDays, diffDays, diffIn } from './range.ts';
import type { AgeResult, BusinessDayOptions } from './range.ts';

export interface FastDateChain {
  readonly value: Date;
  toDate(): Date;
  valueOf(): number;
  clone(): FastDateChain;
  isValid(): boolean;
  toISO(): string;
  toUnix(): number;
  toUnixMs(): number;
  year(): number;
  month(): number;
  date(): number;
  day(): number;
  hour(): number;
  minute(): number;
  second(): number;
  millisecond(): number;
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
  relativeTime(baseDate?: DateInput, locale?: string): string;
  calendarTime(refDate?: DateInput, locale?: string, timeZone?: string): string;
  fromNow(locale?: string): string;
  toNow(locale?: string): string;
  add(amount: number, unit: TimeUnit): FastDateChain;
  sub(amount: number, unit: TimeUnit): FastDateChain;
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
  set(parts: DateParts): FastDateChain;
  clamp(min: DateInput, max: DateInput): FastDateChain;
  lowerBound(min: DateInput): FastDateChain;
  upperBound(max: DateInput): FastDateChain;
  toUTC(fromTimeZone?: string, disambiguation?: DstDisambiguation): FastDateChain;
  fromUTC(timeZone?: string): FastDateChain;
  convertZone(fromTimeZone: string, toTimeZone: string, disambiguation?: DstDisambiguation): FastDateChain;
  isBefore(other: DateInput, unit?: TimeUnit): boolean;
  isAfter(other: DateInput, unit?: TimeUnit): boolean;
  isSame(other: DateInput, unit?: TimeUnit): boolean;
  isSameOrBefore(other: DateInput, unit?: TimeUnit): boolean;
  isSameOrAfter(other: DateInput, unit?: TimeUnit): boolean;
  isSameDay(other: DateInput): boolean;
  isSameMonth(other: DateInput): boolean;
  isSameYear(other: DateInput): boolean;
  isSameInZone(other: DateInput, unit: TimeUnit, timeZone: string): boolean;
  isBetween(start: DateInput, end: DateInput, inclusivity?: BetweenInclusivity): boolean;
  isDST(timeZone?: string): boolean;
  isToday(): boolean;
  isYesterday(): boolean;
  isTomorrow(): boolean;
  isWeekend(): boolean;
  isWeekday(): boolean;
  isLeapYear(): boolean;
  daysInMonth(): number;
  dayOfYear(): number;
  weekOfYear(): number;
  quarterOfYear(): number;
  diff(other: DateInput, unit?: TimeUnit, precise?: boolean): number;
  diffDays(other: DateInput, precise?: boolean): number;
  diffBusinessDays(other: DateInput, options?: BusinessDayOptions): number;
  age(refDate?: DateInput): AgeResult;
}

function _addByUnit(d: Date, amount: number, unit: TimeUnit): Date {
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

/** Creates an immutable, fluent chainable date wrapper (`chain(date)` / `dk(date)`). */
export function chain(input: DateInput | FastDateChain = new Date()): FastDateChain {
  const d = toDate(_unwrapInput(input));
  return {
    get value(): Date {
      return new Date(d.getTime());
    },
    toDate: () => new Date(d.getTime()),
    valueOf: () => d.getTime(),
    clone: () => chain(d),
    isValid: () => isValidRawDate(d),
    toISO: () => toISO(d),
    toUnix: () => toUnix(d),
    toUnixMs: () => toUnixMs(d),
    year: () => d.getFullYear(),
    month: () => d.getMonth() + 1,
    date: () => d.getDate(),
    day: () => d.getDay(),
    hour: () => d.getHours(),
    minute: () => d.getMinutes(),
    second: () => d.getSeconds(),
    millisecond: () => d.getMilliseconds(),
    format: (pattern, locale) => format(d, pattern, locale),
    formatUTC: (pattern, locale) => formatUTC(d, pattern, locale),
    formatInZone: (tz, opts, locale) => formatInZone(d, tz, opts, locale),
    formatDate: (tz) => formatDate(d, tz),
    formatTime: (tz) => formatTime(d, tz),
    formatDateTime: (tz) => formatDateTime(d, tz),
    formatShort: (locale) => formatShort(d, locale),
    formatLong: (locale) => formatLong(d, locale),
    relativeTime: (base, locale) => relativeTime(d, base ? _unwrapInput(base) : new Date(), locale),
    calendarTime: (ref, locale, tz) => calendarTime(d, ref ? _unwrapInput(ref) : new Date(), locale, tz),
    fromNow: (locale) => fromNow(d, locale),
    toNow: (locale) => toNow(d, locale),
    add: (amount, unit) => chain(_addByUnit(d, amount, unit)),
    sub: (amount, unit) => chain(_addByUnit(d, -amount, unit)),
    addTime: (dur) => chain(addTime(d, dur)),
    subTime: (dur) => chain(subTime(d, dur)),
    addYears: (n) => chain(addYears(d, n)),
    addMonths: (n) => chain(addMonths(d, n)),
    addWeeks: (n) => chain(addWeeks(d, n)),
    addDays: (n) => chain(addDays(d, n)),
    addHours: (n) => chain(addHours(d, n)),
    addMinutes: (n) => chain(addMinutes(d, n)),
    addSeconds: (n) => chain(addSeconds(d, n)),
    addMs: (n) => chain(addMs(d, n)),
    subYears: (n) => chain(subYears(d, n)),
    subMonths: (n) => chain(subMonths(d, n)),
    subWeeks: (n) => chain(subWeeks(d, n)),
    subDays: (n) => chain(subDays(d, n)),
    subHours: (n) => chain(subHours(d, n)),
    subMinutes: (n) => chain(subMinutes(d, n)),
    subSeconds: (n) => chain(subSeconds(d, n)),
    subMs: (n) => chain(subMs(d, n)),
    addInZone: (n, unit, tz) => chain(addInZone(d, n, unit, tz)),
    subInZone: (n, unit, tz) => chain(subInZone(d, n, unit, tz)),
    addBusinessDays: (n, opts) => chain(addBusinessDays(d, n, opts)),
    startOf: (unit, weekStartsOn) => chain(startOf(d, unit, weekStartsOn)),
    endOf: (unit, weekStartsOn) => chain(endOf(d, unit, weekStartsOn)),
    startOfInZone: (unit, tz, weekStartsOn) => chain(startOfInZone(d, unit, tz, weekStartsOn)),
    endOfInZone: (unit, tz, weekStartsOn) => chain(endOfInZone(d, unit, tz, weekStartsOn)),
    set: (parts) => chain(setParts(d, parts)),
    clamp: (min, max) => chain(clampDate(d, _unwrapInput(min), _unwrapInput(max))),
    lowerBound: (min) => chain(lowerBound(d, _unwrapInput(min))),
    upperBound: (max) => chain(upperBound(d, _unwrapInput(max))),
    toUTC: (tz, disambig) => chain(toUTC(d, tz, disambig)),
    fromUTC: (tz) => chain(fromUTC(d, tz)),
    convertZone: (fromTz, toTz, disambig) => chain(convertZone(d, fromTz, toTz, disambig)),
    isBefore: (other, unit) => isBefore(d, _unwrapInput(other), unit),
    isAfter: (other, unit) => isAfter(d, _unwrapInput(other), unit),
    isSame: (other, unit) => isSame(d, _unwrapInput(other), unit),
    isSameOrBefore: (other, unit) => isSameOrBefore(d, _unwrapInput(other), unit),
    isSameOrAfter: (other, unit) => isSameOrAfter(d, _unwrapInput(other), unit),
    isSameDay: (other) => isSameDay(d, _unwrapInput(other)),
    isSameMonth: (other) => isSameMonth(d, _unwrapInput(other)),
    isSameYear: (other) => isSameYear(d, _unwrapInput(other)),
    isSameInZone: (other, unit, tz) => isSameInZone(d, _unwrapInput(other), unit, tz),
    isBetween: (start, end, inc) => isBetween(d, _unwrapInput(start), _unwrapInput(end), inc),
    isDST: (tz) => isDST(d, tz),
    isToday: () => isToday(d),
    isYesterday: () => isYesterday(d),
    isTomorrow: () => isTomorrow(d),
    isWeekend: () => isWeekend(d),
    isWeekday: () => isWeekday(d),
    isLeapYear: () => isLeapYear(d),
    daysInMonth: () => daysInMonth(d),
    dayOfYear: () => dayOfYear(d),
    weekOfYear: () => weekOfYear(d),
    quarterOfYear: () => quarterOfYear(d),
    diff: (other, unit = 'ms', precise = false) => diffIn(d, _unwrapInput(other), unit, precise),
    diffDays: (other, precise = false) => diffDays(d, _unwrapInput(other), precise),
    diffBusinessDays: (other, opts) => diffBusinessDays(d, _unwrapInput(other), opts),
    age: (ref) => age(d, ref ? _unwrapInput(ref) : new Date()),
  };
}

/** Concise alias for `chain(input)` — fluent immutable chaining (`dk(date).addDays(2).format(...)`). */
export function dk(input: DateInput | FastDateChain = new Date()): FastDateChain {
  return chain(input);
}
