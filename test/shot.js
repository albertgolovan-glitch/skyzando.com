const {open}=require('./h.js');
(async()=>{const [,,file,out,w,h]=process.argv;const {b,p,errs}=await open(file,{w:+w||1280,h:+h||720});
 await p.waitForTimeout(1500);await p.screenshot({path:out+'-start.png'});
 await p.click('#startBtn');await p.waitForTimeout(4000);
 console.log('locked',await p.evaluate(()=>!!document.pointerLockElement),'overlay',await p.evaluate(()=>getComputedStyle(document.getElementById('overlay-start')).display));
 await p.evaluate(()=>{document.getElementById('overlay-start').style.display='none'});
 await p.evaluate(()=>{const t=__t;t.player.shield=50;t.player.inventory[2]={kind:'weapon',key:'hammer',ammo:Infinity,rarity:'epic'};t.player.inventory[3]={kind:'heal',key:'shieldPotion',count:2,rarity:'rare'}});
 await p.waitForTimeout(1500);await p.screenshot({path:out+'-play.png'});console.log(await p.evaluate(()=>({calls:__t.renderer.info.render.calls,tris:__t.renderer.info.render.triangles})));console.log('errors',errs);await b.close()})();
