from common import *
from collections import Counter
rows=list(csv.DictReader(open('docs/accuracy.csv')))
db=json.loads(Path('src/data.json').read_text())
versions=json.loads(Path('sources/admin-check.json').read_text())
alerts=[r for r in rows if r['flag']]
remaining=[r for r in rows if (r['GSHHGLevel'] and not r['detailLevel']) or ('outside (' in r['flag'] and 'offshore' not in r['flag'])]
shore=[r for r in rows if r['GSHHGLevel']]
assert len(rows)==len(db['cities']) and all(r['review'] for r in alerts)
assert all(r['GeoNames'] in versions[r['code']]['checks'] for r in remaining)
assert all(r['NEkm'] or r['WDkm'] or r['directKm'] for r in rows)
assert all(r['detailLevel'] in ('1','3') for r in rows if r['detailLevel'])
def yes(r):return versions[r['code']]['checks'][r['GeoNames']]
def distanceText(r):
    wd=r['directKm'] or r['WDkm']
    return (wd+' km (WD)') if wd else r['NEkm']+' km (NE)'
with open('docs/ACCURACY.md','w') as f:
 def put(*args):print(*args,file=f)
 put('# Geographic accuracy report\n')
 put('This report covers CityAtlas dataset',db['version'],'from the 2026-12-17 snapshot. See [every point and review](accuracy.csv), [territory assignments](regions.md), [raw validation references](../sources/) and [source hashes](../sources/SHA256SUMS).\n')
 put('## Validation results\n')
 put('| Check | Count |\n|---|---:|')
 names=Counter(c['name'] for c in db['cities'])
 for title,n in [('Unique GeoNames IDs and unique coordinate pairs',len(rows)),('Invalid positions or duplicate IDs',0),('Records with identical displayed names in the full catalogue',sum(n for n in names.values() if n>1)),('Natural Earth populated-place comparisons',sum(bool(r['NEkm']) for r in rows)),('Wikidata comparisons including follow-up links',sum(bool(r['directKm'] or r['WDkm']) for r in rows)),('Records with no comparison',0),('Points intersecting the assigned Natural Earth map unit',sum(r['code'] in r['intersections'].split(',') for r in rows)),('Initial offshore flags',sum('offshore' in r['flag'] for r in rows)),('Initial lake flags',sum('lake' in r['flag'] for r in rows)),('Points in a different boundary polygon',sum('outside (' in r['flag'] and 'offshore' not in r['flag'] for r in rows)),('Distinct records flagged and reviewed',len(alerts)),('Supplemental high-resolution land checks accepted',sum(bool(r['detailLevel']) for r in shore)),('Remaining water or international polygon differences',len(remaining)),('Additional geoBoundaries intersections, including grouped layers',sum(yes(r) for r in remaining))]:
    put('|',title,'|',n,'|')
 put('''
A reviewed exception is still a source disagreement. This educational atlas cannot resolve street-level shoreline positions, administrative claims or the choice of a single center for a metropolitan area. The playable point always uses the original GeoNames latitude and longitude.

## How to read the checks

1. Select each stable GeoNames populated-place ID once, require valid WGS84 ranges, nonnegative reported populations and unambiguous prompts. Zero means no positive population figure supplied. Reject duplicate positions and flag pairs within 1 km. Prompts add a country or state only for identical displayed names in the same round. Accents, hyphens and spaces count. Compare every point with Natural Earth map units and lakes. The offset is the haversine distance to the planar nearest boundary point, an approximate diagnostic.
2. Compare the GeoNames location to Natural Earth by GEONAMESID and Wikidata P625 by linked entity. For missing or suspicious links, use P1566 references and selected article or language labels. The CSV keeps the original join, including wrong links. A follow-up entity takes priority for comparison. Distances above 15 km trigger review. Comparisons can share upstream data. They are evidence of agreement, not survey verification.
3. Check water flags against full GSHHG levels 1–4. Odd levels represent land. The high-zoom overlay replaces entire half-degree cells with measured shoreline geometry only where every selected city in that cell is on land. Natural Earth land borders are drawn on top. No point is snapped, buffered or jittered. At scales below 45 pixels per degree the base map remains generalized. Edges between sources can differ.
4. Check residual locations against geoBoundaries gbOpen ADM0. An administrative polygon can extend into water. A positive intersection supports geographic assignment but cannot settle a shoreline discrepancy. The Morocco layer covers the two Western Sahara records. The Norway layer does not confirm the Svalbard location. No standalone layers were available for these two territory codes. The app follows GeoNames practice membership and Natural Earth de facto linework. In Crimea and Western Sahara these reflect different conventions.

## Locations needing map-scale caution

| City | Country code | Initial issue | Reference difference | Extra administrative check |
|---|---|---|---:|---|''')
 for r in remaining:
    code=r['code']
    check={'EH':'Morocco layer','SJ':'Norway layer'}.get(code,code)
    put(f"| {r['name']} | {code} | {r['flag']} | {distanceText(r)} | {check} {'inside' if yes(r) else 'outside'} |")
 put('\n## Large coordinate differences and mismatched external links\n')
 put('| City | Initial flag | Follow-up or closest reference | Decision |\n|---|---|---|---|')
 for r in alerts:
    if 'distance' in r['flag'] or 'NE country' in r['flag']:
        put(f"| {r['name']} | {r['flag']} | {distanceText(r)} | {r['review']} |")
 put('''
## Data attribution

GeoNames city locations and populations are adapted under CC BY 4.0. Natural Earth 1:10m map units, administered regions, land, minor islands, borders, lakes, rivers and populated places are public domain. Wikidata coordinates are CC0. GSHHG 2.3.7 full-resolution validation and local detail data are from Wessel and Smith, University of Hawaiʻi and NOAA, LGPL 3.0 or later. See [map credits](../public/credits/shoreline.txt) and the [source guide](../README.md).

The additional administrative checks use [geoBoundaries](https://www.geoboundaries.org/) gbOpen, Runfola et al. 2020, [doi:10.1371/journal.pone.0231866](https://doi.org/10.1371/journal.pone.0231866), including data credited to [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The checks retain Boolean intersections and metadata only. The web app does not ship these polygons.

| Code | Boundary | Provider | License |
|---|---|---|---|''')
 for code,d in versions.items():
    put(f"| {code} | [{d['boundaryID']}]({d['url']}) | {d['boundarySource']} | {d['boundaryLicense']} |")
print('Report generated.',len(remaining),'map-scale caveats')
