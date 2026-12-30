// baseline: why does the player always win? part = kills | hits | rush
const {open}=require('./h.js');
(async()=>{const part=process.argv[3];const {b,p,errs}=await open(process.argv[2],{rafOff:true});
 console.log(part,JSON.stringify(await p.evaluate((part)=>{const t=__t,P=t.player,B=t.bots,D=1/60;t.startMatch();t.skipDrop();
  const clean=()=>{for(let i=t.particles.length-1;i>=0;i--){t.scene.remove(t.particles[i].mesh)}t.particles.length=0;for(const d of t.dmgNumbers)d.el.remove();t.dmgNumbers.length=0};
  if(part==='kills'){ // a whole match with a player who does nothing: who or what kills the bots?
   const R={storm:0,fighters:0,at:[]};let n=0;const alive=new Map(B.map(b=>[b,true]));P.maxHp=P.hp=1e9;P.position.set(0,0,0);let shots=0;const am=new Map();
   while(!t.gameOver&&n++<60*260){t.updateMist(n*D,t.elapsed);const by=new Map();t.fixedUpdate(D);if(n%30===0)clean();for(const b of B)if(alive.get(b)&&!b.alive){alive.set(b,false);if(b.lastDamageBy)R.fighters++;else R.storm++;R.at.push(Math.round(n*D))}}
   return {diedInStorm:R.storm,killedByFighters:R.fighters,deathTimes:R.at.join(' '),seconds:Math.round(n*D)}}
  // an open flat place
  const g=t.getGroundY;let s=null;for(let x=-150;x<150;x+=8)for(let z=-150;z<150;z+=8){if(Math.hypot(x+130,z+90)<100)continue;let v=0;for(let a=0;a<6.3;a+=.5)for(const r of[8,16,26])v=Math.max(v,Math.abs(g(x+Math.cos(a)*r,z+Math.sin(a)*r)-g(x,z)));if(!s||v<s.v)s={x,z,v}}
  const duel=(dist,mode,sec)=>{ // one bot against a player at this distance
   const b=B[0];B.forEach(x=>x.alive=x===b);b.hp=b.maxHp;b.shield=0;b.position.set(s.x+dist,g(s.x+dist,s.z),s.z);b.vel.x=b.vel.z=0;b.inventory=[{kind:'weapon',key:'bow',ammo:999,rarity:'common'},{kind:'weapon',key:'sword',ammo:Infinity,rarity:'common'},null,null,null];b.activeSlot=0;b.lootTarget=null;b.fireTimer=1;
   P.position.set(s.x,g(s.x,s.z),s.z);P.vel.x=P.vel.z=0;P.hp=P.maxHp=1e6;P.alive=true;t.elapsed=30;let n=0,fired=0,am=999,side=1,sw=0;
   P.inventory[1]={kind:'weapon',key:'sword',ammo:Infinity,rarity:'common'};P.activeSlot=1;
   for(const k of ['KeyW','KeyA','KeyD','ShiftLeft'])t.keys[k]=false;
   while(n++<60*sec&&b.alive){t.elapsed=30+n*D;const dx=b.position.x-P.position.x,dz=b.position.z-P.position.z,d=Math.hypot(dx,dz);P.yaw=Math.atan2(-dx,-dz);
    if(mode==='strafe'){sw-=D;if(sw<0){side*=-1;sw=.4+Math.random()*.8}t.keys.KeyA=side<0;t.keys.KeyD=side>0}
    if(mode==='rush'){t.keys.KeyW=true;t.keys.ShiftLeft=true;if(d<6)t.fireWeapon(P,t.aimDirOf(P))}
    t.fixedUpdate(D);if(n%30===0)clean()}
   for(const k of ['KeyW','KeyA','KeyD','ShiftLeft'])t.keys[k]=false;
   return {shots:999-b.inventory[0].ammo,dmg:Math.round(1e6-P.hp),sec:+(n*D).toFixed(1),dead:!b.alive}};
  if(part==='hits'){const o={};for(const [mode,d] of [['stand',20],['strafe',12],['strafe',20],['strafe',35]]){let sh=0,dm=0,se=0;for(let i=0;i<4;i++){const r=duel(d,mode,12);sh+=r.shots;dm+=r.dmg;se+=r.sec}o[mode+' '+d+'m']=`${sh} shots, ${dm} damage, ${(dm/se).toFixed(1)} damage/s -> kills you in ${dm?Math.round(100/(dm/se)):'never'} s`}return o}
  if(part==='rush'){let w=0,dmg=0,sec=0;for(let i=0;i<20;i++){const r=duel(25,'rush',12);if(r.dead)w++;dmg+=r.dmg;sec+=r.sec}return {rushesWon:w+'/20',avgDamageTaken:Math.round(dmg/20),avgSeconds:+(sec/20).toFixed(1)}}
 },part)),errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
