# CityAtlas release verification

The 2026-12-17 local release uses dataset 1a3d1dc914. All game and browser checks below passed against the production app. The [geographic report](ACCURACY.md) lists actual data limitations separately.

| Check | Local result |
|---|---|
| Clean installation and release | npm ci, npm run build and npm audit --omit=dev --audit-level=high passed. The production dependency audit reported no vulnerabilities. |
| Game rules | npm test passed 21 tests. Full marker and Pinpoint simulations and review sets covered all modes on all 15 regions and Whole World at each difficulty. |
| Set and projection tests | Coverage checks for 243 country or territory sets at three levels, duplicate names and IDs, world union, seed replay, malformed links, imports, mastery and retry handling. Projection inversion checked at 11 scale factors and five viewport sizes. |
| Production browser tests | 13 Chrome cases and 12 WebKit cases passed across the runs below. Both engines checked every expected marker pixel and one scored click on each of 48 boards. |
| Interactive play | Real browser clicks for Practice, Timed, Mastery, Review mistakes and Pinpoint. Tested third-error hint, resume, refresh, JSON backup restore, personal records, share links, country choice, dark mode, wheel and drag, dense markers in Western and Central Europe and East Asia, and offline play. |
| Portrait touch | Chrome mobile emulation at 390×844 checked a correct tap, pinch zoom, reset and double-tap zoom. WebKit ran the phone layout check. |
| Screenshots | Generated at 1440×900, 1920×1080, 1366×768 and 390×844. Reviewed the desktop and phone home and play screens, a dense board, end results, Pinpoint, dark mode and touch zoom. No broken assets or page errors were reported by the checked flows. |
| Desktop pan | Western and Central Europe Hard at 1920×1080 measured 60 animation callbacks/s in Chrome and 54 in WebKit. The respective 95th percentile intervals were 16.8 ms and 28.0 ms. No off-site requests were observed. This samples callback cadence over 1.2 seconds on this machine, not guaranteed displayed frame rates on other devices. |

## Commands

The browser tests run against the built files served at /cityatlas/ on loopback. The WebKit run used a temporary PLAYWRIGHT_BROWSERS_PATH. Replace it with a local browser install or run the installation below. The Chrome-only test uses the Chromium input protocol.

```sh
npm ci --no-audit --no-fund
npm test
npm run build
CHROME_CHANNEL=chrome npm run test:browser
CHROME_CHANNEL=chrome npm run test:browser -- tests/regions.spec.ts --repeat-each=2
CHROME_CHANNEL=chrome npm run test:browser -- tests/performance.spec.ts
npx playwright install webkit
npm run test:browser -- --browser=webkit tests/screens.spec.ts tests/play.spec.ts --grep-invert 'Touch answer' --timeout=40000
npm run test:browser -- --browser=webkit tests/regions.spec.ts tests/performance.spec.ts
npm audit --omit=dev --audit-level=high
zsh -n 'Play CityAtlas.command'
npm run preview -- --port 4173 --strictPort
```

Also checked the local index and service worker over HTTP. Ran the Python acquisition, selection, independent checks, shoreline processing, catalog, swatch, map and report scripts described in the README. Verified sources/SHA256SUMS and reproduced the selection, city JSON, swatches, map assets and audit CSV against the initial output hashes. The original shoreline download timed out. A complete upstream GMT release mirror download passed archive integrity checks and its SHA-256 was recorded. Boundary requests for separate ESH and SJM layers were unavailable. The grouped-layer checks are identified in the accuracy report.

## Still to verify outside this computer

The GitHub workflow and live public URL have not been run. Test after enabling Pages. The Finder launch action, physical iPhone home-screen installation, actual iMessage delivery, native trackpad feel and rendering across other GPU and browser combinations have not been verified. The browser tests exercise the share payload without sending a message. Geographic agreement at every possible scale cannot be guaranteed. The interactive tests sample zoom levels and simulated screens.
