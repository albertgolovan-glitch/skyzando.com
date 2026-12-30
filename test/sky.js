// what does the island look like from a plane? also: how high are the mountains, how heavy is the view
const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{w:1100,h:620,rafOff:true});
 await p.addStyleTag({content:'#hud,.overlay,#dmgNumbers{display:none!important}'});
 const r=await p.evaluate(()=>{const t=__t;t.startMatch();let mx=-1e9,mn=1e9,at=null;const ring={};for(let x=-300;x<=300;x+=6)for(let z=-300;z<=300;z+=6){const d=Math.hypot(x,z);const y=t.getGroundY(x,z);if(d<=290){if(y>mx){mx=y;at=[x,z]}mn=Math.min(mn,y)}const k=Math.floor(d/50)*50;ring[k]=Math.max(ring[k]??-99,Math.round(y))}
  const shots=[];t.updateMist(0,0);for(const [n,pos,look] of [['edge',[-300,150,40],[0,20,0]],['middle',[0,150,0],[60,0,-60]],['outside',[-420,130,0],[-100,40,0]],['down',[40,150,40],[40,0,39]]]){t.camera.position.set(...pos);t.camera.lookAt(...look);t.camera.updateMatrixWorld();t.renderer.render(t.scene,t.camera);shots.push([n,t.renderer.domElement.toDataURL('image/jpeg',.85),t.renderer.info.render.calls,t.renderer.info.render.triangles])}
  return {max:+mx.toFixed(1),at,min:+mn.toFixed(1),lake:+t.getGroundY(-130,-90).toFixed(1),maxByRing:ring,shots}});
 console.log(JSON.stringify({...r,shots:r.shots.map(s=>[s[0],s[2]+' calls',s[3]+' tris'])}));
 const q=await b.newPage({viewport:{width:1240,height:720}});await q.setContent('<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:4px;font:14px sans-serif">'+r.shots.map(s=>`<div>${s[0]}<img src="${s[1]}" style="width:100%"></div>`).join(''));await q.waitForTimeout(200);await q.screenshot({path:process.argv[3]});console.log(errs);await b.close()})().catch(e=>console.log('CRASH',e.message));
