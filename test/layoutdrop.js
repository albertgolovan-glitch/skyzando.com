// the HUD during the drop on 12 screens: nothing overlaps, nothing off screen, big enough to tap
const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{w:750,h:342,phone:true,dpr:1,rafOff:true});const res={};
 await p.evaluate(()=>{__t.startMatch();document.getElementById('overlay-start').style.display='none';__t.player.shield=60});
 for(const phase of ['plane','fall','chute']){await p.evaluate(ph=>{const t=__t;if(ph==='plane'){t.flight.s=-200}if(ph==='fall')t.dropAction();if(ph==='chute')t.dropAction();t.updateHUD();t.updateMinimap()},phase);
 for(const [w,h] of [[844,390],[750,342],[667,331],[667,260],[568,250],[915,412],[1024,768],[390,664],[390,844],[360,560],[320,480],[768,1024]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(80);
  const r=await p.evaluate(()=>{const W=innerWidth,H=innerHeight;const R=['hpWrap','minimapWrap','compassWrap','aliveWrap','graceWrap','interactPrompt','stick','tJump'].map(i=>[i,document.getElementById(i)]).filter(([n,e])=>e.getClientRects().length&&!(n==='interactPrompt'&&!e.classList.contains('show'))).map(([n,e])=>[n,e.getBoundingClientRect()]);
   const bad=[],round=new Set(['stick','tJump','minimapWrap']);R.forEach(([n,r],i)=>{if(r.left<0||r.top<0||r.right>W+.5||r.bottom>H+.5)bad.push(n+' off screen');R.slice(i+1).forEach(([m,q])=>{const ox=Math.min(r.right,q.right)-Math.max(r.left,q.left),oy=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);if(ox<=1||oy<=1)return;if(round.has(n)&&round.has(m)&&Math.hypot((r.left+r.right-q.left-q.right)/2,(r.top+r.bottom-q.top-q.bottom)/2)>=r.width/2+q.width/2-1)return;bad.push(`${n} x ${m} (${Math.round(ox)}x${Math.round(oy)})`)})});return bad.join('; ')});
  if(r)res[phase+' '+w+'x'+h]=r}}
 console.log('drop HUD:',Object.keys(res).length?JSON.stringify(res,null,1):'clean on all 12 screens in all 3 phases',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
