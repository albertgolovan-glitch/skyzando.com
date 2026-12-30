// where the time goes in a match without drawing: node prof.js file seconds
const {open}=require('./h.js');const fs=require('fs');
(async()=>{const [,,file,secs]=process.argv;const {b,p,errs}=await open(file,{rafOff:true});const src=fs.readFileSync(__dirname+'/pilot.in.js','utf8');await p.evaluate(src);
 const c=await p.context().newCDPSession(p);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:200});
 await p.evaluate(()=>{const t=__t;t.startMatch();t.skipDrop();t.bots.forEach(b=>b.landedAt=0);t.player.position.y=-400;t.player.alive=false;for(const h of t.houses)t.netOf(h)});
 await c.send('Profiler.start');const ms=await p.evaluate(s=>{const t=__t,t0=performance.now();for(let i=0;i<s*60;i++){t.updateMist(i/60,t.elapsed);t.fixedUpdate(1/60);if(i%30===0){for(const p of t.particles)t.scene.remove(p.mesh);t.particles.length=0;for(const d of t.dmgNumbers)d.el.remove();t.dmgNumbers.length=0}}return (performance.now()-t0)/(s*60)},+secs);
 const {profile}=await c.send('Profiler.stop');const self={},dt=profile.timeDeltas,by={};profile.nodes.forEach(n=>by[n.id]=n);profile.samples.forEach((id,i)=>{const n=by[id].callFrame.functionName||'(anon)';self[n]=(self[n]||0)+dt[i]});
 const tot=Object.values(self).reduce((a,b)=>a+b);console.log('ms per tick',ms.toFixed(3),Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,22).map(([n,v])=>`${n} ${(v/tot*100).toFixed(1)}%`).join(', '),errs);await b.close()})();
