// touch laptop: mouse and fingers take turns; quality steps down only when really slow
const {chromium}=require('playwright');const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{w:1100,h:640,hybrid:true});const out={};
 const s=()=>p.evaluate(()=>({touch:__t.touchMode,shown:getComputedStyle(document.getElementById('touch')).display,locked:!!document.pointerLockElement,overlay:getComputedStyle(document.getElementById('overlay-start')).display,prompt:document.getElementById('interactPrompt').textContent}));
 out.start=await s();await p.click('#startBtn');await p.waitForTimeout(400);await p.evaluate(()=>{__t.renderer.render=()=>{};__t.skipDrop();__t.player.hp=__t.player.maxHp=1e6;__t.spawnGroundItem(__t.player.position.clone(),{kind:'weapon',key:'axe',ammo:5,rarity:'rare'})});await p.waitForTimeout(150);out.mouse=await s();
 await p.touchscreen.tap(700,200);await p.waitForTimeout(150);out.finger=await s();
 await p.mouse.move(500,300);await p.mouse.down();await p.mouse.up();await p.waitForTimeout(200);out.mouseAgain=await s();
 out.quality=await p.evaluate(()=>{const r=__t.renderer,q=[];for(let i=0;i<300;i++)__t.adaptQuality(1/30);q.push('30fps: '+r.getPixelRatio());for(let i=0;i<60;i++)__t.adaptQuality(.05);q.push('20fps 3s: '+r.getPixelRatio());for(let i=0;i<200;i++)__t.adaptQuality(.05);q.push('20fps 13s: '+r.getPixelRatio()+' shadows '+__t.sun.castShadow);return q});
 console.log(JSON.stringify(out,null,1),errs);await b.close()})().catch(e=>console.log('CRASH',e.message));
