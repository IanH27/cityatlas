# Geographic accuracy report

This report covers CityAtlas dataset 1a3d1dc914 from the 2026-12-17 snapshot. See [every point and review](accuracy.csv), [territory assignments](regions.md), [raw validation references](../sources/) and [source hashes](../sources/SHA256SUMS).

## Validation results

| Check | Count |
|---|---:|
| Unique GeoNames IDs and unique coordinate pairs | 2142 |
| Invalid positions or duplicate IDs | 0 |
| Records with identical displayed names in the full catalogue | 54 |
| Natural Earth populated-place comparisons | 2027 |
| Wikidata comparisons including follow-up links | 2141 |
| Records with no comparison | 0 |
| Points intersecting the assigned Natural Earth map unit | 2049 |
| Initial offshore flags | 83 |
| Initial lake flags | 9 |
| Points in a different boundary polygon | 10 |
| Distinct records flagged and reviewed | 118 |
| Supplemental high-resolution land checks accepted | 75 |
| Remaining water or international polygon differences | 27 |
| Additional geoBoundaries intersections, including grouped layers | 26 |

A reviewed exception is still a source disagreement. This educational atlas cannot resolve street-level shoreline positions, administrative claims or the choice of a single center for a metropolitan area. The playable point always uses the original GeoNames latitude and longitude.

## How to read the checks

1. Select each stable GeoNames populated-place ID once, require valid WGS84 ranges, nonnegative reported populations and unambiguous prompts. Zero means no positive population figure supplied. Reject duplicate positions and flag pairs within 1 km. Prompts add a country or state only for identical displayed names in the same round. Accents, hyphens and spaces count. Compare every point with Natural Earth map units and lakes. The offset is the haversine distance to the planar nearest boundary point, an approximate diagnostic.
2. Compare the GeoNames location to Natural Earth by GEONAMESID and Wikidata P625 by linked entity. For missing or suspicious links, use P1566 references and selected article or language labels. The CSV keeps the original join, including wrong links. A follow-up entity takes priority for comparison. Distances above 15 km trigger review. Comparisons can share upstream data. They are evidence of agreement, not survey verification.
3. Check water flags against full GSHHG levels 1–4. Odd levels represent land. The high-zoom overlay replaces entire half-degree cells with measured shoreline geometry only where every selected city in that cell is on land. Natural Earth land borders are drawn on top. No point is snapped, buffered or jittered. At scales below 45 pixels per degree the base map remains generalized. Edges between sources can differ.
4. Check residual locations against geoBoundaries gbOpen ADM0. An administrative polygon can extend into water. A positive intersection supports geographic assignment but cannot settle a shoreline discrepancy. The Morocco layer covers the two Western Sahara records. The Norway layer does not confirm the Svalbard location. No standalone layers were available for these two territory codes. The app follows GeoNames practice membership and Natural Earth de facto linework. In Crimea and Western Sahara these reflect different conventions.

## Locations needing map-scale caution

| City | Country code | Initial issue | Reference difference | Extra administrative check |
|---|---|---|---:|---|
| Kalemie | CD | lake | 0.0 km (WD) | CD inside |
| Goma | CD | outside (RW) | 1.27 km (WD) | CD inside |
| Cherepovets | RU | lake | 0.95 km (WD) | RU inside |
| Narva | EE | outside (RU) | 0.62 km (WD) | EE inside |
| Simferopol | UA | outside (RU) / NE country RU | 1.29 km (WD) | UA inside |
| Sevastopol | UA | outside (RU) / NE country RU | 0.34 km (WD) | UA inside |
| Cherkasy | UA | lake | 0.17 km (WD) | UA inside |
| Ternate | ID | outside (offshore) | 2.12 km (WD) | ID inside |
| Tawau | MY | outside (offshore) | 5.99 km (WD) | MY inside |
| Tarawa | KI | outside (offshore) | 12.01 km (WD) | KI inside |
| Funafuti | TV | outside (offshore) | 8.72 km (WD) | TV inside |
| Suva | FJ | outside (offshore) | 1.92 km (WD) | FJ inside |
| Malabo | GQ | outside (offshore) | 0.98 km (WD) | GQ inside |
| Kaédi | MR | outside (SN) / NE country SN | 0.64 km (WD) | MR inside |
| Gibraltar | GI | outside (ES) | 0.58 km (WD) | GI inside |
| Laayoune | EH | outside (MA) / NE country MA | 1.5 km (WD) | Morocco layer inside |
| Dakhla | EH | outside (MA) / NE country MA | 3.64 km (WD) | Morocco layer inside |
| Östersund | SE | lake | 0.02 km (WD) | SE inside |
| Longyearbyen | SJ | outside (offshore) | 0.8 km (WD) | Norway layer outside |
| Belém | BR | outside (offshore) | 0.06 km (WD) | BR inside |
| Basse-Terre | GP | outside (offshore) | 0.07 km (WD) | GP inside |
| Guayaquil | EC | outside (offshore) | 0.7 km (WD) | EC inside |
| Leticia | CO | outside (BR) | 0.5 km (WD) | CO inside |
| Vatican City | VA | outside (IT) | 0.17 km (WD) | VA inside |
| Ebaye | MH | outside (offshore) | 0.0 km (WD) | MH inside |
| Atafu Village | TK | outside (offshore) / NE country NZ | 2.73 km (WD) | TK inside |
| Yaren | NR | outside (offshore) | 0.0 km (WD) | NR inside |

## Large coordinate differences and mismatched external links

| City | Initial flag | Follow-up or closest reference | Decision |
|---|---|---|---|
| Mandera | NE country SO | 3.47 km (WD) | Mandera intersects KE. Reject SO label on NE city near the tripoint. |
| Muscat | NE distance / WD distance | 19.08 km (WD) | Muscat has widely separated points of reference. Retain the GeoNames urban-area point, west of the historic port. Not a point landmark. |
| Ras Al Khaimah | WD distance | 22.14 km (WD) | NE is within 250 m for Ras Al Khaimah. Reject the more distant linked Wikidata reference. |
| Dubai | NE distance / WD distance | 21.4 km (WD) | Dubai has a dispersed urban area. Retain GeoNames reference south of the older waterfront, not a downtown point. |
| Simferopol | outside (RU) / NE country RU | 1.29 km (WD) | Simferopol is in Crimea. GeoNames uses UA, Natural Earth uses de facto control. Keep UA for practice. |
| Sevastopol | outside (RU) / NE country RU | 0.34 km (WD) | Sevastopol is in Crimea. Keep UA practice membership, record the NE de facto discrepancy. |
| Cần Thơ | WD distance | 0.02 km (WD) | Use direct P1566 match Q11840144 for the city in place of the broader linked location. |
| Yongzhou | NE distance | 3.54 km (WD) | Yongzhou has separate urban centers. WD supports GN within 4 km. Reject NE point for placement. |
| Liuzhou | NE distance | 2.16 km (WD) | Liuzhou WD is closer to GN by over 14 km than NE. Keep GN. |
| Huainan | WD distance | 0.0 km (WD) | Use direct P1566 match Q28809510. NE also supports the city point. |
| Baise | WD distance | 1.75 km (WD) | Incorrect NE Wikidata link. Direct Q14489623 and NE location support Baise. |
| Whyalla | WD distance | 46.44 km (WD) | Whyalla point matches NE within 1 km. Do not use the outlying WD point. |
| Tripoli | NE country LB / NE distance / WD distance | 0.02 km (WD) | Wrong NE join to Tripoli in Lebanon. Use direct Q3579 to verify the Libyan city, excluding the Lebanese comparison. |
| Saint-Louis | NE country MR | 2.04 km (WD) | Saint-Louis lies by the Mauritanian border. Polygon and GN agree on Senegal. |
| Kaédi | outside (SN) / NE country SN | 0.64 km (WD) | Kaédi lies on the Senegal River. GN and nearby WD support the Mauritanian town. Record NE border offset. |
| Laayoune | outside (MA) / NE country MA | 1.5 km (WD) | Laayoune is in Western Sahara. Use GN code EH. NE shows Moroccan administration. |
| Dakhla | outside (MA) / NE country MA | 3.64 km (WD) | Dakhla is in Western Sahara. Keep EH for practice. NE shows Moroccan administration. |
| Willemstad | NE distance | 5.52 km (WD) | Willemstad on Curaçao. WD and the island polygon support the GN point over NE. |
| Mérida | NE distance | 1.55 km (WD) | Mérida lies inside Venezuela and agrees with WD to within 2 km. Ignore the NE offset. |
| Alofi | NE country NZ | 0.37 km (WD) | Use NU for Alofi. The NE reference groups it with New Zealand. |
| Nogales | NE country MX | 1.57 km (WD) | The two Nogales cities are distinct. Use the US polygon and Arizona ID for this one. |
| Atafu Village | outside (offshore) / NE country NZ | 2.73 km (WD) | Atafu atoll is generalized. Keep Tokelau membership instead of NE NZ grouping. |

## Data attribution

GeoNames city locations and populations are adapted under CC BY 4.0. Natural Earth 1:10m map units, administered regions, land, minor islands, borders, lakes, rivers and populated places are public domain. Wikidata coordinates are CC0. GSHHG 2.3.7 full-resolution validation and local detail data are from Wessel and Smith, University of Hawaiʻi and NOAA, LGPL 3.0 or later. See [map credits](../public/credits/shoreline.txt) and the [source guide](../README.md).

The additional administrative checks use [geoBoundaries](https://www.geoboundaries.org/) gbOpen, Runfola et al. 2020, [doi:10.1371/journal.pone.0231866](https://doi.org/10.1371/journal.pone.0231866), including data credited to [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The checks retain Boolean intersections and metadata only. The web app does not ship these polygons.

| Code | Boundary | Provider | License |
|---|---|---|---|
| BR | [BRA-ADM0-88855331](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/BRA/ADM0/geoBoundaries-BRA-ADM0.geojson) | Instituto Brasileiro de Geografia e Estatística (IBGE) | Creative Commons Attribution 3.0 Intergovernmental Organisations (CC BY 3.0 IGO) |
| CD | [COD-ADM0-95928705](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/COD/ADM0/geoBoundaries-COD-ADM0.geojson) | OpenStreetMap, Wambacher | Open Data Commons Open Database License 1.0 |
| CO | [COL-ADM0-68469763](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/COL/ADM0/geoBoundaries-COL-ADM0.geojson) | Geoboundaries, Wikimedia | CC0 1.0 Universal (CC0 1.0) Public Domain Dedication |
| EC | [ECU-ADM0-53374128](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/ECU/ADM0/geoBoundaries-ECU-ADM0.geojson) | geoBoundaries, Wikimedia Commons | CC0 1.0 Universal (CC0 1.0) Public Domain Dedication |
| EE | [EST-ADM0-40556521](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/EST/ADM0/geoBoundaries-EST-ADM0.geojson) | OpenStreetMap, Wambacher | Open Data Commons Open Database License 1.0 |
| EH | [MAR-ADM0-5654995](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/MAR/ADM0/geoBoundaries-MAR-ADM0.geojson) | OpenStreetMap, Wambacher | Open Data Commons Open Database License 1.0 |
| FJ | [FJI-ADM0-17002246](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/FJI/ADM0/geoBoundaries-FJI-ADM0.geojson) | geoBoundaries, OpenStreetMap | Open Data Commons Open Database License 1.0 |
| GI | [GIB-ADM0-6346334](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/GIB/ADM0/geoBoundaries-GIB-ADM0.geojson) | raster2polygon from Sentinel-2 10m Land Cover where Image Year = 2021 / exclude gridcode = 1 (water) / dissolve / erase adm0 overlap / processed by IMB | Creative Commons Attribution 4.0 International (CC BY 4.0) |
| GP | [GLP-ADM0-43335349](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/GLP/ADM0/geoBoundaries-GLP-ADM0.geojson) | raster2polygon from Sentinel-2 10m Land Cover where Image Year = 2021 / exclude gridcode = 1 (water) / dissolve / processed by IMB | Creative Commons Attribution 4.0 International (CC BY 4.0) |
| GQ | [GNQ-ADM0-36962785](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/GNQ/ADM0/geoBoundaries-GNQ-ADM0.geojson) | OpenStreetMap, Wambacher | Open Data Commons Open Database License 1.0 |
| ID | [IDN-ADM0-11942859](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/IDN/ADM0/geoBoundaries-IDN-ADM0.geojson) | OpenStreetMap, Wambacher | Open Data Commons Open Database License 1.0 |
| KI | [KIR-ADM0-77750713](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/KIR/ADM0/geoBoundaries-KIR-ADM0.geojson) | OpenStreetMap, Wambacher | Open Data Commons Open Database License 1.0 |
| MH | [MHL-ADM0-89087692](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/MHL/ADM0/geoBoundaries-MHL-ADM0.geojson) | OpenStreetMap, Wambacher | Open Data Commons Open Database License 1.0 |
| MR | [MRT-ADM0-45414712](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/MRT/ADM0/geoBoundaries-MRT-ADM0.geojson) | World Food Programme and OCHA | Creative Commons Attribution 3.0 Intergovernmental Organisations (CC BY 3.0 IGO) |
| MY | [MYS-ADM0-2036411](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/MYS/ADM0/geoBoundaries-MYS-ADM0.geojson) | Open Street Map | Open Data Commons Open Database License 1.0 |
| NR | [NRU-ADM0-75428603](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/NRU/ADM0/geoBoundaries-NRU-ADM0.geojson) | OpenStreetMap, Wambacher | Open Data Commons Open Database License 1.0 |
| RU | [RUS-ADM0-89588193](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/RUS/ADM0/geoBoundaries-RUS-ADM0.geojson) | geoBoundaries, OpenStreetMap | Open Data Commons Open Database License 1.0 |
| SE | [SWE-ADM0-32631220](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/SWE/ADM0/geoBoundaries-SWE-ADM0.geojson) | Open Data Soft, World Food Programme | Open Government Licence v3.0 |
| SJ | [NOR-ADM0-63113933](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/NOR/ADM0/geoBoundaries-NOR-ADM0.geojson) | OpenStreetMap, Wambacher | Open Data Commons Open Database License 1.0 |
| TK | [TKL-ADM0-11190911](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/TKL/ADM0/geoBoundaries-TKL-ADM0.geojson) | raster 2 polygon from Sentinel-2 10m Land Cover where Image Year = 2022 / exclude gridcode = 1 (water) / dissolve | Creative Commons Attribution 4.0 International (CC BY 4.0) |
| TV | [TUV-ADM0-95523829](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/TUV/ADM0/geoBoundaries-TUV-ADM0.geojson) | OpenStreetMap, Wambacher | Open Data Commons Open Database License 1.0 |
| UA | [UKR-ADM0-60985579](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/UKR/ADM0/geoBoundaries-UKR-ADM0.geojson) | OpenStreetMap, Wambacher | Open Data Commons Open Database License 1.0 |
| VA | [VAT-ADM0-52476719](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/VAT/ADM0/geoBoundaries-VAT-ADM0.geojson) | geoBoundaries, Wikimedia Commons | Public Domain |
