#!/bin/bash
# many.sh file kind skill seconds [processes]: win rate from many matches at once
cd "$(dirname "$0")"; n=${5:-4}; id=$$
for i in $(seq $n); do timeout $(($4+30)) node wins.js "$1" $2 $3 $4 >many-$id-$i.txt 2>&1 & done; wait
python3 - "$1" $2 $3 many-$id-*.txt <<'E'
import sys,json,re
pl=[];kills=sec=0;gun={};bad=[]
for f in sys.argv[4:]:
    t=open(f).read().strip()
    if 'CRASH' in t or not t.startswith('{'): bad.append(t[:300]);continue
    j,_=json.JSONDecoder().raw_decode(t);rest=t[_:].strip()
    if rest!='[]':bad.append(rest[:300])
    p=[int(x) for x in j['places'].split()];pl+=p;kills+=j['myKills']*len(p);sec+=j['sec']*len(p);w=j['won']
    for d in j['deaths']:
        g=d.split('@')[0];gun[g]=gun.get(g,0)+1
n=len(pl);won=pl.count(1);top=sum(1 for p in pl if p<=5)
print(f"{sys.argv[1].split('/')[-1]} {sys.argv[2]} {sys.argv[3]}: won {won} of {n} ({won/n*100:.0f}%), top five {top/n*100:.0f}%, average place {sum(pl)/n:.1f}, kills {kills/n:.1f}, {sec/n:.0f} s | killed by", ', '.join(f'{k} {v}' for k,v in sorted(gun.items(),key=lambda x:-x[1])[:6]), *bad)
E
rm -f many-$id-*.txt
