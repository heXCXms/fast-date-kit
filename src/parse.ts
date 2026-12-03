import {
  MS_DAY,
  MS_SECOND,
  assertValidDate,
  buildLocalDate,
  isValidRawDate,
  toDate,
} from './internal/helpers.ts';
import type { DateInput } from './internal/helpers.ts';

const _ISO_RE =
  /^([+-]?\d{4,6})(?:-(\d{2})(?:-(\d{2}))?)?(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?)?(?:Z|([+-]\d{2}):?(\d{2}))?$/i;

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
