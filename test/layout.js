// with everything on screen at once: does any control or HUD block overlap another or leave the screen?
const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{w:750,h:342,phone:true,dpr:1,rafOff:true});
 await p.evaluate(()=>{const t=__t,P=t.player;t.startMatch();t.skipDrop();document.getElementById('overlay-start').style.display='none';P.shield=60;
  P.inventory=[['bow',12],['sniper',4],['sword',Infinity]].map(([key,ammo])=>({kind:'weapon',key,ammo,rarity:'common'})).concat([{kind:'weapon',key:'knives',ammo:8,rarity:'epic'},{kind:'heal',key:'shieldPotion',count:2,rarity:'rare'}]);P.activeSlot=1;
  t.spawnGroundItem(P.position.clone(),{kind:'weapon',key:'knives',ammo:8,rarity:'legendary'});t.updateHUD();t.updateMinimap();t.updateCompass();
  const kf=document.getElementById('killfeed');for(let i=0;i<5;i++){const d=document.createElement('div');d.className='killline';d.textContent=i%2?'CaptainToast eliminated no_scope_nia':'CaptainToast was consumed by the storm';kf.appendChild(d)}});
 const res={};
 for(const [w,h] of [[844,390],[750,342],[667,331],[667,260],[568,250],[915,412],[1024,768],[390,664],[390,844],[360,560],[320,480],[768,1024]]){
  await p.setViewportSize({width:w,height:h});await p.waitForTimeout(120);
  res[w+'x'+h]=await p.evaluate(()=>{const W=innerWidth,H=innerHeight,ids=['hpWrap','minimapWrap','compassWrap','aliveWrap','graceWrap','weaponWrap','interactPrompt','stick','tFire','tJump','tZoom','tPause','crosshair'];
   const R=ids.map(i=>[i,document.getElementById(i).getBoundingClientRect()]);[...document.querySelectorAll('.killline')].filter(e=>getComputedStyle(e).display!=='none').forEach((e,i)=>R.push(['kill'+i,e.getBoundingClientRect()]));
   const bad=[];const round=new Set(['stick','tFire','tJump','tZoom','minimapWrap']);
   R.forEach(([n,r],i)=>{if(!r.width)bad.push(n+' not visible');if(r.left<0||r.top<0||r.right>W+.5||r.bottom>H+.5)bad.push(n+' off screen');
    R.slice(i+1).forEach(([m,q])=>{const ox=Math.min(r.right,q.right)-Math.max(r.left,q.left),oy=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);if(ox<=1||oy<=1)return;
     if(round.has(n)&&round.has(m)){const d=Math.hypot((r.left+r.right-q.left-q.right)/2,(r.top+r.bottom-q.top-q.bottom)/2);if(d>=r.width/2+q.width/2-1)return}
     bad.push(`${n} x ${m} (${Math.round(ox)}x${Math.round(oy)})`)})});
   const small=[...document.querySelectorAll('.slot,#touch button,#interactPrompt')].map(e=>e.getBoundingClientRect()).reduce((a,r)=>Math.min(a,r.width,r.height),999);
   return (bad.join('; ')||'clean')+` | smallest target ${Math.round(small)}px`})}
 console.log(JSON.stringify(res,null,1),'errors',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message)});
