// does a bot walk and shoot face first, or back first? A bot at 6 m walks and aims straight at the camera.
const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{w:900,h:500,rafOff:true});
 await p.addStyleTag({content:'#hud,.overlay,#dmgNumbers{display:none!important}'});
 const r=await p.evaluate(()=>{const t=__t,T=t.THREE;t.startMatch();const g=t.getGroundY;let best=null;for(let x=-150;x<150;x+=10)for(let z=-150;z<150;z+=10){if(Math.hypot(x+130,z+90)<95)continue;let v=0;for(let a=0;a<6.3;a+=.8)for(const r of[4,8])v=Math.max(v,Math.abs(g(x+Math.cos(a)*r,z+Math.sin(a)*r)-g(x,z)));if(!best||v<best.v)best={x,z,v}}
  const b=t.bots[0],P=t.player;const y=g(best.x,best.z);P.position.set(best.x,y,best.z);b.position.set(best.x,g(best.x,best.z-6),best.z-6);
  // same formula the bots use to face a target: yaw = atan2(-dx,-dz) towards the player
  const dx=P.position.x-b.position.x,dz=P.position.z-b.position.z,d=Math.hypot(dx,dz);b.yaw=Math.atan2(-dx/d,-dz/d);
  b.rig.position.copy(b.position);b.rig.rotation.y=b.yaw;b.rig.userData.armR.rotation.x=-1;b.rig.userData.armL.rotation.x=-.85;
  const aim=t.aimDirOf(b);const front=new T.Vector3(0,0,1).applyQuaternion(b.rig.quaternion);
  t.camera.position.set(best.x+1.2,y+1.9,best.z);t.camera.lookAt(best.x,y+1.3,best.z-6);t.camera.children.forEach(c=>c.visible=false);t.camera.updateMatrixWorld();t.renderer.render(t.scene,t.camera);
  return {aimZ:+aim.z.toFixed(2),modelFrontZ:+front.z.toFixed(2),img:t.renderer.domElement.toDataURL('image/png')}});
 require('fs').writeFileSync(process.argv[3],Buffer.from(r.img.split(',')[1],'base64'));console.log('bot aims z',r.aimZ,'| model front z',r.modelFrontZ,errs);await b.close()})().catch(e=>console.log('CRASH',e.message));
