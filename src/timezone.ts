import {
  MS_MINUTE,
  assertValidDate,
  buildLocalDate,
  formatOffsetMinutes,
  getDtf,
  getZoneOffsetMs,
  getZoneParts,
  isUtcZoneName,
  pad2,
  toDate,
} from './internal/helpers.ts';
import type { DateInput } from './internal/helpers.ts';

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
    // Fallback to country code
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
 * or normalized to a fresh UTC instant when omitted) to a UTC Date.
 */
export function toUTC(date: DateInput, fromTimeZone?: string): Date {
  const d = assertValidDate(date);
  if (!fromTimeZone || isUtcZoneName(fromTimeZone)) {
    return new Date(d.getTime());
  }
  const y = d.getFullYear();
  const m = d.getMonth();
  const day = d.getDate();
  const hh = d.getHours();
  const mm = d.getMinutes();
  const ss = d.getSeconds();
  const ms = d.getMilliseconds();

  const wallUtc = new Date(Date.UTC(y, m, day, hh, mm, ss, ms));
  if (y >= 0 && y < 100) wallUtc.setUTCFullYear(y);
  const guessMs = wallUtc.getTime();

  const offset1 = getZoneOffsetMs(new Date(guessMs), fromTimeZone);
  const utc1 = guessMs - offset1;
  const offset2 = getZoneOffsetMs(new Date(utc1), fromTimeZone);
  return new Date(offset2 !== offset1 ? guessMs - offset2 : utc1);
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
 * When `fromTimeZone` is `'UTC'`, `date` is read as an epoch instant; otherwise its wall-clock
 * is interpreted in `fromTimeZone` and projected to `toTimeZone`.
 */
export function convertZone(date: DateInput, fromTimeZone: string, toTimeZone: string): Date {
  const utcDate = isUtcZoneName(fromTimeZone)
    ? assertValidDate(date)
    : toUTC(date, fromTimeZone);
  if (isUtcZoneName(toTimeZone)) {
    return new Date(utcDate.getTime());
  }
  return fromUTC(utcDate, toTimeZone);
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

/** Determines whether Daylight Saving Time is active at `date` in `timeZone` (or local zone). */
export function isDST(date: DateInput, timeZone?: string): boolean {
  const d = assertValidDate(date);
  const tz = timeZone || getLocalTimezone();
  if (isUtcZoneName(tz)) return false;

  const year = timeZone ? getZoneParts(d, tz).year : d.getFullYear();
  const jan = new Date(Date.UTC(year, 0, 1, 12, 0, 0));
  const jul = new Date(Date.UTC(year, 6, 1, 12, 0, 0));
  if (year >= 0 && year < 100) {
    jan.setUTCFullYear(year);
    jul.setUTCFullYear(year);
  }
  const janOff = getOffsetMinutes(jan, tz);
  const julOff = getOffsetMinutes(jul, tz);
  if (janOff === julOff) return false;
  const standardOff = Math.min(janOff, julOff);
  return getOffsetMinutes(d, tz) > standardOff;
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
