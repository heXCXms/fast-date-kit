import {
  MS_DAY,
  MS_SECOND,
  assertValidDate,
  buildLocalDate,
  daysInMonthNumber,
  getDtf,
  hasOwnKey,
  isValidRawDate,
  resolveWallClockToUTC,
  toDate,
} from './internal/helpers.ts';
import type { DateInput, DstDisambiguation } from './internal/helpers.ts';

export interface ParsedISODuration {
  years: number;
  months: number;
  weeks: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  ms: number;
  negative: boolean;
}

const _ISO_RE =
  /^([+-]?\d{4,6})(?:-(\d{2})(?:-(\d{2}))?)?(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?)?(?:Z|([+-]\d{2}):?(\d{2}))?$/i;

const _ISO_DUR_RE =
  /^([+-])?P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:[.,]\d+)?)S)?)?$/i;

const _PARSE_FMT_TOKEN_RE =
  /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|HH|H|hh|h|mm|m|ss|s|SSS|A|a|ZZ|Z/g;

const _localeMonthCache = new Map<string, { long: string[]; short: string[] }>();

function _getLocaleMonths(locale = 'en-US'): { long: string[]; short: string[] } {
  let entry = _localeMonthCache.get(locale);
  if (!entry) {
    const long: string[] = [];
    const short: string[] = [];
    const lFmt = getDtf(locale, { month: 'long', timeZone: 'UTC' });
    const sFmt = getDtf(locale, { month: 'short', timeZone: 'UTC' });
    for (let m = 0; m < 12; m++) {
      const ref = new Date(Date.UTC(2026, m, 15));
      long.push(lFmt.format(ref).toLowerCase());
      short.push(sFmt.format(ref).toLowerCase());
    }
    entry = { long, short };
    if (_localeMonthCache.size >= 64) {
      const first = _localeMonthCache.keys().next().value;
      if (first !== undefined) _localeMonthCache.delete(first);
    }
    _localeMonthCache.set(locale, entry);
  }
  return entry;
}

function _escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Returns a fresh Date representing the current instant. */
export function now(): Date {
  return new Date();
}

/** Returns a fresh Date representing the current UTC instant. */
export function utcNow(): Date {
  return new Date(Date.now());
}

/** Parses a Date, epoch ms, string, or Temporal object into an immutable Date (Invalid Date if unparseable). */
export function parseDate(input: DateInput): Date {
  return toDate(input);
}

/** Creates a Date from Unix epoch seconds. */
export function fromUnix(seconds: number): Date {
  return typeof seconds === 'number' && Number.isFinite(seconds)
    ? new Date(seconds * MS_SECOND)
    : new Date(NaN);
}

/** Creates a Date from Unix epoch milliseconds. */
export function fromUnixMs(ms: number): Date {
  return typeof ms === 'number' && Number.isFinite(ms) ? new Date(ms) : new Date(NaN);
}

/** Converts a DateInput to integer Unix epoch seconds (NaN if invalid). */
export function toUnix(input: DateInput): number {
  const d = toDate(input);
  return isValidRawDate(d) ? Math.floor(d.getTime() / MS_SECOND) : NaN;
}

/** Converts a DateInput to Unix epoch milliseconds (NaN if invalid). */
export function toUnixMs(input: DateInput): number {
  return toDate(input).getTime();
}

/** Strictly parses an ISO-8601 string into an immutable Date (rejects calendar rollover like Feb 30). */
export function fromISO(iso: string): Date {
  if (typeof iso !== 'string') return new Date(NaN);
  const trimmed = iso.trim();
  const match = _ISO_RE.exec(trimmed);
  if (!match) return new Date(NaN);

  const year = Number(match[1]);
  const month = match[2] ? Number(match[2]) : 1;
  const day = match[3] ? Number(match[3]) : 1;
  const hasTime = match[4] !== undefined;
  const hour = hasTime ? Number(match[4]) : 0;
  const minute = match[5] ? Number(match[5]) : 0;
  const second = match[6] ? Number(match[6]) : 0;
  const ms = match[7] ? Number(match[7].slice(0, 3).padEnd(3, '0')) : 0;

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return new Date(NaN);
  }

  const hasZone = /[Zz]$/.test(trimmed) || match[8] !== undefined;
  if (!hasTime || hasZone) {
    let offsetMin = 0;
    if (match[8] !== undefined) {
      const offH = Number(match[8]);
      const offM = Number(match[9]);
      if (Math.abs(offH) > 23 || offM > 59) return new Date(NaN);
      offsetMin = offH < 0 || match[8].startsWith('-') ? offH * 60 - offM : offH * 60 + offM;
    }
    const utcCheck = new Date(Date.UTC(year, month - 1, day, hour, minute, second, ms));
    if (year >= 0 && year < 100) utcCheck.setUTCFullYear(year);
    if (
      utcCheck.getUTCFullYear() !== year ||
      utcCheck.getUTCMonth() !== month - 1 ||
      utcCheck.getUTCDate() !== day
    ) {
      return new Date(NaN);
    }
    return new Date(utcCheck.getTime() - offsetMin * 60000);
  }

  const local = buildLocalDate(year, month - 1, day, hour, minute, second, ms);
  if (
    local.getFullYear() !== year ||
    local.getMonth() !== month - 1 ||
    local.getDate() !== day
  ) {
    return new Date(NaN);
  }
  return local;
}

/** Formats a DateInput as an ISO-8601 UTC string. */
export function toISO(input: DateInput): string {
  return assertValidDate(input).toISOString();
}

/**
 * Parses a custom formatted date string (e.g. `'25/12/2026 04:30 PM'` with `'DD/MM/YYYY hh:mm A'`)
 * strictly into an immutable Date (returns Invalid Date on mismatch or calendar overflow).
 */
export function parseFormat(
  input: string,
  pattern: string,
  timeZone?: string,
  disambiguation: DstDisambiguation = 'compatible',
  locale = 'en-US'
): Date {
  if (typeof input !== 'string' || typeof pattern !== 'string' || !input.trim() || !pattern) {
    return new Date(NaN);
  }

  const tokens: string[] = [];
  let regexStr = '^';
  let lastIndex = 0;
  _PARSE_FMT_TOKEN_RE.lastIndex = 0;

  let m: RegExpExecArray | null;
  while ((m = _PARSE_FMT_TOKEN_RE.exec(pattern)) !== null) {
    if (m.index > lastIndex) {
      regexStr += _escapeRegex(pattern.slice(lastIndex, m.index));
    }
    if (m[1] !== undefined) {
      regexStr += _escapeRegex(m[1]);
    } else {
      const tok = m[0];
      tokens.push(tok);
      switch (tok) {
        case 'YYYY': regexStr += '(\\d{4})'; break;
        case 'YY': regexStr += '(\\d{2})'; break;
        case 'MMMM':
        case 'MMM':
          regexStr += '([^\\s,\\/\\-]+)';
          break;
        case 'MM':
        case 'DD':
        case 'HH':
        case 'hh':
        case 'mm':
        case 'ss':
          regexStr += '(\\d{2})';
          break;
        case 'M':
        case 'D':
        case 'H':
        case 'h':
        case 'm':
        case 's':
          regexStr += '(\\d{1,2})';
          break;
        case 'SSS': regexStr += '(\\d{1,3})'; break;
        case 'A':
        case 'a':
          regexStr += '(AM|PM|am|pm)';
          break;
        case 'Z': regexStr += '(Z|[+-]\\d{2}:\\d{2})'; break;
        case 'ZZ': regexStr += '(Z|[+-]\\d{4})'; break;
      }
    }
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < pattern.length) {
    regexStr += _escapeRegex(pattern.slice(lastIndex));
  }
  regexStr += '$';

  const parsed = new RegExp(regexStr).exec(input.trim());
  if (!parsed) return new Date(NaN);

  const nowRef = new Date();
  let year = nowRef.getFullYear();
  let month = 1;
  let day = 1;
  let hour24: number | null = null;
  let hour12: number | null = null;
  let meridiem: 'AM' | 'PM' | null = null;
  let minute = 0;
  let second = 0;
  let ms = 0;
  let zoneOffsetMin: number | null = null;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const val = parsed[i + 1];
    switch (tok) {
      case 'YYYY': year = Number(val); break;
      case 'YY': {
        const y2 = Number(val);
        year = y2 >= 70 ? 1900 + y2 : 2000 + y2;
        break;
      }
      case 'MMMM': {
        const idx = _getLocaleMonths(locale).long.indexOf(val.toLowerCase());
        if (idx < 0) return new Date(NaN);
        month = idx + 1;
        break;
      }
      case 'MMM': {
        const idx = _getLocaleMonths(locale).short.indexOf(val.toLowerCase());
        if (idx < 0) return new Date(NaN);
        month = idx + 1;
        break;
      }
      case 'MM':
      case 'M':
        month = Number(val);
        break;
      case 'DD':
      case 'D':
        day = Number(val);
        break;
      case 'HH':
      case 'H':
        hour24 = Number(val);
        break;
      case 'hh':
      case 'h':
        hour12 = Number(val);
        break;
      case 'mm':
      case 'm':
        minute = Number(val);
        break;
      case 'ss':
      case 's':
        second = Number(val);
        break;
      case 'SSS':
        ms = Number(val.padEnd(3, '0'));
        break;
      case 'A':
      case 'a':
        meridiem = val.toUpperCase() === 'PM' ? 'PM' : 'AM';
        break;
      case 'Z':
      case 'ZZ': {
        if (val === 'Z') {
          zoneOffsetMin = 0;
        } else {
          const clean = val.replace(':', '');
          const sign = clean.startsWith('-') ? -1 : 1;
          const oh = Number(clean.slice(1, 3));
          const om = Number(clean.slice(3, 5));
          if (oh > 23 || om > 59) return new Date(NaN);
          zoneOffsetMin = sign * (oh * 60 + om);
        }
        break;
      }
    }
  }

  let hour = 0;
  if (hour24 !== null) {
    hour = hour24;
  } else if (hour12 !== null) {
    if (hour12 < 1 || hour12 > 12) return new Date(NaN);
    hour = meridiem === 'PM' ? (hour12 === 12 ? 12 : hour12 + 12) : (hour12 === 12 ? 0 : hour12);
  }

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonthNumber(year, month) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return new Date(NaN);
  }

  if (zoneOffsetMin !== null) {
    const utc = new Date(Date.UTC(year, month - 1, day, hour, minute, second, ms));
    if (year >= 0 && year < 100) utc.setUTCFullYear(year);
    return new Date(utc.getTime() - zoneOffsetMin * 60000);
  }
  if (timeZone) {
    return resolveWallClockToUTC(year, month, day, hour, minute, second, ms, timeZone, disambiguation);
  }
  return buildLocalDate(year, month - 1, day, hour, minute, second, ms);
}

/** Parses an ISO-8601 duration string (e.g. `'P1Y2M3DT4H5M6.5S'`) into structured fields. */
export function parseISODuration(isoDuration: string): ParsedISODuration {
  if (typeof isoDuration !== 'string') throw new RangeError('Invalid ISO duration');
  const trimmed = isoDuration.trim();
  const m = _ISO_DUR_RE.exec(trimmed);
  if (!m || trimmed === 'P' || trimmed === '+P' || trimmed === '-P' || trimmed.endsWith('T')) {
    throw new RangeError(`Invalid ISO duration: ${isoDuration}`);
  }
  const secFloat = m[8] ? Number(m[8].replace(',', '.')) : 0;
  const seconds = Math.trunc(secFloat);
  const ms = Math.round((secFloat - seconds) * 1000);
  return {
    years: m[2] ? Number(m[2]) : 0,
    months: m[3] ? Number(m[3]) : 0,
    weeks: m[4] ? Number(m[4]) : 0,
    days: m[5] ? Number(m[5]) : 0,
    hours: m[6] ? Number(m[6]) : 0,
    minutes: m[7] ? Number(m[7]) : 0,
    seconds,
    ms,
    negative: m[1] === '-',
  };
}

/** Serializes a duration object into an ISO-8601 duration string (e.g. `'P2DT3H30M'`). */
export function toISODuration(duration: Partial<ParsedISODuration>): string {
  if (!duration || typeof duration !== 'object') return 'PT0S';
  const sign = hasOwnKey(duration, 'negative') && duration.negative ? '-' : '';
  const y = hasOwnKey(duration, 'years') && duration.years ? `${Math.trunc(duration.years)}Y` : '';
  const mo = hasOwnKey(duration, 'months') && duration.months ? `${Math.trunc(duration.months)}M` : '';
  const w = hasOwnKey(duration, 'weeks') && duration.weeks ? `${Math.trunc(duration.weeks)}W` : '';
  const d = hasOwnKey(duration, 'days') && duration.days ? `${Math.trunc(duration.days)}D` : '';
  const h = hasOwnKey(duration, 'hours') && duration.hours ? `${Math.trunc(duration.hours)}H` : '';
  const mi = hasOwnKey(duration, 'minutes') && duration.minutes ? `${Math.trunc(duration.minutes)}M` : '';
  const secVal = (hasOwnKey(duration, 'seconds') && duration.seconds ? duration.seconds : 0) +
    (hasOwnKey(duration, 'ms') && duration.ms ? duration.ms / 1000 : 0);
  const s = secVal ? `${Number(secVal.toFixed(3))}S` : '';
  const datePart = `${y}${mo}${w}${d}`;
  const timePart = `${h}${mi}${s}`;
  if (!datePart && !timePart) return 'PT0S';
  return `${sign}P${datePart}${timePart ? 'T' + timePart : ''}`;
}

/** Returns a fresh cloned Date instance without mutating the input. */
export function cloneDate(input: DateInput): Date {
  return toDate(input);
}

/** Checks whether an input represents a valid date. */
export function isValidDate(input: unknown): boolean {
  if (input === null || input === undefined || typeof input === 'boolean') return false;
  if (input instanceof Date) return !Number.isNaN(input.getTime());
  if (typeof input === 'number' || typeof input === 'string' || typeof input === 'object') {
    return isValidRawDate(toDate(input as DateInput));
  }
  return false;
}

/** Returns a Date set to the start of today in local time (00:00:00.000). */
export function today(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Returns a Date set to the start of tomorrow in local time (00:00:00.000). */
export function tomorrow(): Date {
  const d = today();
  d.setDate(d.getDate() + 1);
  return d;
}

/** Returns a Date set to the start of yesterday in local time (00:00:00.000). */
export function yesterday(): Date {
  const d = new Date(today().getTime() - MS_DAY);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Converts a DateInput to a native `Temporal.Instant` when `Temporal` is supported in the runtime. */
export function toTemporalInstant(input: DateInput): unknown {
  const d = assertValidDate(input);
  const T = (globalThis as { Temporal?: { Instant?: { fromEpochMilliseconds: (ms: number) => unknown } } }).Temporal;
  if (!T?.Instant?.fromEpochMilliseconds) {
    throw new Error('Temporal.Instant is not available in this JavaScript runtime.');
  }
  return T.Instant.fromEpochMilliseconds(d.getTime());
}
