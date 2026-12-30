// looks: burning, explosion, wreck, bots driving by, a plane overhead, far shapes, dirt
const {open}=require('./h.js');
(async()=>{const [,,file,out,which]=process.argv;const {b,p,errs}=await open(file,{w:1000,h:560,rafOff:true,keepQuality:true});
 await p.evaluate(which=>{const t=__t,E=t.ev,P=t.player,V=E('vehicles');t.startMatch();t.skipDrop();for(const x of t.bots){x.position.set(0,-60,470);x.alive=false;x.rig.visible=false}E('matchElapsed=60');
  const of=k=>V.filter(v=>v.plan.key===k&&!v.used).map(v=>(v.used=true,v))[0],put=(v,x,z,yaw)=>{v.pos.set(x,t.getGroundY(x,z),z);v.yaw=yaw;E('restVehicle')(v);v.awake=3;return v},step=n=>{for(let i=0;i<n;i++){E('matchElapsed+=1/60');t.fixedUpdate(1/60);E('updateParticles(1/60)');E('updateCamera(1/60)');E('drawVehicles(1/60)')}};
  const me=(x,z,yaw,pitch=0.05)=>{P.position.set(x,E('floorBelow')(x,z,99),z);P.yaw=yaw;P.pitch=pitch};window.step=step;
  const drive=(i,v)=>{const d=t.bots[i];d.alive=true;d.hp=100;d.rig.visible=true;d.air=null;d.position.copy(v.pos);d.mind.nextLook=d.mind.nextThink=1e9;E('enterVehicle')(d,v);return d};
  if(which==='burn'){me(10,96,0);const v=put(of('truck'),5,84,1);v.hp=v.plan.hp*.1;const w=put(of('field'),14,82,-.6);w.hp=w.plan.hp*.3;step(70);}
  if(which==='boom'){me(10,98,0);const v=put(of('roadster'),10,84,1);step(3);E('damageVehicle')(v,9999,null);step(9);}
  if(which==='wreck'){me(9,92,0);const v=put(of('roadster'),5,84,1),w=put(of('truck'),12,82,2),u=put(of('biplane'),20,78,.5);for(const q of [v,w,u])E('damageVehicle')(q,9999,null);step(420);}
  if(which==='traffic'){me(66,31,-1.35,.03);const v=put(of('truck'),84,28,Math.PI/2),w=put(of('roadster'),98,29,Math.PI/2);drive(0,v);drive(1,w);for(const q of [v,w]){q.vel.set(-12,0,0);q.driver.mind.trip={v:q,on:0,check:1e9,way:[{x:60,z:28},{x:40,z:28},{x:30,z:28}],i:0,tries:0,x:30,z:28}}step(30);}
  if(which==='attack'){me(10,96,0,-.22);const v=of('biplane');v.pos.set(16,t.getGroundY(16,60)+17,60);v.yaw=Math.PI;const d=drive(2,v);v.onGround=false;v.speed=32;v.pitch=-.3;d.mind.trip={v,on:0,up:true,until:1e9,high:35,next:1e9,f:P,ex:1,ez:1,turn:1};P.landedAt=-99;step(16);}
  if(which==='far'){me(-34,91,-Math.PI/2,.02);put(of('field'),16,85,1.2);put(of('truck'),22,89,.8);put(of('roadster'),16,93,1.4);put(of('biplane'),26,97,2.3);step(5);}
  if(which==='dirt'){me(9,90,.25,.16);put(of('roadster'),7,85.5,2.4);put(of('field'),12,84.5,2.2);step(5);}
  for(let i=0;i<8;i++){E('updateCamera(1/60)')} for(const f of E('allFighters()'))if(f.alive)E('animateFighter')(f,1/60);t.updateHUD();t.updateMinimap();E('drawVehicles(1/60)')},which);
 for(let i=0;i<2;i++)await p.evaluate(()=>{__t.ev('renderer').render(__t.ev('scene'),__t.ev('camera'))});await p.screenshot({path:`${out}-${which}.png`});console.log(which,errs.slice(0,3));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
