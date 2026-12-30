// pictures from a real match played by the simulated player: node snap.js file out w h 'seconds,seconds,...' [kind] ; picks moments with people in view when it can
const {open}=require('./h.js');const fs=require('fs');
(async()=>{const [,,file,out,w,h,times,kind='smart']=process.argv;const {b,p,errs}=await open(file,{w:+w,h:+h,rafOff:true,keepQuality:true});
 await p.evaluate(fs.readFileSync(__dirname+'/pilot.in.js','utf8'));
 await p.evaluate((kind)=>{const t=__t;window.real=t.renderer.render.bind(t.renderer);t.renderer.render=()=>{};document.getElementById('overlay-start').style.display='none';t.startMatch();t.skipDrop();t.player.landedAt=0;t.bots.forEach(b=>b.landedAt=0);window.go=makePilot(kind,1);window.n=0;t.player.maxHp=t.player.hp=100},kind);
 for(const s of times.split(',').map(Number)){
  const info=await p.evaluate((s)=>{const t=__t,P=t.player;const run=()=>{n++;t.updateMist(n/60,t.elapsed);go(1/60,t.elapsed);if(P.hp<60)P.hp=100;t.fixedUpdate(1/60);if(n%6===0){t.updateHouses(.1);t.updateParticles(.1);t.updateDamageNumbers(.1);for(const f of t.bots)if(f.alive)t.animateFighter(f,.1)}};
   while(t.elapsed<s&&!t.gameOver)run();
   const seen=()=>t.bots.some(b=>{if(!b.alive)return false;const dx=b.position.x-P.position.x,dz=b.position.z-P.position.z,d=Math.hypot(dx,dz);return d<22&&Math.abs(Math.atan2(Math.sin(Math.atan2(-dx,-dz)-P.yaw),Math.cos(Math.atan2(-dx,-dz)-P.yaw)))<.5&&t.inPlainSight(P,b)});
   for(let i=0;i<60*14&&!seen()&&!t.gameOver;i++)run();
   t.lastTime=performance.now()-16;t.animate(performance.now());real(t.scene,t.camera);
   const H=t.houseAt&&t.houseAt(P.position.x,P.position.z);return [t.elapsed.toFixed(1),H?H.plan.name:'open',t.aliveCount,t.renderer.info.render.calls,(t.renderer.info.render.triangles/1000|0)+'k']},s);
  await p.waitForTimeout(150);await p.screenshot({path:`${out}-${s}.png`});console.log(s,info.join(' '))}
 console.log(errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
