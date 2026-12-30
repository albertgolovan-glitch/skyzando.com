// pictures of the lobby and pause menu: turnlook.js file outprefix w h  (TURN for a turned picture)
const {open}=require('./h.js');
(async()=>{const [,,file,out,w,h]=process.argv;const {b,p,errs}=await open(file,{w:+w,h:+h,phone:true,dpr:1});const wait=ms=>p.waitForTimeout(ms);
 await wait(3500);await p.screenshot({path:out+'-lobby.png'});
 await p.locator('[data-tab=locker]').tap();await wait(2500);await p.screenshot({path:out+'-locker.png'});
 await p.locator('[data-tab=controls]').tap();await wait(900);await p.screenshot({path:out+'-controls.png'});
 await p.locator('[data-tab=play]').tap();await wait(300);
 await p.locator('#startBtn').tap();await wait(400);await p.evaluate(()=>__t.skipDrop());await wait(2500);await p.screenshot({path:out+'-match.png'});
 await p.locator('#tPause').tap();await wait(900);await p.screenshot({path:out+'-pause.png'});
 console.log(out,'errors',JSON.stringify(errs));await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
