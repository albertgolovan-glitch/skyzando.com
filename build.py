# puts the game together: src/game.html with every //@@name@@ line replaced by src/name.js -> build/index.html
import os,re,sys
R=os.path.dirname(os.path.abspath(__file__))
t=open(R+'/src/game.html',encoding='utf8').read()
t,n=re.subn(r'^//@@(\w+)@@$',lambda m:open(f'{R}/src/{m.group(1)}.js',encoding='utf8').read().rstrip('\n'),t,flags=re.M)
t=t.replace('1/*PEOPLE_BYTES*/',str(sum(os.path.getsize(f'{R}/people/{n}') for n in os.listdir(R+'/people'))))
out=sys.argv[1] if len(sys.argv)>1 else R+'/build/index.html'
os.makedirs(os.path.dirname(os.path.abspath(out)),exist_ok=True)
open(out,'w',encoding='utf8').write(t)
open(R+'/build/check.mjs','w',encoding='utf8').write(t[t.index('<script type="module">')+22:t.rindex('</script>')])
print(n,'parts,',t.count('\n'),'lines,',len(t)//1024,'KB ->',out)
