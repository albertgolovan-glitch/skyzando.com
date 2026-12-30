// which function is behind the slowest steps? FILE
const {open}=require('./h.js');(async()=>{const {b,p,errs}=await open(process.argv[2],{w:640,h:360,rafOff:true});
 console.log(await p.evaluate(()=>{const t=__t,E=t.ev,P=t.player;t.startMatch();window.T={};const names=E(`(${'`'}${'${'}0}${'`'},1)`);
  const list=(document.querySelector('script[type=module]').textContent.match(/^function [A-Za-z0-9_$]+/gm)||[]).map(s=>s.slice(9)).filter(n=>!/^(clamp|lerp|rand|smooth|pick|into|outOf|getGroundY|coverAt|gridQuery|hashN|worldAt|seasonAt|placeDist|footY|floorBelow|wallHit)$/.test(n));
  for(const n of new Set(list)){try{E(`{const f0=${n};${n}=function(...a){const s=performance.now();const r=f0.apply(this,a);const d=performance.now()-s;if(d>4)(window.T.${n}=window.T.${n}||[]).push(+d.toFixed(1));return r}}`)}catch(e){}}
  const slow=[];for(let i=0;i<60*110;i++){P.hp=1e9;const a=performance.now();E('matchElapsed+=1/60');for(const k in window.T)delete window.T[k];t.fixedUpdate(1/60);const d=performance.now()-a;if(d>12)slow.push([+(i/60).toFixed(1)+'s',d.toFixed(0)+'ms',Object.entries(window.T).map(([k,v])=>k+':'+v.slice(0,3)).join(' ')].join(' '))}
  return slow.length+' slow\n'+slow.slice(0,30).join('\n')}),errs.slice(0,2));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
