const {open}=require('./h.js');const fs=require('fs');
(async()=>{const [,,file,out]=process.argv;const {b,p,errs}=await open(file,{w:1000,h:700,rafOff:true,keepQuality:true});
 const d=await p.evaluate(()=>{let r=null;__t.scene.traverse(o=>{if(o.isInstancedMesh&&o.material.alphaMap&&!r)r=o.material});return [r.map.image.toDataURL(),r.alphaMap.image.toDataURL()]});
 fs.writeFileSync(out+'-map.png',Buffer.from(d[0].split(',')[1],'base64'));fs.writeFileSync(out+'-alpha.png',Buffer.from(d[1].split(',')[1],'base64'));
 await p.evaluate(()=>{const t=__t;window.real=t.renderer.render.bind(t.renderer);t.renderer.render=()=>{};document.getElementById('overlay-start').style.display='none';t.startMatch();t.skipDrop();t.elapsed=0;document.getElementById('hud').style.display='none';
  const o=t.obstacles.filter(o=>!o.post&&Math.abs(o.height/o.radius-7/.36)<.5)[20],a=5.5,x=o.x+Math.cos(a)*5,z=o.z+Math.sin(a)*5;t.player.position.set(x,t.getGroundY(x,z),z);t.animate(t.lastTime+16);
  t.camera.position.set(x,o.y+4,z);t.camera.lookAt(o.x,o.y+5,o.z);t.camera.updateMatrixWorld();t.camera.children.forEach(c=>c.visible=false);real(t.scene,t.camera)});
 await p.screenshot({path:out+'-close.png'});console.log(errs);await b.close()})();
