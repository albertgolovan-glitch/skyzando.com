// who dies early and why?
const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{rafOff:true});const G=[];const t0=Date.now();
 while(Date.now()-t0<+process.argv[3]*1000){if(G.length){await p.goto('http://game.test/');await p.waitForFunction(()=>window.__t)}
 G.push(...await p.evaluate(()=>{const t=__t,P=t.player,B=t.bots,D=1/60;t.startMatch();t.skipDrop();P.landedAt=1e9;for(const b of B)b.landedAt=0;let n=0;const out=[],alive=new Set(B),met=new Map();
  while(n<60*45&&B.filter(b=>b.alive).length>1){n++;P.position.set(0,-200,0);P.hp=100;t.updateMist(n*D,t.elapsed);t.updateBots(D,t.elapsed);t.step(D);if(n%30===0){for(const q of t.particles)t.scene.remove(q.mesh);t.particles.length=0;for(const d of t.dmgNumbers)d.el.remove();t.dmgNumbers.length=0}
   for(const b of B)if(b.alive&&b.mind.foe&&b.mind.foe.seen){const k=b.id+'>'+b.mind.foe.f.id;if(!met.has(k)){const f=b.mind.foe.f;met.set(k,{t:n*D,d:Math.hypot(f.position.x-b.position.x,f.position.z-b.position.z),was:b.mind.prev||'-'})}}
   for(const b of B)if(b.alive&&b.mind.plan.name!=='fight')b.mind.prev=b.mind.plan.name;
   for(const b of [...alive])if(!b.alive){alive.delete(b);const k=B.find(q=>q.id===b.lastDamageBy);if(!k)continue;const a=met.get(k.id+'>'+b.id),c=met.get(b.id+'>'+k.id);const it=k.inventory[k.activeSlot];out.push({t:+(n*D).toFixed(1),gun:it?it.key:'?',killerSawAt:a?+(a.d).toFixed(0):null,len:a?+(n*D-Math.min(a.t,c?c.t:99)).toFixed(1):null,victimSaw:!!c,victimWas:c?c.was:b.mind.plan.name,killerWas:a?a.was:'?',killerHp:Math.round(k.hp+k.shield),others:B.filter(q=>q.alive&&q!==k&&Math.hypot(q.position.x-b.position.x,q.position.z-b.position.z)<45).length})}}
  return out}))}
 const med=a=>{a=a.filter(v=>v!==null).sort((x,y)=>x-y);return a[Math.floor(a.length/2)]},cnt=f=>{const o={};G.forEach(g=>{const k=f(g);o[k]=(o[k]||0)+1});return Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+Math.round(v/G.length*100)+'%').join(', ')};
 const h={};G.forEach(g=>{const k=Math.floor(g.t/5)*5;h[k]=(h[k]||0)+1});
 console.log(JSON.stringify({kills:G.length,deathsPer5s:h,startDistance:cnt(g=>g.killerSawAt===null?'?':g.killerSawAt<15?'<15m':g.killerSawAt<30?'15-30m':'30m+'),fightLengthMedian:med(G.map(g=>g.len)),len90:G.map(g=>g.len).filter(v=>v!==null).sort((a,b)=>a-b)[Math.floor(G.length*.85)],gun:cnt(g=>g.gun),victimSawKiller:cnt(g=>g.victimSaw),victimWas:cnt(g=>g.victimWas),killerWas:cnt(g=>g.killerWas),thirdPeopleNear:cnt(g=>g.others)},null,1),errs.slice(0,3));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
