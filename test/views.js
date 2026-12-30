// free camera: loads the game once, lands everybody, then photographs any number of views
// node views.js file out w h 'name:x,y,z,yaw,pitch[,abs]' ...   (y is metres above the ground there unless abs)
const {open}=require('./h.js');
(async()=>{const [,,file,out,w,h,...views]=process.argv;
 const {b,p,errs}=await open(file,{w:+w,h:+h,rafOff:true,keepQuality:true});
 await p.evaluate(()=>{const t=__t;window.real=t.renderer.render.bind(t.renderer);t.renderer.render=()=>{};
  document.getElementById('overlay-start').style.display='none';t.startMatch();t.skipDrop();t.elapsed=0;
  document.getElementById('hud').style.display='none';});
 for(const v of views){const [name,c]=v.split(':'),a=c.split(',');
  const info=await p.evaluate(([x,y,z,yaw,pitch,abs])=>{const t=__t,T=t.THREE;x=+x;z=+z;y=+y;
   const g=abs==='abs'?0:t.getGroundY(x,z);
   t.player.position.set(x,t.getGroundY(x,z),z);t.player.yaw=+yaw;t.player.pitch=+pitch;
   t.animate(t.lastTime+16);
   t.camera.position.set(x,g+y,z);const d=t.aimDirOf(t.player);t.camera.lookAt(t.camera.position.clone().add(d));t.camera.updateMatrixWorld();
   const hide=t.camera.children.slice();hide.forEach(c=>c.visible=false);
   real(t.scene,t.camera);const i=t.renderer.info.render;return i.calls+' calls '+Math.round(i.triangles/1000)+'k tris'},a);
  await p.screenshot({path:`${out}-${name}.png`});console.log(name,info)}
 console.log('errors',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
