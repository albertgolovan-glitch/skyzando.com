const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{w:+process.argv[3],h:+process.argv[4]});
 await p.goto('http://host.test/lock');await p.waitForTimeout(800);const F=()=>p.frames().find(f=>f.url().startsWith('http://game.test'));await F().waitForFunction(()=>window.__t);
 await F().evaluate(()=>{window.ev=[];document.addEventListener('mousemove',e=>ev.push([e.movementX,e.movementY]))});
 if(process.argv[5]==='stub')await F().evaluate(()=>{__t.renderer.render=()=>{}});
 await F().click('#startBtn');await p.waitForTimeout(1200);
 const y=()=>F().evaluate(()=>[+__t.player.yaw.toFixed(3),__t.touchMode,!!document.pointerLockElement,JSON.stringify(ev),__t.player.air]);
 console.log(await y());await p.mouse.move(200,200);await p.waitForTimeout(150);console.log(await y());await p.mouse.move(300,220,{steps:5});await p.waitForTimeout(300);console.log(await y());console.log(errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
