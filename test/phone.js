// real multi-touch on an emulated phone; drawing is stubbed so the game runs at full speed
const {open}=require('./h.js');
(async()=>{const [,,file,w,h]=process.argv;const W=+w,H=+h;const {b,p,errs}=await open(file,{w:W,h:H,phone:true,dpr:2});
 const cdp=await p.context().newCDPSession(p);const pts={};
 const send=(type)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:Object.entries(pts).map(([id,q])=>({id:+id,x:q[0],y:q[1]}))});
 const down=async(id,x,y)=>{pts[id]=[x,y];await send('touchStart')};
 const move=async(id,x,y,n=6)=>{const [a,c]=pts[id];for(let i=1;i<=n;i++){pts[id]=[a+(x-a)*i/n,c+(y-c)*i/n];await send('touchMove')}};
 const up=async(id)=>{const q=pts[id];delete pts[id];await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{id,x:q[0],y:q[1]}]})};
 const wait=ms=>p.waitForTimeout(ms);const mid=async sel=>{const r=await p.locator(sel).boundingBox();return [r.x+r.width/2,r.y+r.height/2]};
 const out={},ok=(n,v,info)=>{out[n]=v?'ok':'FAIL '+JSON.stringify(info??null)};
 const st=()=>p.evaluate(()=>{const P=__t.player;return{x:P.position.x,y:P.position.y,z:P.position.z,yaw:P.yaw,pitch:P.pitch,slot:P.activeSlot,ammo:P.inventory.map(i=>i&&(i.ammo??i.count)),keys:P.inventory.map(i=>i&&i.key),sprint:P.sprinting,charging:P.charging,hp:P.hp,shield:P.shield,shot:P.lastShotAt,sp:Math.hypot(P.vel.x,P.vel.z),zoomed:__t.zoomed,grounded:P.grounded,t:__t.elapsed}});
 ok('touch screen detected',await p.evaluate(()=>__t.touchMode&&document.body.classList.contains('touch')));
 const sb=await mid('#startBtn');await p.touchscreen.tap(...sb);await wait(500);
 ok('match starts, start screen gone',await p.evaluate(()=>__t.matchStarted&&getComputedStyle(document.getElementById('overlay-start')).display==='none'&&getComputedStyle(document.getElementById('touch')).display==='block'));
 ok('sound running',await p.evaluate(()=>__t.actx.state==='running'));
 await p.evaluate(()=>{__t.renderer.render=()=>{};__t.skipDrop();const P=__t.player;P.hp=P.maxHp=1e6;
   // open flat ground, bots far away and harmless
   const g=__t.getGroundY;let best=null;for(let x=-150;x<150;x+=10)for(let z=-150;z<150;z+=10){if(Math.hypot(x+130,z+90)<95||!__t.clearOfHouses(x,z,22)||__t.obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<6)||(__t.ev('typeof vehicles')!=='undefined'&&__t.ev('vehicles').some(v=>Math.hypot(v.pos.x-x,v.pos.z-z)<30)))continue;let v=0;for(let a=0;a<6.3;a+=.8)for(const r of[8,16])v=Math.max(v,Math.abs(g(x+Math.cos(a)*r,z+Math.sin(a)*r)-g(x,z)));if(!best||v<best.v)best={x,z,v}}
   P.position.set(best.x,g(best.x,best.z),best.z);P.vel.x=P.vel.z=0;__t.bots.forEach(b=>{b.alive=false});P.yaw=0;P.pitch=0;for(const c of __t.chestObjs)if(Math.hypot(c.x-best.x,c.z-best.z)<25)c.opened=true});
 await wait(200);
 // stick: walk, sprint, stop
 const sx=W*.2,sy=H*.75;let a=await st();await down(1,sx,sy);await move(1,sx,sy-44);await wait(700);let c=await st();
 ok('stick up walks forward',a.z-c.z>2&&!c.sprint&&c.sp<8.6,{dz:a.z-c.z,sp:c.sp});
 await move(1,sx,sy-75);await wait(500);c=await st();ok('pushing further sprints',c.sprint&&c.sp>11,{sp:c.sp});
 // look with a second finger while running
 let y0=c.yaw;const lx=W*.62,ly=H*.38;await down(2,lx,ly);await move(2,lx+60,ly+20);await wait(100);c=await st();
 ok('second finger turns right and down while running',c.yaw<y0-.15&&c.pitch>.05&&c.sprint,{dyaw:c.yaw-y0,pitch:c.pitch});await up(2);
 // third action while running: slot tap, jump
 await wait(50);let q=await mid('.slot[data-slot="1"]');await down(3,...q);await wait(60);await up(3);await wait(80);c=await st();ok('tap on slot 2 while running',c.slot===1&&c.sprint&&await p.evaluate(()=>__t.touches.size===1),c);
 q=await mid('#tJump');const g0=(await st()).y;await down(3,...q);let top=0;for(let i=0;i<8;i++){await wait(40);const s=await st();top=Math.max(top,s.y-g0);if(!s.grounded)out._air=1}await up(3);ok('jump button',out._air===1,{top});delete out._air;
 await up(1);await wait(500);c=await st();ok('release stops',c.sp<.1&&await p.evaluate(()=>__t.stick.x===0&&!document.getElementById('stick').style.left),{sp:c.sp});
 // sword: hold to keep swinging
 q=await mid('#tFire');const shots=new Set();await down(4,...q);for(let i=0;i<16;i++){await wait(100);shots.add((await st()).shot)}await up(4);ok('hold FIRE repeats (sword)',shots.size>=3,{shots:shots.size});
 // bow: hold charges, drag aims, release shoots
 q=await mid('.slot[data-slot="0"]');await down(3,...q);await wait(50);await up(3);await wait(700);a=await st();
 q=await mid('#tFire');await down(4,...q);await wait(400);c=await st();const bar=await p.evaluate(()=>document.getElementById('chargeOuter').classList.contains('show'));await move(4,q[0]-40,q[1]);await wait(60);const d=await st();await up(4);await wait(150);c={...c,after:await st()};
 ok('bow: hold charges, drag aims, release shoots',c.charging&&bar&&d.yaw>a.yaw+.1&&c.after.ammo[0]===a.ammo[0]-1&&!c.after.charging,{charging:c.charging,bar,dyaw:d.yaw-a.yaw,ammo:[a.ammo[0],c.after.ammo[0]]});
 // pick up by tapping the label
 await p.evaluate(()=>{const P=__t.player;__t.spawnGroundItem(P.position.clone(),{kind:'weapon',key:'sniper',ammo:4,rarity:'legendary'})});await wait(150);
 const txt=await p.evaluate(()=>document.getElementById('interactPrompt').textContent);q=await mid('#interactPrompt');await down(3,...q);await wait(60);await up(3);await wait(100);c=await st();
 ok('label tap picks up, no "Press E"',c.keys[2]==='sniper'&&txt==='Pick up Legendary Sniper',{txt,keys:c.keys});
 // sniper zoom toggle; one shot per tap
 q=await mid('.slot[data-slot="2"]');await down(3,...q);await wait(50);await up(3);await wait(120);const vis=await p.isVisible('#tZoom');q=await mid('#tZoom');await down(3,...q);await wait(50);await up(3);await wait(100);const z1=(await st()).zoomed,vg=await p.evaluate(()=>document.getElementById('zoomVignette').classList.contains('show'));
 q=await mid('#tFire');a=await st();await down(4,...q);await wait(1900);await up(4);await wait(50);c=await st();
 ok('zoom button, sniper fires once per tap',vis&&z1&&vg&&a.ammo[2]-c.ammo[2]===1,{vis,z1,vg,used:a.ammo[2]-c.ammo[2]});
 // zoom drops when the sniper is no longer in hand
 await p.evaluate(()=>{__t.player.inventory[2]={kind:'weapon',key:'club',ammo:Infinity,rarity:'common'}});await wait(150);ok('zoom ends without a sniper',!(await st()).zoomed&&!(await p.isVisible('#tZoom')));
 // heal: icon, last one used -> back to a weapon, no accidental shot
 await p.evaluate(()=>{const P=__t.player;P.maxHp=100;P.hp=40;P.inventory[3]={kind:'heal',key:'medkit',count:1,rarity:'rare'}});q=await mid('.slot[data-slot="3"]');await down(3,...q);await wait(50);await up(3);await wait(120);
 const healCls=await p.evaluate(()=>document.getElementById('tFire').classList.contains('heal'));a=await st();q=await mid('#tFire');await down(4,...q);await wait(500);const during=await st();await up(4);await wait(150);c=await st();
 ok('heal button, then back to a weapon without firing',healCls&&c.hp===100&&c.keys[3]===null&&c.slot===0&&!during.charging&&c.ammo[0]===a.ammo[0],{healCls,hp:c.hp,slot:c.slot,ch:during.charging});
 // a call or an app switch in the middle of a move
 await down(1,sx,sy);await move(1,sx,sy-70);await wait(100);pts[1]&&delete pts[1];await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await wait(500);c=await st();ok('cancelled touch lets go of the stick',c.sp<.1,{sp:c.sp});
 // death: end screen without pointer lock support, buttons gone; play again
 await p.evaluate(()=>{__t.bots.forEach((b,i)=>{b.alive=i<2;b.hp=50});__t.eliminateFighter(__t.player,null)});await wait(400);
 ok('end screen shows, buttons hidden',await p.evaluate(()=>getComputedStyle(document.getElementById('overlay-end')).display==='flex'&&getComputedStyle(document.getElementById('touch')).display==='none'&&__t.gameOver));
 q=await mid('#restartBtn');await p.touchscreen.tap(...q);await wait(1500);await p.waitForFunction(()=>window.__t);
 ok('play again works',await p.evaluate(()=>!__t.matchStarted&&getComputedStyle(document.getElementById('overlay-start')).display!=='none'));
 console.log(W+'x'+H,JSON.stringify(out,null,1),'errors',errs);await b.close()})().catch(e=>{console.log('TEST CRASH',e.message);process.exit(1)});
