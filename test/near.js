// close-ups of plants and rocks: finds one of each kind and photographs it. node near.js file out
const {open}=require('./h.js');
(async()=>{const [,,file,out]=process.argv;const {b,p,errs}=await open(file,{w:900,h:700,rafOff:true,keepQuality:true});
 await p.evaluate(()=>{const t=__t;window.real=t.renderer.render.bind(t.renderer);t.renderer.render=()=>{};document.getElementById('overlay-start').style.display='none';t.startMatch();t.skipDrop();t.elapsed=0;document.getElementById('hud').style.display='none';});
 for(const [name,lo,hi,rl,rh,d,hgt] of [['fir',8,12,.2,.4,13,3],['oak',5,9.5,.28,.5,11,2.5],['birch',6,9.3,.2,.3,11,2.5],['rock',1.5,4,1,3,6,2],['woods',8,12,.2,.4,34,4]]){
  await p.evaluate(([lo,hi,rl,rh,d,hgt,name])=>{const t=__t;const ok=t.obstacles.filter(o=>!o.post&&o.height>lo&&o.height<hi&&o.radius>rl&&o.radius<rh&&(name!=='birch'||Math.abs(o.height/o.radius-8/.26)<.5)&&(name!=='oak'||Math.abs(o.height/o.radius-7/.36)<.5)&&(name!=='fir'&&name!=='woods'||Math.abs(o.height/o.radius-30)<.5));
   const o=ok[(ok.length*.4)|0],a=3.9,x=o.x+Math.cos(a)*d,z=o.z+Math.sin(a)*d;t.player.position.set(x,t.getGroundY(x,z),z);t.player.yaw=Math.atan2(-(o.x-x),-(o.z-z));t.player.pitch=0;t.animate(t.lastTime+16);
   t.camera.position.set(x,Math.max(t.getGroundY(x,z)+1.7,o.y+1),z);t.camera.lookAt(o.x,o.y+hgt,o.z);t.camera.updateMatrixWorld();t.camera.children.forEach(c=>c.visible=false);real(t.scene,t.camera)},[lo,hi,rl,rh,d,hgt,name]);
  await p.screenshot({path:`${out}-${name}.png`});}
 console.log('errors',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
