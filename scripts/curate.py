from common import *
from collections import defaultdict
cities=list(names())
lookup=defaultdict(list)
for c in cities:
    for n in {norm(c['ascii']),norm(c['name'])}: lookup[c['cc'],n].append(c)
tier=1
for line in open("scripts/choices.txt"):
    if line.startswith('#'):
        tier+=1
        continue
    cc,items=line.strip().split(':')
    for item in items.split('|'):
        name,_,state=item.partition('@')
        matches=[c for c in lookup[cc,norm(name)] if not state or c['adm']==state]
        if not matches:
            raise ValueError('Missing',cc,name,[c['name'] for c in cities if c['cc']==cc and c['ascii'].lower().startswith(name.lower()[:3])][:6])
        else: max(matches,key=lambda c:c['pop']).setdefault('tier',tier)
ne=places()
east=russia()
# Keep the selections stable even if other data change upstream.
pool=defaultdict(list)
for c in cities:
    n=ne.get(c['id'])
    if c['cc'] in ('GS','TF','AQ') or c['name']=='Plymouth' and c['cc']=='MS':continue
    if c['id'] in (3578038,4043909,4458228,5221931,5359777,5367929,5391710,5812944,4155966,2447938) or c['name'] in ('North Guwāhāti','Bandundu Province','Greater Sudbury','Central Coast','Panalanoy','Bhiwandi','East Providence'): continue
    c['r']=classify(c,east)
    if n and distance(c,n)>35:n=None
    if c['kind']=='PPLC': c.setdefault('tier',3 if c['pop']<120000 else 2)
    if not (n or 'tier' in c or c['kind']=='PPLA' or c['pop']>=90000):continue
    c['score']=math.log10(1+max(c['pop'],(n['metro'] or 0)*.65 if n else 0))+.14*(8-n['rank'] if n else -1)+.3*(c['kind']=='PPLA')+.4*(c['kind']=='PPLC')
    pool[c['r']].append(c)
out=[]
for i,(label,_,med,hard) in enumerate(AREAS,1):
    group=pool[i]
    chosen=[]
    for level,size in [(1,0),(2,med),(3,hard)]:
        new=[c for c in group if c.get('tier')==level]
        chosen+=new
        left=[c for c in group if 'tier' not in c]
        for c in left:c['space']=min(distance(c,d) for d in chosen)
        while len(chosen)<size:
            options=[c for c in left if c['space']> (30 if level==3 else 45)]
            if not options:break
            best=max(options,key=lambda c:c['score']+min(1.25,math.log10(c['space']/45))*(.95 if level==3 else .67))
            best['tier']=level
            chosen.append(best)
            for c in left:c['space']=min(c['space'],distance(c,best))
    print(label,[sum(c['tier']<=j for c in chosen) for j in (1,2,3)])
    out.extend(chosen)
with open('scripts/selection.tsv','w') as f:
    for c in out: print(c['id'],c['cc'],c['name'],c['r'],c['tier'],sep='\t',file=f)
print('Not covered',REGION.keys()-{c['cc'] for c in out})
