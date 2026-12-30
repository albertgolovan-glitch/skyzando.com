// the finished website in a browser, from a small web server, nothing else reachable: visit.js FOLDER desk|phone|iphone|nogl|slow OUT
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const [,,dir,kind,out]=process.argv,types={html:'text/html; charset=utf-8',js:'text/javascript',json:'application/json',webp:'image/webp',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',ico:'image/x-icon',woff2:'font/woff2',webmanifest:'application/manifest+json',txt:'text/plain'},asked={};
const at=process.env.AT||''; // AT=/folder when the site lives in a folder of its address, as on GitHub
const live=process.env.SITE||''; // SITE=https://…/ visits the real website instead of FOLDER
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';asked[u]=(asked[u]||0)+1;const f=path.join(dir,u);if(!f.startsWith(path.resolve(dir))&&!f.startsWith(dir)||!fs.existsSync(f)){asked['MISSING '+u]=1;r.writeHead(404,{'content-type':types.html});return r.end(fs.readFileSync(dir+at+'/404.html'))}
 const b=fs.readFileSync(f),e=f.split('.').pop(),tag='"'+b.length+'"',z=/html|js|json|svg|webmanifest|txt/.test(e);if(q.headers['if-none-match']===tag){r.writeHead(304);return r.end()}
 r.writeHead(200,{'content-type':types[e]||'application/octet-stream','cache-control':'public, max-age=0, must-revalidate',etag:tag,...(z?{'content-encoding':'gzip'}:{})});r.end(z?zlib.gzipSync(b):b)});
const ok=(n,v,x='')=>console.log(v?'ok  ':'FAIL',n,x);
srv.listen(0,'127.0.0.1',async()=>{try{const home=live||'http://localhost:'+srv.address().port+at+'/',phone=kind!=='desk'&&kind!=='nogl';
 const b=await chromium.launch({...(live&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{}),args:kind==='nogl'?['--disable-gpu','--disable-webgl','--disable-3d-apis','--disable-software-rasterizer']:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const c=await b.newContext({viewport:phone?{width:390,height:720}:{width:1200,height:700},hasTouch:phone,isMobile:phone,...(kind==='iphone'?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'}:{})});
 const away=[],errs=[];await c.route(u=>u.hostname!==new URL(home).hostname,r=>{away.push(r.request().url());r.abort()});const p=await c.newPage();if(live)p.on('response',r=>{const u=new URL(r.url()).pathname;asked[u]=(asked[u]||0)+1;if(r.status()>=400)asked['MISSING '+u]=1});p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(/error|warning/.test(m.type()))errs.push(m.type()+': '+m.text().slice(0,200))});
 if(kind==='iphone')await p.addInitScript(()=>{delete Element.prototype.requestPointerLock;Object.defineProperty(Document.prototype,'fullscreenEnabled',{get:()=>false})});
 if(kind==='slow'){const s=await c.newCDPSession(p);await s.send('Network.emulateNetworkConditions',{offline:false,latency:120,downloadThroughput:1.2e6,uploadThroughput:4e5})}
 const press=s=>phone?p.tap(s):p.click(s),show=s=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&getComputedStyle(e).display!=='none'},s),wait=ms=>p.waitForTimeout(ms);
 const t0=Date.now();await p.goto(home,{waitUntil:'commit'});if(out){await wait(kind==='slow'?2500:700);await p.screenshot({path:out+'-loading.png',timeout:20000}).catch(()=>{})}
 if(kind==='nogl'){await wait(4000);console.log(await p.evaluate(()=>document.getElementById('loadingText').textContent));if(out)await p.screenshot({path:out+'-nogl.png'});await b.close();return srv.close()}
 await p.waitForFunction(()=>document.getElementById('loading').style.display==='none',null,{timeout:45000,polling:100});console.log('in the lobby after',Date.now()-t0,'ms');
 ok('title',(await p.title())==='Skyzando: 3D battle royale in your browser');ok('fonts are ours',await p.evaluate(()=>document.fonts.ready.then(()=>document.fonts.check("italic 800 20px 'Barlow Condensed'"))));
 await wait(1200);ok('bots are counted right',(await p.textContent('#lbNote')).startsWith('29 bots'));if(out)await p.screenshot({path:out+'-lobby.png'});
 await press('[data-tab=career]');await wait(300);ok('saving is explained',(await p.textContent('#lbSaved'))==='Your progress is saved in this browser.');
 await press('[data-tab=controls]');await wait(300);console.log('settings:',(await p.innerText('#lbSettings')).replace(/\s+/g,' '));if(out)await p.screenshot({path:out+'-settings.png'});
 if(kind==='slow'){console.log(JSON.stringify(asked));ok('nothing missing',!Object.keys(asked).some(k=>k.startsWith('MISSING')));ok('nothing loaded twice',Object.values(asked).every(n=>n===1));ok('nothing from elsewhere',!away.length,away.join(' '));console.log('errors',errs.slice(0,5));await b.close();return srv.close()}
 await press('[data-tab=play]');await wait(300);await press('#startBtn');await wait(900);const full=await p.evaluate(()=>!!document.fullscreenElement);
 if(kind==='phone')ok('full screen with Play',full);else ok('no full screen by itself',!full);
 await p.waitForFunction(()=>document.body.classList.contains('playing'),null,{timeout:40000,polling:200});ok('the match runs',true);await wait(2500);if(out)await p.screenshot({path:out+'-match.png'});
 if(phone){await p.tap('#tPause');await wait(500);ok('pause',await show('#overlay-pause'));await p.tap('#leaveBtn');await wait(200);await p.tap('#leaveBtn')}
 else {ok('mouse is caught',await p.evaluate(()=>!!document.pointerLockElement));await p.evaluate(()=>document.exitPointerLock());await wait(500);ok('pause',await show('#overlay-pause'));await p.click('#leaveBtn');await wait(200);await p.click('#leaveBtn')}
 await wait(1500);await p.waitForFunction(()=>document.getElementById('loading').style.display==='none'&&document.getElementById('lbXp').textContent,null,{timeout:45000,polling:200});
 const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('bonebound-profile')));ok('the match is remembered',s.xp>0&&JSON.stringify(s.stats).length>5,'xp '+s.xp+' shown '+await p.textContent('#lbXp'));
 ok('nothing from elsewhere',!away.length,away.join(' '));ok('nothing missing',!Object.keys(asked).some(k=>k.startsWith('MISSING')),JSON.stringify(asked));
 const q=await c.newPage();await q.goto(home+'nowhere');ok('wrong address',(await q.textContent('body')).includes('nothing at this address'));
 console.log('errors',[...new Set(errs)].slice(0,5));await b.close();srv.close()}catch(e){console.log('CRASH',e.message.slice(0,700));process.exit(1)}});
