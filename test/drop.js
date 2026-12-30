// simulate the whole drop many times without drawing: everyone out, down, near the chosen spot, not in the lake, not in a rock
const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{rafOff:true});const out=[];
 {const run=+process.argv[3];
  out.push(await p.evaluate((run)=>{const t=__t,P=t.player,B=t.bots,all=[P,...B],D=1/60;t.startMatch();const R={};
   R.start={aboard:all.filter(f=>f.air==='plane').length,visible:all.filter(f=>f.rig.visible).length,clock:+t.elapsed.toFixed(1)};
   const info=new Map(all.map(f=>[f,{}]));let n=0,maxAir=0,firstAttack=null,bad=[];
   // run 0: hands off. run 1: jump at once and open at once, glide straight. run 2: dive. run 3: jump late, steer back
   const key=(k,v)=>{t.keys[k]=v};
   while(n<60*60&&(all.some(f=>f.air)||n<60*20)){n++;const s=n*D;const before=new Map(all.map(f=>[f,[f.air,f.hp]]));
     if(run===1){if(P.air==='plane')t.dropAction();else if(P.air==='fall'&&P.vy<-8)t.dropAction();key('KeyW',true)}
     if(run===2){if(P.air==='plane')t.dropAction();P.pitch=1.3}
     if(run===3&&P.air==='plane'&&t.flight.s>150)t.dropAction();if(run===3&&P.air==='fall'){P.yaw=t.flight.yaw+Math.PI;key('KeyW',true)}
     t.fixedUpdate(D);
     for(const f of all){const i=info.get(f),[a,hp]=before.get(f);if(a==='plane'&&f.air!=='plane'){i.out=s;i.from=[f.position.x,f.position.z]}if(a==='fall'&&f.air==='chute'){i.open=s;i.openH=f.position.y-t.getGroundY(f.position.x,f.position.z)}
       if(a&&!f.air){i.land=s;i.x=f.position.x;i.z=f.position.z}
       if(f.air&&f.hp<hp)bad.push('hurt in the air');if(a&&!Number.isFinite(f.position.x+f.position.y+f.position.z+f.yaw))bad.push('NaN')}
     maxAir=Math.max(maxAir,all.filter(f=>f.air&&f.air!=='plane').length);
     if(firstAttack===null&&B.some(b=>b.lastTargetId))firstAttack=+s.toFixed(1)}
   key('KeyW',false);
   const L=B.map(b=>info.get(b)),q=(a,x)=>+a.slice().sort((x,y)=>x-y)[Math.floor(x*(a.length-1))].toFixed(1);
   const miss=B.map(b=>Math.hypot(info.get(b).x-b.spot.x,info.get(b).z-b.spot.z));
   const gaps=L.map((a,i)=>Math.min(...L.filter((_,j)=>j!==i).map(c=>Math.hypot(a.x-c.x,a.z-c.z))));const pi=info.get(P);
   R.bots={landed:L.filter(i=>i.land).length,out:[q(L.map(i=>i.out),0),q(L.map(i=>i.out),1)],airTime:['min',q(L.map(i=>i.land-i.out),0),'mid',q(L.map(i=>i.land-i.out),.5),'max',q(L.map(i=>i.land-i.out),1)],lastLanding:q(L.map(i=>i.land),1),missedSpotBy:['mid',q(miss,.5),'max',q(miss,1)],gap:['min',q(gaps,0),'mid',q(gaps,.5)],inLake:L.filter(i=>Math.hypot(i.x+130,i.z+90)<72).length,far:q(L.map(i=>Math.hypot(i.x,i.z)),1)};
   R.player={out:+pi.out.toFixed(1),open:+pi.open.toFixed(1),openAt:Math.round(pi.openH),land:+pi.land.toFixed(1),travelled:Math.round(Math.hypot(pi.x-pi.from[0],pi.z-pi.from[1])),fromCentre:Math.round(Math.hypot(pi.x,pi.z)),hp:P.hp};
   R.misc={maxInAir:maxAir,firstBotFight:firstAttack,playerTruceEnds:+(t.truceEnd(P)+t.elapsed*0+13.375).toFixed(1),bad:[...new Set(bad)]};return R},run))}
 console.log(['HANDS OFF','JUMP + OPEN AT ONCE','DIVE','LATE, TURN BACK'][+process.argv[3]],JSON.stringify(out[0]));console.log('errors',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
