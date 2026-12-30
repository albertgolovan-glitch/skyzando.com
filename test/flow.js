// the way through the lobby like a person: node flow.js file outprefix lock|nolock|phone
const {open}=require('./h.js');
(async()=>{const [,,file,out,kind]=process.argv,phone=kind==='phone';const {b,p,errs}=await open(file,{w:phone?750:1000,h:phone?342:560,phone,search:true});
 const ok=(n,v)=>{console.log(kind,'|',n,'|',v)},wait=ms=>p.waitForTimeout(ms),st=()=>p.evaluate(()=>({m:__t.matchStarted,s:!!__t.lobby.search,on:__t.lobby.on,paused:__t.paused,lock:!!document.pointerLockElement,start:getComputedStyle(document.getElementById('overlay-start')).display,btn:document.getElementById('startBtn').textContent,txt:document.getElementById('lbSearch').textContent,el:__t.elapsed,air:__t.player.air,vis:__t.bots.filter(b=>b.rig.visible).length,hud:getComputedStyle(document.getElementById('hud')).display}));
 const shot=async n=>{await p.evaluate(()=>{__t.renderer.render=real});await wait(500);await p.screenshot({path:out+n});await p.evaluate(()=>{__t.renderer.render=()=>{}})};
 const press=async s=>{const r=await p.locator(s).boundingBox();if(phone)await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);else await p.mouse.click(r.x+r.width/2,r.y+r.height/2)};
 if(kind==='nolock') await p.evaluate(()=>{Element.prototype.requestPointerLock=()=>Promise.reject(new Error('no'))});
 let s=await st();ok('lobby shown, HUD hidden',s.on&&!s.m&&s.hud==='none'&&s.start==='block');
 // dragging turns you, a click plays an emote, neither starts a match
 const y0=await p.evaluate(()=>__t.player.stage.yaw);const cx=phone?375:500;
 if(!phone){await p.mouse.move(cx,250);await p.mouse.down();await p.mouse.move(cx+120,255,{steps:8});await p.mouse.up();await wait(200);ok('drag turns the fighter',Math.abs(await p.evaluate(()=>__t.player.stage.yaw)-y0)>0.8);await p.mouse.click(cx,250);}else await p.touchscreen.tap(cx,170);
 await wait(150);ok('tap plays an emote',await p.evaluate(()=>!!__t.player.stage.emote));s=await st();ok('no match by touching the picture',!s.m&&!s.s);
 await press('#startBtn');await wait(900);s=await st();ok('searching, button says cancel',s.s&&s.btn==='Cancel'&&/Gathering fighters/.test(s.txt));ok('mouse',kind+' lock='+s.lock);await p.evaluate(()=>{if(__t.lobby.search)__t.lobby.search.t=0});await p.screenshot({path:out+'-search.png'});await p.evaluate(()=>{__t.lobby.search.t=0;window.real=__t.renderer.render;__t.renderer.render=()=>{}});
 // clicks and keys do nothing now
 await p.keyboard.press('Digit2');await p.keyboard.press('Space');
 if(s.lock){await p.evaluate(()=>document.exitPointerLock());}else await press('#startBtn');await wait(500);s=await st();ok('cancel goes back',!s.s&&!s.m&&s.btn==='Play'&&s.vis===8);
 await wait(1300);await press('#startBtn');await p.evaluate(()=>{if(__t.lobby.search)__t.lobby.search.t=3.2});await p.waitForFunction(()=>__t.matchStarted,null,{timeout:15000}).catch(async e=>{console.log(kind,'STUCK',JSON.stringify(await st()),errs);process.exit(1)});await wait(500);s=await st();ok('the plane, lobby gone',s.m&&!s.on&&s.start==='none'&&s.air==='plane'&&s.hud!=='none');
 ok('nobody left standing around',await p.evaluate(()=>[__t.player,...__t.bots].every(f=>!f.stage)));ok('view offset off',await p.evaluate(()=>!__t.camera.view||!__t.camera.view.enabled));await wait(700);await shot('-plane.png');
 // pause
 if(phone) await press('#tPause'); else if(kind==='lock') await p.evaluate(()=>document.exitPointerLock()); else await p.keyboard.press('KeyP');
 await wait(300);s=await st();ok('paused',s.paused);const e0=s.el;await wait(500);s=await st();ok('time stands still',s.el===e0);await shot('-pause.png');
 await wait(1300);await press('#resumeBtn');await wait(700);s=await st();ok('goes on',!s.paused&&s.el>e0);
 // the end
 await p.evaluate(()=>{const t=__t;t.skipDrop();t.player.landedAt=-99;for(let i=0;i<3;i++)t.applyDamage(t.bots[i],999,t.player);});await wait(300);
 ok('counted',await p.evaluate(()=>JSON.stringify(__t.run.counts)));
 await p.evaluate(()=>{const t=__t;t.bots.slice(3).forEach(b=>{if(b.alive)t.applyDamage(b,999,t.player)})});await wait(3200);
 ok('victory',await p.evaluate(()=>__t.gameOver&&document.getElementById('endTitle').textContent+' '+document.getElementById('endRows').innerText.replace(/\n+/g,' | ')));await shot('-win.png');
 const xp=await p.evaluate(()=>__t.profile.xp);await press('#restartBtn');await wait(1200);await p.waitForFunction(()=>window.__t&&__t.lobby.on);await wait(1500);
 ok('back in the lobby with the XP',await p.evaluate(x=>__t.profile.xp===x&&x>0&&__t.profile.stats.wins===1&&__t.profile.stats.elims===29,xp));await p.screenshot({path:out+'-back.png'});
 console.log(kind,'errors',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
