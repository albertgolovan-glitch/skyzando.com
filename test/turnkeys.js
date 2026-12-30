// the turn buttons with real taps, sliders and lists by finger in the turned picture, a phone that turns by itself, the choice kept
const {open}=require('./h.js');
(async()=>{const [,,file,out]=process.argv;const {b,p,errs}=await open(file,{w:390,h:664,phone:true,dpr:1});const wait=ms=>p.waitForTimeout(ms);
 const cdp=await p.context().newCDPSession(p);const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
 const swipe=async(x,y,dx,dy,n=10)=>{await T('touchStart',x,y);for(let i=1;i<=n;i++){await T('touchMove',x+dx*i/n,y+dy*i/n);await wait(16)}await T('touchEnd')};
 const part=process.argv[4]||'1';const R={},ok=(n,v,i)=>{R[n]=v?'ok':'FAIL '+JSON.stringify(i??null);console.log(R[n],n)};const still=on=>p.evaluate(on=>{const r=__t.renderer;r._r=r._r||r.render;r.render=on?()=>{}:r._r},on);const shot=async n=>{await still(false);await wait(900);await p.screenshot({path:out+'-'+n+'.png'});await still(true)};await still(true);const pic=()=>p.evaluate(()=>({...__t.ev('pic'),cw:__t.renderer.domElement.clientWidth,ch:__t.renderer.domElement.clientHeight,asp:__t.ev('camera.aspect')}));
 const mid=async(sel,n=0)=>{const r=await p.locator(sel).nth(n).boundingBox();return r&&[r.x+r.width/2,r.y+r.height/2,r]};const tap=async(sel,n)=>{const m=await mid(sel,n);if(!m)throw new Error('not there '+sel);await p.touchscreen.tap(m[0],m[1]);await wait(150)};
 let a=await pic();ok('starts upright',a.turn===0&&a.w===390,a);
 await tap('.lb-turn[data-turn="1"]');a=await pic();ok('forward is not the back swipe',a.turn===-1,a);await p.evaluate(()=>__t.ev('turnPicture(1)'));await wait(200);a=await pic();ok('button turns the picture',a.turn===1&&a.w===664&&a.h===390&&a.cw===664&&a.ch===390&&a.asp>1.6,a);
 const top=await mid('.lb-logo');ok('its top lies at the right edge',top[0]>340&&top[1]<120,top);
 if(part==='3'){ await tap('.lb-turn[data-turn="0"]');a=await pic();ok('Upright in the lobby bar',a.turn===0,a);await tap('[data-tab=locker]');await wait(300);const m=await mid('#lbItems canvas',3);await swipe(m[0],m[1],0,-150,14);await wait(500);ok('upright: locker scrolls from a picture',(await p.evaluate(()=>document.getElementById('lbItems').scrollTop))>40);await tap('[data-tab=controls]');await wait(200);const s=await mid('#lbSettings input');await swipe(s[2].x+s[2].width*.78,s[1],-s[2].width*.4,0);const v=await p.evaluate(()=>__t.ev('profile.sound'));ok('upright: slider follows',v<.55&&v>.2,v);}
 else if(part==='1'){
 // drag yourself around: along the picture = down the screen
 const l0=await p.evaluate(()=>__t.ev('lobby.turn'));await swipe(200,330,0,90);const l1=await p.evaluate(()=>__t.ev('lobby.turn'));ok('drag turns the figure',l1-l0>.5,[l0,l1]);
 await tap('[data-tab=controls]');await wait(200);
 // slider by finger: the thumb runs down the screen
 let s=await mid('#lbSettings input');const v0=await p.evaluate(()=>__t.ev('profile.sound'));await swipe(s[0],s[2].y+s[2].height*.78,0,-s[2].height*.4);const v1=await p.evaluate(()=>__t.ev('profile.sound'));ok('slider follows the finger',v0>.7&&v1<.55&&v1>.2,[v0,v1]);
 // scroll the panel: up in the picture = right on the screen
 const sc=()=>p.evaluate(()=>[...document.querySelectorAll('.lb-side:not([hidden]) .lb-scroll')].map(e=>e.scrollTop)[0]);const h=await mid('.lb-side:not([hidden]) h3');await swipe(60,500,150,0,14);await wait(500);const s1=await sc();ok('list scrolls by finger',s1>60,s1);
 await tap('[data-tab=locker]');await wait(300);await swipe(80,520,120,0,14);await wait(500);ok('locker scrolls by finger',(await p.evaluate(()=>document.getElementById('lbItems').scrollTop))>40,await p.evaluate(()=>{const e=document.getElementById('lbItems');return [e.scrollTop,e.scrollHeight,e.clientHeight,__t.ev('lobby.tab')]}));await shot(5);
 await tap('[data-tab=play]');await shot(1);
 }else{
 await tap('#startBtn');await wait(400);await p.evaluate(()=>__t.skipDrop());await wait(500);
 await tap('#tPause');await wait(200);await shot(2);
 await tap('#pauseSettings .lb-ghost');a=await pic();ok('flip',a.turn===-1,a);await shot(3);
 await tap('#pauseSettings [aria-label="How you hold the phone"] button',0);a=await pic();ok('upright from the pause menu',a.turn===0&&a.w===390,a);
 await tap('#pauseSettings [aria-label="How you hold the phone"] button',1);a=await pic();ok('and sideways again',a.turn!==0&&a.w===664,a);const turned=a.turn;
 await p.evaluate(()=>{__t.ev('fillWish=false');return document.fullscreenElement&&document.exitFullscreen()});await wait(300);await tap('#resumeBtn');ok('match goes on',await p.evaluate(()=>__t.ev('playing()')));
 // the phone does turn the page
 await p.setViewportSize({width:664,height:390});await wait(500);a=await pic();ok('a phone that turns itself: plain wide picture',a.turn===0&&a.w===664&&!(await p.evaluate(()=>document.body.classList.contains('turned'))),a);
 await tap('#tPause');ok('no turn buttons then',await p.evaluate(()=>!document.querySelector('#pauseSettings .lb-hold:has([aria-label="How you hold the phone"])')));await p.setViewportSize({width:390,height:664});await wait(500);
 a=await pic();ok('back: turned as chosen',a.turn===turned,a);ok('buttons are back',await p.evaluate(()=>!!document.querySelector('#pauseSettings .lb-hold:has([aria-label="How you hold the phone"])')));
 await p.reload();await p.waitForFunction(()=>window.__t,null,{timeout:60000});await still(true);await p.waitForFunction(()=>getComputedStyle(document.getElementById('loading')).display==='none',null,{timeout:30000});await wait(500);a=await pic();ok('kept for the next match',a.turn===turned,a);
 await tap('.lb-turn[data-turn="0"]');a=await pic();ok('Upright in the lobby bar',a.turn===0,a);
 }
 console.log('errors',JSON.stringify(errs));await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
