// the drop with a real keyboard and mouse inside the sandboxed page frame
const {open}=require('./h.js');
(async()=>{const mode=process.argv[3];const {b,p,errs}=await open(process.argv[2],{w:640,h:400});
 await p.goto('http://host.test/'+mode);await p.waitForTimeout(800);const F=()=>p.frames().find(f=>f.url().startsWith('http://game.test'));await F().waitForFunction(()=>window.__t);
 const st=()=>F().evaluate(()=>{const P=__t.player;return{air:P.air,yaw:P.yaw,pitch:P.pitch,vx:P.vel.x,vz:P.vel.z,hp:P.hp,ammo:P.inventory[0].ammo,charging:P.charging,s:__t.flight.s}});const out={mode};
 await F().evaluate(()=>{__t.renderer.render=()=>{}});await F().click('#startBtn');await p.waitForTimeout(400);
 out.locked=await F().evaluate(()=>!!document.pointerLockElement);let a=await st();out.aboard=a.air;
 await p.mouse.move(200,200);await p.waitForTimeout(80);a=await st();await p.mouse.move(300,220,{steps:5});await p.waitForTimeout(100);let c=await st();out.mouseLooks=Math.abs(c.yaw-a.yaw)>.05;
 await F().waitForFunction(()=>__t.flight.s>-235);
 await p.mouse.down();await p.waitForTimeout(100);await p.mouse.up();c=await st();out.clickDoesNotShootOrJump=c.air==='plane'&&c.ammo===12&&!c.charging;
 out.prompt=await F().evaluate(()=>document.getElementById('interactPrompt').textContent);
 await p.keyboard.down('Space');await p.waitForTimeout(500);c=await st();out.spaceJumps=c.air==='fall';await p.keyboard.down('Space');await p.keyboard.down('Space');await p.waitForTimeout(80);out.heldSpaceKeepsFalling=(await st()).air==='fall';await p.keyboard.up('Space');
 await F().evaluate(()=>{__t.player.yaw=0});a=await st();await p.keyboard.down('KeyD');await p.waitForTimeout(700);c=await st();out.dSteersRight=c.vx-a.vx>5||c.vx>18;await p.keyboard.up('KeyD');
 await p.keyboard.press('Space');await p.waitForTimeout(100);out.spaceOpens=(await st()).air==='chute';
 await F().evaluate(()=>{const P=__t.player,s=__t.bots[0].spot;P.position.set(s.x+20,__t.footY(s.x+20,s.z)+9,s.z)});await F().waitForFunction(()=>!__t.player.air,{timeout:9000});c=await st();out.landedHp=c.hp;
 await p.waitForTimeout(900);await p.mouse.down();await p.waitForTimeout(300);await p.mouse.up();await p.waitForTimeout(100);out.shootsAfterLanding=(await st()).ammo===11;out.overlay=await F().evaluate(()=>getComputedStyle(document.getElementById('overlay-start')).display);
 await F().waitForFunction(()=>__t.bots.every(b=>!b.air),{timeout:40000});out.leftovers=await F().evaluate(()=>new Promise(r=>setTimeout(()=>r({folding:__t.foldingChutes.length,chutes:__t.bots.filter(b=>b.chute).length,streaks:__t.streaks.visible}),2200)));
 console.log(JSON.stringify(out),'errors',errs.filter(e=>!/Blocked pointer lock/.test(e)));await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
