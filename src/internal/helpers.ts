export type DateInput = Date | number | string | TemporalLike;

export interface TemporalLike {
  readonly epochMilliseconds?: number;
  readonly year?: number;
  readonly month?: number;
  readonly day?: number;
  readonly hour?: number;
  readonly minute?: number;
  readonly second?: number;
  readonly millisecond?: number;
  toInstant?: () => { readonly epochMilliseconds: number };
}

export type TimeUnit =
  | 'year'
  | 'years'
  | 'quarter'
  | 'quarters'
  | 'month'
  | 'months'
  | 'week'
  | 'weeks'
  | 'isoWeek'
  | 'day'
  | 'days'
  | 'hour'
  | 'hours'
  | 'minute'
  | 'minutes'
  | 'second'
  | 'seconds'
  | 'ms'
  | 'millisecond'
  | 'milliseconds';

export type CanonicalUnit =
  | 'year'
  | 'quarter'
  | 'month'
  | 'week'
  | 'isoWeek'
  | 'day'
  | 'hour'
  | 'minute'
  | 'second'
  | 'ms';

export interface ZoneParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
}

export const MS_SECOND = 1000;
export const MS_MINUTE = 60000;
export const MS_HOUR = 3600000;
export const MS_DAY = 86400000;
export const MS_WEEK = 604800000;

const _dtfCache = new Map<string, Intl.DateTimeFormat>();
const _rtfCache = new Map<string, Intl.RelativeTimeFormat>();
const _MAX_INTL_CACHE = 512;
const _BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const _SHORT_WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function isSafeKey(key: string): boolean {
  return !_BLOCKED_KEYS.has(key);
}

export function hasOwnKey(obj: object, key: string): boolean {
  return isSafeKey(key) && Object.prototype.hasOwnProperty.call(obj, key);
}

export function pad2(n: number): string {
  const abs = Math.trunc(Math.abs(n));
  return (abs < 10 ? '0' : '') + abs;
}

export function pad3(n: number): string {
  const abs = Math.trunc(Math.abs(n));
  if (abs < 10) return '00' + abs;
  if (abs < 100) return '0' + abs;
  return String(abs);
}

export function pad4Year(year: number): string {
  const sign = year < 0 ? '-' : '';
  const abs = Math.abs(year);
  if (abs < 10) return sign + '000' + abs;
  if (abs < 100) return sign + '00' + abs;
  if (abs < 1000) return sign + '0' + abs;
  return sign + String(abs);
}

export function buildLocalDate(
  year: number,
  monthIndex: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  ms = 0
): Date {
  const d = new Date(year, monthIndex, day, hour, minute, second, ms);
  if (year >= 0 && year < 100) d.setFullYear(year);
  return d;
}

export function toDate(input: DateInput): Date {
  if (input instanceof Date) {
    return new Date(input.getTime());
  }
  if (typeof input === 'number') {
    return Number.isFinite(input) ? new Date(input) : new Date(NaN);
  }
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return new Date(NaN);
    return new Date(trimmed);
  }
  if (input !== null && typeof input === 'object') {
    if (typeof input.epochMilliseconds === 'number') {
      return new Date(input.epochMilliseconds);
    }
    if (typeof input.toInstant === 'function') {
      const inst = input.toInstant();
      if (inst && typeof inst.epochMilliseconds === 'number') {
        return new Date(inst.epochMilliseconds);
      }
    }
    if (typeof input.year === 'number' && typeof input.month === 'number' && typeof input.day === 'number') {
      return buildLocalDate(
        input.year,
        input.month - 1,
        input.day,
        typeof input.hour === 'number' ? input.hour : 0,
        typeof input.minute === 'number' ? input.minute : 0,
        typeof input.second === 'number' ? input.second : 0,
        typeof input.millisecond === 'number' ? input.millisecond : 0
      );
    }
  }
  return new Date(NaN);
}

export function isValidRawDate(d: Date): boolean {
  return d instanceof Date && !Number.isNaN(d.getTime());
}

export function assertValidDate(input: DateInput, name = 'date'): Date {
  const d = toDate(input);
  if (!isValidRawDate(d)) {
    throw new RangeError(`Invalid ${name}`);
  }
  return d;
}

export function normalizeUnit(unit: string): CanonicalUnit {
  switch (unit) {
    case 'y':
    case 'yr':
    case 'year':
    case 'years':
      return 'year';
    case 'q':
    case 'quarter':
    case 'quarters':
      return 'quarter';
    case 'M':
    case 'mo':
    case 'month':
    case 'months':
      return 'month';
    case 'w':
    case 'week':
    case 'weeks':
      return 'week';
    case 'isoWeek':
      return 'isoWeek';
    case 'd':
    case 'day':
    case 'days':
      return 'day';
    case 'h':
    case 'hr':
    case 'hour':
    case 'hours':
      return 'hour';
    case 'm':
    case 'min':
    case 'minute':
    case 'minutes':
      return 'minute';
    case 's':
    case 'sec':
    case 'second':
    case 'seconds':
      return 'second';
    case 'ms':
    case 'millisecond':
    case 'milliseconds':
      return 'ms';
    default:
      throw new RangeError(`Unsupported time unit: ${unit}`);
  }
}

export function getDtf(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const safeOpts: Intl.DateTimeFormatOptions = {};
  for (const key of Object.keys(options) as Array<keyof Intl.DateTimeFormatOptions>) {
    if (!isSafeKey(key as string)) continue;
    const val = options[key];
    if (val !== undefined) {
      (safeOpts as Record<string, unknown>)[key as string] = val;
    }
  }
  const cacheKey = `${locale || ''}|${JSON.stringify(safeOpts)}`;
  let fmt = _dtfCache.get(cacheKey);
  if (!fmt) {
    if (_dtfCache.size >= _MAX_INTL_CACHE) {
      const firstKey = _dtfCache.keys().next().value;
      if (firstKey !== undefined) _dtfCache.delete(firstKey);
    }
    fmt = new Intl.DateTimeFormat(locale, safeOpts);
    _dtfCache.set(cacheKey, fmt);
  }
  return fmt;
}

export function getRtf(
  locale: string | undefined,
  options: Intl.RelativeTimeFormatOptions
): Intl.RelativeTimeFormat {
  const safeOpts: Intl.RelativeTimeFormatOptions = {};
  for (const key of Object.keys(options) as Array<keyof Intl.RelativeTimeFormatOptions>) {
    if (!isSafeKey(key as string)) continue;
    const val = options[key];
    if (val !== undefined) {
      (safeOpts as Record<string, unknown>)[key as string] = val;
    }
  }
  const cacheKey = `${locale || ''}|${JSON.stringify(safeOpts)}`;
  let fmt = _rtfCache.get(cacheKey);
  if (!fmt) {
    if (_rtfCache.size >= _MAX_INTL_CACHE) {
      const firstKey = _rtfCache.keys().next().value;
      if (firstKey !== undefined) _rtfCache.delete(firstKey);
    }
    fmt = new Intl.RelativeTimeFormat(locale, safeOpts);
    _rtfCache.set(cacheKey, fmt);
  }
  return fmt;
}

export function getZoneParts(date: Date, timeZone: string): ZoneParts {
  const fmt = getDtf('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = fmt.formatToParts(date);
  let year = 0;
  let month = 1;
  let day = 1;
  let hour = 0;
  let minute = 0;
  let second = 0;
  let weekday = 0;
  let isBC = false;

  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    switch (p.type) {
      case 'year':
        year = Number(p.value);
        break;
      case 'month':
        month = Number(p.value);
        break;
      case 'day':
        day = Number(p.value);
        break;
      case 'hour':
        hour = Number(p.value) % 24;
        break;
      case 'minute':
        minute = Number(p.value);
        break;
      case 'second':
        second = Number(p.value);
        break;
      case 'weekday': {
        const idx = _SHORT_WEEKDAYS_EN.indexOf(p.value);
        if (idx >= 0) weekday = idx;
        break;
      }
      case 'era':
        if (p.value === 'BC' || p.value === 'B') isBC = true;
        break;
    }
  }
  if (isBC) year = 1 - year;
  return { year, month, day, hour, minute, second, weekday };
}

export function getZoneOffsetMs(date: Date, timeZone: string): number {
  const parts = getZoneParts(date, timeZone);
  const utcWall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  if (parts.year >= 0 && parts.year < 100) {
    const fixed = new Date(utcWall);
    fixed.setUTCFullYear(parts.year);
    const utcTrunc = Math.floor(date.getTime() / MS_SECOND) * MS_SECOND;
    return fixed.getTime() - utcTrunc;
  }
  const utcTrunc = Math.floor(date.getTime() / MS_SECOND) * MS_SECOND;
  return utcWall - utcTrunc;
}

export function formatOffsetMinutes(offsetMinutes: number, compact = false): string {
  const rounded = Math.round(offsetMinutes);
  const sign = rounded >= 0 ? '+' : '-';
  const abs = Math.abs(rounded);
  const hh = Math.floor(abs / 60);
  const mm = abs % 60;
  return compact ? `${sign}${pad2(hh)}${pad2(mm)}` : `${sign}${pad2(hh)}:${pad2(mm)}`;
}

export function daysInMonthNumber(year: number, month1To12: number): number {
  const d = new Date(Date.UTC(year, month1To12, 0));
  if (year >= 0 && year < 100) d.setUTCFullYear(year);
  return d.getUTCDate();
}

export function isUtcZoneName(timeZone: string): boolean {
  return timeZone === 'UTC' || timeZone === 'Etc/UTC' || timeZone === 'GMT' || timeZone === 'Etc/GMT';
}

export type DstDisambiguation = 'compatible' | 'earlier' | 'later' | 'reject';

export function resolveWallClockToUTC(
  year: number,
  month1To12: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  ms: number,
  timeZone: string,
  disambiguation: DstDisambiguation = 'compatible'
): Date {
  if (isUtcZoneName(timeZone)) {
    const utc = new Date(Date.UTC(year, month1To12 - 1, day, hour, minute, second, ms));
    if (year >= 0 && year < 100) utc.setUTCFullYear(year);
    return utc;
  }

  const wallUtcObj = new Date(Date.UTC(year, month1To12 - 1, day, hour, minute, second, ms));
  if (year >= 0 && year < 100) wallUtcObj.setUTCFullYear(year);
  const wallUtcMs = wallUtcObj.getTime();

  const baseOff = getZoneOffsetMs(new Date(wallUtcMs), timeZone);
  const offEarlier = getZoneOffsetMs(new Date(wallUtcMs - baseOff - 12 * MS_HOUR), timeZone);
  const offLater = getZoneOffsetMs(new Date(wallUtcMs - baseOff + 12 * MS_HOUR), timeZone);

  const candEarlier = wallUtcMs - offEarlier;
  const candLater = wallUtcMs - offLater;

  const matchesWall = (utcMs: number): boolean => {
    const p = getZoneParts(new Date(utcMs), timeZone);
    return (
      p.year === year &&
      p.month === month1To12 &&
      p.day === day &&
      p.hour === hour &&
      p.minute === minute &&
      p.second === second
    );
  };

  if (candEarlier === candLater) {
    return new Date(candEarlier);
  }

  const matchEarlier = matchesWall(candEarlier);
  const matchLater = matchesWall(candLater);

  if (matchEarlier && matchLater) {
    // Fall-back fold: ambiguous wall clock occurring twice
    if (disambiguation === 'reject') {
      throw new RangeError(`Ambiguous wall-clock time in ${timeZone}`);
    }
    return new Date(disambiguation === 'later' ? Math.max(candEarlier, candLater) : Math.min(candEarlier, candLater));
  }

  if (matchEarlier) return new Date(candEarlier);
  if (matchLater) return new Date(candLater);

  // Spring-forward gap: wall clock does not exist
  if (disambiguation === 'reject') {
    throw new RangeError(`Non-existent wall-clock time in ${timeZone}`);
  }
  return new Date(disambiguation === 'earlier' ? candLater : candEarlier);
}
