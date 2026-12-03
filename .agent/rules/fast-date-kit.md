---
trigger: always_on
---

# fast-date-kit Engineering Rules

- **Zero dependencies:** Keep `package.json` free of `dependencies` and `devDependencies`. Use only Node built-ins.
- **Erasable TypeScript:** Only use TypeScript syntax supported by `node:module` `stripTypeScriptTypes(..., { mode: 'strip' })`.
- **100% Immutable:** Never mutate input `Date` objects. Always clone via `parseDate` / `new Date(ms)`.
- **Native Intl First:** Use cached `Intl.DateTimeFormat` and `Intl.RelativeTimeFormat` instances instead of static locale tables; support optional `Temporal` objects via feature detection.
- **Security & Brand Hygiene:** No `eval()`, no `new Function()`, guard `__proto__`/`constructor`/`prototype`, no personal emails, and no third-party library names/trademarks in docs, metadata, or comments.
- **Type & Export Parity:** Keep `src/*.ts`, `src/index.ts`, and `types/index.d.ts` in 100% sync (`scripts/typecheck.mjs`).
- **Verify Every Edit:** Run `npm.cmd test` (build + typecheck + `node --test`) and ensure `docs/cdn/` and `examples/index.html` stay updated.
