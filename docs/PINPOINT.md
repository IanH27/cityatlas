# Pinpoint coverage

CityAtlas includes 1,522 scoring boundaries for 2,142 GeoNames points. Each accepted boundary covers its target and excludes every other playable city center. The remaining 620 cities use the original distance rule. [Review coverage city by city](pinpoint.csv) or [inspect individual source features](../scripts/limits.csv).

|Region|Mapped|Total|
|---|---:|---:|
|United States & Canada|170|170|
|Mexico, Central America & Caribbean|101|128|
|South America|154|165|
|Northern Europe|91|105|
|Western & Central Europe|173|173|
|Southern Europe|134|136|
|Eastern Europe|120|120|
|Northern Africa|56|100|
|Western & Central Africa|53|133|
|Eastern & Southern Africa|55|145|
|Middle East & Central Asia|80|175|
|South Asia|28|159|
|East Asia|170|190|
|Southeast Asia|81|143|
|Oceania|56|100|

## What the outlines mean

The game uses land-class polygons in [Overture Maps Divisions](https://docs.overturemaps.org/guides/divisions/) release 2026-12-16.0. Each GeoNames ID has an explicit list of source features. An outline can represent a municipality, a city-equivalent administrative area or a mapped locality. Definitions vary by country. Some municipalities extend well beyond the built-up area and can contain water. A locality can be smaller than its administrative parent. These educational outlines have no legal authority.

We checked the country, the names of the enclosing units and whether the point is inside. Where a city has its own municipal division at the county or regional level, the city may use that unit. A name match alone is insufficient. For example, the parish containing Basseterre does not establish the city limits. The broad administrative polygons for Chongqing and Ho Chi Minh City each contain another playable target, so both use distance scoring.

Three composite outlines use [London’s 32 boroughs and the City of London](https://data.london.gov.uk/download/e55pw/f1d04c59-4590-4291-b4ea-3abc624156b7/London_Borough_Boundary_Map_A4.pdf), [Tokyo’s 23 special wards](https://www.tokyo-23city.or.jp/kikaku/tokubetsuku/about23ku.html), and [Mumbai City and Mumbai Suburban](https://www.mcgm.gov.in/irj/go/km/docs/documents/Environment/Climate/Mumbai%20Climate%20Action%20Plan.pdf#page=37). Each set of polygons is merged before scoring.

## Reproduction and validation

Use the project’s Python dependencies plus pyarrow==26.0.1. Download the eight source files in [the checksum manifest](../sources/limits.sha256) into a temporary directory. Use the [Overture release archive](https://docs.overturemaps.org/getting-data/cloud-sources/) if the release has left the active bucket. The published game needs only its checked-in region files.

```sh
mkdir -p /tmp/cityatlas-divisions
while read -r hash file; do
  curl -fSL "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/$file" -o "/tmp/cityatlas-divisions/$(basename "$file")"
done < sources/limits.sha256
.venv/bin/python scripts/extract_limits.py /tmp/cityatlas-divisions
npm test
```

The generator verifies the source hashes, country, source name and feature IDs, polygon validity and point coverage before and after rounding to 0.0000001°. It rejects a polygon that captures another target. Area values are approximate diagnostics. Scoring uses the full rings, including holes and disconnected parts. Each gzip-compressed region contains little-endian 32-bit integers in order of GeoNames ID and ring count, then point count and delta-coded longitude and latitude pairs for each closed ring.

The JavaScript tests independently decode all 15 files, check the city centers and boundary edges, exercise projection round trips, and verify both outside and inside scores. A browser test disables the network after service-worker installation and checks a real Ottawa pin over 25 km from its reference point through the results screen.

Boundary database © OpenStreetMap contributors and Overture Maps Foundation under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [credits and adaptation details](../public/credits/limits.txt).
