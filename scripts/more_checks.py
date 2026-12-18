from common import *
from urllib.parse import urlencode
import subprocess,time
rows=list(csv.DictReader(open('docs/accuracy.csv')))
ids=[r['GeoNames'] for r in rows if not r['WDkm'] or r['flag']]
target=Path('sources/direct.json')
points={}
for start in range(0,len(ids),50):
    batch=ids[start:start+50]
    query='SELECT ?id ?place ?coord WHERE { VALUES ?id { '+' '.join('"'+i+'"' for i in batch)+' } ?place wdt:P1566 ?id; wdt:P625 ?coord . }'
    url='https://query.wikidata.org/sparql?'+urlencode({'query':query,'format':'json'})
    res=subprocess.check_output(['curl','--max-time','80','-fsSL','--retry','2','-A','CityAtlas/1.0 (educational geography validation)',url])
    for row in json.loads(res)['results']['bindings']:
        entity=row['place']['value'].split('/')[-1]
        lon,lat=map(float,row['coord']['value'].removeprefix('Point(').removesuffix(')').split())
        points.setdefault(row['id']['value'],[]).append(dict(lon=lon,lat=lat,wd=entity))
    target.write_text(json.dumps(points,sort_keys=True,indent=1))
    time.sleep(1)
for r in rows:
    if r['GeoNames'] in points and (not r['WDkm'] or float(r['WDkm'])>15):
        print(r['name'],r['Wikidata'],[(p['wd'],round(distance(dict(lat=float(r['latitude']),lon=float(r['longitude'])),p),1)) for p in points[r['GeoNames']]])
print('direct matches',len(points))
