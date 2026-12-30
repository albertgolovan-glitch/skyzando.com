/* ---- Maps: a close-up in the corner that travels with the player, and the whole island on demand ---- */
const mmCanvas = document.getElementById('minimap'), mctx = mmCanvas.getContext('2d'), bigMapEl = document.getElementById('bigMap'), bigCanvas = document.getElementById('bigMapPicture'), bctx = bigCanvas.getContext('2d');
const MAP_N = touchDevice ? 1100 : 1600, MAP_R = WORLD.spawnRadius+12, mapPicture = document.createElement('canvas'); // the island from above: ground, water, roads and houses
{
  mapPicture.width = mapPicture.height = MAP_N; const c = mapPicture.getContext('2d'), scale = MAP_N/2/MAP_R, mid = MAP_N/2, at = (x,z)=>[mid+x*scale, mid+z*scale];
  c.drawImage(isle.canvas, mid-HALF*scale, mid-HALF*scale, HALF*2*scale, HALF*2*scale);
  c.fillStyle = 'rgba(30,50,20,0.08)'; c.fillRect(0,0,MAP_N,MAP_N);
  const disc = (p,r,colour)=>{ c.fillStyle = colour; c.beginPath(); c.arc(...at(p.x,p.z),r*scale,0,Math.PI*2); c.fill(); };
  disc(LAKE,LAKE.r-3,'#4f86ad'); for(const p of PLACES){ if(p.ice) disc(p,p.ice,'#b9e2ee'); if(p.pond) disc(p,p.pond,'#4a93a8'); }
  c.lineCap = c.lineJoin = 'round';
  for(const [colour,wide] of [['rgba(70,52,30,0.55)',7.4],['#dccb9f',5]]){ c.strokeStyle = colour; c.lineWidth = wide*scale; for(const r of ROADS){ c.beginPath(); r.forEach((p,i)=>i ? c.lineTo(...at(p[0],p[1])) : c.moveTo(...at(p[0],p[1]))); c.stroke(); } }
  for(const h of houses){
    const { box } = h.plan, q = [[box.x0,box.z0],[box.x1,box.z0],[box.x1,box.z1],[box.x0,box.z1]].map(([x,z])=>outOf(h,x,z));
    c.beginPath(); q.forEach((p,i)=>i ? c.lineTo(...at(p.x,p.z)) : c.moveTo(...at(p.x,p.z))); c.closePath();
    c.fillStyle = h.plan.name==='pier' ? '#8a6a45' : '#f4ede0'; c.strokeStyle = '#54402f'; c.lineWidth = 1.2*scale; c.stroke(); c.fill();
  }
}
// Draws everything that is on the island, as it lies on a map: v = { x, z middle of the view, w, h size of the picture, k pixels per metre, m size of the marks, all }
function paintMap(c, v){
  const { k, m } = v, X = x=>v.w/2+(x-v.x)*k, Y = z=>v.h/2+(z-v.z)*k, seen = (x,z,r=8)=>Math.abs(x-v.x)*k<v.w/2+r*m && Math.abs(z-v.z)*k<v.h/2+r*m;
  c.imageSmoothingQuality = 'high'; c.drawImage(mapPicture,X(-MAP_R),Y(-MAP_R),MAP_R*2*k,MAP_R*2*k);
  const sx = X(mist.currentCenter.x), sy = Y(mist.currentCenter.z), sr = Math.max(2,mist.currentRadius*k);
  c.fillStyle = 'rgba(74,46,120,0.60)'; c.beginPath(); c.rect(0,0,v.w,v.h); c.arc(sx,sy,sr,0,Math.PI*2,true); c.fill('evenodd');
  c.strokeStyle = '#9be8ff'; c.lineWidth = 1.6*m; c.beginPath(); c.arc(sx,sy,sr,0,Math.PI*2); c.stroke();
  const p = player.position, out = Math.hypot(p.x-mist.currentCenter.x,p.z-mist.currentCenter.z)-mist.currentRadius;
  if(player.alive && !player.air && out>-6){ // the shortest way back out of the storm
    const a = Math.atan2(p.z-mist.currentCenter.z,p.x-mist.currentCenter.x); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.6*m; c.setLineDash([4*m,3*m]); c.beginPath(); c.moveTo(X(p.x),Y(p.z)); c.lineTo(sx+Math.cos(a)*(sr-8*k),sy+Math.sin(a)*(sr-8*k)); c.stroke(); c.setLineDash([]); }
  const dot = v.all ? 0.72 : 1;
  for(const o of chestObjs) if(!o.opened && seen(o.x,o.z)){ c.fillStyle = RARITIES[o.rarity].color; c.strokeStyle = 'rgba(30,20,10,0.6)'; c.lineWidth = 0.6*m; c.beginPath(); c.arc(X(o.x),Y(o.z),2.6*m*dot,0,Math.PI*2); c.fill(); if(!v.all) c.stroke(); }
  if(!v.all) for(const o of launchPads) if(seen(o.x,o.z)){ c.strokeStyle = '#4fe8ff'; c.lineWidth = 1.3*m; c.beginPath(); c.arc(X(o.x),Y(o.z),2.6*m,0,Math.PI*2); c.stroke(); }
  for(const o of supplyDrops) if(!o.opened && seen(o.x,o.z)){ c.strokeStyle = RARITIES[o.rarity].color; c.lineWidth = 2*m; c.beginPath(); c.arc(X(o.x),Y(o.z),4.4*m,0,Math.PI*2); c.stroke(); }
  if(!flight.over){ // the plane and its line across the island
    const at = s=>[X(flight.midX+flight.dirX*s), Y(flight.midZ+flight.dirZ*s)];
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.5*m; c.setLineDash([5*m,4*m]); c.beginPath(); c.moveTo(...at(Math.max(flight.s,-WORLD.spawnRadius))); c.lineTo(...at(WORLD.spawnRadius)); c.stroke(); c.setLineDash([]);
    const [px,py] = at(flight.s); c.save(); c.translate(px,py); c.rotate(Math.atan2(flight.dirZ,flight.dirX)); c.scale(m,m); c.fillStyle = '#ffcf6b'; c.fillRect(-7,-1.5,14,3); c.fillRect(-1,-7,3.5,14); c.fillRect(-7,-3.5,2.5,7); c.restore();
  }
  for(const o of vehicles){ // cars are little blocks, planes little crosses
    if(o.gone || o.wreck || o.driver===player || !seen(o.pos.x,o.pos.z) || (v.plain && o.kind!=='plane')) continue;
    c.save(); c.translate(X(o.pos.x),Y(o.pos.z)); c.rotate(-o.yaw); c.scale(m,m); c.fillStyle = o.driver ? '#ffb14a' : '#fff6de'; c.strokeStyle = 'rgba(30,20,10,0.85)'; c.lineWidth = 1; c.beginPath();
    if(o.kind==='plane'){ c.rect(-0.9,-4,1.8,8); c.rect(-4.6,-2.6,9.2,2); c.rect(-1.9,2.6,3.8,1.4); c.stroke(); c.fill(); } else { c.rect(-1.5,-2.5,3,5); c.stroke(); c.fill(); }
    c.restore();
  }
}
function paintMe(c, v){
  if(player.air==='plane') return;
  c.save(); c.translate(v.w/2+(player.position.x-v.x)*v.k,v.h/2+(player.position.z-v.z)*v.k); c.rotate(-player.yaw-Math.PI/2); c.scale(v.m,v.m); c.fillStyle = '#3a6bd8'; c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(7,0); c.lineTo(-5,4.4); c.lineTo(-2.6,0); c.lineTo(-5,-4.4); c.closePath(); c.fill(); c.stroke(); c.restore();
}
let mapReach = WORLD.spawnRadius, mapTurn = 0, mapWide = 0, mapAsked = 0;
function updateMinimap(dt){
  if(!bigMapEl.hidden) return paintBigMap();
  // from high up one sees all of it, on foot only what is near
  const p = player.position, all = WORLD.spawnRadius+4, up = player.air==='plane' ? 1 : player.air ? clamp((p.y-getGroundY(p.x,p.z)-70)/90,0,1) : 0, near = player.ride ? (player.ride.kind==='plane' ? 230 : 160) : 115;
  mapReach += (lerp(near,all,up)-mapReach)*(1-Math.exp(-dt*2.2)); if(touchMode && (mapTurn ^= 1)) return;
  if(performance.now()>mapAsked){ mapAsked = performance.now()+500; mapWide = mmCanvas.clientWidth || mapWide || 120; const n = Math.round(mapWide*Math.min(2,window.devicePixelRatio||1)); if(n!==mmCanvas.width) mmCanvas.width = mmCanvas.height = n; }
  const n = mmCanvas.width, k = n/2/mapReach, full = clamp((mapReach-near)/(all-near),0,1), v = { x:p.x*(1-full), z:p.z*(1-full), w:n, h:n, k, m:n/mapWide*(touchMode ? 1.05 : 1.15), all:full>0.6, plain:full>0.6 };
  mctx.fillStyle = '#2c4a63'; mctx.fillRect(0,0,n,n); paintMap(mctx,v); paintMe(mctx,v);
}
let bigShape = ''; const mapFont = getComputedStyle(document.body).fontFamily;
function paintBigMap(){
  const side = Math.floor(Math.min(pic.w,pic.h)-(pic.h>pic.w ? 20 : 16)), d = Math.min(touchDevice ? 2 : 2.5,window.devicePixelRatio||1), n = Math.round(side*d); if(bigShape!==side+'/'+d){ bigShape = side+'/'+d; bigCanvas.width = bigCanvas.height = n; bigCanvas.style.width = bigCanvas.style.height = side+'px'; }
  const c = bctx, v = { x:0, z:0, w:n, h:n, k:n/2/MAP_R, m:d*clamp(side/420,0.95,1.5), all:true }, R = n/2;
  c.clearRect(0,0,n,n); c.save(); c.beginPath(); c.arc(R,R,R-d,0,Math.PI*2); c.clip(); paintMap(c,v); c.restore();
  c.strokeStyle = 'rgba(255,248,232,0.75)'; c.lineWidth = 2*d; c.beginPath(); c.arc(R,R,R-d,0,Math.PI*2); c.stroke();
  // names: the worlds first, then as many places as there is room for
  const taken = [], free = (x,y,w,h)=>x-w/2>2 && x+w/2<n-2 && !taken.some(t=>Math.abs(t[0]-x)<(t[2]+w)/2 && Math.abs(t[1]-y)<(t[3]+h)/2);
  const write = (text,x,y,size,weight,colour,space=0)=>{ c.font = `${weight} ${size}px ${mapFont}`; if('letterSpacing' in c) c.letterSpacing = space+'px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(24,18,12,0.82)'; c.lineWidth = size*0.26; c.strokeText(text,x,y); c.fillStyle = colour; c.fillText(text,x,y); return c.measureText(text).width; };
  const at = (x,z)=>[R+x*v.k, R+z*v.k], big = clamp(side/25,12.5,25)*d, small = clamp(side/42,8.6,14)*d; taken.push([...at(player.position.x,player.position.z),14*v.m,14*v.m]);
  WORLDS.forEach((w,i)=>{ const [x,y] = at(...WORLD_LABELS[i]), wide = write(w.name,x,y,big,700,'#fff8e8',big*0.03); write(w.season.toUpperCase(),x,y+big*0.92,big*0.56,700,WORLD_INK[i],big*0.08); taken.push([x,y+big*0.35,wide,big*2.1]); });
  for(const p of PLACES){ if(!p.name) continue; const [x,y0] = at(p.x,p.z); c.font = `600 ${small}px ${mapFont}`; if('letterSpacing' in c) c.letterSpacing = '0px'; const w = c.measureText(p.name).width+4*d;
    for(const dy of [p.r*v.k*0.55+small*0.6,-p.r*v.k*0.55-small*0.6,0]) if(free(x,y0+dy,w,small*1.15)){ write(p.name,x,y0+dy,small,600,'#f6ead2'); taken.push([x,y0+dy,w,small*1.15]); break; } }
  paintMe(c,{ ...v, m:v.m*1.35 });
}
const WORLD_LABELS = [[20,64],[-92,-262],[276,-76],[-236,150],[176,248]], WORLD_INK = ['#d8ec8f','#bfe9ff','#ffc3dc','#ffbe6a','#ffdf92'];
function showBigMap(on){
  if(on && (!playing() || !matchStarted)) return; if(bigMapEl.hidden===!on) return;
  bigMapEl.hidden = !on; zoomed = false; if(on){ releaseTouches(); updateMinimap(0); }
}
document.getElementById('minimapWrap').addEventListener('pointerdown', e=>{ if(e.pointerType!=='mouse' || !document.pointerLockElement){ e.stopPropagation(); setTouchMode(e.pointerType!=='mouse'); showBigMap(true); } });
bigMapEl.addEventListener('pointerdown', e=>{ e.stopPropagation(); setTimeout(()=>showBigMap(false),0); });
