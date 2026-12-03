import {
  MS_DAY,
  MS_HOUR,
  MS_MINUTE,
  MS_SECOND,
  formatOffsetMinutes,
  getDtf,
  getRtf,
  getZoneOffsetMs,
  getZoneParts,
  isValidRawDate,
  pad2,
  pad3,
  pad4Year,
  toDate,
} from './internal/helpers.ts';
import type { DateInput, ZoneParts } from './internal/helpers.ts';
import { getCountryTimezones, getTimezoneInfo, listTimezones } from './timezone.ts';
import type { TimezoneInfo } from './timezone.ts';

export interface LiveTimezoneListOptions {
  timeZones?: readonly string[];
  countryCode?: string;
  locale?: string;
  intervalMs?: number;
  immediate?: boolean;
}

export interface HumanizeDurationOptions {
  largest?: number;
  conjunction?: string;
  short?: boolean;
  includeMs?: boolean;
}

export interface CountdownResult {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
  formatted: string;
}

export interface LiveRelativeTimeOptions {
  baseDate?: DateInput;
  locale?: string;
  intervalMs?: number;
  immediate?: boolean;
}

export interface LiveClockOptions {
  pattern?: string;
  timeZone?: string;
  locale?: string;
  intervalMs?: number;
  immediate?: boolean;
}

const _TOKEN_RE =
  /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd|dd|HH|H|hh|h|mm|m|ss|s|SSS|A|a|ZZ|Z/g;

function _formatWithParts(
  date: Date,
  parts: ZoneParts,
  offsetMinutes: number,
  pattern: string,
  locale?: string,
  timeZone?: string
): string {
  const ms = date.getMilliseconds();
  const h24 = parts.hour;
  const h12 = h24 % 12 || 12;

  return pattern.replace(_TOKEN_RE, (token, escaped) => {
    if (escaped !== undefined) return escaped;
    switch (token) {
      case 'YYYY':
        return pad4Year(parts.year);
      case 'YY':
        return pad2(Math.abs(parts.year) % 100);
      case 'MMMM':
        return getDtf(locale, { month: 'long', timeZone }).format(date);
      case 'MMM':
        return getDtf(locale, { month: 'short', timeZone }).format(date);
      case 'MM':
        return pad2(parts.month);
      case 'M':
        return String(parts.month);
      case 'DD':
        return pad2(parts.day);
      case 'D':
        return String(parts.day);
      case 'dddd':
        return getDtf(locale, { weekday: 'long', timeZone }).format(date);
      case 'ddd':
        return getDtf(locale, { weekday: 'short', timeZone }).format(date);
      case 'dd':
        return getDtf(locale, { weekday: 'short', timeZone }).format(date).slice(0, 2);
      case 'HH':
        return pad2(h24);
      case 'H':
        return String(h24);
      case 'hh':
        return pad2(h12);
      case 'h':
        return String(h12);
      case 'mm':
        return pad2(parts.minute);
      case 'm':
        return String(parts.minute);
      case 'ss':
        return pad2(parts.second);
      case 's':
        return String(parts.second);
      case 'SSS':
        return pad3(ms);
      case 'A':
        return h24 < 12 ? 'AM' : 'PM';
      case 'a':
        return h24 < 12 ? 'am' : 'pm';
      case 'Z':
        return formatOffsetMinutes(offsetMinutes, false);
      case 'ZZ':
        return formatOffsetMinutes(offsetMinutes, true);
      default:
        return token;
    }
  });
}

/** Formats a Date in the local timezone using custom tokens and native Intl month/weekday names. */
export function format(
  date: DateInput,
  pattern = 'YYYY-MM-DD HH:mm:ss',
  locale?: string
): string {
  const d = toDate(date);
  if (!isValidRawDate(d)) return 'Invalid Date';
  const parts: ZoneParts = {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
    hour: d.getHours(),
    minute: d.getMinutes(),
    second: d.getSeconds(),
    weekday: d.getDay(),
  };
  const offsetMinutes = -d.getTimezoneOffset();
  return _formatWithParts(d, parts, offsetMinutes, pattern, locale, undefined);
}

/** Formats a Date in UTC using custom tokens. */
export function formatUTC(
  date: DateInput,
  pattern = 'YYYY-MM-DDTHH:mm:ss[Z]',
  locale?: string
): string {
  const d = toDate(date);
  if (!isValidRawDate(d)) return 'Invalid Date';
  const parts: ZoneParts = {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
    weekday: d.getUTCDay(),
  };
  return _formatWithParts(d, parts, 0, pattern, locale, 'UTC');
}

/** Formats a Date in an IANA timezone using either a custom token pattern or Intl.DateTimeFormatOptions. */
export function formatInZone(
  date: DateInput,
  timeZone: string,
  patternOrIntlOpts?: string | Intl.DateTimeFormatOptions,
  locale?: string
): string {
  const d = toDate(date);
  if (!isValidRawDate(d)) return 'Invalid Date';
  if (typeof patternOrIntlOpts === 'string') {
    const parts = getZoneParts(d, timeZone);
    const offsetMinutes = Math.round(getZoneOffsetMs(d, timeZone) / MS_MINUTE);
    return _formatWithParts(d, parts, offsetMinutes, patternOrIntlOpts, locale, timeZone);
  }
  return getDtf(locale, { ...(patternOrIntlOpts || {}), timeZone }).format(d);
}

/** Formats a Date using a cached native `Intl.DateTimeFormat`. */
export function formatIntl(
  date: DateInput,
  options?: Intl.DateTimeFormatOptions,
  locale?: string
): string {
  const d = toDate(date);
  if (!isValidRawDate(d)) return 'Invalid Date';
  return getDtf(locale, options || {}).format(d);
}

/** Formats relative time (e.g. `'3 minutes ago'`, `'tomorrow'`) using `Intl.RelativeTimeFormat`. */
export function relativeTime(
  date: DateInput,
  baseDate: DateInput = new Date(),
  locale?: string
): string {
  const d = toDate(date);
  const base = toDate(baseDate);
  if (!isValidRawDate(d) || !isValidRawDate(base)) return 'Invalid Date';

  const diffMs = d.getTime() - base.getTime();
  const absSec = Math.abs(diffMs) / MS_SECOND;
  const rtf = getRtf(locale, { numeric: 'auto' });

  let value: number;
  let unit: Intl.RelativeTimeFormatUnit;

  if (absSec < 45) {
    value = Math.round(diffMs / MS_SECOND);
    unit = 'second';
  } else if (absSec < 2700) {
    value = Math.round(diffMs / MS_MINUTE);
    unit = 'minute';
  } else if (absSec < 79200) {
    value = Math.round(diffMs / MS_HOUR);
    unit = 'hour';
  } else {
    const absDays = absSec / 86400;
    if (absDays < 7) {
      value = Math.round(diffMs / MS_DAY);
      unit = 'day';
    } else if (absDays < 28) {
      value = Math.round(diffMs / (MS_DAY * 7));
      unit = 'week';
    } else if (absDays < 320) {
      value = Math.round(diffMs / (MS_DAY * 30.436875));
      unit = 'month';
    } else {
      value = Math.round(diffMs / (MS_DAY * 365.2425));
      unit = 'year';
    }
  }

  return rtf.format(value === 0 ? 0 : value, unit);
}

/** Converts a millisecond duration into a clean human-readable string. */
export function humanizeDuration(
  ms: number,
  options: HumanizeDurationOptions = {}
): string {
  if (!Number.isFinite(ms)) return '0 seconds';
  const short = options.short === true;
  const includeMs = options.includeMs === true;
  const largest = typeof options.largest === 'number' && options.largest > 0 ? options.largest : Infinity;
  const conjunction = options.conjunction ?? (short ? ' ' : ', ');

  const sign = ms < 0 ? '-' : '';
  let rem = Math.abs(Math.trunc(ms));
  if (rem === 0) return short ? '0s' : '0 seconds';

  const units: Array<[string, string, number]> = [
    ['day', 'd', MS_DAY],
    ['hour', 'h', MS_HOUR],
    ['minute', 'm', MS_MINUTE],
    ['second', 's', MS_SECOND],
  ];
  if (includeMs) units.push(['millisecond', 'ms', 1]);

  const parts: string[] = [];
  for (let i = 0; i < units.length; i++) {
    const [longName, shortName, size] = units[i];
    const count = Math.floor(rem / size);
    if (count > 0) {
      rem -= count * size;
      parts.push(short ? `${count}${shortName}` : `${count} ${longName}${count === 1 ? '' : 's'}`);
      if (parts.length >= largest) break;
    }
  }

  if (parts.length === 0) {
    return short ? `${rem}ms` : `${rem} millisecond${rem === 1 ? '' : 's'}`;
  }
  return sign + parts.join(conjunction);
}

/** Computes an immutable countdown breakdown between `targetDate` and `nowDate`. */
export function countdown(
  targetDate: DateInput,
  nowDate: DateInput = new Date()
): CountdownResult {
  const target = toDate(targetDate);
  const base = toDate(nowDate);
  if (!isValidRawDate(target) || !isValidRawDate(base)) {
    return {
      totalMs: NaN,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isPast: false,
      formatted: '00d 00h 00m 00s',
    };
  }
  const totalMs = target.getTime() - base.getTime();
  const isPast = totalMs < 0;
  let rem = Math.floor(Math.abs(totalMs) / MS_SECOND);
  const days = Math.floor(rem / 86400);
  rem -= days * 86400;
  const hours = Math.floor(rem / 3600);
  rem -= hours * 3600;
  const minutes = Math.floor(rem / 60);
  const seconds = rem - minutes * 60;
  const formatted = `${pad2(days)}d ${pad2(hours)}h ${pad2(minutes)}m ${pad2(seconds)}s`;
  return { totalMs, days, hours, minutes, seconds, isPast, formatted };
}

/** Starts a live auto-updating relative-time ticker and returns a `stop()` cleanup function. */
export function liveRelativeTime(
  date: DateInput,
  onUpdate: (formatted: string, target: Date) => void,
  options: LiveRelativeTimeOptions = {}
): () => void {
  const target = toDate(date);
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const getNextDelay = (): number => {
    if (typeof options.intervalMs === 'number' && options.intervalMs > 0) {
      return options.intervalMs;
    }
    const base = options.baseDate !== undefined ? toDate(options.baseDate) : new Date();
    const absMs = Math.abs(target.getTime() - base.getTime());
    if (absMs < MS_MINUTE) return MS_SECOND;
    if (absMs < MS_HOUR) return 15000;
    return MS_MINUTE;
  };

  const emit = (): void => {
    if (stopped) return;
    const base = options.baseDate !== undefined ? toDate(options.baseDate) : new Date();
    onUpdate(relativeTime(target, base, options.locale), new Date(target.getTime()));
  };

  const scheduleNext = (): void => {
    if (stopped) return;
    timer = setTimeout(() => {
      if (stopped) return;
      emit();
      scheduleNext();
    }, getNextDelay());
  };

  if (options.immediate !== false) emit();
  scheduleNext();

  return () => {
    stopped = true;
    if (timer !== undefined) clearTimeout(timer);
  };
}

/** Starts a live formatted clock ticker (local or IANA timezone) and returns a `stop()` cleanup function. */
export function liveClock(
  onTick: (formatted: string, nowDate: Date) => void,
  options: LiveClockOptions = {}
): () => void {
  const pattern = options.pattern ?? 'YYYY-MM-DD HH:mm:ss';
  const intervalMs = typeof options.intervalMs === 'number' && options.intervalMs > 0 ? options.intervalMs : MS_SECOND;
  let stopped = false;

  const tick = (): void => {
    if (stopped) return;
    const current = new Date();
    const out = options.timeZone
      ? formatInZone(current, options.timeZone, pattern, options.locale)
      : format(current, pattern, options.locale);
    onTick(out, current);
  };

  if (options.immediate !== false) tick();
  const timer = setInterval(tick, intervalMs);

  return () => {
    stopped = true;
    clearInterval(timer);
  };
}

/** Shortcut to format a Date as `'YYYY-MM-DD'` (local, or in `timeZone` when provided). */
export function formatDate(date: DateInput, timeZone?: string): string {
  return timeZone ? formatInZone(date, timeZone, 'YYYY-MM-DD') : format(date, 'YYYY-MM-DD');
}

/** Shortcut to format a Date as `'HH:mm:ss'` (local, or in `timeZone` when provided). */
export function formatTime(date: DateInput, timeZone?: string): string {
  return timeZone ? formatInZone(date, timeZone, 'HH:mm:ss') : format(date, 'HH:mm:ss');
}

/** Shortcut to format a Date as `'YYYY-MM-DD HH:mm:ss'` (local, or in `timeZone` when provided). */
export function formatDateTime(date: DateInput, timeZone?: string): string {
  return timeZone
    ? formatInZone(date, timeZone, 'YYYY-MM-DD HH:mm:ss')
    : format(date, 'YYYY-MM-DD HH:mm:ss');
}

/** Shortcut to format a Date using `Intl.DateTimeFormat` short date & time style. */
export function formatShort(date: DateInput, locale?: string): string {
  return formatIntl(date, { dateStyle: 'short', timeStyle: 'short' }, locale);
}

/** Shortcut to format a Date using `Intl.DateTimeFormat` long date & medium time style. */
export function formatLong(date: DateInput, locale?: string): string {
  return formatIntl(date, { dateStyle: 'long', timeStyle: 'medium' }, locale);
}

/** Starts a live ticking list of timezones (with country codes, offsets, DST & local time) and returns `stop()`. */
export function liveTimezoneList(
  onUpdate: (zones: TimezoneInfo[], nowDate: Date) => void,
  options: LiveTimezoneListOptions = {}
): () => void {
  const intervalMs = typeof options.intervalMs === 'number' && options.intervalMs > 0 ? options.intervalMs : MS_SECOND;
  const locale = options.locale ?? 'en-US';
  let stopped = false;

  const targetZones = options.timeZones
    ? options.timeZones.slice()
    : options.countryCode
      ? getCountryTimezones(options.countryCode)
      : null;

  const emit = (): void => {
    if (stopped) return;
    const nowDate = new Date();
    const rows = targetZones
      ? targetZones.map((tz) => getTimezoneInfo(tz, nowDate, locale))
      : listTimezones(nowDate, locale);
    onUpdate(rows, nowDate);
  };

  if (options.immediate !== false) emit();
  const timer = setInterval(emit, intervalMs);

  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
