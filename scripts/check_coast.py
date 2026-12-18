"""Independent shoreline check only. The GSHHG archive is not shipped to the browser."""
from common import *
from shapely import STRtree
import hashlib,tempfile
coast=Path("shoreline.zip")
labels={r['GeoNames']:Point(float(r['longitude']),float(r['latitude'])) for r in csv.DictReader(open('docs/accuracy.csv')) if 'offshore' in r['flag'] or 'lake' in r['flag']}
points=list(labels.values())
tree=STRtree(points)
result=dict.fromkeys(labels,0)
keys=list(labels)
with zipfile.ZipFile(coast) as z,tempfile.TemporaryDirectory() as d:
    for i in range(1,5):
        layer='GSHHS_shp/f/GSHHS_f_L'+str(i)
        for ext in ['shp','shx','dbf']:z.extract(layer+'.'+ext,d)
        f=shapefile.Reader(d+'/'+layer)
        for s in f.iterShapes():
            if not s.shapeType:continue
            from shapely.geometry import box
            hits=tree.query(box(*s.bbox))
            if hits.size:
                g=shape(s.__geo_interface__)
                prepare(g)
                for j in hits:
                    if g.covers(points[j]):result[keys[j]]=i
        print('layer',i,'intersections',sum(x==i for x in result.values()))
out={'sha256':hashlib.sha256(coast.read_bytes()).hexdigest(),'level':result}
Path('sources/shore-check.json').write_text(json.dumps(out,sort_keys=True,indent=1))
