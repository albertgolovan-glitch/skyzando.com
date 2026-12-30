// follow bots that make no progress: node trace.js file seconds [plan]
const {open}=require('./h.js');
(async()=>{const [,,file,secs,only]=process.argv;const {b,p,errs}=await open(file,{rafOff:true});const t0=Date.now();let shown=0;
 while(Date.now()-t0<+secs*1000&&shown<5){await p.goto('http://game.test/');await p.waitForFunction(()=>window.__t);
  const r=await p.evaluate((only)=>{const t=__t;t.startMatch();t.skipDrop();t.bots.forEach(b=>b.landedAt=0);t.player.position.y=-400;t.player.alive=false;const out=[];
   const tr=t.bots.map(()=>[]);let n=0;
   while(n<60*150&&out.length<3){n++;t.updateMist(n/60,t.elapsed);t.fixedUpdate(1/60);t.updateHouses(1/60);if(n%30===0){for(const q of t.particles)t.scene.remove(q.mesh);t.particles.length=0;for(const d of t.dmgNumbers)d.el.remove();t.dmgNumbers.length=0}
    if(n%8===0)t.bots.forEach((b,i)=>{if(!b.alive)return;const w=b.position,m=b.mind,h=t.houseAt(w.x,w.z),a=h?t.into(h,w.x,w.z,{}):w,g=h?t.into(h,m.way.x,m.way.z,{}):m.way,L=tr[i];
     L.push({x:w.x,z:w.z,s:`${a.x.toFixed(2)},${a.z.toFixed(2)},${(w.y-(h?h.y:0)).toFixed(2)}>${g.x.toFixed(2)},${g.z.toFixed(2)} v${Math.hypot(b.vel.x,b.vel.z).toFixed(1)}/${m.speed.toFixed(1)}${m.freeing?'F':''}${b.grounded?'':'~'}`,pl:m.plan.name,h:h?h.plan.name:'open',sp:m.speed});if(L.length>16)L.shift();
     if(L.length===16&&L.every(q=>q.sp>1.5&&q.pl===L[0].pl)&&!['fight','heal','cheer','flee'].includes(L[0].pl)&&Math.hypot(L[0].x-w.x,L[0].z-w.z)<.5&&(!only||L[0].h===only)){const p=m.plan,q=h?t.into(h,p.x,p.z,{}):p;out.push(`${p.name} ${L[0].h} goal ${q.x.toFixed(1)},${q.z.toFixed(1)},${(p.y-(h?h.y:0)).toFixed(1)} left ${m.way.left?.toFixed(1)} ${p.thing?p.thing.kind+' reach '+t.withinReach(b,p.x,p.y,p.z):''}\n   `+L.map(q=>q.s).join(' | '));tr[i]=[]}})}
   return out},only);
  for(const x of r){console.log(x);shown++}}
 console.log(errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
