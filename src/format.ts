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
  /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DDD|DD|Do|D|dddd|ddd|dd|HH|H|hh|h|mm|m|ss|s|SSS|WW|W|Q|X|x|zzz|z|A|a|ZZ|Z/g;

function _ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

function _dayOfYearParts(year: number, month1To12: number, day: number): number {
  return Math.round((Date.UTC(year, month1To12 - 1, day) - Date.UTC(year, 0, 0)) / MS_DAY);
}

function _isoWeekParts(year: number, month1To12: number, day: number): number {
  const utc = new Date(Date.UTC(year, month1To12 - 1, day));
  if (year >= 0 && year < 100) utc.setUTCFullYear(year);
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  if (utc.getUTCFullYear() >= 0 && utc.getUTCFullYear() < 100) yearStart.setUTCFullYear(utc.getUTCFullYear());
  return Math.ceil(((utc.getTime() - yearStart.getTime()) / MS_DAY + 1) / 7);
}

function _formatZoneAbbr(date: Date, style: 'short' | 'long', locale?: string, timeZone?: string): string {
  if (timeZone === 'UTC') return style === 'short' ? 'UTC' : 'Coordinated Universal Time';
  const parts = getDtf(locale, { timeZone, timeZoneName: style }).formatToParts(date);
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].type === 'timeZoneName') return parts[i].value;
  }
  return timeZone || 'UTC';
}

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
      case 'DDD':
        return String(_dayOfYearParts(parts.year, parts.month, parts.day));
      case 'DD':
        return pad2(parts.day);
      case 'Do':
        return _ordinal(parts.day);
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
      case 'WW':
        return pad2(_isoWeekParts(parts.year, parts.month, parts.day));
      case 'W':
        return String(_isoWeekParts(parts.year, parts.month, parts.day));
      case 'Q':
        return String(Math.floor((parts.month - 1) / 3) + 1);
      case 'X':
        return String(Math.floor(date.getTime() / MS_SECOND));
      case 'x':
        return String(date.getTime());
      case 'zzz':
        return _formatZoneAbbr(date, 'long', locale, timeZone);
      case 'z':
        return _formatZoneAbbr(date, 'short', locale, timeZone);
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

/** Formats a date range natively using `Intl.DateTimeFormat.prototype.formatRange`. */
export function formatRange(
  start: DateInput,
  end: DateInput,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
  locale?: string
): string {
  const s = toDate(start);
  const e = toDate(end);
  if (!isValidRawDate(s) || !isValidRawDate(e)) return 'Invalid Date';
  const fmt = getDtf(locale, options);
  const anyFmt = fmt as Intl.DateTimeFormat & { formatRange?: (a: Date, b: Date) => string };
  if (typeof anyFmt.formatRange === 'function') {
    return s.getTime() <= e.getTime() ? anyFmt.formatRange(s, e) : anyFmt.formatRange(e, s);
  }
  return `${fmt.format(s)} – ${fmt.format(e)}`;
}

/** Formats a date relative to `refDate` in calendar style (e.g. `'Today at 2:30 PM'`, `'Tomorrow at ...'`). */
export function calendarTime(
  date: DateInput,
  refDate: DateInput = new Date(),
  locale?: string,
  timeZone?: string
): string {
  const d = toDate(date);
  const ref = toDate(refDate);
  if (!isValidRawDate(d) || !isValidRawDate(ref)) return 'Invalid Date';

  const dp = timeZone
    ? getZoneParts(d, timeZone)
    : { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  const rp = timeZone
    ? getZoneParts(ref, timeZone)
    : { year: ref.getFullYear(), month: ref.getMonth() + 1, day: ref.getDate() };

  const dayDiff = Math.round(
    (Date.UTC(dp.year, dp.month - 1, dp.day) - Date.UTC(rp.year, rp.month - 1, rp.day)) / MS_DAY
  );
  const timeStr = getDtf(locale, { timeStyle: 'short', timeZone }).format(d);

  if (dayDiff === 0 || dayDiff === 1 || dayDiff === -1) {
    const labelRaw = getRtf(locale, { numeric: 'auto' }).format(dayDiff, 'day');
    const label = labelRaw.charAt(0).toUpperCase() + labelRaw.slice(1);
    return `${label} at ${timeStr}`;
  }
  if (dayDiff > 1 && dayDiff < 7) {
    const weekday = getDtf(locale, { weekday: 'long', timeZone }).format(d);
    return `${weekday} at ${timeStr}`;
  }
  return getDtf(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(d);
}

/** Shortcut returning relative time from `date` to now (e.g. `'5 minutes ago'`). */
export function fromNow(date: DateInput, locale?: string): string {
  return relativeTime(date, new Date(), locale);
}

/** Shortcut returning relative time from now to `date` (inverse of `fromNow`). */
export function toNow(date: DateInput, locale?: string): string {
  return relativeTime(new Date(), date, locale);
}

/** Formats a millisecond count or `{ hours, minutes, ... }` duration object using `Intl.DurationFormat` (when supported) or `humanizeDuration`. */
export function formatDuration(
  input: number | {
    years?: number;
    months?: number;
    weeks?: number;
    days?: number;
    hours?: number;
    minutes?: number;
    seconds?: number;
    ms?: number;
    milliseconds?: number;
  },
  options: HumanizeDurationOptions & { locale?: string; style?: 'long' | 'short' | 'narrow' | 'digital' } = {}
): string {
  if (typeof input === 'number') {
    return humanizeDuration(input, options);
  }
  if (!input || typeof input !== 'object') return humanizeDuration(0, options);

  const intlAny = Intl as unknown as {
    DurationFormat?: new (loc?: string, opts?: { style?: string }) => {
      format: (dur: Record<string, number>) => string;
    };
  };
  const durObj: Record<string, number> = {};
  if (input.years) durObj.years = input.years;
  if (input.months) durObj.months = input.months;
  if (input.weeks) durObj.weeks = input.weeks;
  if (input.days) durObj.days = input.days;
  if (input.hours) durObj.hours = input.hours;
  if (input.minutes) durObj.minutes = input.minutes;
  if (input.seconds) durObj.seconds = input.seconds;
  const msVal = input.ms ?? input.milliseconds ?? 0;
  if (msVal) durObj.milliseconds = msVal;

  if (typeof intlAny.DurationFormat === 'function') {
    try {
      const style = options.style ?? (options.short ? 'short' : 'long');
      return new intlAny.DurationFormat(options.locale || 'en-US', { style }).format(durObj);
    } catch {
      // Fallback below
    }
  }

  const totalMs =
    (input.days || 0) * MS_DAY +
    (input.weeks || 0) * MS_DAY * 7 +
    (input.hours || 0) * MS_HOUR +
    (input.minutes || 0) * MS_MINUTE +
    (input.seconds || 0) * MS_SECOND +
    msVal;
  return humanizeDuration(totalMs, options);
}
