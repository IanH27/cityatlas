"""Encode WGS84 vectors as gzip-compressed, delta-coded integer microdegrees."""
from common import *
import struct,gzip
from shapely import get_parts
layers=[]
def add(g,layer,region=0,cc='--',rank=0):
    if g.is_empty:return
    if g.geom_type in ('LineString','Polygon'):
        layers.append((layer,region,cc,rank,g))
    else:
        for p in get_parts(g):add(p,layer,region,cc,rank)
east=russia()
for cc,name,g in units():
    add(g,0,REGION[cc],cc)
    if cc=='RU':
        add(g.intersection(east),1,13,cc)
for f in earth('minor_islands').iterShapes():
    if f.shapeType:add(shape(f.__geo_interface__),0,0,'--')
for data,layer,rank in [('admin_1_states_provinces_lines',2,'MIN_ZOOM'),('rivers_lake_centerlines',3,'min_zoom'),('lakes',4,'min_zoom')]:
    for f in earth(data).iterShapeRecords(fields=[rank]):
        if not f.shape.shapeType:continue
        add(shape(f.shape.__geo_interface__),layer,0,'--',max(0,min(254,round(10*(f.record[rank] or 0)))))
for name,tol in [('atlas',.105),('detail',.012),('earth',0)]:
    out=bytearray()
    for layer,region,cc,rank,g in layers:
        if tol and (layer in (2,3) and rank> (42 if tol>.1 else 70)):continue
        x,y,X,Y=g.bounds
        if max(X-x,Y-y)<tol*.6 and cc not in ('MC','VA','SM','GI','NR','TV','KI','SG','MT','FM','MH','PW','MV','TK'):continue
        if tol:g=g.simplify(tol,preserve_topology=True)
        parts=[g.exterior,*g.interiors] if g.geom_type=='Polygon' else [g]
        out.extend(struct.pack('<BBB2sBH',layer,region,rank,cc.encode(),0,len(parts)))
        for part in parts:
            points=list(part.coords)
            out.extend(struct.pack('<I',len(points)))
            lon=lat=0
            for a,b,*_ in points:
                u,v=round(a*1e6),round(b*1e6)
                out.extend(struct.pack('<ii',u-lon,v-lat))
                lon,lat=u,v
    data=gzip.compress(bytes(out),compresslevel=7,mtime=0)
    Path('public/geo/'+name+'.bin').write_bytes(data)
    print(name,len(out),len(data),flush=True)
