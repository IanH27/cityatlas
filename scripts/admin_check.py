"""Cross-check the remaining disputed or coastal positions. No polygons redistributed."""
from common import *
import subprocess,hashlib
from shapely import from_geojson
from urllib.parse import urlsplit

def fetch(url):
    assert urlsplit(url).hostname in {'www.geoboundaries.org','github.com','raw.githubusercontent.com','media.githubusercontent.com'}
    return subprocess.check_output(['curl','--proto','=https','--proto-redir','=https','--max-time','100','--retry','1','-fsSL',url])
iso={r[0]:r[1] for r in csv.reader(open('sources/countryInfo.txt'),delimiter='\t',quoting=csv.QUOTE_NONE) if r and r[0] in REGION}
rows=[r for r in csv.DictReader(open('docs/accuracy.csv')) if (r['GSHHGLevel'] and not r['detailLevel']) or ('outside (' in r['flag'] and 'offshore' not in r['flag'])]
cache=Path('sources/admin-check.json')
records=json.loads(cache.read_text()) if cache.exists() else {}
for code in sorted({r['code'] for r in rows}):
    if code in records:continue
    try:
        info=json.loads(fetch('https://www.geoboundaries.org/api/current/gbOpen/'+dict(EH='MAR',SJ='NOR').get(code,iso[code])+'/ADM0/'))
        if isinstance(info,list):info=info[0]
        url=info['gjDownloadURL'].replace('https://github.com/wmgeolab/geoBoundaries/raw/','https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/')
        geo=fetch(url)
        area=from_geojson(geo)
        if not area.is_valid:area=area.buffer(0)
        prepare(area)
        checks={r['GeoNames']:bool(area.covers(Point(float(r['longitude']),float(r['latitude'])))) for r in rows if r['code']==code}
        print(code,checks,flush=True)
        records[code]={'checks':checks,'hash':hashlib.sha256(geo).hexdigest(),'url':url,**{k:info.get(k) for k in ['boundaryID','boundaryLicense','boundarySource','licenseSource','boundaryYearRepresented']}}
        cache.write_text(json.dumps(records,sort_keys=True,indent=1))
    except (OSError,ValueError,IndexError,KeyError,subprocess.CalledProcessError) as e:print(code,str(e),flush=True)
