/* =======================================================================
   A FIGHTER ON THE ISLAND: the person, what they hold, and your own two hands
======================================================================= */
const softDot = (()=>{ const c = newCanvas(64), x = c.getContext('2d'), g = x.createRadialGradient(32,32,0,32,32,32); for(const [o,a] of [[0,1],[0.35,0.72],[0.7,0.22],[1,0]]) g.addColorStop(o,`rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); })();
const blobGeo = new THREE.PlaneGeometry(1.3,1.3).rotateX(-Math.PI/2);
function makeFighterRig(color, look){
  const p = makePerson(color, look), g = p.g, weaponAnchor = new THREE.Group(), shadowBlob = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ color:0x000000, map:softDot, transparent:true, opacity:0.42, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 }));
  g.add(weaponAnchor); g.scale.setScalar(p.height); g.rotation.order = 'YXZ'; // turn first, then lean: needed for skydiving
  weaponAnchor.rotation.order = 'YXZ';
  g.userData = { bones:p.bones, body:p.body, person:p, weaponAnchor, shadowBlob, heldMesh:null, heldKey:null, second:null, walk:Math.random(), own:Math.random(), soft:{}, wp:V3(), wq:new THREE.Quaternion(), wp2:V3(0.3,1,0.2), wq2:new THREE.Quaternion(), fresh:true, pull:-1 };
  return g;
}
function setHeldWeaponVisual(rig, key){
  const u = rig.userData;
  if(u.heldMesh) u.weaponAnchor.remove(u.heldMesh);
  if(u.second){ rig.remove(u.second); u.second = null; }
  u.heldMesh = buildWeaponVisual(key); u.weaponAnchor.add(u.heldMesh); u.heldKey = key;
  if(HOLD[key].hold==='pair'){ u.second = buildWeaponVisual(key); u.second.visible = u.weaponAnchor.visible; rig.add(u.second); }
  if(u.ghost) setGhost(rig, true);
}
function setGhost(rig, on){ // on: nobody sees the body, but it still throws a shadow. That is you, seen from your own eyes
  rig.userData.ghost = on;
  rig.traverse(o=>{ if(!o.isMesh) return; if(!o.userData.own) o.userData.own = o.material; o.material = on ? ghostMaterial : o.userData.own; });
}
function armed(rig, on){ const u = rig.userData; u.weaponAnchor.visible = on; if(u.second) u.second.visible = on; }

/* ---- through your own eyes ---- */
const viewCloth = clothed(new THREE.MeshLambertMaterial({ map:clothMap, vertexColors:true, transparent:true })), viewMetal = clothed(new THREE.MeshStandardMaterial({ map:clothMap, vertexColors:true, roughness:0.38, metalness:0.55, transparent:true })), viewString = new THREE.MeshLambertMaterial({ color:0xcfc4ae, transparent:true });
const viewmodelGroup = new THREE.Group(), viewBody = new THREE.Group(), viewWeapon = new THREE.Group(), viewSecond = new THREE.Group(), EYE = V3(0,1.63,0.07);
camera.add(viewmodelGroup); viewmodelGroup.add(viewBody);
viewBody.rotation.y = Math.PI; viewBody.position.set(0,-EYE.y,EYE.z); viewBody.add(viewWeapon, viewSecond);
const inFront = new THREE.Mesh(new THREE.PlaneGeometry(0.001,0.001), new THREE.MeshBasicMaterial({ transparent:true, opacity:0, depthWrite:false })); // the hands are drawn last, over any wall
inFront.renderOrder = 998; inFront.frustumCulled = false; inFront.position.z = -0.5; inFront.onBeforeRender = r=>{ r.state.buffers.depth.setMask(true); r.clearDepth(); }; viewmodelGroup.add(inFront);
const view = { key:null, soft:{}, p:V3(), q:new THREE.Quaternion(), p2:V3(), q2:new THREE.Quaternion(), rise:1, yaw:0, pitch:0, sx:0, sy:0, shade:1, light:1, bones:null, kick:0, drink:null };
function redress(f, look){ // other clothes, or somebody else altogether
  const rig = f.rig, u = rig.userData, p = makePerson(f.color, look); let root = u.bones.hips; while(root.parent && root.parent!==rig) root = root.parent;
  rig.remove(root, ...u.body); dropBody(u);
  rig.add(...p.g.children.slice()); rig.scale.setScalar(p.height); Object.assign(u, { bones:p.bones, body:p.body, person:p, soft:{}, fresh:true, face:null });
  if(f.isPlayer) dressView();
}
function dressView(){ // your own sleeves and hands
  if(view.arms){ viewBody.remove(view.arms, view.root); view.arms.geometry.dispose(); }
  const p = player.rig.userData.person;
  if(p.who){ const { list, by, skeleton } = folkBones(p.who.g), m = new THREE.SkinnedMesh(folkArms(['hands','skin_'+p.wear,'suit_'+p.wear], p.who), folkView); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.renderOrder = 999; view.bones = by; view.arms = m; view.root = list[0]; viewBody.add(list[0], m); return; }
  const form = armsForm(new Form(), p.woman, p.wear), list = makeBones(), arms = skinned(form.geometry(), p.palette, new THREE.Skeleton(list, restInverse.map(m=>m.clone())), viewCloth);
  arms.frustumCulled = false; arms.renderOrder = 999; view.bones = Object.fromEntries(BONES.map(([n],i)=>[n,list[i]])); view.arms = arms; view.root = list[0]; viewBody.add(list[0], arms);
}
const viewModels = {};
function viewModel(key, copy){
  const id = key+(copy||''); if(viewModels[id]) return viewModels[id];
  const g = buildWeaponVisual(key);
  g.traverse(o=>{ if(!o.isMesh) return; o.material = o.material===metalMaterial ? viewMetal : o.material===toolMaterial ? viewCloth : viewString; o.castShadow = o.receiveShadow = false; o.frustumCulled = false; o.renderOrder = 999; });
  return viewModels[id] = g;
}
function setViewmodel(key){ // null: empty hands
  if(view.key===key) return;
  view.key = key; view.rise = 0; view.fresh = true; viewWeapon.clear(); viewSecond.clear();
  if(!key) return;
  viewWeapon.add(viewModel(key)); if(HOLD[key].hold==='pair') viewSecond.add(viewModel(key,'2'));
}
function drinkView(key){ if(key!==view.key) setViewmodel(key); view.drink = { key, t:0 }; } // what you use is seen going to your mouth
function updateViewmodel(dt){
  const key = view.key, on = !!key && !zoomed && chase.dist<0.6 && !spectating && matchStarted; viewmodelGroup.visible = on;
  if(!on || !view.bones) return;
  const b = view.bones, s = view.soft, kind = HOLD[key].hold, st = STANCE[kind], w = WEAPONS[key], f = player, speed = Math.hypot(f.vel.x,f.vel.z), pace = easeTo(s,'pace',f.grounded ? Math.min(1,speed/9) : 0,dt,8), run = easeTo(s,'run',f.sprinting && speed>9 && matchElapsed-f.lastShotAt>0.5 && !f.swingActive && !f.charging ? 1 : 0,dt,8);
  view.rise = Math.min(1,view.rise+dt*3.4); view.kick *= Math.exp(-dt*11);
  let turn = f.yaw-view.yaw; turn = Math.atan2(Math.sin(turn),Math.cos(turn)); view.sx = lerp(view.sx,clamp(turn*0.9,-0.07,0.07),1-Math.exp(-dt*9)); view.sy = lerp(view.sy,clamp((f.pitch-view.pitch)*0.7,-0.05,0.05),1-Math.exp(-dt*9)); view.yaw = f.yaw; view.pitch = f.pitch;
  const step = f.camBobPhase, bx = Math.cos(step)*0.011*pace, by = Math.abs(Math.sin(step))*-0.016*pace+Math.sin(idleTime*1.6)*0.0022+clamp(f.vy,-9,9)*(f.grounded?0:0.0035), swing = f.swingActive ? clamp(1-f.swingTimer/0.4,0,1) : -1, list = STRIKE_FP[kind], cool = f.cooldownTimer>0 && w ? 1-f.cooldownTimer/w.cooldown : 1;
  weaponP.copy(st.fp.p); weaponQ.copy(st.fp.q); weaponP.x *= viewNarrow; let rate = 18, show = true;
  if(swing>=0 && list){ strikeAt(list, st.fp, swing, weaponP, weaponQ); weaponP.x *= viewNarrow; rate = 70; }
  if(kind==='throw' && cool<1){ const t = cool*w.cooldown/Math.min(0.34,w.cooldown), k = t<0.25 ? t/0.25 : clamp(1-(t-0.25)/0.75,0,1); weaponP.lerp(THROWN_FP.p,k); weaponQ.slerp(THROWN_FP.q,k); rate = 50; show = t>0.75; }
  if(view.drink){
    view.drink.t += dt/(kind==='drink' ? 0.85 : 0.01); const t = view.drink.t, k = smooth(clamp(Math.min(t*4,(1-t)*5),0,1));
    if(key==='bandage' || key==='medkit'){ weaponP.lerp(gp.set(-0.03,-0.20,0.36),k); } else { weaponP.lerp(gp.set(-0.005,-0.045,0.165),k); weaponQ.slerp(DRINKING,k); }
    if(t>=1){ view.drink = null; refreshPlayerVisual(); if(view.key!==key) return; }
  }
  const k = 1-Math.exp(-dt*rate); if(view.fresh){ view.p.copy(weaponP); view.q.copy(weaponQ); view.fresh = false; } view.p.lerp(weaponP,k); view.q.slerp(weaponQ,k);
  weaponP.copy(view.p); weaponQ.copy(view.q);
  const down = 1-smooth(view.rise), gun = kind==='gun' || kind==='pipe', kickNow = view.kick;
  weaponP.x += bx+view.sx*0.5; weaponP.y += by+view.sy*0.5-down*0.30-run*(gun?0.05:0.03)-chase.dist*0.6; weaponP.z -= (gun ? 0.075 : 0.02)*kickNow+run*0.03;
  tiltQ.setFromEuler(limE.set((gun?-0.11:-0.04)*kickNow+down*0.7+run*(gun?0.22:0.1)+view.sy*1.2, view.sx*1.4+run*(gun?0.5:0.1), bx*1.5, 'YXZ')); weaponQ.premultiply(tiltQ); weaponP.add(EYE);
  const pull = kind==='bow' ? bowPull(f) : 0, item = activeItem(f), arrow = kind==='bow' && item && item.ammo>0;
  if(kind==='bow'){ s.pull = pull<0 || !arrow ? -1 : lerp(Math.max(0,s.pull||0),pull,1-Math.exp(-dt*25)); drawString(viewWeapon.children[0], s.pull); }
  b.hips.position.set(0,0.95-0.05,gun ? 0.16 : 0.10); b.chest.rotation.set(0.10, st.turn*0.35, 0, 'YXZ'); frameOfChest(b);
  gripWeapon(b, kind, key, kind==='bow' ? (s.pull>=0 ? s.pull : 0.1) : undefined);
  viewWeapon.position.copy(weaponP); viewWeapon.quaternion.copy(weaponQ); viewWeapon.visible = show;
  if(kind==='pair'){
    gp.copy(weaponP); gp.x *= -1; gp.y -= 0.02; gq.set(weaponQ.x,-weaponQ.y,-weaponQ.z,weaponQ.w); const e = 1-Math.exp(-dt*(swing>=0?17:30)); if(down>0.9){ view.p2.copy(gp); view.q2.copy(gq); } view.p2.lerp(gp,e); view.q2.slerp(gq,e);
    ax.copy(upAxis).applyQuaternion(view.q2); el.copy(SHOULDER.L); el.y -= 0.20; el.x *= 1.35; el.applyMatrix4(chestM); handAround(ax,el,view.p2,gq); hold(b,'L',view.p2,gq,POLE.toolL); viewSecond.position.copy(view.p2); viewSecond.quaternion.copy(view.q2);
  } else if(kind!=='bow' && !HOLD[key].fore){
    if(view.drink && (key==='bandage' || key==='medkit')){ gp.set(0.06+Math.cos(idleTime*11)*0.05,-0.18+Math.sin(idleTime*11)*0.05,0.38).add(EYE); handAround(X_AXIS,el.set(0.3,1.0,0),gp,gq); hold(b,'L',gp,gq,POLE.toolL); }
    else swingArm(b,'L',0.10,-0.42,0.14+Math.sin(step)*0.05*pace,POLE.toolL,0.3);
  }
  smallBones(b);
  if((view.count = (view.count||0)+1)%8===0){ const c = camera.position; view.light = wallHit(c.x,c.y,c.z,c.x+SUN_DIR.x*45,c.y+SUN_DIR.y*45,c.z+SUN_DIR.z*45)<=1 ? 0.46 : 1; } // in the shade of a house the hands are darker too
  view.shade = lerp(view.shade,view.light,1-Math.exp(-dt*7)); for(const m of [viewCloth,viewMetal,viewString,folkView]) m.color.setScalar(view.shade); viewString.color.multiply(bowstringMaterial.color);
}
const limE = new THREE.Euler();

/* ---- things in the air: arrows, bullets, blades, fire, smoke and dust ---- */
const trailGeo = (()=>{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0,0.5,-1, 0,-0.5,-1, 0,0.5,0, 0,-0.5,0, 0.5,0,-1, -0.5,0,-1, 0.5,0,0, -0.5,0,0],3)); g.setAttribute('color', new THREE.Float32BufferAttribute([1,1,1,0, 1,1,1,0, 1,1,1,1, 1,1,1,1, 1,1,1,0, 1,1,1,0, 1,1,1,1, 1,1,1,1],4)); g.setIndex([0,1,2,1,3,2,4,5,6,5,7,6]); return g; })();
const trailMaterial = (color, opacity, glow)=>new THREE.MeshBasicMaterial({ color, vertexColors:true, transparent:true, opacity, depthWrite:false, side:THREE.DoubleSide, blending:glow ? THREE.AdditiveBlending : THREE.NormalBlending });
const TRAIL = { bullet:trailMaterial(0xffd89a,0.95,true), shaft:trailMaterial(0xf4eee0,0.34,false) };
MODELS.dart = f=>{ f.tube([[0,0,0,0.0035],[0,0,0.16,0.0015]],5,{ c:T.steel, up:[0,1,0] }); alongZ(f,[[0,0,-0.03,0.014,0.014,2],[0,0,0.03,0.004,0.004,2]],7,{ c:T.red }); };
MODELS.pebble = f=>f.ball(0,0,0,0.032,0.028,0.034,8,6,{ c:T.stone });
MODELS.bullet = f=>f.ball(0,0,0,0.010,0.010,0.022,6,5,{ c:T.brass });
const FLYING = { bow:['arrow',1.25], crossbow:['arrow',0.9], blowgun:['dart',1.2], sling:['pebble',1.3], sniper:['bullet',1], rifle:['bullet',1], shotgun:['bullet',0.9], knives:['knives',1.15,20], axe:['axe',1.1,17], boomerang:['boomerang',1.15,24] };
function makeProjectileMesh(kind){ // flies towards +z
  const g = new THREE.Group(), [model,size,spin] = FLYING[kind], body = new THREE.Group(), fast = model==='bullet';
  toolGeometries(model).forEach((geo,i)=>{ if(geo) body.add(new THREE.Mesh(geo, i ? metalMaterial : toolMaterial)); });
  body.scale.setScalar(size); if(model==='arrow') body.position.z = -0.7; g.add(body);
  if(spin){ if(kind==='boomerang'){ const flat = new THREE.Group(); flat.rotation.z = 1.25; g.add(flat); flat.add(body); } g.userData.spin = body; g.userData.rate = spin; }
  const trail = new THREE.Mesh(trailGeo, fast ? TRAIL.bullet : TRAIL.shaft); trail.scale.set(fast?0.045:0.03, fast?0.045:0.03, fast ? (kind==='shotgun'?1.8:4.5) : 2.6); trail.visible = false; g.add(trail); g.userData.trail = trail; // seen once it is a little way off
  return g;
}
const puffMaterial = new THREE.SpriteMaterial({ map:softDot, transparent:true, depthWrite:false });
function spawnPuff(pos, color, size, life, vx, vy, vz, opacity=0.5, grow=1.6){ // smoke, dust, spray
  const m = new THREE.Sprite(puffMaterial.clone()); m.material.color.set(color); m.material.opacity = opacity; m.position.copy(pos); m.scale.setScalar(size); scene.add(m);
  particles.push({ mesh:m, vel:V3(vx,vy,vz), life, maxLife:life, puff:opacity, size, grow });
}
const chipGeo = new THREE.TetrahedronGeometry(0.05), chipMaterials = {};
function spawnBurst(pos, color, count, speedMul=1){ // dust in this colour with a few small bits in it
  const c = new THREE.Color(color), soft = c.clone().lerp(new THREE.Color(0xb8ad98),0.35), n = Math.ceil((count||14)/2);
  for(let i=0;i<n;i++) spawnPuff(pos, soft, rand(0.35,0.7)*Math.min(1.3,0.5+speedMul*0.6), rand(0.5,1.0), rand(-1.8,1.8)*speedMul, rand(0.4,2.2)*speedMul, rand(-1.8,1.8)*speedMul, 0.42);
  for(let i=0;i<n;i++) spawnChip(pos, color, rand(-3.2,3.2)*speedMul, rand(1.5,5)*speedMul, rand(-3.2,3.2)*speedMul, rand(0.5,1.1), 0.8);
}
function spawnChip(pos, color, vx, vy, vz, size, life){
  const mat = chipMaterials[color] || (chipMaterials[color] = new THREE.MeshLambertMaterial({ color })), m = new THREE.Mesh(chipGeo, mat); m.position.copy(pos); m.rotation.set(rand(0,6),rand(0,6),rand(0,6)); scene.add(m);
  particles.push({ mesh:m, vel:V3(vx,vy,vz), life, maxLife:life, size, chip:true });
}
const flashMap = (()=>{ const c = newCanvas(128), x = c.getContext('2d'); x.translate(64,64); x.globalCompositeOperation = 'lighter'; for(let i=0;i<9;i++){ x.save(); x.rotate(i*0.7+rand(-0.2,0.2)); const l = rand(34,62), g = x.createLinearGradient(0,0,l,0); g.addColorStop(0,'rgba(255,235,180,0.9)'); g.addColorStop(1,'rgba(255,120,20,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0,-7); x.quadraticCurveTo(l*0.5,-6,l,0); x.quadraticCurveTo(l*0.5,6,0,7); x.fill(); x.restore(); } const g = x.createRadialGradient(0,0,0,0,0,30); g.addColorStop(0,'rgba(255,255,240,1)'); g.addColorStop(1,'rgba(255,170,60,0)'); x.fillStyle = g; x.fillRect(-64,-64,128,128); return new THREE.CanvasTexture(c); })();
const flashMaterial = new THREE.SpriteMaterial({ map:flashMap, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending });
function spawnMuzzleFlash(pos, dir, f, key){
  if(!FIREARMS.has(key)) return; // bows and knives make no fire
  const at = pos.clone().addScaledVector(dir, f && f.isPlayer ? 0.9 : 0.7), own = f && f.isPlayer; if(own){ at.y -= 0.06; at.x += Math.cos(f.yaw)*0.10; at.z -= Math.sin(f.yaw)*0.10; }
  const m = new THREE.Sprite(flashMaterial.clone()); m.material.rotation = rand(0,6); m.position.copy(at); const size = (key==='shotgun' ? 0.75 : 0.55)*(own ? 0.8 : 1.5); m.scale.setScalar(size); scene.add(m); muzzleFlashes.push({ mesh:m, life:0.06, maxLife:0.06, size });
  for(let i=0;i<(key==='shotgun'?4:2);i++) spawnPuff(at, 0xcfcac0, 0.16, rand(0.5,0.9), dir.x*rand(1,3)+rand(-0.3,0.3), dir.y*2+rand(0.2,0.7), dir.z*rand(1,3)+rand(-0.3,0.3), 0.26, 4.5);
}
const FIREARMS = new Set(['rifle','sniper','shotgun']);
