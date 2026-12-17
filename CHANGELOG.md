# Changelog

## Unreleased

- **A declared test dependency, so the suite can actually run in CI.** `test-node.js` says
  "jsdom and chromium are test-only tools here", and four assertions (`failedSave`'s) need jsdom —
  but the repo declared no `package.json`, so app-builder's kit gate, which installs only "if the
  kit declares any", installed nothing and those four failed with `jsdom is not installed (pass
  opts.JSDOM)`: 42 passed, 4 failed, and the gate red on `main` since 2026-12-12. A `package.json`
  with jsdom as a `devDependency` (and `npm test` → `node test-node.js`) fixes it: 46 passed,
  0 failed, on the exact command the workflow runs. **The kit itself is still zero-dependency** —
  `test-kit.js` requires nothing, and the file header, the README and the 1.0.0 note above all stay
  true; this is the *suite's* dependency, declared where an installer can see it.

## 1.0.0 — 2026-12-16

- **First release.** The four tests a single-file app needs, in one zero-dependency file: references that resolve, a page that actually draws, a save that admits when it failed, and the runner they report into.
- **Licence: PolyForm Noncommercial 1.0.0.** The canonical text with the Required Notice line, and
  the licence is named in the README and in every source header.
- **Zero runtime dependencies.** One file, no build step, no CDN.
- **Tests.** `node test-node.js`, no install required.
