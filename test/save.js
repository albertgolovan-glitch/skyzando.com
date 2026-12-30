// saving: node save.js file case
const {open}=require('./h.js');
const fake=`(()=>{const K=window.__case;const log=window.__log=[];let stored=K.stored||null;const subs=[];const snap=(fromCache)=>({id:'profile',exists:!!stored,data:()=>stored?JSON.parse(JSON.stringify(stored)):undefined,metadata:{fromCache,hasPendingWrites:false}});
 const doc={path:'',onSnapshot(cb,err){subs.push(cb);log.push('sub');if(K.dead){setTimeout(()=>err({code:'unavailable'}),300);return()=>{}}setTimeout(()=>{if(K.cached)cb(snap(true));setTimeout(()=>{log.push('answered');cb(snap(false))},K.slow||400)},100);return()=>{}},
  async set(d){log.push('set '+d.xp+' '+d.look.outfit);if(K.refuse)throw{code:'invalid_argument'};await new Promise(r=>setTimeout(r,60));stored=d;subs.forEach(cb=>cb(snap(false)))}};
 if(K.none)return;window.claude={use:async n=>{await new Promise(r=>setTimeout(r,200));if(K.null)return null;if(n==='db')return{doc:p=>{log.push(p);return doc}};if(n==='user')return{id:async()=>K.noid?null:'u1'};return null}};window.__get=()=>stored})()`;
const base={v:1,mode:'expert',sound:.5,speed:1.2,look:{outfit:'lakehand',body:0,skin:2,style:'cap',hair:1,chute:'stripes',emote:'cheer'},stats:{matches:9,wins:1,top10:4,elims:12,best:1,most:4,seconds:900,chests:9,damage:900},last:[],seen:[],day:'',quests:{}};
const cases={fresh:{},there:{stored:{...base,at:50,xp:1200},cached:true},local:{stored:{...base,at:50,xp:300}},none:{none:true,block:true},nul:{null:true},dead:{dead:true},refuse:{refuse:true},junk:{stored:{xp:'lots',look:{outfit:'<b>',body:9},stats:null,last:'x',quests:{elim:'y'},day:3}},noid:{noid:true}};
(async()=>{const [,,file,...names]=process.argv;for(const name of names){const K=cases[name];
 const init=`window.__case=${JSON.stringify(K)};${K.block?"Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}});":''}${fake}`;
 const {b,p,errs}=await open(file,{w:700,h:420,init,seed:name==='local'?{...base,at:90,xp:2000,look:{...base.look,outfit:'moss'}}:null});
 await p.evaluate(()=>{__t.renderer.render=()=>{}});await p.waitForTimeout(1900);
 const st=()=>p.evaluate(()=>({xp:__t.profile.xp,outfit:__t.profile.look.outfit,mode:__t.profile.mode,wins:__t.profile.stats.wins,log:(window.__log||[]).filter(l=>l!=='sub').join(', ')}));
 console.log(name,'start',JSON.stringify(await st()));
 await p.evaluate(()=>{document.querySelector('[data-tab=locker]').click();document.querySelectorAll('.lb-tile')[1].click()});await p.waitForTimeout(1200);console.log(name,'chose',JSON.stringify(await st()));
 await p.evaluate(()=>{__t.startMatch();__t.skipDrop();for(const b of __t.bots.slice(0,2))__t.applyDamage(b,999,__t.player);__t.applyDamage(__t.player,999,__t.bots[5])});await p.waitForTimeout(700);
 const after=await st();await p.evaluate(()=>document.getElementById('restartBtn').click());await p.waitForTimeout(200);await p.waitForFunction(()=>window.__t&&__t.lobby.on,null,{timeout:30000}).catch(()=>{});
 console.log(name,'match',JSON.stringify(after),'| after reload xp',(await st()).xp,'| errors',JSON.stringify(errs));await b.close()}})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
