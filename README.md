# CityAtlas

A static city-location game. The source, geographic inputs, tests and release files are independent of any other project. The app uses React, TypeScript, Vite, D3 zoom and two high-DPI canvas layers. The release includes the fonts and vector maps. No API keys, backend, analytics or account are needed.

## Play on this Mac

Double-click **Play CityAtlas.command**. Leave Terminal open during play. Press Control-C to stop the local preview. If the preview is already running, visit [CityAtlas on this Mac](http://127.0.0.1:4173/). Opening index.html directly from Finder would prevent browser loading of local map files.

The initial play screen lets you select a region on the map or in the directory. The **Countries** tab has 243 choices. The world button selects all regions. Use the mode selector to choose Practice, Timed, Mastery, Review mistakes or Pinpoint.

Scroll or pinch to zoom around your pointer, drag to pan and double-click or double-tap to zoom in. Use + and − to zoom, arrow keys to pan and 0 to reset. Ambiguous taps zoom without scoring. A gold ring appears after three incorrect guesses. Press Escape or the back arrow to save and leave a round. Use Settings for labels, sound, distance units and JSON backups.

## Publish for free

The [GitHub Pages instructions](docs/DEPLOY.md) walk through enabling the included [deployment workflow](.github/workflows/pages.yml). GitHub Actions runs the tests, builds and publishes only dist. The public URL can be sent to anyone. A link made on localhost works only on the same computer.

## Scores, records and challenges

- Practice and Timed ask every selected city once in shuffled order. A miss keeps the same prompt. Correct guesses advance immediately. Mastery stops at the first miss. Accuracy is first-try finds divided by questions attempted. A perfect score requires all answers to be correct. Display percentages round to whole numbers with nonperfect scores capped at 99%.
- A city becomes mastered after three clean first attempts in separate rounds. Progress is keyed by GeoNames ID, including across regional, country and world games. A miss marks the target for review. Review prioritizes the number of missed encounters and shuffles ties. A clean identification retires a review item. Repeated errors on one city count as separate mistakes on results but one missed encounter in city history.
- The region and difficulty record holds full marker-round completions, best accuracy, fastest perfect time, best Timed finish, longest streak, Pinpoint and review records. Short challenges preserve city learning without replacing full-round time or accuracy records. Full mastery means every city in the Hard set. Timing pauses while away, in settings or looking at Pinpoint feedback.
- Pinpoint gives 1,000 points for pins inside or on the mapped city boundary. The outline appears after the guess. Outside the boundary or for a city without one, Pinpoint uses the haversine distance in kilometers on a sphere of radius 6,371.0088 km. Points = round(1000 × exp(−distance / 250)). Results show the percentage of available points. Only non-bullseyes farther than 25 km enter review. Pins cannot confer marker mastery. The miles setting changes display units only. Enter advances after a pin.
- **Share challenge** encodes the region or country, difficulty, mode, count, dataset fingerprint and 32-bit random seed in a URL fragment. The reproducible order uses Mulberry32 and Fisher–Yates over numeric GeoNames IDs. Review links include the explicit ordered city indices so history stays private apart from the cities chosen. **Share results** uses the system share sheet when available and offers copyable text. Anyone can inspect a static challenge or change local scores. The game is designed for friendly competition.
- Storage is local to the browser and origin. Export progress before changing devices, browser profiles or origins. Install on iPhone from the published HTTPS site in Safari using Share → Add to Home Screen. Let the first online visit finish caching assets before playing offline.

## Development

Use Node.js 24 and npm. Run from the project directory.

```sh
npm ci
npm run dev
npm test
npm run build
npx playwright install chromium
npm run test:browser
npm run preview
```

An existing Chrome installation can be used with `CHROME_CHANNEL=chrome npm run test:browser`. Chrome tests serve a production build under /cityatlas/ on loopback, with separate browser profiles. The build script generates a scoped, content-versioned service worker. To update install icons after editing public/logo.svg, run `node scripts/icons.mjs` and rebuild. The offline worker activates the new cache after old clients close. The test screenshots in screens/ and the local dist/ folder are excluded from Git.

## Geographic data

Read the [accuracy report](docs/ACCURACY.md), [city-level CSV](docs/accuracy.csv), [territory mapping](docs/regions.md) and [verification notes](docs/TESTING.md). All city coordinates and population figures come from the archived GeoNames extract. Zero may indicate an unknown population. No marker positions are adjusted. At atlas scales, coastal, lake and political boundaries are generalized. A mapped city can be a broader metropolitan or atoll reference. See the report before relying on fine-scale positions.

### Sources and treatment

- [GeoNames](https://www.geonames.org/export/) cities5000.zip and countryInfo.txt, 2026-12-17 snapshot, © GeoNames contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The script selects, groups and formats records. Common English names are applied through an explicit display table. The original name, ID and country are preserved in scripts/selection.tsv. Prompts add a state, province or country only for identical names in the same round.
- [Natural Earth](https://www.naturalearthdata.com/) 1:10m vectors, [public domain](https://www.naturalearthdata.com/about/terms-of-use/). Admin 0 map units and physical land 5.1.1, Admin 0 land boundaries 5.1.0, Admin 1 states and provinces 5.1.1, Admin 1 lines 5.1.0, populated places 5.1.2, lakes and river centerlines 5.0.0, minor islands 4.1.0. The files retain their upstream version metadata. Population and scale rank of linked Natural Earth metropolitan areas inform selection. The app displays GeoNames population data only where used.
- [Wikidata](https://www.wikidata.org/) public entity coordinates, CC0, frozen alongside the GeoNames extract. [geoBoundaries](https://www.geoboundaries.org/) is used for secondary validation. Per-layer identifiers, licenses, source hashes and attribution appear in sources/admin-check.json and the report.
- Full-resolution supplementary [GSHHG 2.3.7](https://www.soest.hawaii.edu/pwessel/gshhg/) shoreline data © Wessel and Smith, University of Hawaiʻi and NOAA. The derivative is distributed as a separate file under LGPL 3.0 or later. See [credits and sources](public/credits/shoreline.txt).
- Pinpoint includes 1,522 boundaries derived from [Overture Maps Divisions](https://docs.overturemaps.org/guides/divisions/) © OpenStreetMap contributors and Overture Maps Foundation, ODbL 1.0. See [coverage and rebuild instructions](docs/PINPOINT.md), [each city](docs/pinpoint.csv) and [attribution](public/credits/limits.txt).
- Inter variable font by Rasmus Andersson, SIL Open Font License 1.1. Lucide icons under the ISC license with the associated Feather license. See public/credits for notices.

### Selection and projection

The eligibility list is an educational selection, not every settlement in the source. The Easy lists and named additions in scripts/choices.txt prioritize recognizable metros, capitals and geographic anchors. Remaining slots prioritize log population, metropolitan size, map prominence, administrative function and distance from existing places. Regional additions normally maintain 45 km of separation at Medium and 30 km at Hard. Named places and capitals may be closer. Country-specific levels promote places where the regional Easy set would be too small. The complete country list groups all 249 active ISO codes plus Kosovo. Seven territories without selected cities appear with zero in the mapping. The superseded AN and CS codes are excluded.

Most countries stay together. Russia is split using Natural Earth Urals, Siberian and Far Eastern administered areas, with explicit GeoNames administrative fallbacks for Chukotka and Khabarovsk. Its country quiz spans both parts. Türkiye, the Caucasus and Kazakhstan are in Middle East & Central Asia. Egypt stays in Northern Africa. Greenland is grouped with the Nordic area. Alaska and Hawaii stay with the United States. Territory membership is for gameplay and has no legal meaning.

The map uses Miller cylindrical projection and the same scale, translation and longitude wrap for polygons, dots and the inverse click transform. The minimum spanning longitude arc keeps Pacific islands together. The base layer uses vectors at three levels with 0.105°, 0.012° and original resolution, encoded as delta-coded microdegrees and gzip compressed. Administrative lines, rivers and lakes are filtered by scale rank. The detailed coast data adds half-degree grid cells at high magnification. Swatches in the directory are simplified outlines and omit some outlying islands. City feedback redraws only the transparent gameplay canvas.

### Rebuild and audit

A separate Python 3.12 environment is only needed to regenerate the geographic files. The regular build uses checked-in assets. Source files and validation responses are pinned by [SHA-256](sources/SHA256SUMS).

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
shasum -a 256 -c sources/SHA256SUMS
.venv/bin/python scripts/curate.py
.venv/bin/python scripts/catalog.py
.venv/bin/python scripts/map.py
.venv/bin/python scripts/silhouettes.py
.venv/bin/python scripts/report.py
```

To regenerate the auxiliary high-resolution file as well, download [the upstream archive](https://github.com/GenericMappingTools/gshhg-gmt/releases/download/2.3.7/gshhg-shp-2.3.7.zip) as shoreline.zip, verify its SHA-256 against sources/shore-check.json, and run scripts/check_coast.py, scripts/shore.py, scripts/catalog.py, scripts/report.py and scripts/shore_source.py in that order with the same environment. The large upstream archive is omitted from the project. Run `npm run build` after regenerating any asset.

scripts/download.sh retrieves missing live source archives. The GeoNames dump changes daily. Preserve the snapshot to reproduce this release. For a new dataset version, refresh the reference queries in scripts/crosscheck.py, more_checks.py, independent.py and remaining.py, then rerun validation and admin_check.py with fresh caches. Review any changed flags in scripts/reviews.json before release. Keep the original sources and never edit a coordinate to fit an outline. Version-mismatched challenges and imports are rejected to avoid scoring a different city set.
