---
name: release-and-deploy
description: >-
  Use when releasing fast-date-kit to GitHub, deploying the Retro CRT Console
  and CDN to Firebase Hosting (fast-date-kit-docs), or publishing to npm via
  OIDC Trusted Publishing.
---

# Release & Deploy `fast-date-kit`

1. **Sync Version Across Files:**
   - Update `"version"` in `package.json`.
   - Update `VERSION` in `src/index.ts` (and verify `scripts/build.mjs` reads `PKG.version`).
   - Update version references/JSON-LD `"softwareVersion"` in `docs/index.html`, `examples/index.html`, and `README.md`.

2. **Verify Build, Types, Tests & Tarball:**
   ```powershell
   npm.cmd test
   npm.cmd run bench
   npm.cmd pack --dry-run
   ```
   Confirm `package.json` `"files"` packs only `dist`, `types`, `README.md`, and `LICENSE`.

3. **Push to GitHub (`heXCXms/fast-date-kit`):**
   ```powershell
   git add -A
   git commit -m "release: v<version>"
   git tag v<version>
   git push -u origin main --tags
   ```

4. **Deploy Console & CDN to Firebase Hosting (`fast-date-kit-docs`):**
   ```powershell
   npx.cmd -y firebase-tools@latest use fast-date-kit-docs
   npx.cmd -y firebase-tools@latest deploy --only hosting
   ```
   Verify `https://fast-date-kit-docs.web.app/`, `https://fast-date-kit-docs.web.app/cdn/fast-date-kit.min.js`, and `https://fast-date-kit-docs.web.app/cdn/fast-date-kit.esm.js`.

5. **Publish to npm via OIDC Trusted Publishing:**
   - Configure Trusted Publisher on `https://www.npmjs.com/package/fast-date-kit/access` for GitHub repo `heXCXms/fast-date-kit` and workflow `publish.yml`.
   - Create a GitHub Release for `v<version>` to trigger `.github/workflows/publish.yml` (`npm publish --provenance --access public`).
