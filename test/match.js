// simulate whole matches with the player parked and unkillable; report ticks cost, particles, stuck bots
const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{rafOff:true});
 console.log(JSON.stringify(await p.evaluate(()=>{const t=__t,P=t.player;t.startMatch();const t0=performance.now();let maxPart=0,maxDom=0,maxGround=0,maxTick=0,n=0;const log=[];
  const real=t.scene;while(!t.gameOver&&n<60*300){P.hp=100;const a=performance.now();t.updateMist(n/60,t.elapsed);t.fixedUpdate(1/60);
   maxTick=Math.max(maxTick,performance.now()-a);n++;
   // visual-side cleanup that animate() normally does
   for(let i=t.particles.length-1;i>=0;i--){const q=t.particles[i];q.life-=1/60;if(q.life<=0){t.scene.remove(q.mesh);t.particles.splice(i,1)}}
   for(let i=t.dmgNumbers.length-1;i>=0;i--){const q=t.dmgNumbers[i];q.life-=1/60;if(q.life<=0){q.el.remove();t.dmgNumbers.splice(i,1)}}
   maxPart=Math.max(maxPart,t.particles.length);maxDom=Math.max(maxDom,t.dmgNumbers.length);maxGround=Math.max(maxGround,t.groundItems.length);
   if(n%1800===0)log.push(`${n/60}s alive ${t.aliveCount} part ${t.particles.length}`)}
  return {matchSec:Math.round(n/60),gameOver:t.gameOver,alive:t.aliveCount,avgTickMs:+((performance.now()-t0)/n).toFixed(2),maxTick:Math.round(maxTick),maxPart,maxDom,maxGround,log}}),null,1));console.log('errors',errs);await b.close()})();
