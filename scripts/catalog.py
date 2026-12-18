from common import *
from shapely.ops import nearest_points
from shapely.strtree import STRtree
from collections import defaultdict,Counter
import hashlib,itertools
countries=country_info()
world=list(units())
tree=STRtree([g for _,_,g in world])
lakes=STRtree([shape(f.__geo_interface__) for f in earth('lakes').iterShapes()])
ne=places()
direct=json.loads(Path('sources/direct.json').read_text())
wd=json.loads(Path('sources/wikidata.json').read_text())
linked=json.loads(Path('sources/independent.json').read_text())
alternates=json.loads(Path('sources/remaining.json').read_text())
coast=Path('sources/shore-check.json')
shore=json.loads(coast.read_text())['level'] if coast.exists() else {}
detail=json.loads(Path('sources/detail-check.json').read_text())
land=STRtree([shape(s.__geo_interface__) for layer in ['minor_islands','land'] for s in earth(layer).iterShapes() if s.shapeType])
db={c['id']:c for c in names()}
east=russia()
titles={'New York City':'New York', 'Washington':'Washington, D.C.', 'Québec':'Québec City', 'Ulan Bator':'Ulaanbaatar', 'Nay Pyi Taw':'Naypyidaw','Makkah':'Mecca','Köln':'Cologne','Sevilla':'Seville','Nizhniy Novgorod':'Nizhny Novgorod','Chisinau':'Chișinău','Male':'Malé','Fes':'Fez','Xi’an':'Xi’an','Aswān':'Aswan','Thessaloníki':'Thessaloniki','Acapulco de Juárez':'Acapulco','Irákleion':'Heraklion','Pátra':'Patras','Al Ain City':'Al Ain','Davao':'Davao City','Nuku‘alofa':'Nukuʻalofa'}
rows=[]
for i,cc,n,r,t in csv.reader(open('scripts/selection.tsv'),delimiter='\t'):
    c=db[int(i)].copy()
    assert c['name']==n and c['cc']==cc and classify(c,east)==int(r) and int(t) in [1,2,3],(i,n)
    assert -90<c['lat']<90 and -180<=c['lon']<=180 and c['pop']>=0
    c.update(name=titles.get(n,n),r=int(r),t=int(t))
    rows.append(c)
rows.sort(key=lambda c:c['id'])
assert len(set(c['id'] for c in rows))==len(set((c['lon'],c['lat']) for c in rows))==len(rows)
assert all(any(c['cc']=='US' and c['adm']==a and c['name']==n for c in rows) for n,a in [('Burlington','VT'),('Portland','ME'),('Portland','OR')])
assert all(c['r']==13 for c in rows if c['cc']=='RU' and (c['lon']>80 or c['lon']<0))
byname=Counter(norm(c['name']) for c in rows)
bycountry=Counter((norm(c['name']),c['cc']) for c in rows)
for c in rows:
    n=norm(c['name'])
    if byname[n]>1:
        area=countries[c['cc']]
        if bycountry[n,c['cc']]>1:
            area=({'01':'Anhui','04':'Jiangsu'}[c['adm']] if c['cc']=='CN' else c['adm'])+', '+area
        c['label']=c['name']+', '+area
assert len(set(c.get('label',c['name']) for c in rows))==len(rows)
# Country quizzes have their own balanced progression. All are subsets of this catalogue.
for cc in countries:
    group=sorted([c for c in rows if c['cc']==cc],key=lambda c:(c['t'],c['kind']!='PPLC',-c['pop'],c['id']))
    for index,c in enumerate(group):
        c['ct']=min(c['t'],1 if index<min(22,math.ceil(len(group)*.22)) else 2 if index<math.ceil(len(group)*.56) else 3)
audit=[]
alerts={}
for j,c in enumerate(rows):
    key=c['id']
    p=Point(c['lon'],c['lat'])
    covers=[world[i][0] for i in tree.query(p,predicate='intersects')]
    flags=[]
    offset=0
    if c['cc'] not in covers:
        offset=min(distance(c,dict(zip(['lon','lat'],nearest_points(p,g)[1].coords[0]))) for country,_,g in world if country==c['cc'])
        flags.append('outside ('+('/'.join(covers) or 'offshore')+')')
    if lakes.query(p,predicate='intersects').size:flags.append('lake')
    a=ne.get(key,{})
    q=a.get('wd','')
    b=wd.get(q)
    delta1=round(distance(c,a),2) if a else None
    delta2=round(distance(c,b),2) if b else None
    if a and a['cc'] not in (c['cc'],'-99',''):flags.append('NE country '+a['cc'])
    if (delta1 or 0)>15:flags.append('NE distance')
    if (delta2 or 0)>15:flags.append('WD distance')
    for d in rows[:j]:
        if abs(d['lat']-c['lat'])<.02 and distance(c,d)<1: flags.append('near '+d['name'])
    extra=direct.get(str(key),[])
    ref=next((item for item in extra if item['wd'] in ['Q3579','Q11840144','Q28809510','Q14489623']),None)
    if not b and extra:ref=sorted(extra,key=lambda item:int(item['wd'][1:]))[0]
    if not (ref or b or a):
        title={1720681:'Calamba, Laguna',10630449:'Sunshine Coast, Queensland',11838258:'Bayannur'}.get(key,c['name'])
        ref=linked.get(title) or alternates.get({12359313:'Q533764',1623502:'Q15824',1626801:'Q8167947'}.get(key))
    assert ref or b or a,c['name']
    if ref and distance(c,ref)>15:flags.append('direct discrepancy')
    audit.append([key,c['name'],c['cc'],c['lat'],c['lon'],c['pop'],c['r'],c['t'],c['ct'],','.join(covers),round(offset,3),a.get('ne'),delta1,q,delta2,' / '.join(flags),ref['wd'] if ref else '',round(distance(c,ref),2) if ref else '', bool(land.query(p,predicate='intersects').size),shore.get(str(key),''),detail.get(str(key),'')])
    if flags:
        alerts[str(key)]=audit[-1]
        if 'direct discrepancy' in flags:print(*audit[-1])
print('total',len(rows),'flags',len(alerts),'NE',sum(r[12]!=None for r in audit),'WD',sum(r[14]!=None for r in audit),'same names',sum(x for x in byname.values() if x>1))
reviews=json.loads(Path('scripts/reviews.json').read_text()) if Path('scripts/reviews.json').exists() else {}
with open('docs/accuracy.csv','w') as f:
    w=csv.writer(f)
    w.writerow('GeoNames,name,code,latitude,longitude,population,region,level,countryLevel,intersections,offsetKm,NEname,NEkm,Wikidata,WDkm,flag,directWD,directKm,land,GSHHGLevel,detailLevel,review'.split(','))
    for row in audit:
        note=reviews.get(str(row[0]),'')
        if row[-1] and note:note+=' Higher resolution cell confirms land at this point.'
        w.writerow([*row,note])
with open('docs/regions.md','w') as f:
    print('# Assignments\n\nCounts include lower difficulty levels. Countries without a selected settlement are listed with a zero. Russia spans two game regions.\n',file=f)
    for i,(name,*_) in enumerate(AREAS,1):
        group=[c for c in rows if c['r']==i]
        levels=[{c['id'] for c in group if c['t']<=t} for t in [1,2,3]]
        assert levels[0]<levels[1]<levels[2] and 15<=len(levels[0])<=25 and 40<=len(levels[1])<=75 and 100<=len(levels[2])<=200
        print('##',i,name+'\n\nEasy, medium and hard include',' / '.join(str(len(x)) for x in levels),'cities.\n',file=f)
        for cc in sorted(set(cc for cc in REGION if REGION[cc]==i)|{c['cc'] for c in group}):
            print('-',cc,countries[cc],sum(c['cc']==cc for c in group),file=f)
        print(file=f)
    print('## Natural Earth unit mapping\n',file=f)
    for cc,unit,g in sorted(world,key=lambda x:x[:2]): print('-',unit,'→',cc,file=f)
public=dict(regions=['Whole World']+[a[0] for a in AREAS],countries=countries,cities=[{k:v for k,v in c.items() if k not in ['kind','ascii','adm']} for c in rows])
enc=lambda x:json.dumps(x,separators=(',',':'),sort_keys=True,ensure_ascii=False)
public['version']=hashlib.sha256(enc(public).encode()).hexdigest()[:10]
Path('src/data.json').write_text(enc(public))
print(public['version'])
assert set(alerts)==set(reviews) and all(reviews.values()), 'Review each flagged ID in scripts/reviews.json'
