import {
  MS_DAY,
  MS_HOUR,
  MS_MINUTE,
  MS_SECOND,
  assertValidDate,
  buildLocalDate,
  daysInMonthNumber,
  formatOffsetMinutes,
  getDtf,
  getZoneOffsetMs,
  getZoneParts,
  isUtcZoneName,
  normalizeUnit,
  pad2,
  resolveWallClockToUTC,
  toDate,
} from './internal/helpers.ts';
import type { DateInput, DstDisambiguation, TimeUnit } from './internal/helpers.ts';

export interface TimezoneCountry {
  countryCode: string;
  countryName: string;
}

export interface CountryTimezoneInfo {
  countryCode: string;
  countryName: string;
  timeZones: string[];
}

export interface TimezoneInfo {
  timeZone: string;
  canonicalTimeZone: string;
  countryCode: string | null;
  countryName: string | null;
  offsetMinutes: number;
  offsetString: string;
  shortName: string;
  longName: string;
  isDST: boolean;
  formatted: string;
}

export interface WallClockParts {
  year: number;
  month: number;
  day: number;
  hour?: number;
  minute?: number;
  second?: number;
  ms?: number;
}

export interface DstTransition {
  at: Date;
  fromOffsetMinutes: number;
  toOffsetMinutes: number;
  deltaMinutes: number;
  type: 'spring-forward' | 'fall-back';
}

export interface DstTransitionsResult {
  year: number;
  timeZone: string;
  transitions: DstTransition[];
  springForward: Date | null;
  fallBack: Date | null;
}

const _FALLBACK_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Pacific/Auckland',
];

const _WALL_STR_RE =
  /^([+-]?\d{4,6})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/;

let _tzToCountryCache: Map<string, string> | null = null;
let _countryToTzsCache: Map<string, string[]> | null = null;

function _ensureCountryMaps(): void {
  if (_tzToCountryCache && _countryToTzsCache) return;
  _tzToCountryCache = new Map<string, string>();
  _countryToTzsCache = new Map<string, string[]>();

  if (typeof Intl === 'undefined' || typeof Intl.Locale !== 'function') return;
  let dn: Intl.DisplayNames | null = null;
  try {
    if (typeof Intl.DisplayNames === 'function') {
      dn = new Intl.DisplayNames(['en'], { type: 'region' });
    }
  } catch {
    dn = null;
  }

  const A = 65;
  for (let i = 0; i < 26; i++) {
    for (let j = 0; j < 26; j++) {
      const code = String.fromCharCode(A + i, A + j);
      try {
        if (dn) {
          const name = dn.of(code);
          if (!name || name === code || /Unknown Region/i.test(name)) continue;
        }
        const loc = new Intl.Locale(`und-${code}`) as Intl.Locale & {
          getTimeZones?: () => string[] | undefined;
        };
        const tzs = typeof loc.getTimeZones === 'function' ? loc.getTimeZones() : undefined;
        if (Array.isArray(tzs) && tzs.length > 0) {
          _countryToTzsCache.set(code, tzs.slice());
          for (let k = 0; k < tzs.length; k++) {
            const tz = tzs[k];
            if (!_tzToCountryCache.has(tz)) {
              _tzToCountryCache.set(tz, code);
            }
          }
        }
      } catch {
        // Ignore invalid alpha-2 combinations
      }
    }
  }
}

function _getRegionDisplayName(countryCode: string, locale = 'en'): string {
  try {
    if (typeof Intl.DisplayNames === 'function') {
      return new Intl.DisplayNames([locale], { type: 'region' }).of(countryCode) || countryCode;
    }
  } catch {
    // Fallback
  }
  return countryCode;
}

function _getZoneNamePart(date: Date, timeZone: string, style: 'short' | 'long', locale?: string): string {
  try {
    const parts = getDtf(locale, { timeZone, timeZoneName: style }).formatToParts(date);
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].type === 'timeZoneName') return parts[i].value;
    }
  } catch {
    // Fallback
  }
  return timeZone;
}

/**
 * Converts a Date (interpreted as wall-clock time in `fromTimeZone` when provided,
 * or normalized to a fresh UTC instant when omitted) to a UTC Date with DST disambiguation.
 */
export function toUTC(
  date: DateInput,
  fromTimeZone?: string,
  disambiguation: DstDisambiguation = 'compatible'
): Date {
  const d = assertValidDate(date);
  if (!fromTimeZone || isUtcZoneName(fromTimeZone)) {
    return new Date(d.getTime());
  }
  return resolveWallClockToUTC(
    d.getFullYear(),
    d.getMonth() + 1,
    d.getDate(),
    d.getHours(),
    d.getMinutes(),
    d.getSeconds(),
    d.getMilliseconds(),
    fromTimeZone,
    disambiguation
  );
}

/**
 * Projects a UTC Date into a Date whose local wall-clock fields match `timeZone`
 * (or returns a fresh clone when `timeZone` is omitted).
 */
export function fromUTC(date: DateInput, timeZone?: string): Date {
  const d = assertValidDate(date);
  if (!timeZone) {
    return new Date(d.getTime());
  }
  const parts = getZoneParts(d, timeZone);
  return buildLocalDate(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    d.getMilliseconds()
  );
}

/**
 * Converts a Date between two IANA timezones (or `'UTC'`).
 */
export function convertZone(
  date: DateInput,
  fromTimeZone: string,
  toTimeZone: string,
  disambiguation: DstDisambiguation = 'compatible'
): Date {
  const utcDate = isUtcZoneName(fromTimeZone)
    ? assertValidDate(date)
    : toUTC(date, fromTimeZone, disambiguation);
  if (isUtcZoneName(toTimeZone)) {
    return new Date(utcDate.getTime());
  }
  return fromUTC(utcDate, toTimeZone);
}

/**
 * Parses a wall-clock string (`'YYYY-MM-DD HH:mm:ss'`) or `{ year, month, day, ... }`
 * directly in `timeZone` into a true UTC Date without host-timezone distortion.
 */
export function parseInZone(
  wallClock: string | WallClockParts,
  timeZone: string,
  disambiguation: DstDisambiguation = 'compatible'
): Date {
  if (typeof wallClock === 'string') {
    const m = _WALL_STR_RE.exec(wallClock.trim());
    if (!m) throw new RangeError(`Invalid wall-clock string: ${wallClock}`);
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const hour = m[4] ? Number(m[4]) : 0;
    const minute = m[5] ? Number(m[5]) : 0;
    const second = m[6] ? Number(m[6]) : 0;
    const ms = m[7] ? Number(m[7].padEnd(3, '0')) : 0;
    if (month < 1 || month > 12 || day < 1 || day > daysInMonthNumber(year, month) || hour > 23 || minute > 59 || second > 59) {
      throw new RangeError(`Invalid calendar date/time: ${wallClock}`);
    }
    return resolveWallClockToUTC(year, month, day, hour, minute, second, ms, timeZone, disambiguation);
  }
  if (wallClock && typeof wallClock === 'object') {
    const year = Math.trunc(wallClock.year);
    const month = Math.trunc(wallClock.month);
    const day = Math.trunc(wallClock.day);
    const hour = Math.trunc(wallClock.hour ?? 0);
    const minute = Math.trunc(wallClock.minute ?? 0);
    const second = Math.trunc(wallClock.second ?? 0);
    const ms = Math.trunc(wallClock.ms ?? 0);
    if (month < 1 || month > 12 || day < 1 || day > daysInMonthNumber(year, month) || hour > 23 || minute > 59 || second > 59) {
      throw new RangeError('Invalid wall-clock parts');
    }
    return resolveWallClockToUTC(year, month, day, hour, minute, second, ms, timeZone, disambiguation);
  }
  throw new RangeError('Invalid wallClock input');
}

/** Returns the UTC offset in minutes East of UTC (e.g. +330 for Asia/Kolkata, -240 for EDT). */
export function getOffsetMinutes(date: DateInput, timeZone?: string): number {
  const d = assertValidDate(date);
  if (!timeZone) {
    const off = -d.getTimezoneOffset();
    return off === 0 ? 0 : off;
  }
  if (isUtcZoneName(timeZone)) return 0;
  return Math.round(getZoneOffsetMs(d, timeZone) / MS_MINUTE);
}

/** Returns a formatted UTC offset string such as `'+05:30'` or `'-0400'` (`compact = true`). */
export function getOffsetString(date: DateInput, timeZone?: string, compact = false): string {
  return formatOffsetMinutes(getOffsetMinutes(date, timeZone), compact);
}

/** Returns the runtime's local IANA timezone identifier (e.g. `'Asia/Calcutta'` or `'UTC'`). */
export function getLocalTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

/**
 * Determines whether Daylight Saving Time is active at `date` in `timeZone` (or local zone).
 * Samples all 12 months so non-standard DST schedules (including Ramadan pauses) are handled accurately.
 */
export function isDST(date: DateInput, timeZone?: string): boolean {
  const d = assertValidDate(date);
  const tz = timeZone || getLocalTimezone();
  if (isUtcZoneName(tz)) return false;

  const year = timeZone ? getZoneParts(d, tz).year : d.getFullYear();
  let minOff = Infinity;
  let maxOff = -Infinity;
  for (let m = 0; m < 12; m++) {
    const probe = new Date(Date.UTC(year, m, 15, 12, 0, 0));
    if (year >= 0 && year < 100) probe.setUTCFullYear(year);
    const off = getOffsetMinutes(probe, tz);
    if (off < minOff) minOff = off;
    if (off > maxOff) maxOff = off;
  }
  if (minOff === maxOff) return false;
  return getOffsetMinutes(d, tz) > minOff;
}

/** Finds all DST transitions (exact UTC instant & offset delta) for `year` in `timeZone`. */
export function getDSTTransitions(year: number, timeZone: string): DstTransitionsResult {
  const y = Math.trunc(year);
  if (isUtcZoneName(timeZone)) {
    return { year: y, timeZone, transitions: [], springForward: null, fallBack: null };
  }
  const yearStart = Date.UTC(y, 0, 1, 0, 0, 0);
  const yearEnd = Date.UTC(y + 1, 0, 1, 0, 0, 0);
  const step = 7 * MS_DAY;
  const transitions: DstTransition[] = [];

  let prevMs = yearStart;
  let prevOff = getOffsetMinutes(prevMs, timeZone);

  for (let curMs = yearStart + step; curMs <= yearEnd + step; curMs += step) {
    const bounded = Math.min(curMs, yearEnd);
    const curOff = getOffsetMinutes(bounded, timeZone);
    if (curOff !== prevOff) {
      let lo = prevMs;
      let hi = bounded;
      while (hi - lo > MS_SECOND) {
        const mid = Math.floor((lo + hi) / 2);
        if (getOffsetMinutes(mid, timeZone) === prevOff) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      const fromOff = getOffsetMinutes(lo, timeZone);
      const toOff = getOffsetMinutes(hi, timeZone);
      if (hi < yearEnd && fromOff !== toOff) {
        const delta = toOff - fromOff;
        transitions.push({
          at: new Date(hi),
          fromOffsetMinutes: fromOff,
          toOffsetMinutes: toOff,
          deltaMinutes: delta,
          type: delta > 0 ? 'spring-forward' : 'fall-back',
        });
      }
    }
    prevMs = bounded;
    prevOff = curOff;
    if (bounded === yearEnd) break;
  }

  let springForward: Date | null = null;
  let fallBack: Date | null = null;
  for (let i = 0; i < transitions.length; i++) {
    if (transitions[i].type === 'spring-forward' && !springForward) springForward = transitions[i].at;
    if (transitions[i].type === 'fall-back' && !fallBack) fallBack = transitions[i].at;
  }
  return { year: y, timeZone, transitions, springForward, fallBack };
}

/** Adds `amount` of `unit` directly inside `timeZone`, preserving wall-clock time across DST shifts. */
export function addInZone(date: DateInput, amount: number, unit: TimeUnit, timeZone: string): Date {
  const d = assertValidDate(date);
  const canonical = normalizeUnit(unit);
  if (canonical === 'ms') return new Date(d.getTime() + amount);
  if (canonical === 'second') return new Date(d.getTime() + amount * MS_SECOND);
  if (canonical === 'minute') return new Date(d.getTime() + amount * MS_MINUTE);
  if (canonical === 'hour') return new Date(d.getTime() + amount * MS_HOUR);

  const p = isUtcZoneName(timeZone)
    ? {
        year: d.getUTCFullYear(),
        month: d.getUTCMonth() + 1,
        day: d.getUTCDate(),
        hour: d.getUTCHours(),
        minute: d.getUTCMinutes(),
        second: d.getUTCSeconds(),
      }
    : getZoneParts(d, timeZone);
  const ms = d.getMilliseconds();
  const n = Math.trunc(amount);

  if (canonical === 'day' || canonical === 'week' || canonical === 'isoWeek') {
    const dayShift = canonical === 'day' ? n : n * 7;
    const shifted = new Date(Date.UTC(p.year, p.month - 1, p.day + dayShift));
    return resolveWallClockToUTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth() + 1,
      shifted.getUTCDate(),
      p.hour,
      p.minute,
      p.second,
      ms,
      timeZone,
      'compatible'
    );
  }

  const totalMonthsShift =
    canonical === 'month' ? n : canonical === 'quarter' ? n * 3 : n * 12;
  const targetIdx = p.month - 1 + totalMonthsShift;
  const targetYear = p.year + Math.floor(targetIdx / 12);
  const targetMonth = ((targetIdx % 12) + 12) % 12 + 1;
  const targetDay = Math.min(p.day, daysInMonthNumber(targetYear, targetMonth));
  return resolveWallClockToUTC(targetYear, targetMonth, targetDay, p.hour, p.minute, p.second, ms, timeZone, 'compatible');
}

/** Subtracts `amount` of `unit` directly inside `timeZone` across DST transitions. */
export function subInZone(date: DateInput, amount: number, unit: TimeUnit, timeZone: string): Date {
  return addInZone(date, -amount, unit, timeZone);
}

function _zoneBoundary(
  date: DateInput,
  unit: TimeUnit,
  timeZone: string,
  weekStartsOn: 0 | 1,
  isEnd: boolean
): Date {
  const d = assertValidDate(date);
  const canonical = normalizeUnit(unit);
  if (canonical === 'ms') return d;

  const p = isUtcZoneName(timeZone)
    ? {
        year: d.getUTCFullYear(),
        month: d.getUTCMonth() + 1,
        day: d.getUTCDate(),
        hour: d.getUTCHours(),
        minute: d.getUTCMinutes(),
        second: d.getUTCSeconds(),
        weekday: d.getUTCDay(),
      }
    : getZoneParts(d, timeZone);

  const disambig: DstDisambiguation = isEnd ? 'later' : 'earlier';
  let y = p.year;
  let m = p.month;
  let day = p.day;
  let hh = isEnd ? 23 : 0;
  let mm = isEnd ? 59 : 0;
  let ss = isEnd ? 59 : 0;
  const ms = isEnd ? 999 : 0;

  switch (canonical) {
    case 'year':
      m = isEnd ? 12 : 1;
      day = isEnd ? 31 : 1;
      break;
    case 'quarter': {
      const qStart = Math.floor((p.month - 1) / 3) * 3 + 1;
      m = isEnd ? qStart + 2 : qStart;
      day = isEnd ? daysInMonthNumber(y, m) : 1;
      break;
    }
    case 'month':
      day = isEnd ? daysInMonthNumber(y, m) : 1;
      break;
    case 'week':
    case 'isoWeek': {
      const startDay = canonical === 'isoWeek' ? 1 : weekStartsOn;
      const diff = (p.weekday - startDay + 7) % 7;
      const shift = isEnd ? 6 - diff : -diff;
      const shifted = new Date(Date.UTC(y, m - 1, day + shift));
      y = shifted.getUTCFullYear();
      m = shifted.getUTCMonth() + 1;
      day = shifted.getUTCDate();
      break;
    }
    case 'day':
      break;
    case 'hour':
      hh = p.hour;
      break;
    case 'minute':
      hh = p.hour;
      mm = p.minute;
      break;
    case 'second':
      hh = p.hour;
      mm = p.minute;
      ss = p.second;
      break;
  }

  return resolveWallClockToUTC(y, m, day, hh, mm, ss, ms, timeZone, disambig);
}

/** Snaps `date` to the start of `unit` in `timeZone` (host-timezone independent, DST-aware). */
export function startOfInZone(
  date: DateInput,
  unit: TimeUnit,
  timeZone: string,
  weekStartsOn: 0 | 1 = 0
): Date {
  return _zoneBoundary(date, unit, timeZone, weekStartsOn, false);
}

/** Snaps `date` to the end of `unit` in `timeZone` (host-timezone independent, DST-aware). */
export function endOfInZone(
  date: DateInput,
  unit: TimeUnit,
  timeZone: string,
  weekStartsOn: 0 | 1 = 0
): Date {
  return _zoneBoundary(date, unit, timeZone, weekStartsOn, true);
}

/** Returns true if `a` and `b` fall in the same `unit` inside `timeZone`. */
export function isSameInZone(a: DateInput, b: DateInput, unit: TimeUnit, timeZone: string): boolean {
  return startOfInZone(a, unit, timeZone).getTime() === startOfInZone(b, unit, timeZone).getTime();
}

/** Returns a fresh Date set to 00:00:00.000 UTC for the given date's UTC calendar day. */
export function startOfDayUTC(date: DateInput): Date {
  const d = toDate(date);
  if (Number.isNaN(d.getTime())) return new Date(NaN);
  const res = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
  if (d.getUTCFullYear() >= 0 && d.getUTCFullYear() < 100) res.setUTCFullYear(d.getUTCFullYear());
  return res;
}

/** Returns a fresh Date set to 23:59:59.999 UTC for the given date's UTC calendar day. */
export function endOfDayUTC(date: DateInput): Date {
  const d = toDate(date);
  if (Number.isNaN(d.getTime())) return new Date(NaN);
  const res = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));
  if (d.getUTCFullYear() >= 0 && d.getUTCFullYear() < 100) res.setUTCFullYear(d.getUTCFullYear());
  return res;
}

/** Returns all IANA timezone identifiers supported by the runtime via `Intl.supportedValuesOf`. */
export function getTimezones(): string[] {
  const intlAny = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
  if (typeof intlAny.supportedValuesOf === 'function') {
    const zones = intlAny.supportedValuesOf('timeZone');
    return zones.includes('UTC') ? zones : ['UTC', ...zones];
  }
  return _FALLBACK_TIMEZONES.slice();
}

/** Returns all IANA timezones for an ISO-3166-1 alpha-2 country code (e.g. `'US'`, `'IN'`, `'GB'`). */
export function getCountryTimezones(countryCode: string): string[] {
  if (typeof countryCode !== 'string' || !/^[A-Za-z]{2}$/.test(countryCode.trim())) return [];
  const upper = countryCode.trim().toUpperCase();
  _ensureCountryMaps();
  const cached = _countryToTzsCache?.get(upper);
  if (cached) return cached.slice();
  try {
    const loc = new Intl.Locale(`und-${upper}`) as Intl.Locale & {
      getTimeZones?: () => string[] | undefined;
    };
    const tzs = typeof loc.getTimeZones === 'function' ? loc.getTimeZones() : undefined;
    return Array.isArray(tzs) ? tzs.slice() : [];
  } catch {
    return [];
  }
}

/** Resolves the ISO-3166-1 country code and localized country name for an IANA timezone. */
export function getTimezoneCountry(timeZone: string, locale = 'en'): TimezoneCountry | null {
  if (typeof timeZone !== 'string' || !timeZone.trim()) return null;
  _ensureCountryMaps();
  let code = _tzToCountryCache?.get(timeZone);
  if (!code) {
    try {
      const canonical = getDtf('en-US', { timeZone }).resolvedOptions().timeZone;
      code = _tzToCountryCache?.get(canonical);
    } catch {
      return null;
    }
  }
  if (!code) return null;
  return {
    countryCode: code,
    countryName: _getRegionDisplayName(code, locale),
  };
}

/** Returns detailed live info (country code, offset, DST, zone names, formatted time) for an IANA timezone. */
export function getTimezoneInfo(
  timeZone: string,
  date: DateInput = new Date(),
  locale = 'en-US'
): TimezoneInfo {
  const d = assertValidDate(date);
  const canonicalTimeZone = isUtcZoneName(timeZone)
    ? 'UTC'
    : getDtf('en-US', { timeZone }).resolvedOptions().timeZone;
  const parts = isUtcZoneName(timeZone)
    ? {
        year: d.getUTCFullYear(),
        month: d.getUTCMonth() + 1,
        day: d.getUTCDate(),
        hour: d.getUTCHours(),
        minute: d.getUTCMinutes(),
        second: d.getUTCSeconds(),
      }
    : getZoneParts(d, timeZone);

  const offsetMinutes = getOffsetMinutes(d, timeZone);
  const offsetString = formatOffsetMinutes(offsetMinutes, false);
  const country = isUtcZoneName(timeZone) ? null : getTimezoneCountry(timeZone, locale);
  const formatted = `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)} ${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)}`;

  return {
    timeZone,
    canonicalTimeZone,
    countryCode: country ? country.countryCode : null,
    countryName: country ? country.countryName : null,
    offsetMinutes,
    offsetString,
    shortName: isUtcZoneName(timeZone) ? 'UTC' : _getZoneNamePart(d, timeZone, 'short', locale),
    longName: isUtcZoneName(timeZone) ? 'Coordinated Universal Time' : _getZoneNamePart(d, timeZone, 'long', locale),
    isDST: isDST(d, timeZone),
    formatted,
  };
}

/** Lists all supported IANA timezones with live offsets, country codes, DST status, and current time. */
export function listTimezones(date: DateInput = new Date(), locale = 'en-US'): TimezoneInfo[] {
  const d = assertValidDate(date);
  const zones = getTimezones();
  const out: TimezoneInfo[] = [];
  for (let i = 0; i < zones.length; i++) {
    out.push(getTimezoneInfo(zones[i], d, locale));
  }
  return out;
}

/** Lists all ISO-3166-1 countries with their country names and associated IANA timezones. */
export function listCountries(locale = 'en'): CountryTimezoneInfo[] {
  _ensureCountryMaps();
  const out: CountryTimezoneInfo[] = [];
  if (!_countryToTzsCache) return out;
  for (const [countryCode, timeZones] of _countryToTzsCache.entries()) {
    out.push({
      countryCode,
      countryName: _getRegionDisplayName(countryCode, locale),
      timeZones: timeZones.slice(),
    });
  }
  out.sort((a, b) => a.countryName.localeCompare(b.countryName, locale));
  return out;
}

export interface MeetingOverlapWindow {
  timeZone: string;
  utcHours: number[];
  localWindows: string[];
}

export interface MeetingOverlapResult {
  hasOverlap: boolean;
  utcHours: number[];
  windows: MeetingOverlapWindow[];
}

/** Finds overlapping working hours (e.g., 9..17) across multiple IANA timezones on a given date. */
export function getMeetingOverlap(
  zones: readonly string[],
  date: DateInput = new Date(),
  workStartHour = 9,
  workEndHour = 17
): MeetingOverlapResult {
  if (!Array.isArray(zones) || zones.length === 0) {
    return { hasOverlap: false, utcHours: [], windows: [] };
  }
  const d = assertValidDate(date);
  const startUtcMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0);
  const validZones = zones.map((z) => {
    if (!isUtcZoneName(z)) {
      getDtf('en-US', { timeZone: z });
    }
    return z;
  });

  const utcHours: number[] = [];
  const perZoneHours: number[][] = validZones.map(() => []);

  for (let h = 0; h < 24; h++) {
    const probe = new Date(startUtcMs + h * MS_HOUR);
    let allWork = true;
    const localHrs: number[] = [];
    for (let zi = 0; zi < validZones.length; zi++) {
      const z = validZones[zi];
      const localHour = isUtcZoneName(z) ? probe.getUTCHours() : getZoneParts(probe, z).hour;
      localHrs.push(localHour);
      const inWindow =
        workStartHour <= workEndHour
          ? localHour >= workStartHour && localHour < workEndHour
          : localHour >= workStartHour || localHour < workEndHour;
      if (!inWindow) {
        allWork = false;
        break;
      }
    }
    if (allWork) {
      utcHours.push(h);
      for (let zi = 0; zi < validZones.length; zi++) {
        perZoneHours[zi].push(localHrs[zi]);
      }
    }
  }

  const windows: MeetingOverlapWindow[] = validZones.map((tz, zi) => ({
    timeZone: tz,
    utcHours: utcHours.slice(),
    localWindows: perZoneHours[zi].map((hr) => `${pad2(hr)}:00-${pad2((hr + 1) % 24)}:00`),
  }));

  return {
    hasOverlap: utcHours.length > 0,
    utcHours,
    windows,
  };
}
