// what the vehicles cost in pictures and in the game's step: FILE [phone]
const {open}=require('./h.js');
(async()=>{const [,,file,phone]=process.argv;const {b,p,errs}=await open(file,phone?{w:750,h:342,phone:true,dpr:2,rafOff:true}:{w:1280,h:720,rafOff:true,keepQuality:true});
 const r=await p.evaluate(()=>{const t=__t,E=t.ev,out={};t.startMatch();t.skipDrop();const P=t.player,info=t.renderer.info;info.autoReset=false;let now=1e4;for(const b of t.bots){b.position.set(0,-60,470)}
  for(const [n,x,z,yaw] of [['street',50,28,-Math.PI/2],['airfield',17,125,0],['village',-50,14,0],['open',-200,60,.6]]){P.position.set(x,t.getGroundY(x,z),z);P.yaw=yaw;P.pitch=0;for(let i=0;i<4;i++){info.reset();t.animate(now+=16)}out[n]=[Math.round(info.render.triangles/1000)+'k',info.render.calls]}
  E('matchElapsed=60');const T=[];for(let k=0;k<900;k++){P.hp=100;const a=performance.now();E('matchElapsed+=1/60');t.fixedUpdate(1/60);T.push(performance.now()-a)}T.sort((a,b)=>a-b);out.step=['mean',(T.reduce((a,b)=>a+b)/T.length).toFixed(2),'95%',T[855].toFixed(2),'max',T[899].toFixed(1)];
  out.mem=[info.memory.geometries,info.memory.textures,Math.round(performance.memory.usedJSHeapSize/1e6)+'MB'];return out});
 console.log(file.split('/').slice(-2).join('/'),phone||'desk',JSON.stringify(r),errs.slice(0,3));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
