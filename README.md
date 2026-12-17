# test-kit — the four tests a single-file app needs

<!-- visual:start -->
<p align="center">
  <img src="assets/readme/card.svg" alt="test-kit: Offline-first, open source - no account, no telemetry." width="100%">
</p>
<!-- visual:end -->

<p>
<img alt="tests: 46 passing" src="docs/assets/badge-tests.svg">
<img alt="licence: PolyForm NC 1.0.0" src="docs/assets/badge-licence.svg">
<img alt="offline: no network" src="docs/assets/badge-offline.svg">
<img alt="deps: 0 runtime" src="docs/assets/badge-deps.svg">
</p>

A no-build app has no test framework to inherit, so every repository in this fleet hand-writes
the same four files — and they have diverged: measured 2026-12-14 across 211 repositories,
`test-node.js` exists in 46 repositories in 46 different builds, `tests/page-smoke.js` in 43 in 7,
`tests/page-render.js` in 37 in one, `tests/failed-save.js` in 37 in 5. This is those four, in one
file, with the incident each one was written for recorded beside it.

## Use it

```js
var T = require("./test-kit.js");

/* your own suite */
var t = T.create({ name: "my-app" });
t.ok("storage round-trips", JSON.parse(localStorage.getItem("x")) === 1);
t.eq("summary counts", t.summary().fail, 0);
process.exit(t.done());

/* and the three page tests */
var smoke = T.smoke({ root: ".", pages: ["docs/index.html"] });
var drawn = T.render({ root: ".", page: "docs/index.html" });
var saves = T.failedSave({ root: ".", page: "docs/play/index.html" });
```

## API

| Call | What it does |
|---|---|
| `T.create({ name, quiet })` | the runner: `ok`, `eq`, `near`, `throws`, `summary`, `done` (returns the exit code) |
| `T.smoke({ root, pages })` | every local `src`/`href` resolves to a file; no `src` loads off-origin |
| `T.render({ root, page, minColours, minInk })` | headless screenshot, then a PNG decode: a blank page is one colour, ink 0 |
| `T.failedSave({ root, page, JSDOM })` | click every button that writes, then click it again with a throwing `setItem` |
| `T.verdict(text, opts)` | the rule on its own — no DOM, so it can be tested without a browser |

## The four incidents

- **`page-smoke`** — a scaffold shipped with its kits in the wrong folder, and the page 404'd its own
  runtime while the build stayed green. So every local reference must resolve, and nothing may load
  off-origin.
- **`page-render`** — a landing page shipped blank: a cream rectangle with no words, and every check
  passed, because none of them rendered the page. So the page is screenshotted and the pixels counted.
- **`failed-save`** — a handler called `persist()` and then `setStatus("ok")` unconditionally, so when
  `localStorage` threw the NOT SAVED warning was overwritten and the person was told their work was
  kept. Four apps had a hand-written test for the bug and still carried it in three other handlers, so
  this finds the saving buttons by watching `setItem` and re-runs every one of them with a throwing
  `setItem`.
- **`test-node`** — the runner: no framework, a pass counter, a failure list and a non-zero exit.

## Tests

`node test-node.js` — 46 assertions, no install for the runner and the smoke test. Two of them drive a real browser and a real DOM, so this suite needs `jsdom` and a Chromium binary; the workflow installs `jsdom` and the runner's Chrome is found by name.

## Licence

PolyForm Noncommercial 1.0.0. The full text, with the Required Notice line, is in [`LICENSE`](LICENSE).
Commercial use needs a separate licence: ask.

## Security and privacy

[`SECURITY.md`](SECURITY.md) says how to report a vulnerability privately. [`PRIVACY.md`](PRIVACY.md)
says what the library collects: nothing, and it makes no network request.

## Files

```
test-kit.js        the whole kit — one file, zero runtime dependencies
test-node.js    this repository's suite
test-kit.js     the runner the suite reports into, vendored from drsamonline/test-kit at v1.0.0
docs/           the landing page and the badges
VERSION         the version this file describes
```