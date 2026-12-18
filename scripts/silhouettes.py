"""Simplified regional swatches for the directory only, never used for gameplay."""
from common import *
from collections import defaultdict
from shapely import get_parts
parts=defaultdict(list)
east=russia()
for cc,name,g in units():
    if cc=='AQ':continue
    if cc=='RU':
        parts[13].extend(get_parts(g.intersection(east)))
        g=g.difference(east)
    parts[REGION[cc]].extend(get_parts(g))
out={}
for r,group in parts.items():
    islands=[g for g in group if g.area>.18]
    if r==4:islands=[g for g in islands if g.bounds[0]>-30]
    if r==15:islands=[g for g in islands if g.bounds[0]>110]
    if r==1:islands=[g for g in islands if g.bounds[0]<0]
    if r==13:islands=[g for g in islands if g.bounds[0]>0]
    if r==9:islands=[g for g in islands if g.bounds[1]>-15]
    g=union_all(islands)
    x,y,X,Y=g.bounds
    sx=52/(X-x);sy=42/(Y-y)
    sx=min(sx,sy*1.25);sy=min(sy,sx*2)
    def xy(a,b):return f'{26+sx*(a-(x+X)/2):.1f} {21-sy*(b-(y+Y)/2):.1f}'
    out[r]=''.join('M'+'L'.join(xy(a,b) for a,b in p.exterior.coords)+'Z' for p in get_parts(g.simplify(.5/max(sx,sy))) if p.geom_type=='Polygon')
Path('src/swatches.json').write_text(json.dumps(out))
