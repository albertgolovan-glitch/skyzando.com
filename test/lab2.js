// lab for people: node lab2.js out.png w h 'code using lab' ['code2' ...] -> one picture each, side by side
const {chromium}=require('playwright');const fs=require('fs');const S=__dirname+'/..';
(async()=>{const [,,out,w,h,...codes]=process.argv;const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,1500))});
const html=fs.readFileSync(__dirname+'/lab2.html','utf8').replace('/*FIGURE*/',()=>fs.readFileSync(S+'/src/figure.js','utf8'));
await p.route('**/*',r=>{const u=r.request().url();if(u.endsWith('test/'))return r.fulfill({contentType:'text/html',body:html});if(u.endsWith('three.js'))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(S+'/node_modules/three/build/three.module.js')});const f=S+'/people/'+u.split('/people/')[1];return fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f)}):r.fulfill({status:404})});
await p.goto('http://game.test/');await p.waitForFunction(()=>window.lab,null,{timeout:40000});let i=0;
for(const c of codes){await p.evaluate(c=>{lab.clear();new Function('lab',c)(lab)},c);await p.screenshot({path:codes.length>1?out.replace('.png','-'+(i++)+'.png'):out})}
await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
