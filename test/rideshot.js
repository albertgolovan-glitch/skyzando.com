// pictures while riding: FILE OUT scene…  (env W,H,PHONE)
const {open}=require('./h.js');
(async()=>{const [,,file,out,...scenes]=process.argv,W=+process.env.W||1100,H=+process.env.H||620,phone=!!process.env.PHONE;
 const {b,p,errs}=await open(file,{w:W,h:H,rafOff:true,phone,keepQuality:true});
 for(const sc of scenes){
  const info=await p.evaluate(({sc,phone})=>{const t=__t,E=t.ev;const [key,what='drive',secs='2',extra='']=sc.split('|');
   if(!E('matchStarted')){t.startMatch();t.skipDrop();for(const x of t.bots){x.alive=false;x.rig.visible=false}}
   const P=t.player,V=E('vehicles'),keys=E('keys'),step=n=>{for(let i=0;i<n;i++){t.fixedUpdate(1/60)}};
   for(const k in keys)keys[k]=false;P.hp=100;if(P.ride)E('leaveVehicle')(P);P.air=null;P.again=false;if(P.chute){P.rig.remove(P.chute);P.chute=null}document.body.classList.remove('dropping','gliding');
   const v=V.find(v=>v.plan.key===key&&!v.wreck&&!v.used);v.used=true;v.hp=v.plan.hp;
   const place=(x,z,yaw)=>{v.pos.set(x,t.getGroundY(x,z),z);v.yaw=yaw;v.pitch=v.roll=0;E('restVehicle')(v)};
   if(what==='drive')place(50,28,-Math.PI/2);else if(what==='grass')place(-30,93,-Math.PI/2);else if(what==='fly')place(-35,91,-Math.PI/2);
   P.position.copy(E('spotOn')(v,v.plan.half[0]+.7,.1,v.plan.seat.z));t.elapsed=60;E('enterVehicle')(P,v);P.yaw=v.yaw;
   if(what!=='sit'){keys.KeyW=true;if(what==='fly')P.pitch=0}
   const n=Math.round(parseFloat(secs)*60);step(n);if(extra)E(extra);step(extra?30:0);
   for(let i=0;i<40;i++){t.fixedUpdate(1/60);t.updateCamera(1/60);E('drawVehicles')(1/60);for(const f of E('allFighters()'))if(f.alive)E('animateFighter')(f,1/60)}
   if(phone)E('touchMode=true;document.body.classList.add("touch")');
   t.updateHUD();t.updateCompass();t.updateMinimap();E('updateTouchButtons()');
   window.__cam=null;const m=extra.match(/cam=([-\d.,]+)/);
   E('updateDropVisuals')(1/60);E('renderer').render(E('scene'),E('camera'));
   return {far:v.far,high:v.high,ride:!!P.ride,yaw:v.yaw,p:v.pos.toArray().map(x=>+x.toFixed(1))}},{sc,phone});
  await p.waitForTimeout(150);
  await p.evaluate(()=>{__t.ev('renderer').render(__t.ev('scene'),__t.ev('camera'))});
  await p.screenshot({path:`${out}-${sc.split('|').slice(0,2).join('-')}.png`});console.log(sc,JSON.stringify(info));
  if(process.env.CLOSE){ // look at the driver from the side and the front
   for(const [n,x,y,z] of [['side',-3.2,1.9,1.6],['front',1.5,1.9,4.4]]){await p.evaluate(([x,y,z])=>{const E=__t.ev,v=__t.player.ride;if(!v)return;const c=E('camera'),q=E('spotOn')(v,x,y,z);c.position.copy(q);c.lookAt(E('spotOn')(v,v.plan.seat.x,v.plan.seat.y+.35,v.plan.seat.z+.3));c.fov=38;c.updateProjectionMatrix();E('poseRiding')(__t.player,1/60);E('renderer').render(E('scene'),c)},[x,y,z]);await p.screenshot({path:`${out}-${sc.split('|')[0]}-${n}.png`});}
  }
 }
 console.log('errors',errs.slice(0,5));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,700));process.exit(1)});
