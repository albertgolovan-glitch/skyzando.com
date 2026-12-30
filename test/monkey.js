// 25 seconds of random fingers in a live match, looking for exceptions and stuck states
const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{w:750,h:342,phone:true});const cdp=await p.context().newCDPSession(p);
 const r=await p.locator('#startBtn').boundingBox();await p.touchscreen.tap(r.x+50,r.y+20);await p.waitForTimeout(300);
 await p.evaluate((air)=>{__t.renderer.render=()=>{};if(!air)__t.skipDrop();__t.player.hp=__t.player.maxHp=1e6;__t.elapsed=11;setInterval(()=>{const P=__t.player,k=Object.keys(__t.WEAPONS),h=Object.keys(__t.HEALS);if(!__t.gameOver&&Math.random()<.5){const w=k[Math.random()*k.length|0];__t.spawnGroundItem(P.position.clone(),Math.random()<.6?{kind:'weapon',key:w,ammo:__t.WEAPONS[w].startAmmo??Infinity,rarity:'epic'}:{kind:'heal',key:h[Math.random()*h.length|0],count:1,rarity:'rare'})}},300)},process.argv[3]==='air');
 const D={},T=(type,l)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:l});let n=0;const t0=Date.now();
 while(Date.now()-t0<25000){const id=1+(Math.random()*4|0),x=5+Math.random()*740,y=5+Math.random()*330;
  if(!D[id]){let q=[x,y];if(Math.random()<.6){const s=['#tFire','#tJump','#tZoom','#interactPrompt','.slot[data-slot="0"]','.slot[data-slot="2"]','.slot[data-slot="4"]'][Math.random()*7|0];const c=await p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.width?[r.x+r.width/2,r.y+r.height/2]:null},s);if(c)q=c}
   D[id]=q;await T('touchStart',Object.entries(D).map(([i,q])=>({id:+i,x:q[0],y:q[1]})))}
  else if(Math.random()<.5){D[id]=[x,y];await T('touchMove',Object.entries(D).map(([i,q])=>({id:+i,x:q[0],y:q[1]})))}
  else{const q=D[id];delete D[id];await T('touchEnd',[{id,x:q[0],y:q[1]}])}n++;await p.waitForTimeout(15)}
 for(const i in D)await T('touchEnd',[{id:+i,x:D[i][0],y:D[i][1]}]);await p.waitForTimeout(700);
 console.log(n+' gestures',JSON.stringify(await p.evaluate(()=>({left:__t.touches.size,stick:[__t.stick.x,__t.stick.y],fire:__t.fireHeld,on:document.querySelectorAll('#touch .on:not(#tZoom)').length,speed:+Math.hypot(__t.player.vel.x,__t.player.vel.z).toFixed(2),nan:[__t.player.position.x,__t.player.yaw,__t.player.pitch,__t.player.hp].some(v=>!Number.isFinite(v)),alive:__t.aliveCount,over:__t.gameOver}))),errs);await b.close()})().catch(e=>console.log('CRASH',e.message));
