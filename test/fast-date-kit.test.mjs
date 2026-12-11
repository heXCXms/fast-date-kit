import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

import fdkDefault, {
  VERSION,
  now,
  utcNow,
  parseDate,
  fromUnix,
  fromUnixMs,
  toUnix,
  toUnixMs,
  fromISO,
  toISO,
  parseFormat,
  parseISODuration,
  toISODuration,
  cloneDate,
  isValidDate,
  today,
  tomorrow,
  yesterday,
  toTemporalInstant,
  format,
  formatUTC,
  formatInZone,
  formatIntl,
  relativeTime,
  humanizeDuration,
  countdown,
  liveRelativeTime,
  liveClock,
  formatDate,
  formatTime,
  formatDateTime,
  formatShort,
  formatLong,
  liveTimezoneList,
  formatRange,
  calendarTime,
  fromNow,
  toNow,
  formatDuration,
  toUTC,
  fromUTC,
  convertZone,
  parseInZone,
  getOffsetMinutes,
  getOffsetString,
  getLocalTimezone,
  isDST,
  getDSTTransitions,
  addInZone,
  subInZone,
  startOfInZone,
  endOfInZone,
  isSameInZone,
  startOfDayUTC,
  endOfDayUTC,
  getTimezones,
  getCountryTimezones,
  getTimezoneCountry,
  getTimezoneInfo,
  listTimezones,
  listCountries,
  getMeetingOverlap,
  addYears,
  addMonths,
  addWeeks,
  addDays,
  addHours,
  addMinutes,
  addSeconds,
  addMs,
  subTime,
  startOf,
  endOf,
  setParts,
  clampDate,
  subYears,
  subMonths,
  subWeeks,
  subDays,
  subHours,
  subMinutes,
  subSeconds,
  subMs,
  addTime,
  lowerBound,
  upperBound,
  startOfToday,
  endOfToday,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  isBefore,
  isAfter,
  isSame,
  isSameDay,
  isSameMonth,
  isSameYear,
  isBetween,
  isToday,
  isYesterday,
  isTomorrow,
  isWeekend,
  isWeekday,
  isLeapYear,
  daysInMonth,
  dayOfYear,
  weekOfYear,
  quarterOfYear,
  minDate,
  maxDate,
  isSameOrBefore,
  isSameOrAfter,
  compareDates,
  sortDates,
  closestDate,
  isPast,
  isFuture,
  isThisWeek,
  isThisMonth,
  isThisYear,
  daysInYear,
  isFirstDayOfMonth,
  isLastDayOfMonth,
  isSameWeek,
  isSameQuarter,
  diffMs,
  diffIn,
  age,
  diffBusinessDays,
  isHoliday,
  nextBusinessDay,
  prevBusinessDay,
  addBusinessDays,
  nextWeekday,
  eachDayOfInterval,
  eachWeekOfInterval,
  eachMonthOfInterval,
  eachHourOfInterval,
  intervalsOverlap,
  mergeIntervals,
  diffYears,
  diffMonths,
  diffWeeks,
  diffDays,
  diffHours,
  diffMinutes,
  diffSeconds,
  elapsedMs,
  isBusinessDay,
  clampInterval,
  getMonthGrid,
  getWeekdaysInMonth,
  duration,
  chain,
  dk,
} from '../dist/index.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);

test('parse & creation utilities + strict ISO + Temporal interop', () => {
  assert.equal(typeof VERSION, 'string');
  assert.ok(now() instanceof Date);
  assert.ok(utcNow() instanceof Date);

  const base = fromISO('2026-06-15T10:20:30.456Z');
  assert.equal(toISO(base), '2026-06-15T10:20:30.456Z');
  assert.equal(toUnix(base), Math.floor(base.getTime() / 1000));
  assert.equal(toUnixMs(base), base.getTime());
  assert.equal(fromUnix(toUnix(base)).getTime(), Math.floor(base.getTime() / 1000) * 1000);
  assert.equal(fromUnixMs(base.getTime()).getTime(), base.getTime());

  const cloned = cloneDate(base);
  assert.notEqual(cloned, base);
  assert.equal(cloned.getTime(), base.getTime());

  assert.equal(isValidDate(base), true);
  assert.equal(isValidDate('2026-02-28'), true);
  assert.equal(isValidDate(''), false);
  assert.equal(isValidDate(null), false);
  assert.equal(isValidDate(undefined), false);
  assert.equal(isValidDate(new Date('bad')), false);
  assert.equal(isValidDate(fromISO('2026-02-30')), false); // rollover rejected
  assert.equal(isValidDate(fromISO('not-iso')), false);
  assert.equal(isValidDate(parseDate('2024-02-29T00:00:00Z')), true);

  // Temporal-like & native Temporal interop
  const temporalLike = { epochMilliseconds: 1781518830456 };
  assert.equal(parseDate(temporalLike).getTime(), 1781518830456);
  if (typeof Temporal !== 'undefined') {
    const inst = Temporal.Instant.from('2026-12-03T12:00:00Z');
    assert.equal(toISO(parseDate(inst)), '2026-12-03T12:00:00.000Z');
    const pd = Temporal.PlainDate.from('2026-05-01');
    const parsedPd = parseDate(pd);
    assert.equal(parsedPd.getFullYear(), 2026);
    assert.equal(parsedPd.getMonth(), 4);
    assert.equal(parsedPd.getDate(), 1);
  }

  const td = today();
  const tm = tomorrow();
  const ys = yesterday();
  assert.equal(isToday(td), true);
  assert.equal(isTomorrow(tm), true);
  assert.equal(isYesterday(ys), true);
});

test('custom token formatting, UTC, Intl, relativeTime, humanizeDuration, countdown', () => {
  const d = fromISO('2026-07-04T15:05:09.042Z');
  assert.equal(
    formatUTC(d, 'YYYY-YY-MM-M-DD-D HH:H:mm:m:ss:s.SSS hh:h A/a [UTC]Z ZZ', 'en-US'),
    '2026-26-07-7-04-4 15:15:05:5:09:9.042 03:3 PM/pm UTC+00:00 +0000'
  );
  assert.equal(formatUTC(d, 'MMMM MMM dddd ddd dd', 'en-US'), 'July Jul Saturday Sat Sa');
  assert.equal(formatUTC(new Date('bad'), 'YYYY'), 'Invalid Date');

  // Local format check using local components
  const local = new Date(2026, 0, 5, 9, 4, 3, 7);
  assert.equal(format(local, 'YYYY-MM-DD HH:mm:ss.SSS A [ok]'), '2026-01-05 09:04:03.007 AM ok');

  // Zone formatting
  assert.equal(
    formatInZone(d, 'America/New_York', 'YYYY-MM-DD HH:mm Z ZZ', 'en-US'),
    '2026-07-04 11:05 -04:00 -0400'
  );
  assert.equal(
    formatInZone(d, 'Asia/Tokyo', 'YYYY-MM-DD HH:mm Z', 'en-US'),
    '2026-07-05 00:05 +09:00'
  );
  assert.ok(formatInZone(d, 'UTC', { year: 'numeric', month: 'short' }, 'en-US').includes('2026'));
  assert.ok(formatIntl(d, { timeZone: 'UTC', year: 'numeric' }, 'en-US').includes('2026'));

  // Relative time
  const base = fromISO('2026-06-15T12:00:00Z');
  assert.equal(relativeTime(fromISO('2026-06-15T11:57:00Z'), base, 'en-US'), '3 minutes ago');
  assert.equal(relativeTime(fromISO('2026-06-16T12:00:00Z'), base, 'en-US'), 'tomorrow');
  assert.equal(relativeTime(fromISO('2026-06-15T12:00:00Z'), base, 'en-US'), 'now');

  // Humanize duration
  assert.equal(humanizeDuration(90061000), '1 day, 1 hour, 1 minute, 1 second');
  assert.equal(humanizeDuration(90061000, { largest: 2, short: true }), '1d 1h');
  assert.equal(humanizeDuration(0), '0 seconds');

  // Countdown
  const cdFuture = countdown(fromISO('2026-06-17T15:04:05Z'), base);
  assert.equal(cdFuture.days, 2);
  assert.equal(cdFuture.hours, 3);
  assert.equal(cdFuture.minutes, 4);
  assert.equal(cdFuture.seconds, 5);
  assert.equal(cdFuture.isPast, false);
  assert.equal(cdFuture.formatted, '02d 03h 04m 05s');

  const cdPast = countdown(fromISO('2026-06-15T11:59:50Z'), base);
  assert.equal(cdPast.isPast, true);
  assert.equal(cdPast.seconds, 10);
});

test('liveRelativeTime & liveClock emit updates and stop cleanly', async () => {
  const relUpdates = [];
  const stopRel = liveRelativeTime(
    Date.now() - 5000,
    (txt) => relUpdates.push(txt),
    { intervalMs: 25, locale: 'en-US' }
  );
  assert.equal(relUpdates.length, 1);

  const clockTicks = [];
  const stopClock = liveClock(
    (txt) => clockTicks.push(txt),
    { timeZone: 'UTC', pattern: 'YYYY-MM-DD HH:mm:ss [UTC]', intervalMs: 25 }
  );
  assert.equal(clockTicks.length, 1);
  assert.ok(clockTicks[0].endsWith('UTC'));

  await new Promise((r) => setTimeout(r, 90));
  stopRel();
  stopClock();
  const relCountAfterStop = relUpdates.length;
  const clockCountAfterStop = clockTicks.length;
  assert.ok(relCountAfterStop >= 2);
  assert.ok(clockCountAfterStop >= 2);

  await new Promise((r) => setTimeout(r, 70));
  assert.equal(relUpdates.length, relCountAfterStop);
  assert.equal(clockTicks.length, clockCountAfterStop);
});

test('UTC & IANA timezone conversions, offsets, DST, and UTC day boundaries', () => {
  const jul = fromISO('2026-07-15T12:00:00Z');
  const jan = fromISO('2026-01-15T12:00:00Z');

  assert.equal(getOffsetMinutes(jul, 'Asia/Kolkata'), 330);
  assert.equal(getOffsetString(jul, 'Asia/Kolkata'), '+05:30');
  assert.equal(getOffsetString(jul, 'Asia/Kolkata', true), '+0530');
  assert.equal(getOffsetMinutes(jul, 'America/New_York'), -240);
  assert.equal(getOffsetMinutes(jan, 'America/New_York'), -300);
  assert.equal(typeof getLocalTimezone(), 'string');

  assert.equal(isDST(jul, 'America/New_York'), true);
  assert.equal(isDST(jan, 'America/New_York'), false);
  assert.equal(isDST(jul, 'Asia/Kolkata'), false);
  assert.equal(isDST(jul, 'Australia/Sydney'), false);
  assert.equal(isDST(jan, 'Australia/Sydney'), true);

  // Round-trip UTC <-> IANA wall clock (including across DST transition)
  const nyProjected = fromUTC(jul, 'America/New_York');
  assert.equal(nyProjected.getHours(), 8);
  assert.equal(toUTC(nyProjected, 'America/New_York').getTime(), jul.getTime());

  const springForward = fromISO('2026-03-08T08:30:00Z'); // 04:30 EDT in NY
  const nySpring = fromUTC(springForward, 'America/New_York');
  assert.equal(nySpring.getHours(), 4);
  assert.equal(toUTC(nySpring, 'America/New_York').getTime(), springForward.getTime());

  const tokyoWall = convertZone(jul, 'UTC', 'Asia/Tokyo');
  assert.equal(tokyoWall.getHours(), 21);
  const backToUtc = convertZone(tokyoWall, 'Asia/Tokyo', 'UTC');
  assert.equal(backToUtc.getTime(), jul.getTime());

  assert.equal(toISO(startOfDayUTC(jul)), '2026-07-15T00:00:00.000Z');
  assert.equal(toISO(endOfDayUTC(jul)), '2026-07-15T23:59:59.999Z');
});

test('immutable manipulation, clamping, and prototype-pollution safety', () => {
  const orig = new Date(2024, 1, 29, 14, 30, 15, 500); // 2024-02-29 leap day
  const origMs = orig.getTime();

  const plus1Year = addYears(orig, 1);
  assert.equal(plus1Year.getFullYear(), 2025);
  assert.equal(plus1Year.getMonth(), 1);
  assert.equal(plus1Year.getDate(), 28);
  assert.equal(orig.getTime(), origMs); // immutable

  const jan31 = new Date(2026, 0, 31, 10, 0, 0, 0);
  const feb = addMonths(jan31, 1);
  assert.equal(feb.getMonth(), 1);
  assert.equal(feb.getDate(), 28);

  assert.equal(addWeeks(jan31, 1).getDate(), 7);
  assert.equal(addDays(jan31, 3).getDate(), 3);
  assert.equal(addHours(jan31, 2).getHours(), 12);
  assert.equal(addMinutes(jan31, 45).getMinutes(), 45);
  assert.equal(addSeconds(jan31, 30).getSeconds(), 30);
  assert.equal(addMs(jan31, 250).getMilliseconds(), 250);

  const subbed = subTime(new Date(2026, 5, 15, 12, 30, 0), { days: 5, hours: 2, minutes: 30 });
  assert.equal(subbed.getDate(), 10);
  assert.equal(subbed.getHours(), 10);
  assert.equal(subbed.getMinutes(), 0);

  const qStart = startOf(new Date(2026, 4, 20, 15, 22), 'quarter');
  assert.equal(qStart.getMonth(), 3);
  assert.equal(qStart.getDate(), 1);
  assert.equal(qStart.getHours(), 0);

  const mEnd = endOf(new Date(2024, 1, 10), 'month');
  assert.equal(mEnd.getDate(), 29);
  assert.equal(mEnd.getHours(), 23);
  assert.equal(mEnd.getMilliseconds(), 999);

  // Prototype-pollution payload in setParts
  const evil = JSON.parse('{"__proto__":{"polluted":"yes"},"year":2028,"month":2,"day":29}');
  const updated = setParts(orig, evil);
  assert.equal(updated.getFullYear(), 2028);
  assert.equal(updated.getMonth(), 1);
  assert.equal(updated.getDate(), 29);
  assert.equal(({}).polluted, undefined);

  const min = new Date(2026, 0, 1);
  const max = new Date(2026, 11, 31);
  assert.equal(clampDate(new Date(2025, 5, 1), min, max).getTime(), min.getTime());
  assert.equal(clampDate(new Date(2027, 5, 1), min, max).getTime(), max.getTime());
});

test('comparison, calendar queries, diffs, age, business days & intervals', () => {
  const a = new Date(2026, 2, 10, 9, 0);
  const b = new Date(2026, 2, 10, 18, 0);
  const c = new Date(2026, 2, 15, 12, 0);

  assert.equal(isBefore(a, b), true);
  assert.equal(isBefore(a, b, 'day'), false);
  assert.equal(isAfter(c, b, 'day'), true);
  assert.equal(isSame(a, b, 'day'), true);
  assert.equal(isSameDay(a, b), true);
  assert.equal(isSameMonth(a, c), true);
  assert.equal(isSameYear(a, c), true);
  assert.equal(isBetween(b, a, c), true);
  assert.equal(isBetween(a, a, c, '()'), false);

  assert.equal(isWeekend(new Date(2026, 11, 5)), true); // Saturday
  assert.equal(isWeekday(new Date(2026, 11, 4)), true); // Friday
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(2000), true);
  assert.equal(isLeapYear(1900), false);
  assert.equal(isLeapYear(new Date(2024, 5, 1)), true);
  assert.equal(daysInMonth(2024, 2), 29);
  assert.equal(daysInMonth(new Date(2026, 1, 1)), 28);
  assert.equal(dayOfYear(new Date(2024, 11, 31)), 366);
  assert.equal(weekOfYear(new Date(2026, 0, 1)), 1);
  assert.equal(quarterOfYear(new Date(2026, 9, 1)), 4);
  assert.equal(minDate(c, a, b).getTime(), a.getTime());
  assert.equal(maxDate(c, a, b).getTime(), c.getTime());

  assert.equal(diffMs(b, a), 9 * 3600000);
  assert.equal(diffIn(c, a, 'day'), 5);
  assert.deepEqual(age(new Date(2000, 1, 29), new Date(2026, 2, 1)), {
    years: 26,
    months: 0,
    days: 0,
  });
  assert.deepEqual(age(new Date(2000, 1, 29), new Date(2026, 2, 2)), {
    years: 26,
    months: 0,
    days: 1,
  });

  // Business days: Mon 2026-12-07 -> Mon 2026-12-14 is 5 business days
  const mon1 = new Date(2026, 11, 7, 10, 0);
  const mon2 = new Date(2026, 11, 14, 10, 0);
  assert.equal(diffBusinessDays(mon1, mon2), 5);
  assert.equal(diffBusinessDays(mon2, mon1), -5);
  assert.equal(isSameDay(addBusinessDays(mon1, 5), mon2), true);
  assert.equal(isSameDay(addBusinessDays(new Date(2026, 11, 5), 1), mon1), true); // Sat + 1 biz day -> Mon
  assert.equal(isSameDay(nextWeekday(mon1, 1), mon2), true);

  assert.equal(eachDayOfInterval(new Date(2026, 0, 1), new Date(2026, 0, 5)).length, 5);
  assert.equal(eachMonthOfInterval(new Date(2026, 0, 15), new Date(2026, 3, 2)).length, 4);

  const iv1 = { start: new Date(2026, 0, 1), end: new Date(2026, 0, 5) };
  const iv2 = { start: new Date(2026, 0, 5), end: new Date(2026, 0, 10) };
  assert.equal(intervalsOverlap(iv1, iv2, false), false);
  assert.equal(intervalsOverlap(iv1, iv2, true), true);
  const merged = mergeIntervals([iv2, iv1, { start: new Date(2026, 0, 12), end: new Date(2026, 0, 14) }]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].end.getDate(), 10);
});

test('ESM subpaths, default export, CJS bundle, and Browser IIFE bundle work', async () => {
  assert.equal(fdkDefault.VERSION, VERSION);
  assert.equal(typeof fdkDefault.formatInZone, 'function');

  for (const sub of ['parse', 'format', 'timezone', 'manipulate', 'compare', 'range']) {
    const subMod = await import(`../dist/${sub}.js`);
    assert.ok(Object.keys(subMod).length > 0);
  }

  const cjs = require('../dist/fast-date-kit.cjs');
  assert.equal(cjs.VERSION, VERSION);
  assert.equal(cjs.isLeapYear(2024), true);

  const browserCode = fs.readFileSync(path.join(ROOT, 'dist', 'fast-date-kit.browser.js'), 'utf8');
  const ctx = { globalThis: {}, Intl, Date, Math, Set, Map, JSON, Object, Number, String, Array, RangeError, setTimeout, clearTimeout, setInterval, clearInterval };
  ctx.window = ctx.globalThis;
  ctx.globalThis = ctx;
  vm.runInNewContext(browserCode, ctx);
  assert.equal(ctx.FastDateKit.VERSION, VERSION);
  assert.equal(ctx.fdk.formatUTC(ctx.fdk.fromISO('2026-12-03T00:00:00Z'), 'YYYY-MM-DD'), '2026-12-03');
});

test('all timezone list, country codes, liveTimezoneList, and shortcut helpers', async () => {
  const zones = getTimezones();
  assert.ok(zones.length > 300);
  assert.ok(zones.includes('UTC'));
  assert.ok(zones.includes('America/New_York'));

  const inZones = getCountryTimezones('IN');
  assert.ok(inZones.length >= 1);
  const usZones = getCountryTimezones('us');
  assert.ok(usZones.includes('America/New_York'));

  assert.deepEqual(getTimezoneCountry('Asia/Kolkata', 'en'), {
    countryCode: 'IN',
    countryName: 'India',
  });
  assert.deepEqual(getTimezoneCountry('America/New_York', 'en'), {
    countryCode: 'US',
    countryName: 'United States',
  });

  const countries = listCountries('en');
  assert.ok(countries.length > 200);
  assert.ok(countries.some((c) => c.countryCode === 'IN' && c.countryName === 'India'));

  const info = getTimezoneInfo('Asia/Kolkata', fromISO('2026-07-15T12:00:00Z'), 'en-US');
  assert.equal(info.countryCode, 'IN');
  assert.equal(info.offsetMinutes, 330);
  assert.equal(info.offsetString, '+05:30');
  assert.equal(info.formatted, '2026-07-15 17:30:00');

  const allInfo = listTimezones(fromISO('2026-07-15T12:00:00Z'), 'en-US');
  assert.equal(allInfo.length, zones.length);

  const liveBatches = [];
  const stopTzList = liveTimezoneList(
    (rows) => liveBatches.push(rows),
    { timeZones: ['UTC', 'Asia/Kolkata', 'America/New_York'], intervalMs: 25 }
  );
  assert.equal(liveBatches.length, 1);
  assert.equal(liveBatches[0].length, 3);
  await new Promise((r) => setTimeout(r, 65));
  stopTzList();
  assert.ok(liveBatches.length >= 2);

  // Format shortcuts
  const sample = fromISO('2026-07-04T15:05:09Z');
  assert.equal(formatDate(sample, 'UTC'), '2026-07-04');
  assert.equal(formatTime(sample, 'UTC'), '15:05:09');
  assert.equal(formatDateTime(sample, 'UTC'), '2026-07-04 15:05:09');
  assert.ok(formatShort(sample, 'en-US').length > 0);
  assert.ok(formatLong(sample, 'en-US').includes('2026'));

  // Manipulate & bound shortcuts
  const d0 = new Date(2026, 5, 15, 12, 30, 0, 0);
  assert.equal(subYears(d0, 1).getFullYear(), 2025);
  assert.equal(subMonths(d0, 2).getMonth(), 3);
  assert.equal(subWeeks(d0, 1).getDate(), 8);
  assert.equal(subDays(d0, 5).getDate(), 10);
  assert.equal(subHours(d0, 2).getHours(), 10);
  assert.equal(subMinutes(d0, 15).getMinutes(), 15);
  assert.equal(subSeconds(d0, 10).getSeconds(), 50);
  assert.equal(subMs(d0, 500).getMilliseconds(), 500);
  assert.equal(addTime(d0, { days: 2, hours: 3 }).getDate(), 17);
  assert.equal(lowerBound(new Date(2026, 0, 1), new Date(2026, 5, 1)).getMonth(), 5);
  assert.equal(upperBound(new Date(2026, 11, 1), new Date(2026, 5, 1)).getMonth(), 5);
  assert.equal(startOfToday().getHours(), 0);
  assert.equal(endOfToday().getHours(), 23);
  assert.equal(startOfWeek(d0).getDay(), 0);
  assert.equal(endOfWeek(d0).getDay(), 6);
  assert.equal(startOfMonth(d0).getDate(), 1);
  assert.equal(endOfMonth(d0).getDate(), 30);
  assert.equal(startOfYear(d0).getMonth(), 0);
  assert.equal(endOfYear(d0).getMonth(), 11);

  // Compare & diff shortcuts
  const d1 = new Date(2026, 5, 10);
  const d2 = new Date(2026, 5, 20);
  assert.equal(isSameOrBefore(d1, d1, 'day'), true);
  assert.equal(isSameOrAfter(d2, d1, 'day'), true);
  assert.equal(compareDates(d1, d2), -1);
  assert.equal(sortDates([d2, d1], 'asc')[0].getDate(), 10);
  assert.equal(sortDates([d1, d2], 'desc')[0].getDate(), 20);
  assert.equal(closestDate(new Date(2026, 5, 18), [d1, d2])?.getDate(), 20);
  assert.equal(isPast(subDays(new Date(), 2)), true);
  assert.equal(isFuture(addDays(new Date(), 2)), true);
  assert.equal(isThisWeek(new Date()), true);
  assert.equal(isThisMonth(new Date()), true);
  assert.equal(isThisYear(new Date()), true);
  assert.equal(daysInYear(2024), 366);
  assert.equal(daysInYear(2026), 365);

  assert.equal(diffYears(new Date(2028, 0, 1), new Date(2026, 0, 1)), 2);
  assert.equal(diffMonths(new Date(2026, 6, 1), new Date(2026, 0, 1)), 6);
  assert.equal(diffWeeks(new Date(2026, 0, 15), new Date(2026, 0, 1)), 2);
  assert.equal(diffDays(d2, d1), 10);
  assert.equal(diffHours(addHours(d1, 5), d1), 5);
  assert.equal(diffMinutes(addMinutes(d1, 45), d1), 45);
  assert.equal(diffSeconds(addSeconds(d1, 30), d1), 30);
  assert.equal(elapsedMs(d1, d2), d2.getTime() - d1.getTime());
});

test('v1.1 DST disambiguation, zone-aware math, parseFormat, tokens, holidays, grid & fluent chaining', async () => {
  // DST Spring-Forward gap (2026-03-08 02:30 in America/New_York)
  assert.throws(() => parseInZone('2026-03-08 02:30:00', 'America/New_York', 'reject'), RangeError);
  const gapCompat = parseInZone('2026-03-08 02:30:00', 'America/New_York', 'compatible');
  assert.equal(formatInZone(gapCompat, 'America/New_York', 'HH:mm Z'), '03:30 -04:00');
  const gapEarlier = parseInZone('2026-03-08 02:30:00', 'America/New_York', 'earlier');
  assert.equal(formatInZone(gapEarlier, 'America/New_York', 'HH:mm Z'), '01:30 -05:00');

  // DST Fall-Back fold (2026-11-01 01:30 in America/New_York occurs twice!)
  assert.throws(() => parseInZone('2026-11-01 01:30:00', 'America/New_York', 'reject'), RangeError);
  const foldEarly = parseInZone('2026-11-01 01:30:00', 'America/New_York', 'earlier');
  const foldLate = parseInZone('2026-11-01 01:30:00', 'America/New_York', 'later');
  assert.equal(formatInZone(foldEarly, 'America/New_York', 'HH:mm Z'), '01:30 -04:00');
  assert.equal(formatInZone(foldLate, 'America/New_York', 'HH:mm Z'), '01:30 -05:00');
  assert.equal(foldLate.getTime() - foldEarly.getTime(), 3600000);

  // getDSTTransitions
  const tr = getDSTTransitions(2026, 'America/New_York');
  assert.equal(tr.transitions.length, 2);
  assert.equal(tr.transitions[0].type, 'spring-forward');
  assert.equal(tr.transitions[0].deltaMinutes, 60);
  assert.equal(tr.transitions[1].type, 'fall-back');
  assert.equal(tr.transitions[1].deltaMinutes, -60);
  assert.equal(getDSTTransitions(2026, 'Asia/Kolkata').transitions.length, 0);

  // Host-independent zone arithmetic across DST (23h real elapsed, wall-clock 09:00 preserved!)
  const nyBefore = parseInZone('2026-03-07 09:00:00', 'America/New_York');
  const nyAfter = addInZone(nyBefore, 1, 'day', 'America/New_York');
  assert.equal(formatInZone(nyAfter, 'America/New_York', 'YYYY-MM-DD HH:mm Z'), '2026-03-08 09:00 -04:00');
  assert.equal((nyAfter.getTime() - nyBefore.getTime()) / 3600000, 23);
  assert.equal(subInZone(nyAfter, 1, 'day', 'America/New_York').getTime(), nyBefore.getTime());

  // startOfInZone / endOfInZone / isSameInZone
  const nyStart = startOfInZone('2026-07-15T12:00:00Z', 'day', 'America/New_York');
  assert.equal(formatInZone(nyStart, 'America/New_York', 'YYYY-MM-DD HH:mm:ss.SSS Z'), '2026-07-15 00:00:00.000 -04:00');
  const nyEnd = endOfInZone('2026-07-15T12:00:00Z', 'day', 'America/New_York');
  assert.equal(formatInZone(nyEnd, 'America/New_York', 'YYYY-MM-DD HH:mm:ss.SSS Z'), '2026-07-15 23:59:59.999 -04:00');
  assert.equal(isSameInZone('2026-07-15T03:00:00Z', '2026-07-14T23:00:00Z', 'day', 'America/New_York'), true);

  // parseFormat & ISO Duration
  const pf = parseFormat('25/12/2026 04:30 PM', 'DD/MM/YYYY hh:mm A', 'UTC');
  assert.equal(toISO(pf), '2026-12-25T16:30:00.000Z');
  const pfMonthName = parseFormat('July 4, 2026 09:15', 'MMMM D, YYYY HH:mm', 'UTC');
  assert.equal(toISO(pfMonthName), '2026-07-04T09:15:00.000Z');
  assert.equal(isValidDate(parseFormat('30/02/2026', 'DD/MM/YYYY')), false);

  const dur = parseISODuration('P1Y2M3DT4H5M6.5S');
  assert.deepEqual(dur, { years: 1, months: 2, weeks: 0, days: 3, hours: 4, minutes: 5, seconds: 6, ms: 500, negative: false });
  assert.equal(toISODuration(dur), 'P1Y2M3DT4H5M6.5S');

  // Extended tokens + formatRange + calendarTime + fromNow/toNow
  const tokDate = fromISO('2026-07-03T15:05:09.000Z');
  assert.equal(formatUTC(tokDate, 'Do Q DDD W WW z'), '3rd 3 184 27 27 UTC');
  assert.ok(formatRange('2026-07-15T00:00:00Z', '2026-07-20T00:00:00Z', { dateStyle: 'medium', timeZone: 'UTC' }, 'en-US').includes('2026'));
  assert.ok(calendarTime('2026-07-15T14:30:00Z', '2026-07-15T08:00:00Z', 'en-US', 'UTC').startsWith('Today at'));
  assert.ok(calendarTime('2026-07-16T14:30:00Z', '2026-07-15T08:00:00Z', 'en-US', 'UTC').startsWith('Tomorrow at'));
  assert.equal(typeof fromNow(subDays(new Date(), 2), 'en-US'), 'string');
  assert.equal(typeof toNow(addDays(new Date(), 2), 'en-US'), 'string');

  // Holidays, UI month grid, clampInterval
  const hols = [new Date(2026, 11, 25)];
  assert.equal(isBusinessDay(new Date(2026, 11, 25), { holidays: hols }), false);
  assert.equal(diffBusinessDays(new Date(2026, 11, 24), new Date(2026, 11, 29), { holidays: hols }), 2);
  assert.equal(isSameDay(addBusinessDays(new Date(2026, 11, 24), 1, { holidays: hols }), new Date(2026, 11, 28)), true);

  const grid = getMonthGrid(2026, 12, 1);
  assert.equal(grid.length, 42);
  assert.equal(grid.filter((c) => c.isCurrentMonth).length, 31);

  const clampedIv = clampInterval(
    { start: '2026-01-01T00:00:00Z', end: '2026-12-31T00:00:00Z' },
    { start: '2026-03-01T00:00:00Z', end: '2026-06-01T00:00:00Z' }
  );
  assert.equal(toISO(clampedIv.start), '2026-03-01T00:00:00.000Z');
  assert.equal(toISO(clampedIv.end), '2026-06-01T00:00:00.000Z');

  // Fluent chaining (dk / chain + subpath ./chain)
  const seed = fromISO('2026-07-15T12:00:00Z');
  const chained = dk(seed).addDays(2).startOfInZone('day', 'America/New_York').formatInZone('America/New_York', 'YYYY-MM-DD HH:mm Z');
  assert.equal(chained, '2026-07-17 00:00 -04:00');
  assert.equal(chain(seed).add(1, 'month').month(), 8);
  assert.equal(dk(seed).isDST('America/New_York'), true);
  assert.equal(dk(seed).diffDays('2026-07-10T12:00:00Z'), 5);
  assert.equal(toISO(seed), '2026-07-15T12:00:00.000Z'); // original untouched

  const chainSub = await import('../dist/chain.js');
  assert.equal(typeof chainSub.dk, 'function');
  assert.equal(typeof chainSub.chain, 'function');
});

test('v1.2 sticky-zone/locale chaining, duration(), localized parseFormat, and new queries', () => {
  // Sticky .tz() chaining across DST spring-forward (23h elapsed, wall-clock stays 09:00)
  const springChain = dk('2026-03-07T14:00:00Z')
    .tz('America/New_York')
    .add(1, 'day')
    .format('YYYY-MM-DD HH:mm Z z');
  assert.equal(springChain, '2026-03-08 09:00 -04:00 EDT');

  // Sticky .tz() with .subtract(), .startOf(), .hour(), .date(), .isDST(), .locale()
  const nyStart = dk.tz('2026-07-15 16:45:00', 'America/New_York')
    .subtract(2, 'days')
    .startOf('day');
  assert.equal(nyStart.timeZone(), 'America/New_York');
  assert.equal(nyStart.year(), 2026);
  assert.equal(nyStart.month(), 7);
  assert.equal(nyStart.date(), 13);
  assert.equal(nyStart.hour(), 0);
  assert.equal(nyStart.isDST(), true);
  assert.equal(nyStart.format('YYYY-MM-DD HH:mm Z'), '2026-07-13 00:00 -04:00');

  // Sticky .utc() and keepLocalTime
  const utcChain = dk.utc('2026-12-03T10:00:00Z').addDays(2).set('hour', 15);
  assert.equal(utcChain.format('YYYY-MM-DD HH:mm [UTC]'), '2026-12-05 15:00 UTC');
  const kept = utcChain.tz('Asia/Tokyo', true);
  assert.equal(kept.format('YYYY-MM-DD HH:mm Z'), '2026-12-05 15:00 +09:00');

  // Constructor format parsing & static helpers
  assert.equal(dk('25/12/2026 04:30 PM', 'DD/MM/YYYY hh:mm A').utc(true).formatDateTime(), '2026-12-25 16:30:00');
  assert.equal(dk.fromFormat('25/12/2026', 'DD/MM/YYYY', 'UTC').formatDate(), '2026-12-25');
  assert.equal(dk.unix(1796313600).toUnix(), 1796313600);

  // Localized parseFormat
  const frParsed = parseFormat('15 juillet 2026', 'D MMMM YYYY', 'UTC', 'compatible', 'fr-FR');
  assert.equal(toISO(frParsed), '2026-07-15T00:00:00.000Z');

  // duration() & formatDuration()
  const durObj = duration({ hours: 2, minutes: 30 });
  assert.equal(durObj.as('minutes'), 150);
  assert.equal(durObj.toISO(), 'PT2H30M');
  assert.equal(durObj.humanize({ short: true }), '2h 30m');
  assert.equal(toISO(durObj.addTo('2026-07-15T10:00:00Z')), '2026-07-15T12:30:00.000Z');
  assert.equal(toISO(durObj.subtractFrom('2026-07-15T12:30:00Z')), '2026-07-15T10:00:00.000Z');
  assert.equal(duration('P1DT12H').as('hours'), 36);
  assert.ok(formatDuration({ hours: 1, minutes: 30 }, { locale: 'en-US' }).includes('1'));

  // Calendar queries & interval generators
  assert.equal(isFirstDayOfMonth(new Date(2026, 5, 1)), true);
  assert.equal(isLastDayOfMonth(new Date(2024, 1, 29)), true);
  assert.equal(isLastDayOfMonth(new Date(2026, 1, 28)), true);
  assert.equal(isSameWeek(new Date(2026, 11, 7), new Date(2026, 11, 11), 1), true);
  assert.equal(isSameQuarter(new Date(2026, 3, 1), new Date(2026, 5, 30)), true);

  assert.equal(eachWeekOfInterval(new Date(2026, 11, 1), new Date(2026, 11, 22), 1).length, 4);
  assert.equal(eachHourOfInterval('2026-12-03T10:00:00Z', '2026-12-03T13:00:00Z').length, 4);
  const decBiz = getWeekdaysInMonth(2026, 12, { holidays: [new Date(2026, 11, 25)] });
  assert.equal(decBiz.length, 22);
});

test('v1.3.0: business day navigation, isHoliday, getMeetingOverlap, and toTemporalInstant', () => {
  // Friday Dec 25, 2026 is a holiday -> nextBusinessDay from Thu Dec 24 skips Fri (holiday) + Sat + Sun -> Mon Dec 28
  const holidays = [new Date(2026, 11, 25)];
  assert.equal(isHoliday(new Date(2026, 11, 25, 14, 30), holidays), true);
  assert.equal(isHoliday(new Date(2026, 11, 24), holidays), false);

  const nextBiz = nextBusinessDay(new Date(2026, 11, 24), { holidays });
  assert.equal(nextBiz.getFullYear(), 2026);
  assert.equal(nextBiz.getMonth(), 11);
  assert.equal(nextBiz.getDate(), 28);

  const prevBiz = prevBusinessDay(new Date(2026, 11, 28), { holidays });
  assert.equal(prevBiz.getDate(), 24);

  // Chain counterparts
  const chainedNext = dk(new Date(2026, 11, 24)).nextBusinessDay({ holidays });
  assert.equal(chainedNext.date(), 28);
  assert.equal(dk(new Date(2026, 11, 25)).isHoliday(holidays), true);

  // getMeetingOverlap across NY + London (9..17 local -> 14:00-17:00 UTC overlap in winter)
  const overlap = getMeetingOverlap(['America/New_York', 'Europe/London'], '2026-01-15T12:00:00Z', 9, 17);
  assert.equal(overlap.hasOverlap, true);
  assert.deepEqual(overlap.utcHours, [14, 15, 16]);
  assert.equal(overlap.windows.length, 2);

  // Non-overlapping zones (e.g., Tokyo & New York 9..17)
  const noOverlap = getMeetingOverlap(['America/New_York', 'Asia/Tokyo'], '2026-01-15T12:00:00Z', 9, 17);
  assert.equal(noOverlap.hasOverlap, false);
  assert.deepEqual(noOverlap.utcHours, []);

  // toTemporalInstant: works if globalThis.Temporal exists, otherwise throws clean Error
  if (typeof globalThis.Temporal?.Instant?.fromEpochMilliseconds === 'function') {
    const inst = toTemporalInstant('2026-07-15T12:00:00Z');
    assert.ok(inst);
  } else {
    assert.throws(() => toTemporalInstant('2026-07-15T12:00:00Z'), /Temporal\.Instant/);
  }
});
