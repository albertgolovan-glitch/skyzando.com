# makes the stand-alone website out of the game file: make.py GAME PEOPLE OUT [https://address]
import sys,os,re,shutil,json,zipfile
game,people,out=sys.argv[1:4]; address=(sys.argv[4].rstrip('/')+'/') if len(sys.argv)>4 else ''
here=os.path.dirname(os.path.abspath(__file__)); npm=here+'/../node_modules'
assert not os.path.exists(out), 'choose a new folder'
for d in ('lib','fonts','art','people'): os.makedirs(f'{out}/{d}')
t=open(game,encoding='utf8').read()
def swap(a,b):
    global t; assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
LIB='lib/three-0.160.1.module.min.js'
swap('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js','./'+LIB)
t,n=re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>\n','',t); assert n==1
t,n=re.subn(r'<meta name="claude:search"[^>]*>\n','',t); assert n==1
say='Jump out of a plane onto an island of five worlds, from snow to desert, and be the last of 30 fighters standing. Free 3D battle royale in your browser.'
head=f'''<meta name="description" content="{say}">
<meta name="theme-color" content="#2f1c0d">
<link rel="icon" href="favicon.ico" sizes="48x48"><link rel="icon" href="art/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="art/apple-touch-icon.png"><link rel="manifest" href="site.webmanifest">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Skyzando"><meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta property="og:type" content="website"><meta property="og:site_name" content="Skyzando"><meta property="og:title" content="Skyzando: last one standing"><meta property="og:description" content="{say}">
<meta property="og:image" content="{address}art/preview.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="A parachutist above an island with snow, forest and desert"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="art/island.jpg" as="image"><link rel="modulepreload" href="{LIB}"><link rel="preload" href="people/people.json" as="fetch" crossorigin="anonymous" fetchpriority="low">
<link rel="preload" href="fonts/barlow-condensed-latin-800-italic.woff2" as="font" type="font/woff2" crossorigin>
<style>
'''+''.join(f"  @font-face{{font-family:'Barlow Condensed';font-style:{s};font-weight:{w};font-display:swap;src:url(fonts/barlow-condensed-latin-{w}-{s}.woff2) format('woff2');}}\n" for w,s in ((600,'normal'),(700,'normal'),(800,'normal'),(700,'italic'),(800,'italic')))+'''</style>
'''
swap('<title>Skyzando</title>\n','<title>Skyzando: 3D battle royale in your browser</title>\n'+head)
i=t.index('</style>',t.index('#loading{')); t=t[:i]+'''  #loading{background:linear-gradient(rgba(20,40,60,.25),rgba(20,12,4,.55)),#7fbdea url(art/island.jpg) center/cover;color:#fff3dc;text-shadow:0 1px 8px rgba(0,0,0,.8);}
'''+t[i:]
open(out+'/index.html','w',encoding='utf8').write(t)
shutil.copy(npm+'/three/build/three.module.min.js',f'{out}/{LIB}')
for f in os.listdir(here+'/fonts'): shutil.copy(f'{here}/fonts/{f}',out+'/fonts')
for f in ('icon.svg','icon-192.png','icon-512.png','maskable-512.png','apple-touch-icon.png','preview.jpg','island.jpg'): shutil.copy(f'{here}/art/{f}',out+'/art')
shutil.copy(here+'/art/favicon.ico',out)
for f in ('people.json','skins.webp','cloth.webp','folds.webp','hair.webp'): shutil.copy(f'{people}/{f}',out+'/people')
json.dump({'name':'Skyzando','short_name':'Skyzando','description':say,'start_url':'./','scope':'./','id':'./','display':'fullscreen','orientation':'any','background_color':'#2f1c0d','theme_color':'#2f1c0d','categories':['games'],
 'icons':[{'src':'art/icon-192.png','sizes':'192x192','type':'image/png'},{'src':'art/icon-512.png','sizes':'512x512','type':'image/png'},{'src':'art/maskable-512.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open(out+'/site.webmanifest','w'),indent=1)
open(out+'/_headers','w').write('/*\n  X-Content-Type-Options: nosniff\n\n/lib/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n')
open(out+'/404.html','w').write('''<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Not here: Skyzando</title>
<style>html,body{height:100%;margin:0}body{display:grid;place-content:center;gap:18px;justify-items:center;padding:0 24px;box-sizing:border-box;text-align:center;background:linear-gradient(#2f1c0d,#7a4413);color:#fff3dc;font:18px/1.4 system-ui,sans-serif}a{padding:14px 28px;border-radius:8px;background:#ffc44d;color:#331b04;font-weight:700;text-decoration:none}p{margin:0}</style></head>
<body><p>There is nothing at this address.</p><a href="'''+(re.sub(r'^https?://[^/]+','',address) or '/')+'''">Play Skyzando</a></body></html>
''')
rd=lambda p:open(p,encoding='utf8').read().strip()
open(out+'/licenses.txt','w',encoding='utf8').write('Skyzando uses the following work by others.\n\n\n1. three.js 0.160.1 (lib/)\n\n'+rd(npm+'/three/LICENSE')+'\n\n\n2. Barlow Condensed (fonts/)\n\n'+rd(npm+'/@fontsource/barlow-condensed/LICENSE')+'\n\n\n3. MakeHuman (people/)\n\nBodies, faces, clothes and hair are made from the MakeHuman collection (www.makehumancommunity.org), released to the public domain under CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/\n')
left=[u for u in re.findall(r'https?://[^\s"\'<>)]+',t) if not re.match(r'http://www\.w3\.org/',u) and not (address and u.startswith(address))]
print('addresses left in the page:',left)
z=out.rstrip('/')+'.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as f:
    for r,_,fs in os.walk(out):
        for n in sorted(fs): f.write(os.path.join(r,n),os.path.relpath(os.path.join(r,n),out))
print(sum(len(fs) for _,_,fs in os.walk(out)),'files,',os.path.getsize(z)//1024,'KB zip')
