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

export interface CalendarCell {
  date: Date;
  year: number;
  month: number;
  day: number;
  isCurrentMonth: boolean;
  isWeekend: boolean;
  isToday: boolean;
}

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

export declare const VERSION: string;

// parse
export declare function now(): Date;
export declare function utcNow(): Date;
export declare function parseDate(input: DateInput): Date;
export declare function fromUnix(seconds: number): Date;
export declare function fromUnixMs(ms: number): Date;
export declare function toUnix(input: DateInput): number;
export declare function toUnixMs(input: DateInput): number;
export declare function fromISO(iso: string): Date;
export declare function toISO(input: DateInput): string;
export declare function parseFormat(
  input: string,
  pattern: string,
  timeZone?: string,
  disambiguation?: DstDisambiguation
): Date;
export declare function parseISODuration(isoDuration: string): ParsedISODuration;
export declare function toISODuration(duration: Partial<ParsedISODuration>): string;
export declare function cloneDate(input: DateInput): Date;
export declare function isValidDate(input: unknown): boolean;
export declare function today(): Date;
export declare function tomorrow(): Date;
export declare function yesterday(): Date;

// format
export declare function format(date: DateInput, pattern?: string, locale?: string): string;
export declare function formatUTC(date: DateInput, pattern?: string, locale?: string): string;
export declare function formatInZone(
  date: DateInput,
  timeZone: string,
  patternOrIntlOpts?: string | Intl.DateTimeFormatOptions,
  locale?: string
): string;
export declare function formatIntl(
  date: DateInput,
  options?: Intl.DateTimeFormatOptions,
  locale?: string
): string;
export declare function formatDate(date: DateInput, timeZone?: string): string;
export declare function formatTime(date: DateInput, timeZone?: string): string;
export declare function formatDateTime(date: DateInput, timeZone?: string): string;
export declare function formatShort(date: DateInput, locale?: string): string;
export declare function formatLong(date: DateInput, locale?: string): string;
export declare function relativeTime(date: DateInput, baseDate?: DateInput, locale?: string): string;
export declare function humanizeDuration(ms: number, options?: HumanizeDurationOptions): string;
export declare function countdown(targetDate: DateInput, nowDate?: DateInput): CountdownResult;
export declare function liveRelativeTime(
  date: DateInput,
  onUpdate: (formatted: string, target: Date) => void,
  options?: LiveRelativeTimeOptions
): () => void;
export declare function liveClock(
  onTick: (formatted: string, nowDate: Date) => void,
  options?: LiveClockOptions
): () => void;
export declare function liveTimezoneList(
  onUpdate: (zones: TimezoneInfo[], nowDate: Date) => void,
  options?: LiveTimezoneListOptions
): () => void;
export declare function formatRange(
  start: DateInput,
  end: DateInput,
  options?: Intl.DateTimeFormatOptions,
  locale?: string
): string;
export declare function calendarTime(
  date: DateInput,
  refDate?: DateInput,
  locale?: string,
  timeZone?: string
): string;
export declare function fromNow(date: DateInput, locale?: string): string;
export declare function toNow(date: DateInput, locale?: string): string;

// timezone
export declare function toUTC(
  date: DateInput,
  fromTimeZone?: string,
  disambiguation?: DstDisambiguation
): Date;
export declare function fromUTC(date: DateInput, timeZone?: string): Date;
export declare function convertZone(
  date: DateInput,
  fromTimeZone: string,
  toTimeZone: string,
  disambiguation?: DstDisambiguation
): Date;
export declare function parseInZone(
  wallClock: string | WallClockParts,
  timeZone: string,
  disambiguation?: DstDisambiguation
): Date;
export declare function getOffsetMinutes(date: DateInput, timeZone?: string): number;
export declare function getOffsetString(date: DateInput, timeZone?: string, compact?: boolean): string;
export declare function getLocalTimezone(): string;
export declare function isDST(date: DateInput, timeZone?: string): boolean;
export declare function getDSTTransitions(year: number, timeZone: string): DstTransitionsResult;
export declare function addInZone(date: DateInput, amount: number, unit: TimeUnit, timeZone: string): Date;
export declare function subInZone(date: DateInput, amount: number, unit: TimeUnit, timeZone: string): Date;
export declare function startOfInZone(
  date: DateInput,
  unit: TimeUnit,
  timeZone: string,
  weekStartsOn?: 0 | 1
): Date;
export declare function endOfInZone(
  date: DateInput,
  unit: TimeUnit,
  timeZone: string,
  weekStartsOn?: 0 | 1
): Date;
export declare function isSameInZone(
  a: DateInput,
  b: DateInput,
  unit: TimeUnit,
  timeZone: string
): boolean;
export declare function startOfDayUTC(date: DateInput): Date;
export declare function endOfDayUTC(date: DateInput): Date;
export declare function getTimezones(): string[];
export declare function getCountryTimezones(countryCode: string): string[];
export declare function getTimezoneCountry(timeZone: string, locale?: string): TimezoneCountry | null;
export declare function getTimezoneInfo(timeZone: string, date?: DateInput, locale?: string): TimezoneInfo;
export declare function listTimezones(date?: DateInput, locale?: string): TimezoneInfo[];
export declare function listCountries(locale?: string): CountryTimezoneInfo[];

// manipulate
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

// compare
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

// range
export declare function isBusinessDay(date: DateInput, options?: BusinessDayOptions): boolean;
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
export declare function eachMonthOfInterval(start: DateInput, end: DateInput): Date[];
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
export declare function diffYears(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffMonths(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffWeeks(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffDays(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffHours(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffMinutes(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function diffSeconds(a: DateInput, b: DateInput, precise?: boolean): number;
export declare function elapsedMs(start: DateInput, end?: DateInput): number;

// chain
export declare function chain(input?: DateInput | FastDateChain): FastDateChain;
export declare function dk(input?: DateInput | FastDateChain): FastDateChain;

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
  isBusinessDay: typeof isBusinessDay;
  diffMs: typeof diffMs;
  diffIn: typeof diffIn;
  age: typeof age;
  diffBusinessDays: typeof diffBusinessDays;
  addBusinessDays: typeof addBusinessDays;
  nextWeekday: typeof nextWeekday;
  eachDayOfInterval: typeof eachDayOfInterval;
  eachMonthOfInterval: typeof eachMonthOfInterval;
  intervalsOverlap: typeof intervalsOverlap;
  mergeIntervals: typeof mergeIntervals;
  clampInterval: typeof clampInterval;
  getMonthGrid: typeof getMonthGrid;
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
