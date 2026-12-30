// numbers: do the cars and planes stand well, how do they drive and fly?
const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{w:640,h:360,rafOff:true});
 const r=await p.evaluate(process_env_planes=>{const t=__t,E=t.ev,out={};t.startMatch();t.skipDrop();const P=t.player,V=E('vehicles'),keys=E('keys');for(const x of t.bots){x.alive=false;x.rig.visible=false}
  const f1=v=>+v.toFixed(1),step=n=>{for(let i=0;i<n;i++)t.fixedUpdate(1/60)};
  // parked
  const was=V.map(v=>v.pos.clone());for(const v of V)v.awake=1.5;step(90);
  out.moved=V.map((v,i)=>[v.plan.key,f1(v.pos.x),f1(v.pos.z),f1(v.pos.distanceTo(was[i])),'tilt',f1(v.pitch*57),f1(v.roll*57),v.hp<v.plan.hp?'HURT':'']).filter(a=>a[3]>.15||Math.abs(a[5])>12||Math.abs(a[6])>12||a[7]);
  out.near=V.map(v=>{const d=E('clearOfHouses')(v.pos.x,v.pos.z,1.2);return d?null:[v.plan.key,f1(v.pos.x),f1(v.pos.z),'close to a house']}).filter(Boolean);
  const sit=v=>{P.hp=100;P.alive=true;if(P.ride)E('leaveVehicle')(P);v.hp=v.plan.hp;P.position.copy(E('spotOn')(v,v.plan.half[0]+.7,.1,v.plan.seat.z));P.position.y=t.getGroundY(P.position.x,P.position.z);P.air=null;t.elapsed=60;t.tryInteractNearby();return P.ride===v};
  const place=(v,x,z,yaw)=>{v.pos.set(x,t.getGroundY(x,z),z);v.yaw=yaw;v.pitch=v.roll=0;E('restVehicle')(v)};
  const off=()=>{for(const k in keys)keys[k]=false};
  for(const key of process_env_planes?[]:['field','truck','roadster']){const v=V.find(v=>v.plan.key===key);const o={in:sit(v)};
   place(v,46,28,-Math.PI/2);keys.KeyW=true;let at=null;for(let i=0;i<240;i++){step(1);if(!at&&v.far>15)at=f1(i/60);if(v.pos.x>128)break}o.to15=at;o.end=[f1(v.pos.x),f1(v.pos.z),f1(v.far)];
   off();keys.KeyS=true;const x0=v.pos.x;let n=0;const s0=v.far;while(v.far>.5&&n++<400)step(1);o.brake=[f1(s0),'to 0 in',f1(v.pos.x-x0),'m'];off();
   // open ground: the runway, then full circle
   place(v,-34,93,-Math.PI/2);v.far=0;keys.KeyW=true;let top=0;for(let i=0;i<330;i++){step(1);top=Math.max(top,v.far);if(v.pos.x>60)break}o.grass=[f1(top),'after',f1(v.pos.x+34),'m'];off();
   place(v,17,100,-Math.PI/2);v.vel.set(12,0,0);keys.KeyA=true;keys.KeyW=true;let a=0,y=v.yaw,m=0,d=0,lx=v.pos.x,lz=v.pos.z;while(a<6.28&&m++<900){step(1);a+=v.yaw-y;y=v.yaw;d+=Math.hypot(v.pos.x-lx,v.pos.z-lz);lx=v.pos.x;lz=v.pos.z}o.circle=['radius',f1(d/6.28),'in',f1(m/60),'s at',f1(v.far)];off();
   o.hp=[P.hp,Math.round(v.hp)];out[key]=o;}
  E('leaveVehicle')(P);
  // plane
  for(const [name,i] of [['airfield west',0],['apron',1],['north strip',3],['west strip',4]]){const v=V.filter(v=>v.kind==='plane')[i],o={in:sit(v)};const p0=v.pos.clone();keys.KeyW=true;P.pitch=0;let lift=null,low=99,log=[];
   for(let i=0;i<60*14;i++){step(1);if(!P.ride){log.push('OUT at '+f1(i/60)+' hp '+P.hp);break}if(!lift&&!v.onGround)lift=[f1(i/60)+'s',f1(Math.hypot(v.pos.x-p0.x,v.pos.z-p0.z))+'m'];if(i%120===0)log.push([f1(v.far),f1(v.high),f1(v.pitch*57)].join('/'));if(lift&&i/60>parseFloat(lift[0])+2)low=Math.min(low,v.high)}
   o.lift=lift;o.log=log.join('  ');o.low=f1(low);off();
   if(P.ride){ // turn round
    const y0=v.yaw;P.yaw+=Math.PI/2;let n=0;while(Math.abs(E('turnTo')(v.yaw,y0+Math.PI/2))>.12&&n++<600&&P.ride)step(1);o.quarter=f1(n/60)+'s';
    P.pitch=-.5;step(240);o.climbed=f1(v.high)+' m '+f1(v.far)+' m/s';
    if(i===0){E('leaveVehicle')(P);o.bail=[P.air,f1(P.position.y-t.getGroundY(P.position.x,P.position.z)),t.inTruce(P)];step(60*3);o.after=[P.air,f1(P.position.y-t.getGroundY(P.position.x,P.position.z))];step(60*25);o.landed=[P.air,P.hp,t.inTruce(P),document.body.className];o.plane=[v.wreck,v.onGround]}
    else E('leaveVehicle')(P);
    P.air=null;P.again=false;if(P.chute){P.rig.remove(P.chute);P.chute=null}document.body.classList.remove('dropping','gliding');}
   out[name]=o;}
  return out},!!process.env.PLANES);
 console.log(JSON.stringify(r,null,0).replace(/\},"/g,'},\n"').replace(/\],\[/g,'],\n  ['));console.log('errors',errs.slice(0,6));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,900));process.exit(1)});
