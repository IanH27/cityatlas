"""Clip full-resolution GSHHG v2.3.7 to a regular grid. Data derivative under LGPL-3.0-or-later."""
from common import *
from shapely.geometry import box
from shapely.ops import clip_by_rect
from shapely import STRtree
import tempfile,hashlib,shutil,struct,gzip
from collections import defaultdict
source=Path('shoreline.zip')
audit=json.loads(Path('sources/shore-check.json').read_text())
assert hashlib.sha256(source.read_bytes()).hexdigest()==audit["sha256"]
all_cities=json.loads(Path('src/data.json').read_text())['cities']
def key(c):return math.floor(c['lon']*2)/2,math.floor(c['lat']*2)/2
wanted={key(c) for c in all_cities if audit['level'].get(str(c['id'])) in [1,3]}
groups=defaultdict(list)
for c in all_cities:
    if key(c) in wanted:groups[key(c)].append(c)
keys=sorted(groups)
cells=[box(x,y,x+.5,y+.5) for x,y in keys]
tree=STRtree(cells)
paths=defaultdict(list)
def include(s,layer):
    if not s.shapeType:return
    hits=tree.query(box(*s.bbox))
    if not hits.size:return
    poly=shape(s.__geo_interface__)
    for idx in hits:
        part=clip_by_rect(poly,*cells[idx].bounds)
        if not part.is_empty:
            paths[idx].append((layer,part))
            if layer<10:
                line=clip_by_rect(poly.boundary,*cells[idx].bounds)
                if not line.is_empty:paths[idx].append((11,line))
with zipfile.ZipFile(source) as z,tempfile.TemporaryDirectory() as d:
    for i in range(1,5):
        name='GSHHS_shp/f/GSHHS_f_L'+str(i)
        for ext in ['shp','shx','dbf']:z.extract(name+'.'+ext,d)
        for s in shapefile.Reader(d+'/'+name).iterShapes():include(s,5+i)
for s in earth('admin_0_boundary_lines_land').iterShapes():include(s,10)
out=bytearray()
def emit(g,layer):
    if g.is_empty:return
    if g.geom_type not in ('LineString','Polygon'):
        for gg in g.geoms:emit(gg,layer)
        return
    parts=[g.exterior,*g.interiors] if g.geom_type=='Polygon' else [g]
    out.extend(struct.pack('<BBB2sBH',layer,0,0,b'--',0,len(parts)))
    for part in parts:
        points=list(part.coords)
        out.extend(struct.pack('<I',len(points)))
        lon=lat=0
        for a,b,*_ in points:
            u,v=round(a*1e6),round(b*1e6)
            out.extend(struct.pack('<ii',u-lon,v-lat))
            lon,lat=u,v
report={}
for i,cell in enumerate(cells):
    # Use only whole cells, and reject any that would move an in-country land point into water.
    statuses={}
    for c in groups[keys[i]]:
        p=Point(c['lon'],c['lat'])
        level=max([0]+[layer-5 for layer,g in paths[i] if layer<10 and g.covers(p)])
        statuses[str(c['id'])]=level
    if not all(v%2 for v in statuses.values()):
        print('Rejected cell',keys[i],[c['name'] for c in groups[keys[i]] if statuses[str(c['id'])]%2==0])
        continue
    report.update(statuses)
    emit(cell,5)
    for layer,part in sorted(paths[i],key=lambda x:x[0]):emit(part,layer)
Path('sources/detail-check.json').write_text(json.dumps(report,sort_keys=True,indent=1))
Path('public/geo/shore.bin').write_bytes(gzip.compress(bytes(out),compresslevel=7,mtime=0))
print('Detail city checks',len(report),'of which offshore/lake',len(report.keys()&audit['level'].keys()),'bytes',len(out))
