const {open}=require('./h.js');
(async()=>{
 const {b,p,errs}=await open(process.argv[2],{rafOff:true});
 const r=await p.evaluate(()=>{ const t=__t,out={}; t.startMatch();t.skipDrop();
  const P=t.player,B=t.bots; const step=n=>{for(let i=0;i<n;i++)t.fixedUpdate(1/60)};
  // every weapon fires and damages a dummy 4 m ahead
  t.elapsed=0; out.weapons={};
  const park=()=>B.forEach((x,i)=>{x.position.set(200,0,200)});
  const flat=()=>{P.position.set(0,0,0);for(let x=-200;x<200;x+=8)for(let z=-200;z<200;z+=8){let ok=true;for(let k=0;k<=5;k++)if(Math.abs(t.getGroundY(x,z-k)-t.getGroundY(x,z))>.4)ok=false;const gy=t.getGroundY(x,z);if(ok&&t.wallHit&&(t.wallHit(x,gy+1.4,z,x,gy+1.4,z-6)<=1||t.wallHit(x,gy+.5,z,x,gy+.5,z-6)<=1||t.houseAt&&t.houseAt(x,z)||t.isSwimming&&gy<0))ok=false;if(ok&&Math.hypot(x+130,z+90)>90){return[x,z]}}};
  const [fx,fz]=flat(); const d=B[0]; out.spot=[fx,fz,t.getGroundY(fx,fz),t.inTruce&&t.inTruce(P),t.inTruce&&t.inTruce(d),d.air,P.air];
  for(const k in t.WEAPONS){const w=t.WEAPONS[k];
    let best=0,err=null,am;
    for(let tr=0;tr<4&&!best;tr++){ P.position.set(fx,t.getGroundY(fx,fz),fz);P.yaw=0;P.pitch=0.05;P.cooldownTimer=0;P.vel.x=P.vel.z=0;
      P.inventory[0]={kind:'weapon',key:k,ammo:w.mode==='melee'?Infinity:w.startAmmo,rarity:'common'};P.activeSlot=0;
      d.alive=true;d.hp=1000;d.maxHp=1000;d.position.set(fx,t.getGroundY(fx,fz-4),fz-4);
      try{t.switchSlot(0);t.fireWeapon(P,t.aimDirOf(P),1);
        const pr=t.projectiles; for(let i=0;i<20;i++){d.position.set(fx,t.getGroundY(fx,fz-4),fz-4);d.vel.x=d.vel.z=0;step(1)}}catch(e){err=e.message}
      best=1000-d.hp; am=P.inventory[0]&&P.inventory[0].ammo;}
    out.weapons[k]=err||Math.round(best)+' dmg, ammo '+am+'/'+(w.startAmmo??'inf');}
  // heals
  out.heals={};for(const k in t.HEALS){P.hp=30;P.shield=0;P.inventory[2]={kind:'heal',key:k,count:t.HEALS[k].startCount,rarity:'common'};t.consumeHeal(P,P.inventory[2]);out.heals[k]=`hp ${Math.round(P.hp)} shield ${P.shield} left ${P.inventory[2]?P.inventory[2].count:0}`}
  t.updateHUD();t.updateCompass();t.updateMinimap(); return out;});
 console.log(JSON.stringify(r,null,1));
 const r2=await p.evaluate(()=>{const t=__t,P=t.player,B=t.bots,out={};
  const chk=(n,f)=>{try{out[n]=f()}catch(e){out[n]='ERR '+e.message}};
  // pick up with E
  chk('pickupE',()=>{P.inventory=[P.inventory[0],P.inventory[1],null,null,null];const n=t.groundItems.length;t.spawnGroundItem(P.position.clone(),{kind:'weapon',key:'hammer',ammo:Infinity,rarity:'epic'});t.tryInteractNearby();return [t.groundItems.length-n,P.inventory[2]&&P.inventory[2].key]});
  chk('chestE',()=>{const c=t.chestObjs.find(c=>!c.opened);P.position.set(c.x,t.getGroundY(c.x,c.z),c.z);const n=t.groundItems.length;t.tryInteractNearby();return [c.opened,t.groundItems.length-n]});
  // bot swap loop
  chk('botSwapLoop',()=>{const b=B[1];b.alive=true;b.hp=50;for(const x of B)if(x!==b)x.alive=false;P.position.set(-250,0,200);t.elapsed=1;
    b.inventory=['bow','sword','axe','spear','club'].map(k=>({kind:'weapon',key:k,ammo:3,rarity:'common'}));
    const g=t.spawnGroundItem(b.position.clone(),{kind:'weapon',key:'rifle',ammo:8,rarity:'rare'});for(const c of t.chestObjs)c.opened=true;
    let picks=0;const x0=b.position.clone();let last=b.inventory.map(i=>i.key).join();for(let i=0;i<600;i++){t.elapsed=20+i/60;t.updateBots(1/60,t.elapsed);const s=b.inventory.map(i=>i.key).join();if(s!==last)picks++;last=s}
    return {swapsIn10s:picks,hasRifle:last.includes('rifle'),moved:+b.position.distanceTo(x0).toFixed(1)}});
  // duplicate through stale target
  chk('staleDup',()=>{const a=B[2],b=B[3];for(const x of [a,b]){x.alive=true;x.hp=50;x.inventory=[a.inventory[0],a.inventory[1],null,null,null].slice()};const pos=a.position.clone();const g=t.spawnGroundItem(pos,{kind:'weapon',key:'sniper',ammo:4,rarity:'legendary'});b.position.copy(pos);for(const x of [a,b])x.mind.plan={name:'loot',thing:g,x:g.x,z:g.z,since:29,until:Infinity,arrived:29};for(let i=0;i<30;i++){t.elapsed=30+i/60;t.updateBots(1/60,t.elapsed)}
    return [a,b].map(x=>x.inventory.filter(i=>i&&i.key==='sniper').length)});
  chk('padParticles',()=>{for(const x of B)x.alive=false;const b=B[4];b.alive=true;b.hp=50;const pd=t.launchPads[0];pd.cooldown=0;b.position.set(pd.x,t.getGroundY(pd.x,pd.z),pd.z);const n=t.particles.length;for(let i=0;i<120;i++)t.fixedUpdate(1/60);return {newParticlesIn2s:t.particles.length-n,vy:b.vy}});
  chk('stormNumbers',()=>{const n=t.dmgNumbers.length;for(const x of B)x.alive=false;const b=B[5];b.alive=true;b.hp=50;b.shield=0;b.position.set(200,0,0);for(let i=0;i<60;i++){t.elapsed=300+i/60;t.updateBots(1/60,t.elapsed)}return {domNumbersIn1s:t.dmgNumbers.length-n,hp:+b.hp.toFixed(1),text:[...new Set([...document.querySelectorAll('.dmgnum')].slice(-20).map(e=>e.textContent))]}});
  chk('compass',()=>{P.yaw=Math.PI/2;const d=t.aimDirOf(P);return {yaw90_facesX:+d.x.toFixed(2)}});
  chk('medkitStackLoss',()=>{P.inventory=[null,null,null,null,null].map((_,i)=>i<1?{kind:'heal',key:'medkit',count:1,rarity:'common'}:null);t.giveItemToInventory(P,{kind:'heal',key:'medkit',count:1,rarity:'common'});return P.inventory.filter(Boolean).map(i=>i.key+i.count)});
  chk('healAtFullHp',()=>{P.hp=100;const it={kind:'heal',key:'bandage',count:2,rarity:'common'};P.inventory[1]=it;t.consumeHeal(P,it);return 'count '+it.count});
  return out});
 console.log(JSON.stringify(r2,null,1)); console.log('errors',errs); await b.close();
})();
