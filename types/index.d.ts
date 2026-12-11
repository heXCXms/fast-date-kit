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

export type DateInput = Date | number | string | TemporalLike;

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

export type BetweenInclusivity = '[]' | '[)' | '(]' | '()';
export type DstDisambiguation = 'compatible' | 'earlier' | 'later' | 'reject';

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

export interface HumanizeDurationOptions {
  largest?: number;
  conjunction?: string;
  short?: boolean;
  includeMs?: boolean;
}

export interface FormatDurationOptions extends HumanizeDurationOptions {
  locale?: string;
  style?: 'long' | 'short' | 'narrow' | 'digital';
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

export interface LiveTimezoneListOptions {
  timeZones?: readonly string[];
  countryCode?: string;
  locale?: string;
  intervalMs?: number;
  immediate?: boolean;
}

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

export interface AgeResult {
  years: number;
  months: number;
  days: number;
}

export interface DateInterval {
  start: DateInput;
  end: DateInput;
}

export interface NormalizedDateInterval {
  start: Date;
  end: Date;
}

export interface BusinessDayOptions {
  holidays?: readonly DateInput[];
  weekendDays?: readonly number[];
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

export interface CalendarCell {
  date: Date;
  year: number;
  month: number;
  day: number;
  isCurrentMonth: boolean;
  isWeekend: boolean;
  isToday: boolean;
}

export interface FastDuration {
  readonly years: number;
  readonly months: number;
  readonly weeks: number;
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
  readonly ms: number;
  totalMs(): number;
  as(unit: TimeUnit): number;
  humanize(options?: HumanizeDurationOptions): string;
  toISO(): string;
  addTo(date: DateInput): Date;
  subtractFrom(date: DateInput): Date;
}

export interface ChainInitOptions {
  format?: string;
  timeZone?: string;
  locale?: string;
  disambiguation?: DstDisambiguation;
}

/**
 * Immutable fluent wrapper with sticky IANA timezone (`.tz()`), `.utc()`, `.locale()`,
 * and full DST-safe arithmetic and formatting.
 */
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

export declare const VERSION: string;

// ============================================================================
// parse
// ============================================================================
/** Returns a fresh `Date` for the current instant. */
export declare function now(): Date;
/** Returns a fresh `Date` for the current UTC instant. */
export declare function utcNow(): Date;
/** Parses a `Date`, epoch ms, string, or `Temporal` object into an immutable `Date`. */
export declare function parseDate(input: DateInput): Date;
/** Creates a `Date` from Unix epoch seconds. */
export declare function fromUnix(seconds: number): Date;
/** Creates a `Date` from Unix epoch milliseconds. */
export declare function fromUnixMs(ms: number): Date;
/** Converts a `DateInput` to integer Unix epoch seconds. */
export declare function toUnix(input: DateInput): number;
/** Converts a `DateInput` to Unix epoch milliseconds. */
export declare function toUnixMs(input: DateInput): number;
/** Strictly parses an ISO-8601 string and rejects calendar rollover (e.g. `2026-02-30`). */
export declare function fromISO(iso: string): Date;
/** Formats a `DateInput` as an ISO-8601 UTC string. */
export declare function toISO(input: DateInput): string;
/** Strictly parses a custom formatted string (supports localized `MMM`/`MMMM` via `locale`). */
export declare function parseFormat(
  input: string,
  pattern: string,
  timeZone?: string,
  disambiguation?: DstDisambiguation,
  locale?: string
): Date;
/** Parses an ISO-8601 duration string (`'P1Y2M3DT4H5M6.5S'`). */
export declare function parseISODuration(isoDuration: string): ParsedISODuration;
/** Serializes duration fields into an ISO-8601 duration string (`'P2DT3H30M'`). */
export declare function toISODuration(duration: Partial<ParsedISODuration>): string;
/** Returns a fresh cloned `Date` without mutating the input. */
export declare function cloneDate(input: DateInput): Date;
/** Checks whether a value represents a valid date. */
export declare function isValidDate(input: unknown): boolean;
/** Returns today at `00:00:00.000` local time. */
export declare function today(): Date;
/** Returns tomorrow at `00:00:00.000` local time. */
export declare function tomorrow(): Date;
/** Returns yesterday at `00:00:00.000` local time. */
export declare function yesterday(): Date;
/** Converts a DateInput to a native `Temporal.Instant` when `Temporal` is supported in the runtime. */
export declare function toTemporalInstant(input: DateInput): unknown;

// ============================================================================
// format
// ============================================================================
/** Formats a date in local time using tokens (`YYYY`, `MMM`, `Do`, `Q`, `W`, `Z`, `[literal]`, etc.). */
export declare function format(date: DateInput, pattern?: string, locale?: string): string;
/** Formats a date in UTC using custom tokens. */
export declare function formatUTC(date: DateInput, pattern?: string, locale?: string): string;
/** Formats a date in any IANA timezone using custom tokens or `Intl.DateTimeFormatOptions`. */
export declare function formatInZone(
  date: DateInput,
  timeZone: string,
  patternOrIntlOpts?: string | Intl.DateTimeFormatOptions,
  locale?: string
): string;
/** Formats a date using a cached native `Intl.DateTimeFormat`. */
export declare function formatIntl(
  date: DateInput,
  options?: Intl.DateTimeFormatOptions,
  locale?: string
): string;
/** Shortcut to format a date as `'YYYY-MM-DD'`. */
export declare function formatDate(date: DateInput, timeZone?: string): string;
/** Shortcut to format a date as `'HH:mm:ss'`. */
export declare function formatTime(date: DateInput, timeZone?: string): string;
/** Shortcut to format a date as `'YYYY-MM-DD HH:mm:ss'`. */
export declare function formatDateTime(date: DateInput, timeZone?: string): string;
/** Shortcut for localized `Intl` short date & short time. */
export declare function formatShort(date: DateInput, locale?: string): string;
/** Shortcut for localized `Intl` long date & medium time. */
export declare function formatLong(date: DateInput, locale?: string): string;
/** Formats relative time (`'3 minutes ago'`, `'tomorrow'`) via `Intl.RelativeTimeFormat`. */
export declare function relativeTime(date: DateInput, baseDate?: DateInput, locale?: string): string;
/** Converts milliseconds into a human-readable duration string. */
export declare function humanizeDuration(ms: number, options?: HumanizeDurationOptions): string;
/** Formats milliseconds or a duration object using `Intl.DurationFormat` (when supported) or `humanizeDuration`. */
export declare function formatDuration(input: number | DurationInput, options?: FormatDurationOptions): string;
/** Computes `{ totalMs, days, hours, minutes, seconds, isPast, formatted }` countdown breakdown. */
export declare function countdown(targetDate: DateInput, nowDate?: DateInput): CountdownResult;
/** Starts a live auto-updating relative-time ticker returning `stop()`. */
export declare function liveRelativeTime(
  date: DateInput,
  onUpdate: (formatted: string, target: Date) => void,
  options?: LiveRelativeTimeOptions
): () => void;
/** Starts a live formatted clock ticker (local or IANA zone) returning `stop()`. */
export declare function liveClock(
  onTick: (formatted: string, nowDate: Date) => void,
  options?: LiveClockOptions
): () => void;
/** Streams live ticking timezone rows (with country codes, offsets, DST) returning `stop()`. */
export declare function liveTimezoneList(
  onUpdate: (zones: TimezoneInfo[], nowDate: Date) => void,
  options?: LiveTimezoneListOptions
): () => void;
/** Formats a date range natively via `Intl.DateTimeFormat.prototype.formatRange`. */
export declare function formatRange(
  start: DateInput,
  end: DateInput,
  options?: Intl.DateTimeFormatOptions,
  locale?: string
): string;
/** Formats a date in calendar style (`'Today at 2:30 PM'`, `'Tomorrow at ...'`). */
export declare function calendarTime(
  date: DateInput,
  refDate?: DateInput,
  locale?: string,
  timeZone?: string
): string;
/** Shortcut returning relative time from `date` to now. */
export declare function fromNow(date: DateInput, locale?: string): string;
/** Shortcut returning relative time from now to `date`. */
export declare function toNow(date: DateInput, locale?: string): string;

// ============================================================================
// timezone
// ============================================================================
/** Converts a wall-clock Date in `fromTimeZone` to UTC with DST gap/fold disambiguation. */
export declare function toUTC(
  date: DateInput,
  fromTimeZone?: string,
  disambiguation?: DstDisambiguation
): Date;
/** Projects a UTC instant into a Date whose local wall-clock getters match `timeZone`. */
export declare function fromUTC(date: DateInput, timeZone?: string): Date;
/** Converts a Date between two IANA timezones (or `'UTC'`). */
export declare function convertZone(
  date: DateInput,
  fromTimeZone: string,
  toTimeZone: string,
  disambiguation?: DstDisambiguation
): Date;
/** Parses wall-clock string/parts directly in `timeZone` with full DST gap/fold disambiguation. */
export declare function parseInZone(
  wallClock: string | WallClockParts,
  timeZone: string,
  disambiguation?: DstDisambiguation
): Date;
/** Returns UTC offset in minutes East of UTC (e.g. `330` for `'Asia/Kolkata'`). */
export declare function getOffsetMinutes(date: DateInput, timeZone?: string): number;
/** Returns formatted UTC offset string (`'+05:30'` or `'+0530'`). */
export declare function getOffsetString(date: DateInput, timeZone?: string, compact?: boolean): string;
/** Returns the runtime's local IANA timezone identifier. */
export declare function getLocalTimezone(): string;
/** Detects whether Daylight Saving Time is active at `date` in `timeZone`. */
export declare function isDST(date: DateInput, timeZone?: string): boolean;
/** Finds exact DST transition UTC timestamps & offset deltas for `year` in `timeZone`. */
export declare function getDSTTransitions(year: number, timeZone: string): DstTransitionsResult;
/** Adds `amount` of `unit` directly inside `timeZone`, preserving wall-clock time across DST. */
export declare function addInZone(date: DateInput, amount: number, unit: TimeUnit, timeZone: string): Date;
/** Subtracts `amount` of `unit` directly inside `timeZone` across DST. */
export declare function subInZone(date: DateInput, amount: number, unit: TimeUnit, timeZone: string): Date;
/** Snaps `date` to start of `unit` inside `timeZone` (host-timezone independent). */
export declare function startOfInZone(
  date: DateInput,
  unit: TimeUnit,
  timeZone: string,
  weekStartsOn?: 0 | 1
): Date;
/** Snaps `date` to end of `unit` inside `timeZone` (host-timezone independent). */
export declare function endOfInZone(
  date: DateInput,
  unit: TimeUnit,
  timeZone: string,
  weekStartsOn?: 0 | 1
): Date;
/** Compares whether `a` and `b` fall in the same `unit` inside `timeZone`. */
export declare function isSameInZone(
  a: DateInput,
  b: DateInput,
  unit: TimeUnit,
  timeZone: string
): boolean;
export declare function startOfDayUTC(date: DateInput): Date;
export declare function endOfDayUTC(date: DateInput): Date;
/** Returns all 400+ runtime IANA timezones via `Intl.supportedValuesOf`. */
export declare function getTimezones(): string[];
/** Returns all IANA timezones for an ISO-3166-1 alpha-2 country code (`'US'`, `'IN'`, etc.). */
export declare function getCountryTimezones(countryCode: string): string[];
/** Resolves `{ countryCode, countryName }` for any IANA timezone (including aliases). */
export declare function getTimezoneCountry(timeZone: string, locale?: string): TimezoneCountry | null;
/** Returns full live metadata (country code, offset, DST, zone names, time) for `timeZone`. */
export declare function getTimezoneInfo(timeZone: string, date?: DateInput, locale?: string): TimezoneInfo;
/** Lists all supported IANA timezones with live offsets, country codes, DST, and time. */
export declare function listTimezones(date?: DateInput, locale?: string): TimezoneInfo[];
/** Lists all ISO-3166-1 countries sorted by name with their IANA timezones. */
export declare function listCountries(locale?: string): CountryTimezoneInfo[];
/** Finds overlapping working hours (e.g. 9..17) across multiple IANA timezones on a given date. */
export declare function getMeetingOverlap(
  zones: readonly string[],
  date?: DateInput,
  workStartHour?: number,
  workEndHour?: number
): MeetingOverlapResult;

// ============================================================================
// manipulate
// ============================================================================
export declare function addYears(date: DateInput, amount: number): Date;
export declare function addMonths(date: DateInput, amount: number): Date;
export declare function addWeeks(date: DateInput, amount: number): Date;
export declare function addDays(date: DateInput, amount: number): Date;
export declare function addHours(date: DateInput, amount: number): Date;
export declare function addMinutes(date: DateInput, amount: number): Date;
export declare function addSeconds(date: DateInput, amount: number): Date;
export declare function addMs(date: DateInput, amount: number): Date;
export declare function subTime(date: DateInput, duration: DurationInput): Date;
export declare function startOf(date: DateInput, unit: TimeUnit, weekStartsOn?: 0 | 1): Date;
export declare function endOf(date: DateInput, unit: TimeUnit, weekStartsOn?: 0 | 1): Date;
export declare function setParts(date: DateInput, parts: DateParts): Date;
export declare function clampDate(date: DateInput, min: DateInput, max: DateInput): Date;
export declare function subYears(date: DateInput, amount: number): Date;
export declare function subMonths(date: DateInput, amount: number): Date;
export declare function subWeeks(date: DateInput, amount: number): Date;
export declare function subDays(date: DateInput, amount: number): Date;
export declare function subHours(date: DateInput, amount: number): Date;
export declare function subMinutes(date: DateInput, amount: number): Date;
export declare function subSeconds(date: DateInput, amount: number): Date;
export declare function subMs(date: DateInput, amount: number): Date;
export declare function addTime(date: DateInput, duration: DurationInput): Date;
export declare function lowerBound(date: DateInput, min: DateInput): Date;
export declare function upperBound(date: DateInput, max: DateInput): Date;
export declare function startOfToday(): Date;
export declare function endOfToday(): Date;
export declare function startOfWeek(date?: DateInput, weekStartsOn?: 0 | 1): Date;
export declare function endOfWeek(date?: DateInput, weekStartsOn?: 0 | 1): Date;
export declare function startOfMonth(date?: DateInput): Date;
export declare function endOfMonth(date?: DateInput): Date;
export declare function startOfYear(date?: DateInput): Date;
export declare function endOfYear(date?: DateInput): Date;

// ============================================================================
// compare
// ============================================================================
export declare function isBefore(a: DateInput, b: DateInput, unit?: TimeUnit): boolean;
export declare function isAfter(a: DateInput, b: DateInput, unit?: TimeUnit): boolean;
export declare function isSame(a: DateInput, b: DateInput, unit?: TimeUnit): boolean;
export declare function isSameDay(a: DateInput, b: DateInput): boolean;
export declare function isSameMonth(a: DateInput, b: DateInput): boolean;
export declare function isSameYear(a: DateInput, b: DateInput): boolean;
export declare function isBetween(
  date: DateInput,
  start: DateInput,
  end: DateInput,
  inclusivity?: BetweenInclusivity
): boolean;
export declare function isToday(date: DateInput): boolean;
export declare function isYesterday(date: DateInput): boolean;
export declare function isTomorrow(date: DateInput): boolean;
export declare function isWeekend(date: DateInput): boolean;
export declare function isWeekday(date: DateInput): boolean;
export declare function isLeapYear(input: DateInput | number): boolean;
export declare function daysInMonth(input: DateInput | number, month?: number): number;
export declare function dayOfYear(date: DateInput): number;
export declare function weekOfYear(date: DateInput): number;
export declare function quarterOfYear(date: DateInput): number;
export declare function minDate(...dates: DateInput[]): Date;
export declare function maxDate(...dates: DateInput[]): Date;
export declare function isSameOrBefore(a: DateInput, b: DateInput, unit?: TimeUnit): boolean;
export declare function isSameOrAfter(a: DateInput, b: DateInput, unit?: TimeUnit): boolean;
export declare function compareDates(a: DateInput, b: DateInput): -1 | 0 | 1;
export declare function sortDates(dates: readonly DateInput[], order?: 'asc' | 'desc'): Date[];
export declare function closestDate(target: DateInput, dates: readonly DateInput[]): Date | null;
export declare function isPast(date: DateInput, nowDate?: DateInput): boolean;
export declare function isFuture(date: DateInput, nowDate?: DateInput): boolean;
export declare function isThisWeek(date: DateInput): boolean;
export declare function isThisMonth(date: DateInput): boolean;
export declare function isThisYear(date: DateInput): boolean;
export declare function daysInYear(input: DateInput | number): number;
export declare function isFirstDayOfMonth(date: DateInput): boolean;
export declare function isLastDayOfMonth(date: DateInput): boolean;
export declare function isSameWeek(a: DateInput, b: DateInput, weekStartsOn?: 0 | 1): boolean;
export declare function isSameQuarter(a: DateInput, b: DateInput): boolean;

// ============================================================================
// range
// ============================================================================
export declare function isBusinessDay(date: DateInput, options?: BusinessDayOptions): boolean;
export declare function isHoliday(date: DateInput, holidays: readonly DateInput[]): boolean;
export declare function nextBusinessDay(date: DateInput, options?: BusinessDayOptions): Date;
export declare function prevBusinessDay(date: DateInput, options?: BusinessDayOptions): Date;
export declare function diffMs(a: DateInput, b: DateInput): number;
export declare function diffIn(a: DateInput, b: DateInput, unit: TimeUnit, precise?: boolean): number;
export declare function age(birthDate: DateInput, refDate?: DateInput): AgeResult;
export declare function diffBusinessDays(
  start: DateInput,
  end: DateInput,
  options?: BusinessDayOptions
): number;
export declare function addBusinessDays(
  date: DateInput,
  days: number,
  options?: BusinessDayOptions
): Date;
export declare function nextWeekday(date: DateInput, weekday: number): Date;
export declare function eachDayOfInterval(start: DateInput, end: DateInput): Date[];
export declare function eachWeekOfInterval(start: DateInput, end: DateInput, weekStartsOn?: 0 | 1): Date[];
export declare function eachMonthOfInterval(start: DateInput, end: DateInput): Date[];
export declare function eachHourOfInterval(start: DateInput, end: DateInput): Date[];
export declare function intervalsOverlap(
  a: DateInterval,
  b: DateInterval,
  inclusivity?: boolean
): boolean;
export declare function mergeIntervals(intervals: readonly DateInterval[]): NormalizedDateInterval[];
export declare function clampInterval(interval: DateInterval, bounds: DateInterval): NormalizedDateInterval;
export declare function getMonthGrid(
  year: number,
  month1To12: number,
  weekStartsOn?: 0 | 1
): CalendarCell[];
export declare function getWeekdaysInMonth(
  year: number,
  month1To12: number,
  options?: BusinessDayOptions
): Date[];
export declare function duration(input: number | DurationInput | string, unit?: TimeUnit): FastDuration;
export declare function diffYears(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffMonths(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffWeeks(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffDays(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffHours(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffMinutes(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffSeconds(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function elapsedMs(start: DateInput, end?: DateInput): number;

// ============================================================================
// chain
// ============================================================================
/** Creates a Day.js-grade sticky-timezone fluent chain (`chain(date).tz('America/New_York').addDays(1).format()`). */
export declare const chain: FastDateChainFactory;
/** Concise alias for `chain(...)` with `.tz()`, `.utc()`, `.unix()`, `.fromFormat()` helpers. */
export declare const dk: FastDateChainFactory;

export interface FastDateKit {
  readonly VERSION: string;
  now: typeof now;
  utcNow: typeof utcNow;
  parseDate: typeof parseDate;
  fromUnix: typeof fromUnix;
  fromUnixMs: typeof fromUnixMs;
  toUnix: typeof toUnix;
  toUnixMs: typeof toUnixMs;
  fromISO: typeof fromISO;
  toISO: typeof toISO;
  parseFormat: typeof parseFormat;
  parseISODuration: typeof parseISODuration;
  toISODuration: typeof toISODuration;
  cloneDate: typeof cloneDate;
  isValidDate: typeof isValidDate;
  today: typeof today;
  tomorrow: typeof tomorrow;
  yesterday: typeof yesterday;
  toTemporalInstant: typeof toTemporalInstant;
  format: typeof format;
  formatUTC: typeof formatUTC;
  formatInZone: typeof formatInZone;
  formatIntl: typeof formatIntl;
  formatDate: typeof formatDate;
  formatTime: typeof formatTime;
  formatDateTime: typeof formatDateTime;
  formatShort: typeof formatShort;
  formatLong: typeof formatLong;
  relativeTime: typeof relativeTime;
  humanizeDuration: typeof humanizeDuration;
  formatDuration: typeof formatDuration;
  countdown: typeof countdown;
  liveRelativeTime: typeof liveRelativeTime;
  liveClock: typeof liveClock;
  liveTimezoneList: typeof liveTimezoneList;
  formatRange: typeof formatRange;
  calendarTime: typeof calendarTime;
  fromNow: typeof fromNow;
  toNow: typeof toNow;
  toUTC: typeof toUTC;
  fromUTC: typeof fromUTC;
  convertZone: typeof convertZone;
  parseInZone: typeof parseInZone;
  getOffsetMinutes: typeof getOffsetMinutes;
  getOffsetString: typeof getOffsetString;
  getLocalTimezone: typeof getLocalTimezone;
  isDST: typeof isDST;
  getDSTTransitions: typeof getDSTTransitions;
  addInZone: typeof addInZone;
  subInZone: typeof subInZone;
  startOfInZone: typeof startOfInZone;
  endOfInZone: typeof endOfInZone;
  isSameInZone: typeof isSameInZone;
  startOfDayUTC: typeof startOfDayUTC;
  endOfDayUTC: typeof endOfDayUTC;
  getTimezones: typeof getTimezones;
  getCountryTimezones: typeof getCountryTimezones;
  getTimezoneCountry: typeof getTimezoneCountry;
  getTimezoneInfo: typeof getTimezoneInfo;
  listTimezones: typeof listTimezones;
  listCountries: typeof listCountries;
  getMeetingOverlap: typeof getMeetingOverlap;
  addYears: typeof addYears;
  addMonths: typeof addMonths;
  addWeeks: typeof addWeeks;
  addDays: typeof addDays;
  addHours: typeof addHours;
  addMinutes: typeof addMinutes;
  addSeconds: typeof addSeconds;
  addMs: typeof addMs;
  subTime: typeof subTime;
  startOf: typeof startOf;
  endOf: typeof endOf;
  setParts: typeof setParts;
  clampDate: typeof clampDate;
  subYears: typeof subYears;
  subMonths: typeof subMonths;
  subWeeks: typeof subWeeks;
  subDays: typeof subDays;
  subHours: typeof subHours;
  subMinutes: typeof subMinutes;
  subSeconds: typeof subSeconds;
  subMs: typeof subMs;
  addTime: typeof addTime;
  lowerBound: typeof lowerBound;
  upperBound: typeof upperBound;
  startOfToday: typeof startOfToday;
  endOfToday: typeof endOfToday;
  startOfWeek: typeof startOfWeek;
  endOfWeek: typeof endOfWeek;
  startOfMonth: typeof startOfMonth;
  endOfMonth: typeof endOfMonth;
  startOfYear: typeof startOfYear;
  endOfYear: typeof endOfYear;
  isBefore: typeof isBefore;
  isAfter: typeof isAfter;
  isSame: typeof isSame;
  isSameDay: typeof isSameDay;
  isSameMonth: typeof isSameMonth;
  isSameYear: typeof isSameYear;
  isBetween: typeof isBetween;
  isToday: typeof isToday;
  isYesterday: typeof isYesterday;
  isTomorrow: typeof isTomorrow;
  isWeekend: typeof isWeekend;
  isWeekday: typeof isWeekday;
  isLeapYear: typeof isLeapYear;
  daysInMonth: typeof daysInMonth;
  dayOfYear: typeof dayOfYear;
  weekOfYear: typeof weekOfYear;
  quarterOfYear: typeof quarterOfYear;
  minDate: typeof minDate;
  maxDate: typeof maxDate;
  isSameOrBefore: typeof isSameOrBefore;
  isSameOrAfter: typeof isSameOrAfter;
  compareDates: typeof compareDates;
  sortDates: typeof sortDates;
  closestDate: typeof closestDate;
  isPast: typeof isPast;
  isFuture: typeof isFuture;
  isThisWeek: typeof isThisWeek;
  isThisMonth: typeof isThisMonth;
  isThisYear: typeof isThisYear;
  daysInYear: typeof daysInYear;
  isFirstDayOfMonth: typeof isFirstDayOfMonth;
  isLastDayOfMonth: typeof isLastDayOfMonth;
  isSameWeek: typeof isSameWeek;
  isSameQuarter: typeof isSameQuarter;
  isBusinessDay: typeof isBusinessDay;
  isHoliday: typeof isHoliday;
  nextBusinessDay: typeof nextBusinessDay;
  prevBusinessDay: typeof prevBusinessDay;
  diffMs: typeof diffMs;
  diffIn: typeof diffIn;
  age: typeof age;
  diffBusinessDays: typeof diffBusinessDays;
  addBusinessDays: typeof addBusinessDays;
  nextWeekday: typeof nextWeekday;
  eachDayOfInterval: typeof eachDayOfInterval;
  eachWeekOfInterval: typeof eachWeekOfInterval;
  eachMonthOfInterval: typeof eachMonthOfInterval;
  eachHourOfInterval: typeof eachHourOfInterval;
  intervalsOverlap: typeof intervalsOverlap;
  mergeIntervals: typeof mergeIntervals;
  clampInterval: typeof clampInterval;
  getMonthGrid: typeof getMonthGrid;
  getWeekdaysInMonth: typeof getWeekdaysInMonth;
  duration: typeof duration;
  diffYears: typeof diffYears;
  diffMonths: typeof diffMonths;
  diffWeeks: typeof diffWeeks;
  diffDays: typeof diffDays;
  diffHours: typeof diffHours;
  diffMinutes: typeof diffMinutes;
  diffSeconds: typeof diffSeconds;
  elapsedMs: typeof elapsedMs;
  chain: typeof chain;
  dk: typeof dk;
}

declare const fastDateKit: FastDateKit;
export default fastDateKit;
