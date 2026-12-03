---
name: performance-and-size-audit
description: >-
  Use when auditing fast-date-kit bundle sizes, hot-path performance, Intl cache
  behavior, prototype-pollution safety, or zero-dependency compliance.
---

# Performance, Size & Security Audit

1. **Bundle Size Check:**
   - Run `npm.cmd run size` and review per-module raw/min/gzip bytes and total bundle size.
   - Verify `"sideEffects": false` and subpath imports (`./parse`, `./format`, `./timezone`, `./manipulate`, `./compare`, `./range`) stay lean without cross-module bloat.

2. **Hot-Path Performance:**
   - Run `npm.cmd run bench` and verify high-frequency operations (`format`, `formatUTC`, `parseDate`, `addDays`, `isSameDay`, `diffBusinessDays`) maintain high throughput using `performance.now()`.
   - Ensure `Intl.DateTimeFormat` and `Intl.RelativeTimeFormat` instances are reused via bounded caches in `src/internal/helpers.ts` instead of recreated per call.
   - Ensure regexes are precompiled at module scope.

3. **Security & Hygiene Audit:**
   - Verify `scripts/typecheck.mjs` passes with zero `eval`/`new Function` matches.
   - Verify `isSafeKey()` protects option/parts parsing against `__proto__`, `constructor`, and `prototype`.
   - Confirm zero `dependencies` and `devDependencies` in `package.json`, no personal email addresses, and no third-party trademarks in `README.md` or `docs/`.
