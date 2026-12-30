// look at vehicles: node carlab.js file out.png 'key|yaw|camYaw|dist|height|{opts}' ...   (one picture each, side by side)
const {open}=require('./h.js');const fs=require('fs');
(async()=>{const [,,file,out,...shots]=process.argv;const W=+process.env.W||900,H=+process.env.H||640;const {b,p,errs}=await open(file,{w:W,h:H,rafOff:true,keepQuality:true});
 await p.evaluate(()=>{const t=__t;document.getElementById('overlay-start').style.display='none';document.getElementById('hud').style.display='none';for(const f of [t.player,...t.bots])f.rig.visible=false;t.viewmodelGroup.visible=false;});
 const pics=[];
 for(const s of shots){const [key,yaw,cy,dist,h,opts]=s.split('|');
  const info=await p.evaluate(([key,yaw,cy,dist,h,opts])=>{const t=__t,T=t.THREE,o=opts?eval('('+opts+')'):{},E=t.ev;
   const list=E('vehicles');list.length=0;const X=o.x??92,Z=o.z??28;const v=E('newVehicle')(key,X,Z,yaw*1,o.colour);Object.assign(v,o.v||{});if(o.setup)o.setup(v,t,E);
   const at=v.pos.clone();at.y+=o.up??.75;if(o.off)at.add(new T.Vector3(...o.off).applyQuaternion(v.quat));const a=yaw*1+cy*1;
   t.camera.position.set(at.x-Math.sin(a)*dist,at.y+h*1,at.z-Math.cos(a)*dist);t.camera.fov=o.fov||38;t.camera.updateProjectionMatrix();t.camera.lookAt(at);t.camera.updateMatrixWorld();
   E('aimSun')(X,at.y,Z);E('drawVehicles')(0.016);E('windTime').value=3;t.renderer.render(t.scene,t.camera);
   const m=E('fleet')[key].mesh.geometry.attributes.position.count/3;return key+' '+Math.round(m)+' triangles'},[key,yaw,cy,dist,h,opts]);
  const f=require('os').tmpdir()+'/cl'+process.pid+pics.length+'.png';await p.screenshot({path:f});pics.push(f);console.log(info)}
 console.log('errors',errs.slice(0,5));
 const pg=await b.newPage({viewport:{width:W*Math.min(2,pics.length),height:H*Math.ceil(pics.length/2)}});await pg.setContent('<body style="margin:0;display:flex;flex-wrap:wrap">'+pics.map(f=>`<img style="width:${W}px;height:${H}px" src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">`).join(''));await pg.screenshot({path:out});
 pics.forEach(f=>fs.unlinkSync(f));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,900));process.exit(1)});
