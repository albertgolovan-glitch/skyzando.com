const {open}=require('./h.js');
(async()=>{const [,,file,w,h,out]=process.argv;const {b,p,errs}=await open(file,{w:+w,h:+h,phone:true,dpr:2,keepQuality:true});
 await p.waitForTimeout(600);await p.screenshot({path:out+'-start.png'});
 const r=await p.locator('#startBtn').boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await p.waitForTimeout(500);
 await p.evaluate(()=>{const t=__t,P=t.player,g=t.getGroundY;P.hp=72;P.maxHp=100;P.shield=50;
  // a spot with a chest close by and open ground ahead
  let best=null;for(const c of t.chestObjs)for(let a=0;a<6.28;a+=.4){const x=c.x+Math.cos(a)*3,z=c.z+Math.sin(a)*3;let v=0;for(let k=4;k<=20;k+=4)v+=Math.abs(g(x-Math.cos(a)*k,z-Math.sin(a)*k)-g(x,z));if(Math.hypot(x,z)<200&&(!best||v<best.v))best={x,z,a,v}}
  P.position.set(best.x,g(best.x,best.z),best.z);P.yaw=Math.atan2(Math.cos(best.a),Math.sin(best.a));P.pitch=.06;P.vel.x=P.vel.z=0;
  const f=t.aimDirOf(P);t.bots.forEach((b,i)=>{if(i<2){const d=13+i*7,s=i?-3:2.5;b.position.set(P.position.x+f.x*d-f.z*s,0,P.position.z+f.z*d+f.x*s)}});
  P.inventory[2]={kind:'weapon',key:'sniper',ammo:4,rarity:'legendary'};P.inventory[3]={kind:'heal',key:'shieldPotion',count:2,rarity:'rare'}});
 const cdp=await p.context().newCDPSession(p);const W=+w,H=+h;
 const q=[W*.17,H*.76];await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:q[0],y:q[1]}]});await p.waitForTimeout(500);await p.screenshot({path:out+'-play.png'});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{id:1,x:q[0],y:q[1]}]});
 const tap=async s=>{const r=await p.locator(s).boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)};
 await tap('.slot[data-slot="2"]');await p.waitForTimeout(500);await tap('#tZoom');await p.waitForTimeout(1500);await p.screenshot({path:out+'-zoom.png'});
 console.log(out.split('/').pop(),errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
