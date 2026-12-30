/* =======================================================================
   LOBBY: the market square of Marrowgate before the match. You stand in front, the others wait behind you.
   Also the search for a match, the pause and what is shown after a match.
======================================================================= */
const SEARCH_TIME = 3.6; // seconds from PLAY to the plane
const SQUARE = { x:83.5, z:29.5, yaw:2.45 }; // yaw: which way the camera looks
{ // turn the camera a little, so that no tree on the hills behind grows out of your head
  let best = -9; const trees = obstacles.filter(o=>o.height>2.2).map(o=>({ a:Math.atan2(-(o.x-SQUARE.x),-(o.z-SQUARE.z)), d:Math.hypot(o.x-SQUARE.x,o.z-SQUARE.z), h:o.height })).filter(t=>t.d>6 && t.d<230);
  for(let yaw=2.30;yaw<2.64;yaw+=0.01){ const free = trees.reduce((m,t)=>Math.min(m,Math.abs(Math.atan2(Math.sin(t.a-yaw),Math.cos(t.a-yaw)))-t.h*0.38/t.d),0.075)-Math.abs(yaw-2.45)*0.06; if(free>best){ best = free; SQUARE.yaw = yaw; } }
}
const lobby = { on:true, tab:'play', part:'outfit', search:null, turn:0, spin:0, drag:null, trial:null, worn:'', chute:null, view:null, area:null, crowd:8, nextFun:3, netIn:1.5 };
const $ = id=>document.getElementById(id), startEl = $('overlay-start'), endEl = $('overlay-end'), pauseEl = $('overlay-pause'), fadeEl = $('fade');
const calmMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function make(tag, props={}, ...inside){
  const e = document.createElement(tag);
  for(const k in props){ if(k==='class') e.className = props[k]; else if(k==='style') e.style.cssText = props[k]; else if(k.startsWith('on')) e.addEventListener(k.slice(2), props[k]); else if(k in e && k!=='list') e[k] = props[k]; else e.setAttribute(k, props[k]); }
  e.append(...inside.filter(c=>c!==null && c!==undefined)); return e;
}
function blip(from, to=from, long=0.07, vol=0.05){ // menu sounds
  if(!actx) return;
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(from,t); o.frequency.exponentialRampToValueAtTime(to,t+long);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+long+0.05); o.connect(g).connect(speakers()); o.start(t); o.stop(t+long+0.08);
}

/* ---- the people in the square ---- */
const aheadX = -Math.sin(SQUARE.yaw), aheadZ = -Math.cos(SQUARE.yaw);
function inSquare(side, depth){ return { x:SQUARE.x-aheadZ*side+aheadX*depth, z:SQUARE.z+aheadX*side+aheadZ*depth }; } // metres to the right of you and behind you, as the camera sees it
function openLobby(){
  renderer.toneMappingExposure = 1.04;
  const groups = [[-3.4,5.6,3],[3.9,7.2,3],[-7.8,10.5,2],[0.9,12.5,3],[9.0,11.5,2],[-3.2,17,3],[5.6,18.5,2],[-10.5,17.5,2],[-0.5,21.5,3],[-7.2,22,3],[9.6,16.6,3]]; let n = 0;
  for(const [side,depth,count] of groups) for(let i=0;i<count;i++){
    const f = bots[n++], a = i*Math.PI*2/count+side+0.6, r = count===2 ? 0.55 : 0.72, p = inSquare(side+Math.cos(a)*r, depth+Math.sin(a)*r), c = inSquare(side,depth);
    for(let k=0;k<24 && !roomToStand(p.x,p.z);k++){ p.x += Math.sin(k)*0.5; p.z += Math.cos(k)*0.5; }
    standAt(f, p.x, p.z, yawTowards(c.x-p.x, c.z-p.z)+rand(-0.35,0.35), n<=lobby.crowd);
  }
  standAt(player, SQUARE.x, SQUARE.z, SQUARE.yaw+Math.PI, true); player.stage.own = 0.55;
  wear();
}
function roomToStand(x, z){ return !houseAt(x,z) && !obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.radius+0.35); }
function standAt(f, x, z, yaw, here){
  f.position.set(x, floorBelow(x,z,getGroundY(x,z)+1.2), z); f.stage = { yaw, own:Math.random(), emote:null, since:0, pose:null, hang:false };
  worldGroup.add(f.rig, f.rig.userData.shadowBlob); armed(f.rig,false); f.rig.visible = f.rig.userData.shadowBlob.visible = here;
}
function closeLobby(){
  renderer.toneMappingExposure = 0.92;
  lobby.on = false; lobby.search = null;
  if(lobby.chute){ player.rig.remove(lobby.chute); disposeAll(lobby.chute); lobby.chute = null; }
  for(const f of allFighters()){ f.stage = null; f.rig.rotation.set(0,0,0); f.rig.userData.fresh = true; }
  camera.clearViewOffset(); camera.fov = viewFov; camera.updateProjectionMatrix();
}
function wear(){ // puts on what is chosen, or what is being tried
  const l = { ...profile.look }, t = lobby.trial; if(t) l[t.kind] = t.id;
  const worn = [l.outfit,l.body,l.skin,l.style,l.hair].join(); if(worn!==lobby.worn){ lobby.worn = worn; redress(player, lookOf(l)); }
  const hang = lobby.tab==='locker' && lobby.part==='chute'; player.stage.hang = hang;
  if(lobby.chute && (!hang || lobby.chute.userData.id!==l.chute)){ player.rig.remove(lobby.chute); disposeAll(lobby.chute); lobby.chute = null; }
  if(hang && !lobby.chute){ lobby.chute = makeParachute(0xffffff, itemOf('chute',l.chute)); lobby.chute.scale.setScalar(1); lobby.chute.userData.id = l.chute; player.rig.add(lobby.chute); }
  $('lbName').textContent = itemOf('outfit',l.outfit).name;
}

/* ---- the camera: fits you into the part of the picture that the menus leave free ---- */
function freeArea(){
  const { w, h } = pic, top = boxOf($('lbBar')).bottom, area = { x0:0, y0:top, x1:w, y1:h };
  const panel = startEl.querySelector('.lb-side:not([hidden])'), r = boxOf(panel || $('lbPlay'));
  if(h>w || panel){ if(h>w) area.y1 = r.top; else area.x1 = r.left; }
  if(!panel && w>=h) area.y1 = h-Math.min(74,h*0.14);
  return area;
}
function lobbyCamera(dt){ // a little from below: more sky, and you look taller
  const { w, h } = pic, a = lobby.area && lobby.area.w===w && lobby.area.h===h ? lobby.area : lobby.area = { w, h, ...freeArea() };
  const face = lobby.tab==='locker' && lobby.part==='body', hang = player.stage.hang, move = player.stage.emote ? player.stage.emote.id : '', high = move==='flip' ? 0.85 : move==='cheer' ? 0.35 : 0, tall = face ? 0.92 : hang ? 9.0 : 1.98+high, wide = face ? 0.9 : hang ? 7.2 : 1.35, middle = face ? 1.53 : hang ? 4.35 : 0.95+high/2;
  const fov = hang ? 62 : h>w ? 40 : 31, seen = Math.max(tall*h/Math.max(60,(a.y1-a.y0)*0.94), wide*h/Math.max(60,(a.x1-a.x0)*0.9)), far = seen/2/Math.tan((lobby.view ? lobby.view.fov : fov)*Math.PI/360);
  const want = { far, middle, fov, yaw:hang ? 1.75 : SQUARE.yaw, x:w/2-(a.x0+a.x1)/2, y:h/2-(a.y0+a.y1)/2 }, v = lobby.view || (lobby.view = { ...want }), k = calmMotion ? 1 : 1-Math.exp(-dt*7); for(const n in want) v[n] = lerp(v[n],want[n],k);
  const yaw = v.yaw+(calmMotion ? 0 : Math.sin(idleTime*0.17)*0.030), x = player.position.x+Math.sin(yaw)*v.far, z = player.position.z+Math.cos(yaw)*v.far, y = player.position.y+v.middle;
  camera.position.set(x, Math.max(getGroundY(x,z)+0.35, y+v.far*(face ? 0.02 : h>w ? 0.03 : -0.05)), z); camera.lookAt(player.position.x, y, player.position.z);
  camera.fov = v.fov; camera.setViewOffset(w, h, v.x, v.y, w, h); // also brings the projection up to date
  viewmodelGroup.visible = false; aimSun(player.position.x+aheadX*12, player.position.y, player.position.z+aheadZ*12);
}
function updateLobby(dt){
  const s = player.stage;
  if(!lobby.drag){ lobby.spin *= Math.exp(-dt*4); lobby.turn += lobby.spin*dt; }
  s.yaw = (lobby.view ? lobby.view.yaw : SQUARE.yaw)+Math.PI+lobby.turn;
  lobby.nextFun -= dt;
  if(lobby.nextFun<0){ lobby.nextFun = rand(1.6,4.5); const b = pick(bots.filter(b=>b.rig.visible)); if(b && !b.stage.emote) playEmote(b, pick(EMOTES.filter(e=>e.id!=='flip' || Math.random()<0.3))); }
  // the ways through the houses are worked out while one waits here, one kind of house at a time, not in the middle of a fight
  if(!lobby.drag && (lobby.netIn -= dt)<0){ lobby.netIn = lobby.search ? 0.12 : 0.5; const h = houses.find(h=>!h.plan.net); if(h) netOf(h); else lobby.netIn = 1e9; }
  if(lobby.search) updateSearch(dt);
}
// after a victory: the winner in front of the camera
function winnerCamera(dt){
  if(!player.stage){
    let best = null; for(let i=0;i<12;i++){ const a = player.yaw+i*Math.PI/6, x = player.position.x-Math.sin(a)*4.6, z = player.position.z-Math.cos(a)*4.6, y = player.position.y+1.3, free = Math.min(1,wallHit(player.position.x,y,player.position.z,x,Math.max(y,getGroundY(x,z)+0.6),z)); if(!best || free>best.free+0.02) best = { a, free }; }
    player.stage = { yaw:best.a, own:0.1, emote:null, since:0, pose:null, hang:false }; lobby.stand = best; setGhost(player.rig,false); armed(player.rig,false); player.rig.visible = true; viewmodelGroup.visible = false; playEmote(player, itemOf('emote','cheer')); lobby.encore = 3.4;
  }
  lobby.encore -= dt; if(lobby.encore<0){ lobby.encore = 9; playEmote(player, itemOf('emote',profile.look.emote)); }
  const b = lobby.stand, far = 4.6*Math.max(0.25,b.free-0.08), a = b.a+Math.sin(idleTime*0.3)*0.12, x = player.position.x-Math.sin(a)*far, z = player.position.z-Math.cos(a)*far;
  camera.position.set(x, Math.max(player.position.y+1.25,getGroundY(x,z)+0.5), z); camera.lookAt(player.position.x, player.position.y+1.0, player.position.z); aimSun(player.position.x,player.position.y,player.position.z);
  const { w, h } = pic; camera.fov = viewFov; camera.setViewOffset(w, h, h>w || h<=800 ? 0 : -w*0.17, h>w ? h*0.22 : 0, w, h); // beside the results
}

/* ---- PLAY ---- */
function askForMatch(e){
  if(e && e.detail>0) $('startBtn').blur(); // otherwise the space bar would press it again
  ensureAudio();
  if(lobby.search) return stopSearch();
  if(lobby.back) return backToMatch();
  lobby.trial = null; wear();
  if(SEARCH_TIME<=0) return beginMatch();
  lobby.search = { t:0, joined:1+lobby.crowd }; showTab('play'); startEl.classList.add('searching'); blip(420,640,0.12,0.07);
  $('startBtn').textContent = 'Cancel'; if(!touchMode) captureMouse(); else if(fillWish) fillScreen(true);
}
function stopSearch(){
  if(!lobby.search || lobby.search.leaving) return;
  lobby.search = null; startEl.classList.remove('searching'); $('startBtn').textContent = 'Play'; $('lbSearch').textContent = ''; blip(420,260,0.12,0.05);
  bots.forEach((b,i)=>{ b.rig.visible = b.rig.userData.shadowBlob.visible = i<lobby.crowd; });
  pointerLocked = false; if(document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
}
function updateSearch(dt){
  const s = lobby.search, all = 1+NUM_BOTS; s.t += dt;
  const due = Math.min(all, 1+lobby.crowd+Math.floor(Math.pow(clamp(s.t/(SEARCH_TIME-0.7),0,1),0.8)*(all-1-lobby.crowd)+0.001));
  while(s.joined<due){ const b = bots[s.joined-1]; b.rig.visible = b.rig.userData.shadowBlob.visible = true; spawnPuff(b.position.clone().setY(b.position.y+0.9), 0xfff3dc, 0.5, 1.8, 0.5, 0.7, 0.2, 0.3, 0.6); s.joined++; blip(500+s.joined*22,520+s.joined*24,0.03,0.022); }
  $('lbSearch').textContent = s.joined<all ? `Gathering fighters ${s.joined} of ${all}` : 'Everybody is here. To the plane!';
  if(s.t>=SEARCH_TIME && !s.leaving){ s.leaving = true; blip(520,1040,0.25,0.08); fade(true); setTimeout(()=>{ beginMatch(); fade(false); }, calmMotion ? 60 : 380); }
}
function fade(on){ fadeEl.classList.toggle('on', on); }
function beginMatch(){
  closeLobby(); startMatch(); startEl.style.display = 'none'; startEl.classList.remove('searching');
  if(!touchMode && document.pointerLockElement!==canvas) captureMouse();
}

/* ---- pause ---- */
let paused = false;
function pauseGame(){
  if(paused || !matchStarted || gameOver) return;
  showBigMap(false); paused = true; zoomed = false; for(const k in keys) keys[k] = false; releaseTouches(); setVolume(); $('leaveBtn').textContent = 'Leave match'; $('leaveBtn').dataset.sure = '';
  settingsInto($('pauseSettings')); $('pauseInfo').textContent = `${aliveCount} of ${1+NUM_BOTS} still in the match, ${run.counts.elim||0} eliminated by you`;
  pauseEl.style.display = 'flex'; $('resumeBtn').focus({ preventScroll:true });
}
function resumeGame(){ if(!paused) return; paused = false; pauseEl.style.display = 'none'; setVolume(); document.activeElement && document.activeElement.blur && document.activeElement.blur(); }
$('resumeBtn').addEventListener('click', ()=>{ if(touchMode || freeMouse) resumeGame(); else captureMouse(); });
$('leaveBtn').addEventListener('click', e=>{
  if(!e.target.dataset.sure){ e.target.dataset.sure = '1'; e.target.textContent = 'Really leave? Click again'; return; }
  finishRun(false, true); toLobby();
});
$('tPause').addEventListener('pointerdown', e=>{ e.stopPropagation(); });
$('tPause').addEventListener('click', pauseGame);
document.addEventListener('visibilitychange', ()=>{ if(document.hidden && (touchMode || freeMouse)) pauseGame(); });
async function toLobby(){ // everything is built anew for the next match
  $('restartBtn').disabled = $('leaveBtn').disabled = true; fade(true); keepHere();
  await Promise.race([keepThere(), new Promise(r=>setTimeout(r,2500))]); location.reload();
}
$('restartBtn').addEventListener('click', toLobby);

/* ---- sound and look speed ---- */
function setVolume(){ if(actx && actx.speakers) actx.speakers.gain.setTargetAtTime(paused ? 0 : profile.sound, actx.currentTime, 0.03); }
function settingsInto(box){
  const slider = (label,value,min,max,step,say,set)=>{ const out = make('output',{},say(value)), i = make('input',{ type:'range', min, max, step, value, oninput:()=>{ set(+i.value); out.textContent = say(+i.value); saveProfile(true); } });
    // in a picture turned by the game some browsers do not let a finger push a slider: then the place of the finger decides
    const push = e=>{ if(!pic.turn || e.pointerType==='mouse' || (e.type==='pointermove' && !e.pressure && !e.buttons)) return; const r = boxOf(i); i.value = min+clamp((atX(e)-r.left-9)/(r.right-r.left-18),0,1)*(max-min); i.dispatchEvent(new Event('input')); };
    i.addEventListener('pointerdown', push); i.addEventListener('pointermove', push); i.addEventListener('touchstart', e=>{ if(pic.turn) e.preventDefault(); }, { passive:false });
    return make('label',{ class:'lb-slider' }, make('span',{},label), i, out); };
  box.replaceChildren(
    slider('Sound', Math.round(profile.sound*100), 0, 100, 5, v=>v ? v+'%' : 'Off', v=>{ profile.sound = v/100; setVolume(); }),
    slider('Look speed', Math.round(profile.speed*100), 40, 220, 10, v=>v+'%', v=>{ profile.speed = v/100; }));
  if(touchMode && canFill){ const pick = (label,on)=>make('button',{ type:'button', 'aria-pressed':String(fillWish===on), onclick:()=>{ fillWish = on; try { localStorage.setItem(FILL_STORE, on ? '1' : '0'); } catch(err){} fillScreen(on); settingsInto(box); } }, label);
    box.append(make('div',{ class:'lb-hold' }, make('span',{},'Full screen'), make('div',{ class:'lb-seg', role:'group', 'aria-label':'Full screen in a match' }, pick('On',true), pick('Off',false)))); }
  else if(touchMode && window.top===window && !navigator.standalone && /iPhone|iPad|iPod/.test(navigator.userAgent)) box.append(make('div',{ class:'lb-hold' }, make('span',{},'Full screen'), make('small',{},'In Safari tap Share, then Add to Home Screen, and start the game from there. Your level starts again at 1 there.')));
  if(!document.body.matches('.touch.tall,.turned')) return; // only where the game has to turn the picture itself
  const side = pic.turn!==0, choice = (label,on,to)=>make('button',{ type:'button', 'aria-pressed':String(on), onclick:()=>turnPicture(to) }, label);
  box.append(make('div',{ class:'lb-hold' }, make('span',{},'Screen'), make('div',{ class:'lb-seg', role:'group', 'aria-label':'How you hold the phone' }, choice('Upright',!side,0), choice('Sideways',side,turnWish || -1)),
    side ? make('div',{ class:'lb-flip' }, make('small',{},pic.turn<0 ? 'The top of the phone goes on the right' : 'Pushing forward may close the game this way round'), make('button',{ type:'button', class:'lb-ghost', onclick:()=>turnPicture(-turnWish) }, 'Flip')) : make('small',{},'The wide picture, like a video. Works even when your phone is locked upright.')));
}

/* ---- a phone's browser hides its bars during a match, where it can and the player wants it ---- */
const FILL_STORE = 'bonebound-full', page = document.documentElement, canFill = !!(document.fullscreenEnabled && page.requestFullscreen);
let fillWish = true; try { fillWish = localStorage.getItem(FILL_STORE)!=='0'; } catch(err){}
function fillScreen(on){
  if(!canFill || on===!!document.fullscreenElement) return;
  try { const p = on ? page.requestFullscreen({ navigationUI:'hide' }) : document.exitFullscreen(); if(p && p.catch) p.catch(()=>{}); } catch(err){}
}

/* ---- upright or sideways: the player says how the phone is held ---- */
function showTurn(){
  if(paused) settingsInto($('pauseSettings')); if(lobby.on && lobby.tab==='controls') settingsInto($('lbSettings'));
}
function turnPicture(to){
  turnWish = to; try { localStorage.setItem(TURN_STORE, String(to)); localStorage.setItem(TURN_CHOSEN, '1'); } catch(err){}
  releaseTouches(); lobby.drag = null; fitView(); showTurn(); (startEl.querySelector('.lb-turn[data-turn="'+(pic.turn ? 0 : 1)+'"]')).focus({ preventScroll:true });
}
startEl.querySelectorAll('.lb-turn').forEach(b=>b.addEventListener('click', ()=>turnPicture(+b.dataset.turn && (turnWish || -1))));
window.addEventListener('resize', showTurn); // after fitView: a phone or window that turned the page itself

/* ---- little pictures: every item is photographed once, with you as the model ---- */
const studio = new THREE.Scene(), studioCamera = new THREE.PerspectiveCamera(26,0.84,0.1,40), shots = new Map(), shotQueue = [], backdrops = {};
studio.add(new THREE.HemisphereLight(0xdfeaff,0x8a7a62,2.1)); { const key = new THREE.DirectionalLight(0xfff0d8,2.9); key.position.set(-2,3,4); studio.add(key); const rim = new THREE.DirectionalLight(0xbfd8ff,1.6); rim.position.set(3,2,-4); studio.add(rim); }
function backdrop(rarity){
  if(backdrops[rarity]) return backdrops[rarity];
  const c = make('canvas',{ width:8, height:64 }), x = c.getContext('2d'), g = x.createLinearGradient(0,0,0,64), own = new THREE.Color(RARITIES[rarity].color), dark = own.clone().lerp(new THREE.Color(0x120c06),0.72);
  g.addColorStop(0,'#'+own.clone().lerp(new THREE.Color(0xffffff),0.12).getHexString()); g.addColorStop(1,'#'+dark.getHexString()); x.fillStyle = g; x.fillRect(0,0,8,64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return backdrops[rarity] = t;
}
const faceOf = l=>l.face===undefined ? FACE_FOR[l.skin] : l.face;
function picture(kind, id, rarity='common'){ // a canvas that fills in as soon as the photo is there
  const l = profile.look, who = [l.body,l.skin,l.hair,faceOf(l)], key = [kind,id,...(kind==='chute' ? [] : kind==='outfit' ? [...who,l.style] : kind==='emote' ? [...who,l.style,l.outfit] : [...who,l.outfit])].join(), c = make('canvas',{ width:184, height:220 });
  c.setAttribute('aria-hidden','true'); const shot = shots.get(key);
  if(shot && shot.done) c.getContext('2d').drawImage(shot.canvas,0,0); else if(shot) shot.wait.push(c); else { const s = { kind, id, rarity, look:{ ...l }, wait:[c], done:false }; shots.set(key,s); shotQueue.push(s); }
  return c;
}
function takePictures(){ // drawn into a corner of the picture, just before the real picture covers it
  const s = shotQueue.shift(); if(!s) return;
  const wide = Math.min(184/pixelRatio, pic.w), high = Math.min(220/pixelRatio, pic.h), look = { ...s.look }; if(s.kind==='outfit') look.outfit = s.id; if(s.kind==='style') look.style = s.id; if(s.kind==='face'){ look.face = s.id; if(HATS.has(look.style)) look.style = look.body ? 'tail' : 'short'; }
  let thing;
  if(s.kind==='chute'){ thing = makeParachute(0xffffff, itemOf('chute',s.id)); thing.scale.setScalar(1); thing.rotation.set(0.10,0.35,0); studioCamera.position.set(0,2.6,17.5); studioCamera.lookAt(0,4.5,0); }
  else {
    const p = makePerson(0xffffff, lookOf(look)), e = s.kind==='emote' ? itemOf('emote',s.id) : null, base = standing(0,0.55); thing = p.g; if(p.body[1]) p.body[1].visible = false; liveFace({ bones:p.bones, body:p.body, face:{ next:9, t:9, look:9, x:0.1, y:0, tx:0.1, ty:0, mood:0.5 } }, 0.001, 0.5);
    const pose = posed(e ? e.move(e.peak) : { neck:[0.02,-0.10,0], head:[0,-0.12,0] }, base); putPose(p.bones, pose); thing.rotation.set(pose[AT.body+1],0.32,0); if(pose[AT.body+1]) thing.position.set(0,1-Math.cos(pose[AT.body+1]),-Math.sin(pose[AT.body+1]));
    if(s.kind==='style' || s.kind==='face'){ thing.updateMatrixWorld(true); const eyes = folk ? thing.worldToLocal(p.bones.head.getWorldPosition(new THREE.Vector3())).y+0.075 : 1.625, near = !folk ? 1.75 : s.kind==='face' ? 0.86 : 1.02; studioCamera.position.set(0,eyes+0.03,near); studioCamera.lookAt(0,eyes+(s.kind==='face' ? -0.015 : 0),0); } else if(e){ studioCamera.position.set(0,1.35,5.1); studioCamera.lookAt(0,1.10+pose[AT.body]*0.8,0); } else { studioCamera.position.set(0,1.42,3.25); studioCamera.lookAt(0,1.16,0); }
  }
  studio.background = backdrop(s.rarity); studio.add(thing); studioCamera.aspect = wide/high; studioCamera.updateProjectionMatrix();
  renderer.setViewport(0,0,wide,high); renderer.setScissor(0,0,wide,high); renderer.setScissorTest(true); renderer.render(studio, studioCamera);
  const c = make('canvas',{ width:184, height:220 }), px = Math.floor(wide*pixelRatio), py = Math.floor(high*pixelRatio); c.getContext('2d').drawImage(canvas, 0, canvas.height-py, px, py, 0, 0, 184, 220);
  renderer.setScissorTest(false); renderer.setViewport(0,0,pic.w,pic.h); renderer.setScissor(0,0,pic.w,pic.h);
  studio.remove(thing); thing.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.isMesh && s.kind==='chute') o.material.dispose(); });
  s.canvas = c; s.done = true; for(const w of s.wait) w.getContext('2d').drawImage(c,0,0); s.wait = [];
}

/* ---- menus ---- */
const minutes = s=>s>=3600 ? `${Math.floor(s/3600)} h ${Math.floor(s%3600/60)} min` : `${Math.floor(s/60)} min`;
function showTab(tab){
  if(lobby.search && tab!=='play') return;
  lobby.tab = tab; lobby.trial = null; lobby.turn = 0; lobby.spin = 0;
  startEl.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute('aria-selected', b.dataset.tab===tab));
  startEl.querySelectorAll('[data-for]').forEach(e=>{ e.hidden = e.dataset.for!==tab; });
  if(tab==='locker') showLocker(); if(tab==='career') showCareer(); if(tab==='controls') settingsInto($('lbSettings'));
  if(player.stage) wear(); lobby.area = null;
}
function showRank(){
  const l = levelOf(profile.xp); $('lbLevel').textContent = l.level; $('lbXp').textContent = `${l.into} / ${l.need} XP`; $('lbFill').style.width = (l.into/l.need*100)+'%';
  $('lbNew').hidden = !ALL_ITEMS.some(o=>o.level>1 && unlocked(o) && !profile.seen.includes(o.id));
}
function showPlay(){
  $('lbQuests').replaceChildren(...startDay().map(q=>{ const n = Math.min(q.goal, Math.floor(profile.quests[q.id]||0)), done = n>=q.goal; return make('li',{ class:done ? 'done' : '' }, make('span',{},q.label), make('b',{},done ? 'Done' : `+${q.xp} XP`), make('i',{ class:'lb-xp' }, make('i',{ style:`width:${n/q.goal*100}%` })), make('small',{},`${n} / ${q.goal}`)); }));
  const level = levelOf(profile.xp).level, next = ALL_ITEMS.find(o=>o.level>level), box = $('lbNext'); box.hidden = !next;
  if(next) box.replaceChildren(picture(next.kind,next.id,next.rarity), make('span',{}, make('small',{},`Reward at level ${next.level}`), make('b',{},next.name), make('small',{},KIND_NAMES[next.kind])));
  $('lbModes').replaceChildren(...Object.keys(MODES).map(m=>make('button',{ type:'button', 'aria-pressed':String(profile.mode===m), onclick:()=>{ profile.mode = m; saveProfile(true); showPlay(); blip(600); } }, MODES[m].name)));
  const m = MODES[profile.mode]; $('lbNote').textContent = m.note+(m.xp===1 ? '' : `, ${m.xp>1 ? '+' : '−'}${Math.round(Math.abs(m.xp-1)*100)}% XP`);
  offerBack();
}
const KIND_NAMES = { outfit:'Outfit', chute:'Parachute', emote:'Emote' }, hexOf = n=>'#'+n.toString(16).padStart(6,'0');
function tile(item, chosen, act, extra){ return make('button',{ type:'button', class:'lb-tile '+(item.rarity||'common')+(extra||''), 'aria-pressed':String(chosen), onclick:act }, picture(item.kind,item.id,item.rarity), make('span',{},item.name)); }
function showLocker(){
  const part = lobby.part, box = $('lbItems'), say = $('lbSay'), l = profile.look; let list = [];
  $('lbParts').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.part===part)));
  const keep = box.scrollTop, choose = change=>{ Object.assign(profile.look, change); saveProfile(true); wear(); showLocker(); blip(560,700); };
  if(part==='body'){
    const swatches = (name,colours,now,set)=>make('div',{ class:'lb-swatches', role:'group', 'aria-label':name }, make('h4',{},name), ...colours.map((c,i)=>make('button',{ type:'button', 'aria-label':`${name} ${i+1}`, 'aria-pressed':String(i===now), style:`--c:${hexOf(c)}`, onclick:()=>set(i) })));
    list = [make('div',{ class:'lb-seg', role:'group', 'aria-label':'Body' }, ...[0,1].map(b=>make('button',{ type:'button', 'aria-pressed':String(l.body===b), onclick:()=>choose({ body:b, style:STYLES_FOR[b].includes(l.style) ? l.style : STYLES_FOR[b][0] }) }, 'Body '+(b+1)))),
      swatches('Skin', SKINS, l.skin, i=>choose({ skin:i })), swatches('Hair', HAIRS, l.hair, i=>choose({ hair:i })),
      ...(folk ? [make('h4',{ class:'lb-sub' },'Face'), make('div',{ class:'lb-grid' }, ...FACE_FOR.map((_,i)=>tile({ kind:'face', id:i, name:'Face '+(i+1) }, faceOf(l)===i, ()=>choose({ face:i }))))] : []),
      make('h4',{ class:'lb-sub' },'Hair and hats'), make('div',{ class:'lb-grid' }, ...STYLES_FOR[l.body].map(id=>tile({ kind:'style', id, name:STYLE_NAMES[id] }, l.style===id, ()=>choose({ style:id }))))];
    say.textContent = 'All of this is free to change at any time.';
  } else {
    const items = part==='outfit' ? OUTFITS : part==='chute' ? CHUTES : EMOTES, shown = lobby.trial && lobby.trial.kind===part ? itemOf(part,lobby.trial.id) : itemOf(part,l[part]);
    list = [make('div',{ class:'lb-grid' }, ...items.map(o=>{ const open = unlocked(o), t = tile(o, o===shown, ()=>{
      if(open){ lobby.trial = null; choose({ [part]:o.id }); } else { lobby.trial = { kind:part, id:o.id }; wear(); showLocker(); blip(300,260); }
      if(part==='emote') playEmote(player,o);
    }, open ? '' : ' locked'); if(!open) t.append(make('em',{},'Level '+o.level)); else if(o.level>1 && !profile.seen.includes(o.id)) t.append(make('em',{ class:'new' },'New')); return t; }))];
    say.replaceChildren(make('b',{},shown.name), ` ${RARITIES[shown.rarity].label.toLowerCase()} ${KIND_NAMES[part].toLowerCase()}. `+(unlocked(shown) ? 'Selected.' : `Yours at level ${shown.level}.`));
    const news = items.filter(o=>o.level>1 && unlocked(o) && !profile.seen.includes(o.id)); if(news.length){ profile.seen.push(...news.map(o=>o.id)); saveProfile(); showRank(); }
  }
  box.replaceChildren(...list); box.scrollTop = keep;
}
function showCareer(){
  const s = profile.stats, cell = (v,label)=>make('div',{}, make('b',{},String(v)), make('span',{},label)), level = levelOf(profile.xp).level;
  $('lbStats').replaceChildren(cell(s.matches,'Matches'), cell(s.wins,'Victories'), cell(s.top10,'Top 10'), cell(s.elims,'Eliminations'), cell(s.best ? '#'+s.best : '–','Best place'), cell(s.most,'Most in a match'), cell(s.damage,'Damage'), cell(minutes(s.seconds),'Survived'));
  $('lbTrack').replaceChildren(...ALL_ITEMS.filter(o=>o.level>1).map(o=>make('li',{ class:o.rarity+(o.level<=level ? ' got' : '') }, picture(o.kind,o.id,o.rarity), make('b',{},o.level<=level ? '✓ '+o.level : String(o.level)), make('span',{},o.name))));
  $('lbLast').replaceChildren(...(profile.last.length ? profile.last.map(m=>make('li',{ class:m.place===1 ? 'won' : '' }, make('b',{},m.place===1 ? 'Victory' : '#'+m.place), make('span',{},m.elims===1 ? '1 elimination' : m.elims+' eliminations'), make('span',{},MODES[m.mode].name), make('i',{},`+${m.xp} XP`))) : [make('li',{ class:'none' },'Your matches will be listed here.')]));
  $('lbSaved').textContent = cloud.ready && !cloud.failed ? 'Your progress is saved with your Claude account.' : 'Your progress is saved in this browser.';
  const next = $('lbTrack').querySelector('li:not(.got)'); if(next) $('lbTrack').scrollLeft = next.offsetLeft-90;
}
profileWatchers.push(()=>{ if(!lobby.on) return; showRank(); wear(); setVolume(); if(!lobby.search){ if(lobby.tab==='play') showPlay(); else if(lobby.tab==='career') showCareer(); } });
startEl.querySelectorAll('[role=tab]').forEach(b=>b.addEventListener('click', ()=>{ ensureAudio(); blip(480,560); showTab(b.dataset.tab); }));
$('lbTabs').addEventListener('keydown', e=>{ const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0; if(!d) return; const all = [...startEl.querySelectorAll('[role=tab]')], b = all[(all.indexOf(document.activeElement)+d+all.length)%all.length]; b.focus(); b.click(); });
$('lbParts').querySelectorAll('button').forEach(b=>b.addEventListener('click', ()=>{ lobby.part = b.dataset.part; lobby.trial = null; lobby.turn = 0; $('lbItems').scrollTop = 0; wear(); showLocker(); blip(480,560); if(lobby.part==='emote') playEmote(player, itemOf('emote',profile.look.emote)); }));
$('lbEmote').addEventListener('click', ()=>{ ensureAudio(); playEmote(player, itemOf('emote',profile.look.emote)); });
$('startBtn').addEventListener('click', askForMatch);
// turn yourself around by dragging; a tap plays your emote
canvas.addEventListener('pointerdown', e=>{ if(lobby.on && !lobby.search) lobby.drag = { id:e.pointerId, x:atX(e), y:atY(e), far:0, at:performance.now() }; });
window.addEventListener('pointermove', e=>{ const d = lobby.drag; if(!d || d.id!==e.pointerId || !lobby.on) return; const x = atX(e), y = atY(e), dx = x-d.x, now = performance.now(); d.far += Math.abs(dx)+Math.abs(y-d.y); d.x = x; d.y = y; lobby.turn += dx*0.011; lobby.spin = clamp(dx*0.011/Math.max(0.008,(now-d.at)/1000),-9,9); d.at = now; });
for(const type of ['pointerup','pointercancel']) window.addEventListener(type, e=>{ const d = lobby.drag; if(!d || d.id!==e.pointerId) return; lobby.drag = null; if(performance.now()-d.at>90) lobby.spin = 0; if(lobby.on && type==='pointerup' && d.far<7){ ensureAudio(); playEmote(player, itemOf('emote',(lobby.trial && lobby.trial.kind==='emote' ? lobby.trial : { id:profile.look.emote }).id)); } });

/* ---- after the match ---- */
function showResult(r, killerName){
  endEl.className = 'overlay '+(r.won ? 'win' : 'lose');
  $('endTitle').textContent = r.won ? 'VICTORY' : 'ELIMINATED'; $('endPlace').textContent = '#'+r.place;
  $('endSubtitle').textContent = r.won ? 'Every other fighter has fallen. The isle is yours.' : `${killerName || 'The storm'} got you. You finished #${r.place} of ${1+NUM_BOTS}.`;
  $('endRows').replaceChildren(...r.rows.map((x,i)=>make('li',{ style:`animation-delay:${0.25+i*0.13}s` }, make('span',{},x.label), make('b',{},(x.xp<0 ? '−' : '+')+Math.abs(x.xp)))), make('li',{ class:'sum', style:`animation-delay:${0.35+r.rows.length*0.13}s` }, make('span',{},'Earned'), make('b',{},r.gained+' XP')));
  const up = r.after.level>r.before.level, fill = $('endFill'); $('endLevel').textContent = r.before.level; $('endUp').hidden = true; fill.style.transition = 'none'; fill.style.width = (r.before.into/r.before.need*100)+'%';
  setTimeout(()=>{ fill.style.transition = ''; fill.style.width = up ? '100%' : (r.after.into/r.after.need*100)+'%'; }, 700);
  setTimeout(()=>{ if(!up) return; $('endLevel').textContent = r.after.level; $('endUp').hidden = false; $('endUp').textContent = `Level ${r.after.level}`; fill.style.transition = 'none'; fill.style.width = '0%'; playChime(); setTimeout(()=>{ fill.style.transition = ''; fill.style.width = (r.after.into/r.after.need*100)+'%'; }, 60); }, 1900);
  $('endGifts').replaceChildren(...r.gifts.slice(0,4).map(o=>make('li',{ class:o.rarity }, picture(o.kind,o.id,o.rarity), make('span',{},o.name)))); $('endGifts').hidden = !r.gifts.length;
  endEl.style.display = 'flex'; startEl.style.display = pauseEl.style.display = 'none';
}
