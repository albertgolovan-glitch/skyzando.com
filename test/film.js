// plays the drop on a controlled clock (drawing only the frames we look at) and photographs it, HUD included
const {open}=require('./h.js');
(async()=>{const [,,file,out,w,h,ph]=process.argv;const phone=ph==='phone';
 const {b,p,errs}=await open(file,{w:+w,h:+h,phone,dpr:phone?1.5:1,rafOff:true,keepQuality:true});
 await p.evaluate(()=>{const t=__t;window.real=t.renderer.render.bind(t.renderer);t.renderer.render=()=>{};window.clock=t.lastTime;
  window.play=(sec,fn)=>{for(let i=0;i<Math.round(sec*60);i++){fn&&fn();clock+=1000/60;t.animate(clock)}};
  window.snap=()=>{real(t.scene,t.camera);const i=t.renderer.info.render;return i.calls+' calls '+Math.round(i.triangles/1000)+'k tris'};
  document.getElementById('overlay-start').style.display='none';t.startMatch()});
 const shots=[];const shot=async(name)=>{const info=await p.evaluate(()=>snap());await p.waitForTimeout(60);await p.screenshot({path:`${out}-${name}.png`});shots.push(name+': '+info)};
 const only=process.argv[7]?process.argv[7].split(','):null;const want=n=>!only||only.includes(n);
 const go=(sec)=>p.evaluate(s=>play(s),sec);
 await go(.9);if(want('1approach'))await shot('1approach');
 await go(4.2);if(want('2jumpers'))await shot('2jumpers');
 // look back and down at the others, then jump
 await p.evaluate(()=>{__t.player.pitch=.75});await go(.8);if(want('3lookdown'))await shot('3lookdown');
 await p.evaluate(()=>{__t.player.pitch=.3;__t.dropAction()});await go(.55);if(want('4exit'))await shot('4exit');
 await p.evaluate(()=>{__t.player.pitch=.45;__t.keys.KeyW=true});await go(1.8);if(want('5fall'))await shot('5fall');
 await p.evaluate(()=>{__t.dropAction()});await go(1.6);await p.evaluate(()=>{__t.player.pitch=.12});await go(.1);if(want('6chute'))await shot('6chute');
 await p.evaluate(()=>{__t.player.pitch=.7});await go(1.2);if(want('7chutedown'))await shot('7chutedown');
 await p.evaluate(()=>{__t.player.pitch=.2;let n=0;while(__t.player.air&&__t.player.position.y-__t.getGroundY(__t.player.position.x,__t.player.position.z)>7&&n++<4000)play(1/60)});if(want('8low'))await shot('8low');
 await p.evaluate(()=>{__t.keys.KeyW=false;let n=0;while(__t.player.air&&n++<4000)play(1/60);play(.12)});if(want('9touchdown'))await shot('9touchdown');
 await go(1.1);if(want('10onfoot'))await shot('10onfoot');
 console.log(shots.join('\n'));console.log('errors',errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
