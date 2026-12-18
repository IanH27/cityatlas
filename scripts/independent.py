# Manually selected English Wikipedia articles for unmatched records.
from common import *
from urllib.parse import urlencode
import subprocess
titles=['Dundo','Gazipur','Tolitoli','Situbondo','Calamba, Laguna','Butuan','Tarawa','Aachen','Sunshine Coast, Queensland','Bayannur','Bazhong','Kallakurichi','Ciudad de la Paz','Qingyang','Lüliang']
query='SELECT ?title ?qid ?coord WHERE { VALUES ?title { '+' '.join(json.dumps(s,ensure_ascii=False)+'@en' for s in titles)+' } ?article schema:name ?title ; schema:isPartOf <https://en.wikipedia.org/> ; schema:about ?qid . ?qid wdt:P625 ?coord . }'
url='https://query.wikidata.org/sparql?'+urlencode({'query':query,'format':'json'})
res=subprocess.check_output(['curl','--max-time','70','-fsSL','--retry','2','-A','CityAtlas/1.0 (educational geography validation)',url])
data={}
for row in json.loads(res)['results']['bindings']:
    entity=row['qid']['value'].split('/')[-1]
    lon,lat=map(float,row['coord']['value'].removeprefix('Point(').removesuffix(')').split())
    data[row['title']['value']]=dict(lon=lon,lat=lat,wd=entity)
Path('sources/independent.json').write_text(json.dumps(data,sort_keys=True,indent=1))
print(data)
