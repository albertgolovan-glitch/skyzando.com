// the last bot against a player who hides (or stands in the open) in the final circle: does the match end? node endgame.js file bush|open n
const {open}=require('./h.js');
(async()=>{const [,,file,how,N]=process.argv;const {b,p,errs}=await open(file,{rafOff:true,duel:true});
 console.log(how,JSON.stringify(await p.evaluate(([how,N])=>{const t=__t,P=t.player,B=t.bots,D=1/60,out=[];t.startMatch();t.skipDrop();const styles=['rusher','marksman','careful','allround'];
  for(let k=0;k<N;k++){const b=B[k%20];for(const q of B)q.alive=q===b;P.alive=true;t.lost=false;for(const c of t.chestObjs)c.opened=true;const E=t.mist.endCenter;
   let s;const spot=how==='bush'?t.bushes[Math.floor(Math.random()*t.bushes.length)]:null,H=t.houses.filter(h=>h.plan.posts.length&&t.houses.length),h=how==='house'?H[(k*7+(Math.random()*H.length|0))%H.length]:null;
   if(spot){E.x=spot.x+Math.random()*12-6;E.z=spot.z+Math.random()*12-6;s=spot}
   else if(h){const top=Math.max(...h.plan.posts.map(q=>q.y||0)),post=h.plan.posts.filter(q=>(q.y||0)>=top-.1)[0],px=post.x*h.m;s={x:h.x+px*h.c+post.z*h.s,z:h.z-px*h.s+post.z*h.c,y:h.y+(post.y||0)+.02,name:h.plan.name};E.x=s.x+Math.random()*12-6;E.z=s.z+Math.random()*12-6}
   else s={x:E.x+Math.random()*20-10,z:E.z+Math.random()*20-10};
   P.position.set(s.x,s.y??t.footY(s.x,s.z),s.z);P.hp=100;P.shield=0;P.vel.x=P.vel.z=0;P.grounded=true;P.landedAt=-99;P.lastShotAt=-99;P.moving=P.sprinting=false;
   const a=Math.random()*6.28;b.position.set(E.x+Math.cos(a)*18,0,E.z+Math.sin(a)*18);b.position.y=t.footY(b.position.x,b.position.z);b.hp=100;b.shield=0;b.grounded=true;b.landedAt=-99;b.mind=t.makeMind(Math.random());b.inventory=[{kind:'weapon',key:'bow',ammo:12,rarity:'common'},{kind:'weapon',key:'sword',ammo:Infinity,rarity:'common'},null,null,null];
   t.elapsed=230;t.aliveCount=2;let n=0;while(n<60*240&&!t.lost&&b.alive){n++;t.updateMist(t.elapsed,t.elapsed);t.updateBots(D,t.elapsed);t.step(D);if(P.hp<=0)break;if(n%60===0){for(const q of t.particles)t.scene.remove(q.mesh);t.particles.length=0;for(const x of t.dmgNumbers)x.el.remove();t.dmgNumbers.length=0}}
   out.push((s.name?s.name+' ':'')+(t.lost||P.hp<=0?Math.round(n*D):b.alive?'STILL ALIVE '+b.mind.style+' nerve '+b.mind.nerve.toFixed(2)+' plan '+b.mind.plan.name+' at '+[b.position.x-s.x,b.position.y-P.position.y,b.position.z-s.z].map(v=>v.toFixed(1)):'bot died'))}
  return out},[how,+N])),errs.slice(0,3));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
