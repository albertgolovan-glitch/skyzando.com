// the drop with real fingers: jump button, label, stick + look at the same time, parachute, landing, then normal play
const {open}=require('./h.js');
(async()=>{const [,,file,w,h]=process.argv;const W=+w,H=+h;const {b,p,errs}=await open(file,{w:W,h:H,phone:true,dpr:1});
 const cdp=await p.context().newCDPSession(p);const pts={};
 const send=(type)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:Object.entries(pts).map(([id,q])=>({id:+id,x:q[0],y:q[1]}))});
 const down=async(id,x,y)=>{pts[id]=[x,y];await send('touchStart')};const move=async(id,x,y,n=6)=>{const [a,c]=pts[id];for(let i=1;i<=n;i++){pts[id]=[a+(x-a)*i/n,c+(y-c)*i/n];await send('touchMove')}};
 const up=async(id)=>{const q=pts[id];delete pts[id];await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{id,x:q[0],y:q[1]}]})};
 const wait=ms=>p.waitForTimeout(ms);const mid=async sel=>{const r=await p.locator(sel).boundingBox();return r&&[r.x+r.width/2,r.y+r.height/2]};
 const out={},ok=(n,v,info)=>{out[n]=v?'ok':'FAIL '+JSON.stringify(info??null)};
 const st=()=>p.evaluate(()=>{const P=__t.player;return{air:P.air,x:P.position.x,y:P.position.y,z:P.position.z,up:P.position.y-Math.max(__t.footY(P.position.x,P.position.z),__t.floorBelow(P.position.x,P.position.z,P.position.y+.3)),yaw:P.yaw,pitch:P.pitch,vx:P.vel.x,vz:P.vel.z,vy:P.vy,hp:P.hp,ammo:P.inventory[0].ammo,charging:P.charging,s:__t.flight.s,prompt:document.getElementById('interactPrompt').textContent,pshow:document.getElementById('interactPrompt').classList.contains('show')}});
 const vis=ids=>p.evaluate(ids=>ids.map(i=>{const e=document.querySelector(i);return e.getClientRects().length>0}),ids);
 await p.evaluate(()=>{__t.renderer.render=()=>{}});
 await p.touchscreen.tap(...await mid('#startBtn'));await wait(350);let a=await st();
 ok('starts aboard, sound on',a.air==='plane'&&await p.evaluate(()=>__t.actx.state==='running'),a);
 // too early: before the doors open nothing happens
 let q=await mid('#tJump');await down(1,...q);await wait(40);await up(1);a=await st();ok('button does nothing before the doors open',a.air==='plane'||a.s>=-250,a);
 ok('only the useful buttons',JSON.stringify(await vis(['#tJump','#tFire','#tZoom','#weaponWrap','#crosshair','#stick']))==='[true,false,false,false,false,true]',await vis(['#tJump','#tFire','#tZoom','#weaponWrap','#crosshair','#stick']));
 // look around from the plane
 const y0=a.yaw;await down(2,W*.6,H*.4);await move(2,W*.6+70,H*.4+10);await up(2);a=await st();ok('look around from the plane',Math.abs(a.yaw-y0)>.15&&a.air==='plane',a);
 await p.waitForFunction(()=>__t.flight.s>-240);await wait(60);a=await st();ok('label says Jump out',a.pshow&&a.prompt==='Jump out',a);
 q=await mid('#tJump');await down(1,...q);await wait(120);a=await st();ok('jump button leaves the plane',a.air==='fall',a);await wait(150);a=await st();ok('holding the button does not open the parachute',a.air==='fall',a);await up(1);
 // steer with the left thumb while the right thumb looks
 await p.evaluate(()=>{__t.player.yaw=0;__t.player.pitch=.2});const v0=await st();await down(1,W*.2,H*.75);await move(1,W*.2,H*.75-44);await wait(900);a=await st();ok('stick steers (forward = -z)',a.vz-v0.vz<-8||a.vz<-17,{before:v0.vz,after:a.vz});out._dv=[+v0.vz.toFixed(1),+a.vz.toFixed(1)];
 await down(2,W*.62,H*.4);await move(2,W*.62+50,H*.4+30);const c=await st();ok('second thumb looks at the same time',c.yaw<a.yaw-.1&&c.pitch>a.pitch+.05,{a:a.yaw,c:c.yaw});await up(2);
 // label tap opens the parachute
 a=await st();q=await mid('#interactPrompt');const lab=a.prompt;await down(3,...q);await wait(50);await up(3);await wait(900);a=await st();ok('label tap opens the parachute',lab==='Open parachute'&&a.air==='chute'&&a.vy>-10,{lab,...a});
 ok('nothing left to press under the canopy',JSON.stringify(await vis(['#tJump','#tFire']))==='[false,false]'&&!(await st()).pshow);
 ok('stick still held after the button went away',await p.evaluate(()=>__t.touches.size===1&&Math.abs(__t.stick.y)>.5));
 await p.evaluate(()=>{const P=__t.player,s=__t.bots[0].spot;P.position.set(s.x+20,__t.footY(s.x+20,s.z)+14,s.z)});
 await p.waitForFunction(()=>!__t.player.air,{timeout:15000});a=await st();ok('lands unhurt',a.hp===100&&Math.abs(a.up)<.01,a);await wait(150);
 c.v=await st();ok('running on with the same thumb',Math.hypot(c.v.vx,c.v.vz)>5,c.v);await up(1);await wait(900);
 ok('normal buttons are back',JSON.stringify(await vis(['#tJump','#tFire','#weaponWrap','#crosshair']))==='[true,true,true,true]');
 ok('first person, weapon in hand',await p.evaluate(()=>__t.chase.dist===0&&__t.player.rig.userData.ghost&&__t.player.rig.userData.weaponAnchor.visible&&__t.camera.position.distanceTo(__t.player.position)<2));
 a=await st();q=await mid('#tFire');await down(4,...q);await wait(400);await up(4);await wait(100);c.v=await st();ok('bow shoots after landing',c.v.ammo===a.ammo-1,[a.ammo,c.v.ammo]);
 q=await mid('#tJump');await down(3,...q);let air=0;for(let i=0;i<8;i++){await wait(40);air=Math.max(air,(await st()).up)}await up(3);ok('jump button jumps again',air>.3,{air});
 const dv=out._dv;delete out._dv;console.log('forward speed before/after stick',dv);console.log(W+'x'+H,JSON.stringify(out,null,1),'errors',errs);await b.close()})().catch(e=>{console.log('TEST CRASH',e.message);process.exit(1)});
