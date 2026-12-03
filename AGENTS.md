# fast-date-kit — Agent & Contributor Guidelines

This repository is **`fast-date-kit`**, a zero-dependency, TypeScript-first, ultra-lightweight JavaScript & TypeScript Date, Time, UTC, IANA Timezone, and Live-Formatting utility library licensed under MIT.

## Core Invariants (Always Enforce)
1. **Zero Dependencies:** Never add runtime `dependencies` or `devDependencies` to `package.json`. Build, type parity (`scripts/typecheck.mjs`), tests (`node --test`), benchmarking (`test/benchmark.mjs`), and size reporting (`scripts/build.mjs`) rely solely on Node built-ins.
2. **TypeScript Parity & Erasable TS:** Source code lives in `src/*.ts` and is compiled cleanly with Node's built-in `stripTypeScriptTypes` (`{ mode: 'strip' }`) — use only erasable TypeScript syntax (`import type`, interfaces, type aliases, annotations; no `enum` or `namespace`). Every public export in `src/*.ts` MUST have matching strict signatures in `types/index.d.ts` and re-exports in `src/index.ts`.
3. **100% Immutability & Native Intl:**
   - Never mutate caller-provided `Date` instances; always clone or create new instances.
   - Rely on native `Intl.DateTimeFormat`, `Intl.RelativeTimeFormat`, `Date.UTC`, `performance.now()`, and feature-detected optional `Temporal` interop — never bundle locale tables.
4. **Security & Privacy Hygiene:**
   - Never use `eval()`, `new Function()`, or dynamic code evaluation.
   - Guard object/option keys against `__proto__`, `constructor`, and `prototype`.
   - Never include third-party competing library names/trademarks or personal email addresses in `README.md`, `package.json`, `LICENSE`, or `docs/`.
5. **Tree-Shaking & Subpaths:**
   - Keep `"sideEffects": false` intact and verify all subpath exports (`./parse`, `./format`, `./timezone`, `./manipulate`, `./compare`, `./range`) after edits.
6. **Mandatory Verification Before Finishing Any Change:**
   - Run `npm test` (or `npm.cmd test` on Windows PowerShell) to rebuild `dist/` + `docs/cdn/` and pass typecheck + all `node --test` suites.
   - Run `npm run bench` and `npm run size` when modifying hot paths or bundle code.

## Project Skills
Use the project-specific skills inside `.agent/skills/`:
- `add-date-utility` — adding a new date/time utility across `src/`, `types/`, `test/`, and `docs/index.html`
- `performance-and-size-audit` — auditing gzip bundle size, `Intl` cache efficiency, benchmarks, and prototype-pollution safety
- `release-and-deploy` — bumping version, pushing to GitHub, publishing to npm (with OIDC provenance), and deploying to Firebase Hosting (`fast-date-kit-docs`)
