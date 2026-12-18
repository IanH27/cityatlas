"""Freeze coordinates for off-line validation. Only public entity IDs are requested."""
from common import *
from urllib.parse import urlencode
import subprocess,time
refs=places()
ids=sorted({refs[int(row[0])]['wd'] for row in csv.reader(open('scripts/selection.tsv'),delimiter='\t') if int(row[0]) in refs and refs[int(row[0])]['wd'].startswith('Q')})
target=Path('sources/wikidata.json')
points=json.loads(target.read_text()) if target.exists() else {}
need=[i for i in ids if i not in points]
print('Requesting',len(need),flush=True)
for start in range(0,len(need),90):
    batch=need[start:start+90]
    query="SELECT ?place ?coord WHERE { VALUES ?place { "+' '.join('wd:'+qid for qid in batch)+" } ?place wdt:P625 ?coord . }"
    url='https://query.wikidata.org/sparql?'+urlencode({'query':query,'format':'json'})
    proc=subprocess.run(['curl','--max-time','60','-fsSL','--retry','2','-A','CityAtlas/1.0 (educational geography dataset validation; local build)',url],capture_output=True)
    if proc.returncode:
        print(proc.stderr.decode())
        break
    for row in json.loads(proc.stdout)['results']['bindings']:
        entity=row['place']['value'].split('/')[-1]
        lon,lat=map(float,row['coord']['value'].removeprefix('Point(').removesuffix(')').split())
        points[entity]=dict(lon=lon,lat=lat)
    assert points
    target.write_text(json.dumps(points,sort_keys=True,indent=1))
    print(len(points),flush=True)
    time.sleep(1)
