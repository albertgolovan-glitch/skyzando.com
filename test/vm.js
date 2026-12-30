// contact sheet: each weapon as held in first person
const {open}=require('./h.js');const fs=require('fs');
(async()=>{const {b,p,errs}=await open(process.argv[2],{w:480,h:300,rafOff:true});
 await p.addStyleTag({content:'#hud,.overlay,#dmgNumbers{display:none!important}'});
 const shots=await p.evaluate(()=>{const t=__t,P=t.player;t.startMatch();const out=[];t.skipDrop();P.pitch=0.02;for(let i=0;i<200;i++)t.updateCamera(1/30,0);
  for(const k of [...Object.keys(t.WEAPONS),'bandage','medkit','miniShield','shieldPotion','elixir']){P.inventory[0]={kind:t.WEAPONS[k]?'weapon':'heal',count:2,key:k,ammo:5,rarity:'common'};t.switchSlot(0);for(let i=0;i<40;i++)t.updateCamera(1/60,i/60);t.renderer.render(t.scene,t.camera);out.push([k,document.getElementById('c').toDataURL('image/jpeg',.8)])}return out});
 const q=await b.newPage({viewport:{width:1250,height:1500*0.67|0}});await q.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat(5,1fr);align-content:start;gap:4px;font:14px sans-serif">'+shots.map(([k,u])=>`<div>${k}<img src="${u}" style="width:100%"></div>`).join(''));await q.screenshot({path:process.argv[3],fullPage:false,clip:{x:0,y:0,width:1250,height:760}});console.log(errs);await b.close()})();
