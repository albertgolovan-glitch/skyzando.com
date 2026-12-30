// whole matches of bots without pictures: who drives, who flies, how does it end?
const {open}=require('./h.js');
(async()=>{const N=+process.argv[3]||2;const {b,p,errs}=await open(process.argv[2],{w:640,h:360,rafOff:true,duel:true});
 for(let k=0;k<N;k++){ if(k) await p.reload().then(()=>p.waitForFunction(()=>window.__t,null,{timeout:60000,polling:100}));
 const r=await p.evaluate(async()=>{const t=__t,E=t.ev,o={trips:0,km:0,carsec:0,stuck:0,flights:0,airsec:0,fell:0,crash:0,wrecks:0,feed:[],kills:{},left:0};t.startMatch();
  const P=t.player,B=t.bots,V=E('vehicles');P.alive=true;P.hp=1e9;P.maxHp=1e9;P.position.set(0,0,0);
  const feed=[];const el=document.getElementById('killfeed');new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>feed.push([Math.round(E('matchElapsed')),n.textContent])))).observe(el,{childList:true});
  E(`{const a0=applyDamage;applyDamage=function(t,d,s,how){const h=t.hp+t.shield,r=a0(t,d,s,how);const k=how||(s&&s.ride?'planeguns':t.ride?'at rider':'other');const D=window.D||(window.D={});D[k]=(D[k]||0)+Math.max(0,Math.min(h,d));if(!t.alive&&h>0)D['kill '+k]=(D['kill '+k]||0)+1;return r}}`);
  E(`{const f0=leaveVehicle;leaveVehicle=function(f,x){const v=f.ride,m=f.mind;if(v&&m){const L=window.L||(window.L=[]);const tr=m.trip||{};L.push([v.plan.key,Math.round(matchElapsed-v.since)+'s','tries'+(tr.tries||0),tr.x!==undefined?'left '+Math.round(Math.hypot(tr.x-v.pos.x,tr.z-v.pos.z)):'','hp'+Math.round(v.hp),'way'+(tr.way?tr.i+'/'+tr.way.length:'-'),x?'thrown':''].join(' '))}return f0(f,x)}}`);
  let rams=0,shots=0;const line=[],lay=[0,0,0,0,0],storm=window.S={n:0};const still=new Map();
  const was=new Map(),fly=new Map();let T0=performance.now(),worst=0,n=0;
  while(n++<60*400&&B.filter(b=>b.alive).length>1&&performance.now()-T0<+50000){
   // the player just watches from far away
   P.hp=1e9;P.air=null;P.position.set(-262,60,40);P.landedAt=1e9;P.hidden=true;
   const a=performance.now();E('matchElapsed+=1/60');t.fixedUpdate(1/60);worst=Math.max(worst,performance.now()-a);if(n%3===0)await 0;if(n%1500===0)line.push(Math.round(E('matchElapsed'))+'s:'+B.filter(b=>b.alive).length);if(n===60*50)for(const b of B)if(b.alive)lay[E('worldAt')(b.position.x,b.position.z)]++;if(n%60===0)for(const b of B){if(!b.alive||b.air)continue;const s=still.get(b)||{x:b.position.x,z:b.position.z,t:0,m:0};if(Math.hypot(b.position.x-s.x,b.position.z-s.z)>3){s.x=b.position.x;s.z=b.position.z;s.t=0}else if(++s.t>s.m){s.m=s.t;s.at=[Math.round(s.x),Math.round(s.z),b.mind&&b.mind.plan&&b.mind.plan.name]}still.set(b,s)}
   for(const b of B){if(!b.alive){was.delete(b);continue}const v=b.ride;if(v&&was.get(b)!==v){was.set(b,v);if(v.kind==='car')o.trips++;else o.flights++;}
    if(!v&&was.get(b)){was.delete(b);if(b.air)o.fell++;}
    if(v&&v.kind==='car'){o.carsec+=1/60;o.km+=Math.abs(v.far)/60000;if(Math.abs(v.far)<1)o.stuck+=1/60}
    if(v&&v.kind==='plane'&&!v.onGround)o.airsec+=1/60;}
  }
  o.line=line.join(' ');o.lay=lay;o.still=[...still.values()].sort((a,b)=>b.m-a.m).slice(0,4).map(s=>s.m+'s '+s.at);o.damage=window.D;for(const k in o.damage)o.damage[k]=Math.round(o.damage[k]);o.exits=(window.L||[]).length;o.end=[Math.round(E('matchElapsed')),B.filter(b=>b.alive).length,'alive'];o.wrecks=V.filter(v=>v.wreck).map(v=>v.plan.key);o.worst=Math.round(worst);
  o.feed=feed.filter(f=>/ran over|blew|crash|brought|explos/i.test(f[1])).map(f=>f.join(' ')).slice(0,14);o.total=feed.length;
  for(const k in o)if(typeof o[k]==='number')o[k]=+o[k].toFixed(2);return o});
 console.log(JSON.stringify(r));}
 console.log('errors',errs.slice(0,6));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,900));process.exit(1)});
