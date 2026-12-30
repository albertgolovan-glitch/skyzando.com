const {open}=require('./h.js'); const fs=require('fs');
(async()=>{const {b,p,errs}=await open(process.argv[2],{rafOff:true});
 const d=await p.evaluate(()=>{const t=__t,c=document.createElement('canvas');c.width=c.height=1320;const x=c.getContext('2d'),k=2,at=v=>(v+330)*k;
  x.drawImage(t.ev('isle.canvas'),0,0,1320,1320);
  for(const h of t.houses){const {box}=h.plan,q=[[box.x0,box.z0],[box.x1,box.z0],[box.x1,box.z1],[box.x0,box.z1]].map(([a,b])=>t.ev('outOf')(h,a,b));x.beginPath();q.forEach((p,i)=>i?x.lineTo(at(p.x),at(p.z)):x.moveTo(at(p.x),at(p.z)));x.closePath();x.fillStyle='#fff';x.fill();x.strokeStyle='#000';x.stroke()}
  for(const o of t.obstacles){x.fillStyle=o.post?'#ff0':'rgba(0,60,0,.8)';x.beginPath();x.arc(at(o.x),at(o.z),Math.max(1.5,o.radius*k),0,7);x.fill()}
  x.fillStyle='#000';x.font='11px sans-serif';for(let i=-270;i<=270;i+=20)for(let j=-270;j<=270;j+=20)if(Math.hypot(i,j)<285)x.fillText(t.getGroundY(i,j).toFixed(0),at(i)-5,at(j)+4);
  x.fillStyle='#c00';for(let i=-300;i<=300;i+=50){x.fillText(i,at(i),12);x.fillText(i,2,at(i))}
  return c.toDataURL('image/jpeg',.85)});
 fs.writeFileSync(process.argv[3],Buffer.from(d.split(',')[1],'base64'));console.log(errs.slice(0,3));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
