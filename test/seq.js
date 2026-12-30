// time sequences side by side: node seq.js file out run|walk|strafe|back|dieF|dieB|air|swing
const {open}=require('./h.js');
(async()=>{const [,,file,out,kind,key='rifle']=process.argv;const {b,p,errs}=await open(file,{w:1700,h:330,rafOff:true,keepQuality:true});
 await p.evaluate(([kind,key])=>{const t=__t,T=t.THREE,D=1/60;document.getElementById('overlay-start').style.display='none';t.startMatch();t.skipDrop();for(const e of document.body.children)if(e.tagName!=='CANVAS')e.style.visibility='hidden';
  const n=10;t.bots.forEach((b,i)=>{if(i>=n){b.position.set(0,-50,0);b.rig.position.copy(b.position);return}const u=i/n;b.yaw=kind==='strafe'?Math.PI:Math.PI/2+.25;b.pitch=0;const v={run:[13,0],walk:[2.5,0],jog:[8.2,0],strafe:[0,8],back:[-7,0]}[kind]||[0,0],s=Math.sin(b.yaw),c=Math.cos(b.yaw),[f,l]=v;b.vel.x=-s*f-c*l;b.vel.z=-c*f+s*l;b.vy=0;b.grounded=true;b.position.set((i-(n-1)/2)*1.7,120,0);b.headroom=9;
   b.inventory=[{kind:'weapon',key,ammo:5,rarity:'common'},null,null,null,null];b.activeSlot=0;t.setHeld(b.rig,key);b.mind.draw=-1;b.mind.foe=kind==='strafe'||kind==='back'||kind==='swing'?{f:t.player,seen:true,at:0}:null;b.mind.use=null;b.mind.plan={name:'x'};b.lastShotAt=-99;const U=b.rig.userData;
   if(kind==='air'){const list=['fall','fall','fall','fall','fall','chute','chute','chute','chute','chute'];b.air=list[i];b.vy=i<3?-28:i<5?-46:-7;b.vel.x=0;b.vel.z=0;for(let k=0;k<200;k++)t.animateFighter(b,D)}
   else{for(let k=0;k<70;k++){b.swingActive=kind==='swing';b.swingTimer=.4*(1-u);U.walk=u;t.animateFighter(b,D)}
    b.rig.position.copy(b.position);if(kind==='dieF'||kind==='dieB'){const c={rig:b.rig,timer:0,fallDir:kind==='dieF'?1:-1,bend:i%2?.7:.7};for(let k=0;k<u*66;k++){c.timer+=D;t.poseFallen(c,D)}U.weaponAnchor.visible=false}}
   U.body.forEach((m,i)=>m.visible=!i);b.rig.visible=true});
  t.player.rig.visible=false;const cam=new T.PerspectiveCamera(12.5,1700/330,.1,900);cam.position.set(0,122,15.5);cam.lookAt(0,120.85,0);t.scene.fog=null;t.sun.position.set(80,240,120);t.sun.target.position.set(0,120,0);t.sun.target.updateMatrixWorld();t.renderer.render(t.scene,cam)},[kind,key]);
 await p.waitForTimeout(100);await p.screenshot({path:out});console.log(kind,'errors',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
