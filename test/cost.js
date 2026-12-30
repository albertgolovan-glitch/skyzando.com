// what 20 people cost: triangles, draw calls, script time. node cost.js file [phone]
const {open}=require('./h.js');
(async()=>{const [,,file,phone]=process.argv;const {b,p,errs}=await open(file,phone?{w:750,h:342,phone:true,dpr:2,rafOff:true}:{w:1280,h:720,rafOff:true,keepQuality:true});
 const r=await p.evaluate(()=>{const t=__t,out={};document.getElementById('overlay-start').style.display='none';t.startMatch();t.skipDrop();const P=t.player;
  const info=t.renderer.info;info.autoReset=false;let now=1e4;const place=(n,near,far)=>{const S=Math.sin(P.yaw),C=Math.cos(P.yaw);t.bots.forEach((b,i)=>{const d=near+(far-near)*(i%10)/10,s=(i%5-2)*d*.25;b.position.set(P.position.x-S*d+C*s,0,P.position.z-C*d-S*s);b.position.y=i<n?t.getGroundY(b.position.x,b.position.z):-80;b.rig.position.copy(b.position);b.rig.visible=i<n})};
  const shot=(n,a,c)=>{place(n,a,c);for(const b of t.bots){t.animateFighter(b,1/60)}info.reset();t.animate(now+=16);return [Math.round(info.render.triangles/1000)+'k',info.render.calls]};
  shot(0,1,2);out.none=shot(0,3,4);out.close20=shot(20,3,20);out.mid20=shot(20,20,70);out.far20=shot(20,80,200);
  place(20,3,40);const T=performance.now();for(let k=0;k<200;k++)for(const b of t.bots)t.animateFighter(b,1/60);out.msPerFrame=((performance.now()-T)/200).toFixed(2);
  out.mem=[info.memory.geometries,info.memory.textures,performance.memory&&Math.round(performance.memory.usedJSHeapSize/1e6)+'MB'];return out});
 console.log(phone||'desk',JSON.stringify(r),errs.slice(0,3));await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
