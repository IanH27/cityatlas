"""Build offline Pinpoint boundaries from a reviewed list of Overture division area IDs."""
from collections import defaultdict
import csv
import gzip
import hashlib
import json
from pathlib import Path
import struct
import sys

import numpy as np
import pyarrow.parquet as pq
import shapely as sh


def load_features(directory, selected):
    # Do not spatially snap, buffer or substitute the enclosing province.
    found = {}
    for line in Path("sources/limits.sha256").read_text().splitlines():
        digest, name = line.split()
        path = directory / Path(name).name
        with path.open("rb") as handle:
            if hashlib.file_digest(handle, "sha256").hexdigest() != digest:
                raise ValueError("Wrong source: " + str(path))
        reader = pq.ParquetFile(path)
        for i in range(reader.num_row_groups):
            ids = reader.read_row_group(i, columns=["id"])["id"].to_pylist()
            indices = [j for j, key in enumerate(ids) if key in selected]
            if not indices:
                continue
            fields = ["id", "country", "class", "names.primary", "geometry", "subtype"]
            for row in reader.read_row_group(i, columns=fields).take(indices).to_pylist():
                key = row["id"]
                source = selected[key]
                assert key not in found and row["class"] == "land", key
                assert source["country"] == row["country"] and source["name"] == row["names"]["primary"], source
                g = sh.from_wkb(row["geometry"])
                assert g.is_valid and not g.is_empty
                found[key] = g
    assert found.keys() == selected.keys()
    return found


def encode(city_id, geom):
    rings = sh.get_rings(sh.get_parts(geom))
    output = bytearray(struct.pack("<ii", city_id, len(rings)))
    for ring in rings:
        xy = np.rint(sh.get_coordinates(ring) * 1e7).astype("<i4")
        assert len(xy) >= 4 and np.array_equal(xy[0], xy[-1])
        assert np.abs(np.diff(xy[:, 0].astype("int64"))).max() < 1800000000
        xy[1:] = np.diff(xy, axis=0)
        output.extend(struct.pack("<i", len(xy)))
        output.extend(xy.tobytes())
    return output


def main(directory):
    catalogue = json.loads(Path("src/data.json").read_text())["cities"]
    points = sh.points([(c["lon"], c["lat"]) for c in catalogue])
    tree = sh.STRtree(points)
    selected = {}
    parts = defaultdict(list)
    with open("scripts/limits.csv") as handle:
        for row in csv.DictReader(handle):
            key = row["division_area"]
            assert key not in selected, row
            selected[key] = row
            parts[int(row["geonames"])].append(key)
    geometries = load_features(directory, selected)
    output = Path("public/geo/limits")
    output.mkdir(exist_ok=True)
    regions = defaultdict(bytearray)
    audit = []
    for i, c in enumerate(catalogue):
        city_id = c["id"]
        keys = parts.get(city_id, [])
        area = ""
        if keys:
            assert all(selected[k]["country"] == c["cc"] and selected[k]["city"] == c["name"] for k in keys)
            original = sh.union_all([geometries[k] for k in keys])
            assert original.covers(points[i]), c
            g = sh.set_precision(original, 1e-7)
            assert g.is_valid and g.covers(points[i]) and g.geom_type in ("Polygon", "MultiPolygon"), c
            others = [catalogue[j]["name"] for j in tree.query(g, predicate="covers") if j != i]
            assert not others, ("Overlapping targets", c["name"], others)
            area = round(g.area * 12364 * np.cos(np.radians(c["lat"])), 1)
            regions[c["r"]].extend(encode(city_id, g))
        audit.append([city_id, c["cc"], c["name"], c["r"], len(keys), area,
                      "Boundary" if keys else "Distance only"])
    assert sum(bool(r[4]) for r in audit) == len(parts)
    assert set(regions) == set(range(1, 16))
    for region, data in regions.items():
        (output / f"{region}.bin").write_bytes(gzip.compress(data, compresslevel=9, mtime=0))
    with open("docs/pinpoint.csv", "w") as handle:
        w = csv.writer(handle, lineterminator="\n")
        w.writerow(["GeoNames", "Country", "City", "Region", "Features", "Approx km2", "Scoring"])
        w.writerows(audit)
    print(len(parts), "cities with boundaries,", len(audit)-len(parts), "distance only")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
