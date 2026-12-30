// one simulated player against one bot, many times. node duel.js file kind skill start|gear seconds
const {open}=require('./h.js');const fs=require('fs');
(async()=>{const [,,file,kind,sk,gear,budget]=process.argv;const {b,p,errs}=await open(file,{rafOff:true,duel:true});await p.evaluate(fs.readFileSync(__dirname+'/pilot.in.js','utf8'));
 console.log(kind+' '+sk+' '+gear,JSON.stringify(await p.evaluate(([kind,sk,gear,budget])=>{const t=__t,P=t.player,B=t.bots,D=1/60,T0=performance.now();t.startMatch();t.skipDrop();const W=(key,rarity='common')=>({kind:'weapon',key,ammo:t.WEAPONS[key].mode==='melee'?Infinity:t.WEAPONS[key].startAmmo,rarity});
  const spots=[];for(let i=0;i<4000&&spots.length<40;i++){const a=Math.random()*6.28,r=Math.sqrt(Math.random())*170,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.hypot(x+130,z+90)<100)continue;spots.push({x,z})}
  for(const c of t.chestObjs)c.opened=true;const res={},b=B[0];const newMind=b.mind.constructor===Object;const base={...b.mind};let k=0;
  const tiers=[['weak',.2],['middle',.55],['strong',.95]],styles=['rusher','marksman','careful','allround'];
  while(performance.now()-T0<budget*1000){const [tn,ts]=tiers[k%3];k++;let s,a;const d=+(15+Math.random()*20);for(let q=0;q<60;q++){s=spots[Math.floor(Math.random()*spots.length)];a=Math.random()*6.28;P.position.set(s.x,t.footY(s.x,s.z),s.z);const X=s.x+Math.cos(a)*d,Z=s.z+Math.sin(a)*d;b.position.set(X,t.footY(X,Z),Z);if(t.inPlainSight(P,b))break}
   for(const q of B)q.alive=q===b;P.alive=true;t.projectiles.length=0;
   const put=(f,x,z)=>{f.position.set(x,t.footY(x,z),z);f.vel.x=f.vel.z=0;f.vy=0;f.grounded=true;f.hp=f.maxHp;f.shield=0;f.cooldownTimer=0;f.swingActive=false;f.lastShotAt=-99;f.landedAt=-99;f.lastDamageBy=null;f.activeSlot=0;f.inventory=gear==='start'?[W('bow'),W('sword'),null,null,null]:[W('rifle'),W('sword'),W('shotgun'),{kind:'heal',key:'bandage',count:2},{kind:'heal',key:'miniShield',count:2}]};
   put(P,s.x,s.z);put(b,s.x+Math.cos(a)*d,s.z+Math.sin(a)*d);P.yaw=Math.atan2(-Math.cos(a),-Math.sin(a));b.yaw=P.yaw+Math.PI;P.pitch=0;t.elapsed=60;t.bots.forEach(q=>{});
   // a fresh mind of the wanted skill
   Object.assign(b.mind,base,{first:{},foe:null,heard:null,alarm:null,hurtAt:-99,use:null,step:null,draw:-1,skill:ts,style:styles[k%4],nerve:.3+Math.random()*.7,plan:{name:'roam',x:s.x,z:s.z,since:-99,until:-99}});for(const n of ['brave','nextLook','nextThink','nextFeet','nextHop','nextSlot','stuckAt','freeUntil','trigger','nextGlance'])b.mind[n]=-99;b.mind.reactAt=Infinity;b.mind.first={player:{f:P,since:60,last:60,front:60,fight:true,decided:99}};b.mind.shakeX=b.mind.shakeY=0;
   const go=makePilot(kind,sk);let n=0;while(n++<60*40&&b.hp>0&&P.hp>0&&b.alive){t.elapsed=60+n*D;go(D,t.elapsed);P.cooldownTimer=Math.max(0,P.cooldownTimer-D);if(P.swingActive){P.swingTimer-=D;if(P.swingTimer<=0)P.swingActive=false}
     if(P.hp<60&&P.hp>0);const hp=P.hp;t.movePlayer(D);t.updateBots(D,t.elapsed);
     // the player must not really die here: that would end the test page
     t.step(D);t.elapsed=60+n*D;if(n%30===0){for(const q of t.particles)t.scene.remove(q.mesh);t.particles.length=0;for(const x of t.dmgNumbers)x.el.remove();t.dmgNumbers.length=0;for(const g of [...t.groundItems])t.scene.remove(g.mesh);t.groundItems.length=0}
     if(P.hp+P.shield<=0||t.over)break}
   const R=res[tn]||(res[tn]={n:0,won:0,lost:0,draw:0,sec:0,left:0});R.n++;R.sec+=n*D;if(!b.alive||b.hp<=0){R.won++;R.left+=P.hp}else if(t.lost){R.lost++;t.lost=false}else R.draw++;b.rig.scale.set(1,1,1)}
  const o={};for(const k in res){const r=res[k];o[k]=`player wins ${Math.round(r.won/(r.won+r.lost)*100)}% of ${r.won+r.lost} (${r.draw} undecided), ${(r.sec/r.n).toFixed(1)} s, health left ${Math.round(r.left/Math.max(1,r.won))}`}return o},[kind,+sk,gear,+budget])),errs.slice(0,3));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,700));process.exit(1)});
