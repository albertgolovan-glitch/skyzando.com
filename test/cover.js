// does cover stop shots? shoot straight at trees and rocks from 12 m, at different heights of the land
const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{rafOff:true});console.log(JSON.stringify(await p.evaluate(()=>{const t=__t,P=t.player,T=t.THREE;t.startMatch();t.skipDrop();t.bots.forEach(b=>b.alive=false);const res={low:[0,0],mid:[0,0],high:[0,0]};
 const B=t.bots[0];B.alive=true;let seenThroughHill=0,hills=0;
 for(const o of t.obstacles){if(o.height<1.6||o.radius<.4)continue;const g=t.getGroundY(o.x,o.z);const a=Math.random()*6.28;const ax=o.x+Math.cos(a)*12,az=o.z+Math.sin(a)*12,bx=o.x-Math.cos(a)*(o.radius+1.1),bz=o.z-Math.sin(a)*(o.radius+1.1);
  // only clean cases: nearly level ground
  if(Math.abs(t.getGroundY(ax,az)-g)>1.5||Math.abs(t.getGroundY(bx,bz)-g)>1)continue;
  P.position.set(ax,t.getGroundY(ax,az),az);B.position.set(bx,t.getGroundY(bx,bz),bz);B.hp=B.maxHp=1e6;B.shield=0;const h0=B.hp;
  const dir=B.position.clone().add(new T.Vector3(0,1.2,0)).sub(P.position.clone().add(new T.Vector3(0,1.55,0))).normalize();P.inventory[0]={kind:'weapon',key:'sniper',ammo:9,rarity:'common'};P.activeSlot=0;P.cooldownTimer=0;P.yaw=Math.atan2(-dir.x,-dir.z);P.pitch=-Math.asin(dir.y);
  t.fireWeapon(P,dir);for(let i=0;i<12;i++)t.updateProjectiles(1/60);const k=g<1?'low':g<6?'mid':'high';res[k][1]++;if(B.hp<h0)res[k][0]++;t.projectiles.length=0}
 const o={};for(const k in res)o['ground '+({low:'below 1 m',mid:'1-6 m',high:'above 6 m'})[k]]=res[k][0]+' of '+res[k][1]+' shots went through';return o})),errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
