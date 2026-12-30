// A stand-in for a human player, injected into the test page only. It uses the same controls as a person
// (keys, view angles, fire) and has human limits: field of view, reaction time, shaky aim, late lead.
// kinds: 'hide'  never fights, only stays inside the circle
//        'rush'  runs at the nearest enemy with the sword
//        'play'  loots, picks weapons, strafes, jumps, heals, fights everybody it sees
//        'smart' like play, but picks its fights, breaks off when badly hurt, takes cover and heals there
window.makePilot=(kind,skill)=>{
  const smart=kind==='smart';if(smart)kind='play';
  const t=__t,P=t.player,K=t.keys,M={foe:null,since:0,side:1,sw:0,ex:0,ey:0,draw:-1,delay:0,vx:0,vz:0,see:0,scan:1,wp:null,heal:0,loot:null,lootT:0,first:{}};
  const R=(a,b)=>a+Math.random()*(b-a),A=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),C=(v,a,b)=>Math.max(a,Math.min(b,v));
  const clear=(b)=>{ // plain sight, hills included, judged on its own so that old and new versions are treated alike
    const a=P.position,c=b.position,d=Math.hypot(c.x-a.x,c.z-a.z);
    for(const o of t.obstacles){const ox=o.x-a.x,oz=o.z-a.z,k=C((ox*(c.x-a.x)+oz*(c.z-a.z))/(d*d||1),0,1);if(Math.hypot(ox-(c.x-a.x)*k,oz-(c.z-a.z)*k)<o.radius&&o.height>1)return false}
    const n=Math.floor(d/5);for(let i=1;i<n;i++){const k=i/n;if(t.getGroundY(a.x+(c.x-a.x)*k,a.z+(c.z-a.z)*k)>(a.y+1.7)+((c.y+1.5)-(a.y+1.7))*k)return false}
    if(t.wallHit&&t.wallHit(a.x,a.y+1.65,a.z,c.x,c.y+1.5,c.z)<=1&&t.wallHit(a.x,a.y+1.65,a.z,c.x,c.y+1,c.z)<=1)return false;
    return true};
  const way={},go2=(tx,ty,tz)=>{if(!t.nextPoint||!P.grounded&&way.x!==undefined)return;const q=t.nextPoint(P.position,tx,ty===undefined?t.footY(tx,tz):ty,tz,way);return q}; // a person sees doors and stairs
  const W=t.WEAPONS,RM={common:1,rare:1.12,epic:1.24,legendary:1.36};
  const dps=(it,d)=>{if(!it||it.kind!=='weapon')return 0;const w=W[it.key];if(w.mode==='melee')return d<w.range?w.damage/w.cooldown*1.2:d<9?30:0;if(it.ammo<=0)return 0;
    if(w.mode==='pellet')return w.damage*w.pellets*Math.min(1,Math.pow(9/d,2))/(w.cooldown+.2);const cd=it.key==='bow'?1.35:w.cooldown+.15;return w.damage/cd*C(w.speed/(d*7),.08,.8)*RM[it.rarity||'common']};
  const press=(k,v)=>{K[k]=v};
  const mistAt=(s)=>{const u=C((s-18)/190,0,1),e=u*u*(3-2*u);return{r:295+(20-295)*e,x:t.mist.endCenter.x*e,z:t.mist.endCenter.z*e}};
  const step=(dt,now)=>{
    for(const k of ['KeyW','KeyA','KeyS','KeyD','ShiftLeft','Space'])press(k,false);
    if(!P.alive||P.air)return;
    const me=P.position;let mx=0,mz=0,sprint=false,slow=0; // wish in the world
    // look
    M.see-=dt;if(M.see<=0){M.see=.1;let best=null,bd=1e9;for(const b of t.bots){if(!b.alive||b.air)continue;const dx=b.position.x-me.x,dz=b.position.z-me.z,d=Math.hypot(dx,dz);if(d>130)continue;
        const off=Math.abs(A(P.yaw,Math.atan2(-dx,-dz)));const F1=M.first[b.id];if(off<=.84&&F1)F1.front=now;if(off>.84&&d>6&&b!==M.foe&&!(F1&&now-(F1.front||-9)<.7)&&!(M.hitBy===b.id&&now-M.hitT<2.5&&now-M.hitT>.3))continue;if(b.hidden&&d>14&&now-b.lastShotAt>1.5)continue;if(smart&&b!==M.foe&&!(M.hitBy===b.id&&now-M.hitT<3)&&d>(P.hp+P.shield<65?18:38))continue;if(!clear(b)){continue}
        if(M.first[b.id]===undefined||now-M.first[b.id].last>2)M.first[b.id]={t:now,front:now};M.first[b.id].last=now;if(now-M.first[b.id].t<.22+d*.004+(1-skill)*.2)continue;
        const s=d*(b===M.foe?.6:1);if(s<bd){bd=s;best=b}}
      if(best){if(best!==M.foe){M.foe=best;M.since=now;M.vx=M.vz=0;M.draw=-1}M.last={x:best.position.x,y:best.position.y,z:best.position.z,t:now}}else if(M.foe){M.foe=null;M.draw=-1}
      if(P.hp+P.shield<(M.hp0??999)-3&&P.lastDamageBy){M.hitBy=P.lastDamageBy;M.hitT=now}M.hp0=P.hp+P.shield}
    const foe=M.foe&&M.foe.alive?M.foe:null;
    // stay inside the circle
    const soon=mistAt(now+16),cur=mistAt(now),ds=Math.hypot(me.x-soon.x,me.z-soon.z),inStorm=Math.hypot(me.x-cur.x,me.z-cur.z)>cur.r-3;
    const toZone=ds>soon.r-4;
    // aim noise like a hand
    const sig=(.05-.034*skill)*(1+2*Math.exp(-(now-M.since)/.6));M.ex+=(-M.ex/.4)*dt+sig*Math.sqrt(2*dt/.4)*(Math.random()+Math.random()+Math.random()-1.5)*2;M.ey+=(-M.ey/.4)*dt+sig*.7*Math.sqrt(2*dt/.4)*(Math.random()+Math.random()+Math.random()-1.5)*2;
    if(kind!=='hide'){ // heal: instant in this game, a person needs a moment to pick the slot
      M.heal-=dt;if(P.hp<P.maxHp*.6||(!foe&&P.shield<60)){const it=P.inventory.find(i=>i&&i.kind==='heal'&&((t.HEALS[i.key].heal>0&&P.hp<P.maxHp*.8)||(t.HEALS[i.key].shield>0&&P.shield<75)));if(it&&M.heal<=0){t.consumeHeal(P,it);M.heal=.9;M.delay=Math.max(M.delay,.5)}}}
    if(foe&&kind!=='hide'){
      const dx=foe.position.x-me.x,dz=foe.position.z-me.z,d=Math.hypot(dx,dz)||1;
      let slot=1;if(kind==='play'){let bs=-1;P.inventory.forEach((it,i)=>{const s=dps(it,d)*(i===P.activeSlot?1.25:1);if(s>bs){bs=s;slot=i}})}
      if(kind==='rush'&&d<6.4)slot=P.inventory.findIndex(i=>i&&i.kind==='weapon'&&W[i.key].mode==='melee');
      if(slot!==P.activeSlot&&slot>=0&&P.inventory[slot]){t.switchSlot(slot);M.draw=-1;M.delay=Math.max(M.delay,.25)}
      const it=P.inventory[P.activeSlot],w=it&&it.kind==='weapon'?W[it.key]:null,melee=w&&w.mode==='melee';
      const k=1-Math.exp(-dt/(.32-.18*skill));M.vx+=(foe.vel.x-M.vx)*k;M.vz+=(foe.vel.z-M.vz)*k;
      const fl=melee||!w?0:d/w.speed,tx=dx+M.vx*fl-P.vel.x*0,tz=dz+M.vz*fl,td=Math.hypot(tx,tz)||1,drop=melee||!w?0:.5*w.gravity*fl*fl;
      const wy=Math.atan2(-tx,-tz)+M.ex,wp=-Math.atan2(foe.position.y+1.2+drop-(me.y+1.55),td)+M.ey;
      const ay=A(P.yaw,wy),ap=wp-P.pitch,mr=(4+5*skill)*dt;P.yaw+=C(ay*(9+7*skill)*dt,-mr,mr);P.pitch=C(P.pitch+C(ap*(9+7*skill)*dt,-mr,mr),-1.4,1.4);
      M.delay-=dt;M.sw-=dt;if(M.sw<=0){M.side=Math.random()<.65?-M.side:M.side;M.sw=R(.3,1);if(Math.random()<.35)press('Space',true)}
      const want=kind==='rush'||melee?2.5:it&&it.key==='shotgun'?6:it&&it.key==='sniper'?45:20,ux=dx/d,uz=dz/d;
      if(smart&&!M.hide&&P.hp+P.shield<55&&foe.hp+foe.shield>35&&d>7&&now>(M.brave||0)){let c=null,cs=1e9;for(const o of t.obstacles){if(o.height<1.5)continue;const ax=o.x-foe.position.x,az=o.z-foe.position.z,a=Math.hypot(ax,az)||1,x=o.x+ax/a*(o.radius+1.2),z=o.z+az/a*(o.radius+1.2),q=Math.hypot(x-me.x,z-me.z);if(q<28&&q<cs&&Math.hypot(x-cur.x,z-cur.z)<cur.r-3){cs=q;c={x,z}}}if(t.houses)for(const h of t.houses){if(h.plan.name==='pier'||Math.hypot(h.x-me.x,h.z-me.z)>h.plan.reach+24)continue;const N=t.netOf(h);for(let i=0;i<10;i++){const k=Math.random()*N.n|0,p=t.outOf(h,N.X[k],N.Z[k],{}),y=h.y+N.Y[k],q=Math.hypot(p.x-me.x,p.z-me.z)+Math.abs(y-me.y)*2.5;if(q<24&&q<cs&&Math.hypot(p.x-cur.x,p.z-cur.z)<cur.r-3&&t.wallHit(foe.position.x,foe.position.y+1.6,foe.position.z,p.x,y+1.2,p.z)<=1){cs=q;c={x:p.x,y,z:p.z}}}}if(c)M.hide={...c,until:now+7};else M.brave=now+4}
      let go=C((d-want)/6,-1,1);if(t.nextPoint&&go>.2&&(Math.abs(foe.position.y-me.y)>1.5||t.wallHit(me.x,me.y+.6,me.z,foe.position.x,foe.position.y+.6,foe.position.z)<=1)){const n=go2(foe.position.x,foe.position.y,foe.position.z)||way;const a=Math.hypot(n.x-me.x,n.z-me.z)||1;M.via={x:(n.x-me.x)/a,z:(n.z-me.z)/a}}else M.via=null;mx=ux*go-uz*M.side*(kind==='rush'&&d>8?.15:.9);mz=uz*go+ux*M.side*(kind==='rush'&&d>8?.15:.9);sprint=(melee||kind==='rush')&&d>5;if(M.via){mx=M.via.x;mz=M.via.z;sprint=false}
      if(M.hide){const hn=t.nextPoint?(go2(M.hide.x,M.hide.y,M.hide.z)||way):M.hide;const hx=hn.x-me.x,hz=hn.z-me.z,hd=hn.left??Math.hypot(hx,hz);if(hd<=.7){}if(now>M.hide.until||(hd<1.5&&now>M.hide.until-4)){M.hide=null;M.brave=now+4}else if(hd>.7){const ha=Math.hypot(hx,hz)||1;mx=hx/ha;mz=hz/ha;sprint=!hn.tight;const y=Math.atan2(-mx,-mz);if(hd>4){P.yaw+=C(A(P.yaw,y)*8*dt,-8*dt,8*dt);M.delay=Math.max(M.delay,.15)}}else mx=mz=0}
      if(w&&M.delay<=0&&P.cooldownTimer<=0){
        if(melee){if(d<w.range*.95&&Math.abs(ay)<.7){t.fireWeapon(P,t.aimDirOf(P));M.delay=w.cooldown+R(.03,.2)}}
        else{const on=Math.hypot(ay,ap)<Math.atan(1.1/d)+.01;if(it.key==='bow'){if(M.draw<0)M.draw=0;M.draw=Math.min(1,M.draw+dt/1.1);if(on&&M.draw>.8){t.fireWeapon(P,t.aimDirOf(P),M.draw);M.draw=-1;M.delay=R(.02,.2)}}else if(on){t.fireWeapon(P,t.aimDirOf(P));M.delay=R(.03,.25)}}}
      if(toZone&&(inStorm||d>25)){const zx=soon.x-me.x,zz=soon.z-me.z,zd=Math.hypot(zx,zz)||1;mx=zx/zd;mz=zz/zd;sprint=true}
    }else{
      M.draw=-1;let tx=null,tz=null,ty;
      if(M.hide&&now>M.hide.until)M.hide=null;
      if(toZone){tx=soon.x;tz=soon.z;sprint=true}
      else if(M.hide){if(Math.hypot(M.hide.x-me.x,M.hide.z-me.z)>.7){tx=M.hide.x;tz=M.hide.z;ty=M.hide.y;sprint=true}else{tx=me.x;tz=me.z;M.wait=1}}
      else if(M.last&&now-M.last.t<4&&kind!=='hide'&&P.hp+P.shield>(smart?70:45)){tx=M.last.x;tz=M.last.z;ty=M.last.y;sprint=true;if(Math.hypot(tx-me.x,tz-me.z)<4)M.last=null}
      else if(kind==='play'||kind==='rush'){
        M.lootT-=dt;if(M.lootT<=0){M.lootT=.4;M.loot=null;let bd=70;const have=P.inventory,full=have.every(Boolean);
          for(const c of t.chestObjs)if(!c.opened){const d=Math.hypot(c.x-me.x,c.z-me.z);if(d+(Math.abs(c.y-me.y)>2?8:0)<bd&&Math.hypot(c.x-soon.x,c.z-soon.z)<soon.r-5&&(M.no?.get(c)||0)<now){bd=d+(Math.abs(c.y-me.y)>2?8:0);M.loot=c}}
          for(const c of t.supplyDrops)if(!c.opened&&c.landed){const d=Math.hypot(c.x-me.x,c.z-me.z)*.5;if(d<bd){bd=d;M.loot=c}}
          if(!full)for(const c of t.groundItems){const d=Math.hypot(c.x-me.x,c.z-me.z);if(d<bd&&(M.no?.get(c)||0)<now){bd=d;M.loot=c}}
          if(M.loot!==M.lootWas){M.lootWas=M.loot;M.lootAt=now}else if(M.loot&&now-M.lootAt>22){(M.no=M.no||new Map()).set(M.loot,now+60)}}
        if(M.loot&&!M.loot.opened){tx=M.loot.x;tz=M.loot.z;ty=M.loot.y;if(Math.hypot(tx-me.x,tz-me.z)<3&&(!t.withinReach||t.withinReach(P,tx,ty,tz))){if(P.inventory.every(Boolean)){let wi=0,ws=1e9;P.inventory.forEach((i,n)=>{const s=i.kind==='heal'?40:dps(i,14);if(s<ws){ws=s;wi=n}});if(P.activeSlot!==wi)t.switchSlot(wi)}t.tryInteractNearby();M.lootT=.35;M.loot=null}}}
      if(tx===null){if(!M.wp||Math.hypot(M.wp.x-me.x,M.wp.z-me.z)<6||Math.hypot(M.wp.x-soon.x,M.wp.z-soon.z)>soon.r){const a=R(0,6.283),r=Math.sqrt(Math.random())*Math.max(4,soon.r*.75);M.wp={x:soon.x+Math.cos(a)*r,z:soon.z+Math.sin(a)*r}}
        if(kind==='hide'){const b=t.bushes.filter(b=>Math.hypot(b.x-soon.x,b.z-soon.z)<soon.r-6).sort((p,q)=>Math.hypot(p.x-me.x,p.z-me.z)-Math.hypot(q.x-me.x,q.z-me.z))[0];if(b){tx=b.x;tz=b.z;if(Math.hypot(tx-me.x,tz-me.z)<.8)tx=null}}else{tx=M.wp.x;tz=M.wp.z}}
      if(M.wait){M.wait=0;if(M.last)P.yaw+=C(A(P.yaw,Math.atan2(-(M.last.x-me.x),-(M.last.z-me.z)))*5*dt,-5*dt,5*dt)}
      else if(tx!==null){const n=go2(tx,ty,tz)||(t.nextPoint&&way.x!==undefined?way:null);if(n){tx=n.x;tz=n.z;if(n.tight){slow=1}}const zx=tx-me.x,zz=tz-me.z,zd=Math.hypot(zx,zz)||1;mx=zx/zd;mz=zz/zd;if(zd>8&&!slow)sprint=true;if(slow){sprint=false;if(zd<1.2)M.brake=(M.brake||0)+1;else M.brake=0;const v=Math.hypot(P.vel.x,P.vel.z);if(v>Math.max(2.6,zd*4.5))mx=mz=0}
        const hunt=M.last&&now-M.last.t<4,hb=M.hitBy&&now-M.hitT<2.5&&t.bots.find(b=>b.id===M.hitBy&&b.alive);const wy=hb?Math.atan2(-(hb.position.x-me.x),-(hb.position.z-me.z)):Math.atan2(-mx,-mz)+(hunt?0:Math.sin(now*1.1)*.9);P.yaw+=C(A(P.yaw,wy)*(slow?9:5)*dt,-(slow?9:5)*dt,(slow?9:5)*dt)}else P.yaw+=1.1*dt;
      P.pitch+=(0-P.pitch)*4*dt}
    // around trees: a person sees them
    const ml=Math.hypot(mx,mz);if(ml>.05){mx/=ml;mz/=ml;for(const o of t.obstacles){const ox=o.x-me.x,oz=o.z-me.z,al=ox*mx+oz*mz;if(al<=0||al>7)continue;const la=ox*-mz+oz*mx;if(Math.abs(la)<o.radius+.8){const s=la>0?-1:1;mx+=-mz*s*.9;mz+=mx*s*.9;break}}
      // turn the wish into keys relative to the view
      const s=Math.sin(P.yaw),c=Math.cos(P.yaw),f=-(mx*s+mz*c),r=mx*c-mz*s,m=Math.hypot(f,r)||1;if(f/m>.38)press('KeyW',true);if(f/m<-.38)press('KeyS',true);if(r/m>.38)press('KeyD',true);if(r/m<-.38)press('KeyA',true);press('ShiftLeft',sprint)}
  };
  step.M=M;step.clear=clear;return step;
};
// one whole match without drawing; returns what happened
window.playMatch=(kind,skill,maxSec)=>{
  const t=__t,P=t.player,D=1/60;t.startMatch();t.skipDrop();P.landedAt=0;for(const b of t.bots)b.landedAt=0;
  const go=makePilot(kind,skill),R={storm:0,byFighters:0,byMe:0,curve:[]};let n=0,ms=performance.now(),was=t.bots.map(b=>b.alive),alive=[];
  while(!t.gameOver&&n<60*maxSec){n++;t.updateMist(n*D,t.elapsed);go(D,t.elapsed);t.fixedUpdate(D);
    if(n%30===0){for(const p of t.particles)t.scene.remove(p.mesh);t.particles.length=0;for(const d of t.dmgNumbers)d.el.remove();t.dmgNumbers.length=0}
    t.bots.forEach((b,i)=>{if(was[i]&&!b.alive){was[i]=false;if(b.lastDamageBy==='player')R.byMe++;else if(b.lastDamageBy)R.byFighters++;else R.storm++}});
    if(n%(60*30)===0)R.curve.push(t.aliveCount)}
  if(!P.alive){const k=t.bots.find(b=>b.id===P.lastDamageBy);const it=k&&k.inventory[k.activeSlot];R.death={gun:it?it.key:'storm',skill:k&&k.mind?+k.mind.skill.toFixed(2):null,dist:k?Math.round(Math.hypot(k.position.x-P.position.x,k.position.z-P.position.z)):null,saw:!!(go.M.foe),sawKiller:go.M.foe===k,near:t.bots.filter(b=>b.alive&&Math.hypot(b.position.x-P.position.x,b.position.z-P.position.z)<50).length}}R.won=t.gameOver&&P.alive;R.place=P.alive?1:t.aliveCount+1;R.sec=Math.round(n*D);R.tick=+((performance.now()-ms)/n).toFixed(3);R.killedBy=P.alive?'':P.lastDamageBy||'storm';return R};
