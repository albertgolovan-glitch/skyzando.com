// pictures from many places at once: FILE OUTPREFIX W H phone? "x,z,yaw,pitch[,height]" ...
const {open}=require('./h.js');(async()=>{const [,,file,out,W,H,ph,...at]=process.argv;const {b,p,errs}=await open(file,{w:+W,h:+H,phone:ph==='phone',rafOff:true,keepQuality:true});
 const info=[];await p.evaluate(()=>{const t=__t;t.startMatch();t.skipDrop();for(const b of t.bots)b.position.set(0,-60,470);document.querySelectorAll('.overlay,#hud,#lobby').forEach(e=>e.style.visibility='hidden')});
 for(let i=0;i<at.length;i++){const r=await p.evaluate(a=>{const t=__t,E=t.ev,[x,z,yaw,pitch=0,up=0]=a.split(',').map(Number),P=t.player;P.hp=1e6;P.alive=true;E('matchElapsed=20');P.position.set(x,Math.max(t.getGroundY(x,z),-2.3)+up,z);P.yaw=yaw;P.pitch=pitch;P.vy=0;let now=E('lastTime')||1e4;E('gloom=0');E('changeAir.done=false');const inf=t.renderer.info;inf.autoReset=false;
   if(up>3){P.grounded=false;}
   for(let k=0;k<3;k++){inf.reset();P.position.y=Math.max(t.getGroundY(x,z),-2.3)+up;P.vy=0;P.yaw=yaw;P.pitch=pitch;E('matchElapsed=20');now+=1;t.animate(now)} E('gloom=0');E('changeAir.done=false');
   if(up>3){const c=t.camera;c.position.set(x,t.getGroundY(x,z)+up,z);c.rotation.set(-pitch,yaw,0,'YXZ');c.updateMatrixWorld();E('changeAir(0)');E('gloom=0');E('weather(0,0)');E('updateFlurry()');inf.reset();t.renderer.render(t.scene,c)}
   return [Math.round(inf.render.triangles/1000)+'k',inf.render.calls]},at[i]);
  const url=await p.evaluate(()=>{const t=__t;t.renderer.render(t.scene,t.camera);return t.renderer.domElement.toDataURL('image/jpeg',.9)});require('fs').writeFileSync(`${out}${i}.jpg`,Buffer.from(url.split(',')[1],'base64'));info.push(r.join('/'));}
 console.log(info.join('  '),errs.slice(0,3));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
