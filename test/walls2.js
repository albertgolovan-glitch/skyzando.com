// nobody gets through a wall: the player storms at every house from all sides, jumping and sprinting. node walls.js file secondsPerHouse
const {open}=require('./h.js');
(async()=>{const [,,file,secs]=process.argv;const {b,p,errs}=await open(file,{rafOff:true});
 console.log(await p.evaluate((secs)=>{const t=__t,P=t.player,dt=1/60;document.getElementById('overlay-start').style.display='none';t.startMatch();t.skipDrop();t.elapsed=0;t.bots.forEach(b=>{b.position.set(0,-500,0);b.alive=false});
  const out={through:0,inside:0,upstairs:0,roof:0,opened:0,broken:0,stuckHigh:0,ticks:0,ex:[]};let ms=0;
  for(const h of t.houses){if(h.plan.name==='pier')continue;const R=h.plan.reach+1.5;let a=Math.random()*6.28;
   for(let run=0;run<secs/4;run++){a+=2.4;P.position.set(h.x+Math.cos(a)*R,0,h.z+Math.sin(a)*R);P.position.y=t.footY(P.position.x,P.position.z);P.vel.x=P.vel.z=P.vy=0;P.grounded=true;P.hp=100;let goal=[0,0],seen={};
    for(let i=0;i<240;i++){if(i%30===0){const b=h.plan.box,q=t.outOf(h,b.x0+Math.random()*(b.x1-b.x0),b.z0+Math.random()*(b.z1-b.z0),{});goal=[q.x,q.z];t.keys.KeyW=true;t.keys.ShiftLeft=Math.random()<.6;t.keys.Space=Math.random()<.35}
     P.yaw=Math.atan2(-(goal[0]-P.position.x),-(goal[1]-P.position.z));const v=P.position.clone(),s=performance.now();t.movePlayer(dt);t.updateHouses(dt);ms+=performance.now()-s;out.ticks++;
     const w=P.position;if([.62,.85,1.1].every(e=>t.wallHit(v.x,v.y+e,v.z,w.x,w.y+e,w.z)<=1)){out.through++;if(out.ex.length<14)out.ex.push([h.plan.name,'from',...['x','z'].map(k=>t.into(h,v.x,v.z,{})[k].toFixed(2)),'to',...['x','z'].map(k=>t.into(h,w.x,w.z,{})[k].toFixed(2)),(w.y-h.y).toFixed(2),(v.y-h.y).toFixed(2),'step',i,'at',v.x.toFixed(1),v.z.toFixed(1)].join(' '))}
     const q=t.into(h,w.x,w.z,{}),b=h.plan.box;if(q.x>b.x0&&q.x<b.x1&&q.z>b.z0&&q.z<b.z1){seen.in=1;if(w.y-h.y>2)seen.up=1;if(P.headroom>20&&w.y-h.y>2.2)seen.roof=1}}
    out.inside+=seen.in||0;out.upstairs+=seen.up||0;out.roof+=seen.roof||0}
   out.opened+=h.doors.filter(d=>d>0).length;out.broken+=h.panes.filter(d=>!d).length}
  t.keys.KeyW=t.keys.Space=t.keys.ShiftLeft=false;out.msPerTick=+(ms/out.ticks).toFixed(4);return JSON.stringify(out)},+secs));
 console.log('errors',errs.slice(0,4));await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
