/* =======================================================================
   STAYING IN THE MATCH
   A phone has swipes of its own: back, home, notifications, pinching. A page can stop only some of them. What it can stop
   is stopped here, and for the rest a running match is written down every few seconds, so that it can go on afterwards.
======================================================================= */
/* ---- a finger never pulls or pinches the page itself ---- */
for(const type of ['gesturestart','gesturechange']) document.addEventListener(type, e=>e.preventDefault(), { passive:false });
document.addEventListener('touchmove', e=>{ if(e.cancelable && (e.touches.length>1 || (playing() && !e.target.closest('.overlay')))) e.preventDefault(); }, { passive:false });

/* ---- the browser's back swipe: the first one during a match does nothing, a second one right after it pauses ---- */
let guarded = !!(history.state && history.state.inside), backAt = -9e9;
function guardBack(){
  if(guarded || !playing()) return;
  guarded = true; try { history.pushState({ inside:1 }, ''); } catch(err){}
}
for(const type of ['pointerup','touchend','keyup']) window.addEventListener(type, guardBack, true); // browsers want a touch first
window.addEventListener('popstate', e=>{
  guarded = !!(e.state && e.state.inside); if(guarded) return;
  if(!playing()){ history.back(); return; } // nothing to lose: really go back
  const now = performance.now(); releaseTouches();
  if(now-backAt<2500) pauseGame(); else pushKillfeed('Still in the match. Swipe back again to pause', 'quest');
  backAt = now;
});

/* ---- writing the match down ---- */
const MATCH_STORE = 'skyzando-match', MATCH_KIND = [1,NUM_CHESTS,NUM_BOTS,vehicles.length].join(), MATCH_KEEPS = 6*3600e3, TRAITS = ['style','reach','skill','nerve','hops','early','usesPads','drives','flies'];
const r2 = n=>Math.round(n*100)/100, spotOf = p=>[r2(p.x),r2(p.y),r2(p.z)];
const packItem = i=>i && { ...i, ammo:i.ammo===Infinity ? -1 : i.ammo }, openItem = i=>i && (i.ammo===-1 ? { ...i, ammo:Infinity } : i);
const packFighter = f=>({ p:spotOf(f.position), yaw:r2(f.yaw), hp:r2(f.hp), shield:r2(f.shield), slot:f.activeSlot, inv:f.inventory.map(packItem), landed:r2(f.landedAt) });
function packMatch(){
  const flying = player.ride && !player.ride.onGround && player.ride.high>9;
  return { kind:MATCH_KIND, at:Date.now(), t:r2(matchElapsed), crate:nextSupplyDropAt, end:mist.endCenter, mode:profile.mode, alive:aliveCount,
    run:{ counts:run.counts, places:[...run.places], told:[...run.told] },
    you:{ ...packFighter(player), pitch:r2(player.pitch), air:flying ? 'fall' : player.air, again:flying || player.again },
    bots:bots.map(b=>b.alive ? { ...packFighter(b), ...(b.air ? { p:[b.spot.x,getGroundY(b.spot.x,b.spot.z),b.spot.z] } : {}), mind:TRAITS.map(k=>b.mind[k]) } : 0), names:bots.map(b=>b.name),
    chests:chestObjs.map(c=>[...spotOf(c),r2(c.turn),RARITY_ORDER.indexOf(c.rarity),+c.opened]),
    things:groundItems.map(g=>[...spotOf(g.mesh.position),packItem(g.item),g.leftBy||0]),
    crates:supplyDrops.filter(d=>!d.opened).map(d=>[r2(d.x),r2(d.y),r2(d.z),d.rarity,+d.landed]),
    rides:vehicles.map(v=>v.gone || v.wreck ? 0 : v.kind==='plane' && !v.onGround ? 1 : [...spotOf(v.pos),r2(v.yaw),r2(v.hp)]) };
}
let keepIn = 3;
function keepMatch(){ // nothing is lost yet while everybody sits in the cargo plane, and nothing is left to lose after the end
  if(!matchStarted || gameOver || run.result || !player.alive || player.air==='plane') return;
  keepIn = 3; try { localStorage.setItem(MATCH_STORE, JSON.stringify(packMatch())); } catch(err){}
}
function forgetMatch(){ try { localStorage.removeItem(MATCH_STORE); } catch(err){} }
function keptMatch(){
  try { const s = JSON.parse(localStorage.getItem(MATCH_STORE)); if(s && s.kind===MATCH_KIND && Date.now()-s.at<MATCH_KEEPS && s.bots.some(b=>b)) return s; } catch(err){}
  return null;
}
function keepMatchSoon(dt){ if((keepIn -= dt)<0) keepMatch(); }
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) keepMatch(); });
window.addEventListener('pagehide', keepMatch);
// a phone that runs short of memory takes the picture away: start the page again, the match is kept
canvas.addEventListener('webglcontextlost', ()=>{ keepMatch(); setTimeout(function look(){
  if(!renderer.getContext().isContextLost()) return; if(document.hidden) return setTimeout(look, 1000);
  try { if(Date.now()-(+sessionStorage.getItem('skyzando-again')||0)<60000) return; sessionStorage.setItem('skyzando-again', Date.now()); } catch(err){ return; }
  location.reload();
}, 1500); });

/* ---- and going on with it ---- */
function continueMatch(s){
  startMatch(); // builds a new match first, then everything is put where it was
  flight.over = true; scene.remove(plane); disposeAll(plane); stopEngineSound();
  profile.mode = s.mode; matchElapsed = s.t; nextSupplyDropAt = s.crate; mist.endCenter = s.end;
  run.counts = s.run.counts; run.places = new Set(s.run.places); run.told = new Set(s.run.told);
  while(groundItems.length) removeGroundItem(groundItems[0]);
  for(const [x,y,z,item,by] of s.things){ const g = spawnGroundItem(new THREE.Vector3(x,y,z), openItem(item)); if(by) g.leftBy = by; }
  s.chests.forEach(([x,y,z,turn,rarity,opened],i)=>{ const c = chestObjs[i]; Object.assign(c, { x, y, z, turn, rarity:RARITY_ORDER[rarity], opened:!!opened, lid:opened, house:houseAt(x,z) }); lieOn(x,y,z,turn,c.tilt); placeChest(c); chestHalos.setColorAt(i,new THREE.Color(RARITIES[c.rarity].color)); });
  chestHalos.instanceColor.needsUpdate = true;
  for(const [x,y,z,rarity,landed] of s.crates){
    spawnSupplyDrop(); const d = supplyDrops.pop(); scene.remove(d.mesh); removeRarityRing(d.mesh.userData.ringEntry); disposeAll(d.mesh);
    Object.assign(d, { x, y, z, rarity, landed:!!landed, mesh:makeSupplyDropMesh(rarity) }); d.loot.weaponRarity = rarity; d.mesh.position.set(x,y,z); scene.add(d.mesh); supplyDrops.push(d);
    if(landed){ const c = d.mesh.userData.chute; d.mesh.remove(c); disposeAll(c); }
  }
  s.rides.forEach((r,i)=>{ const v = vehicles[i]; if(!r){ v.gone = true; return; } if(r===1) return; v.pos.set(r[0],r[1],r[2]); v.yaw = r[3]; v.hp = r[4]; restVehicle(v); });
  const put = (f,o)=>{
    f.position.set(...o.p); f.yaw = o.yaw; f.hp = o.hp; f.shield = o.shield; f.inventory = o.inv.map(openItem); f.activeSlot = o.slot; f.again = false;
    f.rig.visible = f.rig.userData.shadowBlob.visible = true;
  };
  bots.forEach((b,i)=>{
    const o = s.bots[i]; b.name = s.names[i];
    if(!o){ b.alive = false; b.air = null; b.hp = 0; b.rig.visible = false; worldGroup.remove(b.rig, b.rig.userData.shadowBlob); return; }
    put(b,o); TRAITS.forEach((k,n)=>{ b.mind[k] = o.mind[n]; }); landFighter(b); b.landedAt = o.landed;
    const held = activeItem(b); if(held && held.kind==='weapon') setHeldWeaponVisual(b.rig, held.key);
  });
  aliveCount = 1+bots.filter(b=>b.alive).length;
  put(player,s.you); player.pitch = s.you.pitch; Object.assign(chase, { dist:0, lift:0, state:null }); chase.lag.set(0,0,0);
  if(s.you.air){ player.air = 'fall'; player.again = s.you.again; player.vy = -4; player.grounded = false; armed(player.rig,false); chase.dist = 9; chase.lift = 2; chase.state = 'fall'; }
  else landFighter(player);
  if(!player.air) player.landedAt = matchElapsed; // the same few safe seconds as after landing
  refreshPlayerVisual(); killfeedEl.replaceChildren(); pushKillfeed('Welcome back', 'quest'); keepMatch();
}
function backToMatch(){
  const s = lobby.back; lobby.back = null; ensureAudio(); lobby.trial = null; wear();
  if(!touchMode) captureMouse(); else if(fillWish) fillScreen(true);
  closeLobby(); startEl.style.display = 'none'; startEl.classList.remove('back'); continueMatch(s);
}
function offerBack(){ // in place of Play, when a match was cut off
  const s = lobby.back, go = $('startBtn'); startEl.classList.toggle('back', !!s); $('lbModes').hidden = !!s; $('againBtn').hidden = !s; if(!lobby.search) go.textContent = s ? 'Back to your match' : 'Play';
  if(s) $('lbNote').textContent = `${s.alive} of ${1+NUM_BOTS} still in, ${s.run.counts.elim||0} eliminated by you.${touchMode ? ' Swipes from the very edge of the screen belong to your phone, so keep your thumbs a little away from it.' : ''}`;
}
$('againBtn').addEventListener('click', ()=>{ lobby.back = null; forgetMatch(); showPlay(); });
lobby.back = keptMatch();
