// pictures from the parachute jump, no signs on them: FILE OUT "exitZ,chuteAfter,yaw,pitch,wait" ...
const {open}=require('./h.js');(async()=>{const [,,file,out,...at]=process.argv;const {b,p,errs}=await open(file,{w:1200,h:630,dpr:+(process.env.DPR||1),rafOff:true,keepQuality:true,seed:{v:1,at:5,xp:4000,look:{outfit:'farmhand',body:0,style:'beard',skin:2,hair:1,chute:'issue',emote:'wave'},stats:{}}});let i=0;
 await p.addStyleTag({content:'#ui>*:not(canvas),#hud,#touch,#fade,.overlay{display:none !important}'});
 for(const a of at){console.log(await p.evaluate(a=>{const t=__t,E=t.ev,[z,open,yaw,pitch,wait]=a.split(',').map(Number),P=t.player,R=t.renderer,real=R.render;window.__n=window.__n||1e5;
   if(!window.__on){t.startMatch();window.__on=1}
   R.render=()=>{};let k=0;const go=n=>{for(let i=0;i<n;i++){P.hp=100;P.yaw=yaw;P.pitch=pitch;window.__n+=16.7;t.animate(window.__n)}};
   while(P.air==='plane'&&k++<3000){go(1);if(t.flight.s-470>z)t.leavePlane(P)}
   if(open>=0){go(Math.round(open*60));if(P.air==='fall')t.openChute(P)}
   go(Math.round(wait*60)-1);R.render=real;go(1);R.render=real;
   return JSON.stringify({air:P.air,at:[P.position.x,P.position.y,P.position.z].map(Math.round),near:t.bots.filter(b=>b.air&&b.position.distanceTo(P.position)<70).length})},a));
  await p.screenshot({path:out+(i++)+'.png'})}
 console.log(errs.slice(0,3));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
