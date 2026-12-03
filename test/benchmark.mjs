import { performance } from 'node:perf_hooks';
import {
  addBusinessDays,
  addDays,
  diffBusinessDays,
  format,
  formatInZone,
  formatUTC,
  fromISO,
  isLeapYear,
  isSameDay,
  parseDate,
  relativeTime,
  startOf,
} from '../dist/index.js';

function bench(name, iterations, fn) {
  // Warmup
  for (let i = 0; i < Math.min(2000, iterations); i++) fn(i);
  const start = performance.now();
  for (let i = 0; i < iterations; i++) fn(i);
  const elapsedMs = performance.now() - start;
  const opsPerSec = Math.round((iterations / elapsedMs) * 1000);
  console.log(
    `${name.padEnd(28)} ${opsPerSec.toLocaleString('en-US').padStart(12)} ops/sec | ${elapsedMs.toFixed(2).padStart(7)} ms (${iterations.toLocaleString('en-US')} iters)`
  );
}

const sample = new Date('2026-07-15T14:35:22.123Z');
const sample2 = new Date('2026-07-29T09:10:00.000Z');

console.log('\nfast-date-kit Benchmark Results');
console.log('===============================');
bench('parseDate(Date)', 200000, () => parseDate(sample));
bench('fromISO(ISO)', 100000, () => fromISO('2026-07-15T14:35:22.123Z'));
bench('format(numeric tokens)', 100000, () => format(sample, 'YYYY-MM-DD HH:mm:ss'));
bench('formatUTC(numeric)', 100000, () => formatUTC(sample, 'YYYY-MM-DDTHH:mm:ss[Z]'));
bench('format(Intl month+day)', 40000, () => format(sample, 'ddd, MMM DD YYYY', 'en-US'));
bench('formatInZone(NY)', 25000, () => formatInZone(sample, 'America/New_York', 'YYYY-MM-DD HH:mm Z', 'en-US'));
bench('relativeTime(en-US)', 40000, () => relativeTime(sample, sample2, 'en-US'));
bench('addDays(sample, 14)', 200000, () => addDays(sample, 14));
bench('startOf(month)', 200000, () => startOf(sample, 'month'));
bench('isSameDay', 200000, () => isSameDay(sample, sample2));
bench('isLeapYear', 500000, () => isLeapYear(2024));
bench('diffBusinessDays', 200000, () => diffBusinessDays(sample, sample2));
bench('addBusinessDays(30)', 200000, () => addBusinessDays(sample, 30));
console.log('');
