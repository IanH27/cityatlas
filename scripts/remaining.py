from common import *
from urllib.parse import urlencode
import subprocess
query="""SELECT ?name ?qid ?coord WHERE {
VALUES ?name { "Toli-Toli"@en "Tolitoli"@id "Tolitoli"@en "Situbondo"@en "Situbondo"@id "Qingyang"@en "庆阳市"@zh }
?qid rdfs:label ?name ; wdt:P625 ?coord . }"""
url='https://query.wikidata.org/sparql?'+urlencode({'query':query,'format':'json'})
res=subprocess.check_output(['curl','--max-time','85','-fsSL','--retry','2','-A','CityAtlas/1.0 (educational geography validation)',url])
data={}
for row in json.loads(res)['results']['bindings']:
    entity=row['qid']['value'].split('/')[-1]
    lon,lat=map(float,row['coord']['value'].removeprefix('Point(').removesuffix(')').split())
    data[entity]=dict(lon=lon,lat=lat,wd=entity,name=row['name']['value'])
Path('sources/remaining.json').write_text(json.dumps(data,sort_keys=True,indent=1))
for c in names():
    if c['id'] in (1623502,1626801,12359313):print(c,[(v,round(distance(v,c),1)) for v in data.values() if distance(v,c)<50])
