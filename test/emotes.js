// every emote as a strip of pictures: node emotes.js file out.png ids
const {open}=require('./h.js');const fs=require('fs');
(async()=>{const [,,file,out,ids]=process.argv;const {b,p,errs}=await open(file,{w:220,h:300,rafOff:true,keepQuality:true});
 await p.evaluate(()=>{document.getElementById('overlay-start').style.visibility='hidden';__t.lobby.area={w:innerWidth,h:innerHeight,x0:0,y0:0,x1:innerWidth,y1:innerHeight*0.97};__t.lobby.view=null;for(const f of __t.bots)f.rig.visible=false;const c=document.createElement('canvas');c.id='strip';window.strip=c});
 const n=ids.split(',').length;await p.evaluate(n=>{strip.width=150*9;strip.height=230*n;window.sx=strip.getContext('2d')},n);let row=0;
 for(const id of ids.split(',')){await p.evaluate(([id,row])=>{const t=__t,P=t.player,e=t.EMOTES.find(e=>e.id===id);let now=t.lastTime;P.stage.emote=null;for(let i=0;i<20;i++)t.animate(now+=33);t.playEmote(P,e);
   const real=t.renderer.render.bind(t.renderer);const every=e.time/9;let next=every*0.6,k=0,s=0;const R=t.renderer.render;t.renderer.render=()=>{};
   while(k<9){now+=25;s+=0.025;const take=s>=next;if(take)t.renderer.render=R;t.animate(now);if(take){sx.drawImage(t.renderer.domElement,0,0,t.renderer.domElement.width,t.renderer.domElement.height,150*k,230*row,150,204);t.renderer.render=()=>{};k++;next+=every}}t.renderer.render=R},[id,row]);row++}
 fs.writeFileSync(out,Buffer.from((await p.evaluate(()=>strip.toDataURL('image/png'))).split(',')[1],'base64'));console.log('errors',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
