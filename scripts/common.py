import csv,zipfile,shapefile,json,math,unicodedata
from pathlib import Path
from shapely.geometry import shape,Point
from shapely import union_all,prepare
from areas import *

def earth(layer): return shapefile.Reader("sources/ne_10m_"+layer+".zip")
def norm(s):return ''.join(c for c in unicodedata.normalize('NFKD',s.lower()) if c.isalnum())
def country_info():
    codes={c[0]:c[4] for c in csv.reader(open('sources/countryInfo.txt'),delimiter='\t',quoting=csv.QUOTE_NONE) if c and c[0] in REGION}
    assert codes.keys()==REGION.keys(),REGION.keys()-codes.keys()
    return codes
def names():
    with zipfile.ZipFile('sources/cities5000.zip') as z:
        for l in z.read('cities5000.txt').decode().splitlines():
            c=l.split('\t')
            if c[7] in ('PPL','PPLG','PPLC','PPLA','PPLA2','PPLA3','PPLA4','PPLA5') and c[8] in REGION:
                yield dict(id=int(c[0]),name=c[1],ascii=c[2],cc=c[8],lat=float(c[4]),lon=float(c[5]),pop=int(c[14]),adm=c[10],kind=c[7])
def distance(a,b):
    r=math.radians
    return 12742.0176*math.asin(min(1,math.sqrt(math.sin(r(a['lat']-b['lat'])/2)**2+math.cos(r(a['lat']))*math.cos(r(b['lat']))*math.sin(r(a['lon']-b['lon'])/2)**2)))
def places():
    return {int(r.GEONAMESID):dict(ne=r.NAME,cc=r.ISO_A2,lat=r.LATITUDE,lon=r.LONGITUDE,rank=r.SCALERANK,metro=r.POP_MAX,wd=r.WIKIDATAID) for r in earth('populated_places').records() if r.GEONAMESID and r.GEONAMESID>0}
def russia():
    east=union_all([shape(f.shape.__geo_interface__).buffer(0) for f in earth('admin_1_states_provinces').iterShapeRecords(fields=['admin','region']) if f.record.admin=='Russia' and f.record.region in ('Urals','Siberian','Far Eastern')])
    prepare(east)
    return east
def classify(c,east):
    return 13 if c['cc']=='RU' and (east.covers(Point(c['lon'],c['lat'])) or c['adm'] in ('15','30')) else REGION[c['cc']]
def units():
    for f in earth('admin_0_map_units').iterShapeRecords():
        cc=UNIT.get(f.record.GU_A3,f.record.ISO_A2)
        assert cc in REGION,(f.record.GU_A3,cc)
        g=shape(f.shape.__geo_interface__)
        yield cc, f.record.GEOUNIT, g if g.is_valid else g.buffer(0)
