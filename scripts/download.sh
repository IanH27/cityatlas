#!/bin/sh
set -eu
mkdir -p sources
fetch() {
  [ -s "sources/$2" ] || curl --fail --location --silent --show-error --retry 3 "$1/$2" -o "sources/$2.incoming"
  if [ -f "sources/$2.incoming" ]; then mv "sources/$2.incoming" "sources/$2"; fi
}
for i in admin_0_map_units admin_0_boundary_lines_land admin_1_states_provinces admin_1_states_provinces_lines populated_places; do
  fetch https://naturalearth.s3.amazonaws.com/10m_cultural "ne_10m_$i.zip"
done
for i in minor_islands land lakes rivers_lake_centerlines; do
  fetch https://naturalearth.s3.amazonaws.com/10m_physical "ne_10m_$i.zip"
done
for i in cities5000.zip countryInfo.txt; do
  fetch https://download.geonames.org/export/dump "$i"
done
