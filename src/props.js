/* ---- Things to find: chests, wind fans, the glow that shows how rare something is ---- */
const QUARTER = Math.PI/2;
function built(draw){ const p = new Paint(), k = new Kit(LOOKS.cream,p,p); draw(k); return p.meshes(DRY_MATERIALS).map(m=>[m.geometry,m.material]); }
function crowd(parts, n){ return parts.map(([g,mat])=>{ const m = new THREE.InstancedMesh(g,mat,n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; worldGroup.add(m); return m; }); }
function inColour(geo, c){ const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, a = new Float32Array(n*3); for(let i=0;i<n;i++){ const q = typeof c==='function' ? c(i) : c; a.set(q,i*3); } g.setAttribute('color', new THREE.BufferAttribute(a,3)); return g; }
function joined(list){ const g = new THREE.BufferGeometry(); for(const [name,s] of [['position',3],['normal',3],['color',3]]){ const a = new Float32Array(list.reduce((n,q)=>n+q.attributes[name].array.length,0)); let at = 0; for(const q of list){ a.set(q.attributes[name].array,at); at += q.attributes[name].array.length; } g.setAttribute(name,new THREE.BufferAttribute(a,s)); } return g; }
const haloMap = (()=>{ const c = newCanvas(128), x = c.getContext('2d'), g = x.createRadialGradient(64,64,0,64,64,64); for(const [o,a] of [[0,0.30],[0.45,0.10],[0.70,0.16],[0.80,0.95],[0.86,0.45],[1,0]]) g.addColorStop(o,`rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0,0,128,128); return new THREE.CanvasTexture(c); })();
const haloGeo = new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2); SHARED.add(haloGeo);
function makeRarityRing(rarityKey){
  const ring = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ color:new THREE.Color(RARITIES[rarityKey].color), map:haloMap, transparent:true, opacity:0.7, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 }));
  ring.position.y = 0.04;
  return ring;
}
const rarityRings = []; // { ring, phase }: they breathe slowly
function updateRarityRings(t){
  for(const r of rarityRings) r.ring.material.opacity = 0.62+Math.sin(t*2+r.phase)*0.2;
  chestHalos.material.opacity = 0.62+Math.sin(t*2)*0.18;
}
function removeRarityRing(entry){
  const idx = rarityRings.indexOf(entry);
  if(idx>=0) rarityRings.splice(idx,1);
}

// Chests stay where they are when somebody has been there: the lid is open and the glow is gone
const CHEST_WOOD = [0.80,0.62,0.42], CHEST_IRON = [0.30,0.30,0.32];
const chestBody = crowd(built(k=>{
  k.draw('planks',-0.54,0.54,0.05,0.48,-0.33,0.33,{ faces:'lrfb', tint:CHEST_WOOD, shade:[0.62,1] }); k.draw('planks',-0.49,0.49,0.10,0.11,-0.28,0.28,{ faces:'u', tint:[0.20,0.15,0.11] });
  for(const [a,b,c,d] of [[-0.50,-0.48,-0.29,0.29],[0.48,0.50,-0.29,0.29],[-0.50,0.50,-0.30,-0.28],[-0.50,0.50,0.28,0.30]]) k.draw('planks',a,b,0.11,0.48,c,d,{ faces:'lrfbu', tint:[0.42,0.32,0.22] });
  for(const x of [-0.42,0.42]) k.draw('metal',x-0.04,x+0.04,0.04,0.485,-0.342,0.342,{ faces:'lrfb', tint:CHEST_IRON }); k.draw('metal',-0.555,0.555,0,0.07,-0.345,0.345,{ faces:'lrfbu', tint:CHEST_IRON });
  for(const s of [-1,1]) k.draw('metal',s>0?0.54:-0.58,s>0?0.58:-0.54,0.27,0.31,-0.10,0.10,{ faces:'lrfbud', tint:CHEST_IRON });
}),NUM_CHESTS);
const chestLid = crowd(built(k=>{ // turns around its back edge
  k.draw('planks',-0.55,0.55,0,0.10,0,0.68,{ faces:'lrfbd', tint:CHEST_WOOD }); k.draw('planks',-0.55,0.55,0.10,0.19,0,0.68,{ faces:'lrfbu', tint:CHEST_WOOD, top:[0.19,0,0] });
  for(const x of [-0.42,0.42]) k.draw('metal',x-0.04,x+0.04,-0.004,0.203,-0.012,0.692,{ faces:'lrfbu', tint:CHEST_IRON });
  k.draw('metal',-0.07,0.07,-0.10,0.07,0.68,0.705,{ faces:'lrfbud', tint:[0.72,0.56,0.26] }); k.draw('metal',-0.555,0.555,0.075,0.115,-0.006,0.686,{ faces:'lrfb', tint:CHEST_IRON });
}),NUM_CHESTS);
const chestHalos = new THREE.InstancedMesh(haloGeo, new THREE.MeshBasicMaterial({ map:haloMap, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 }), NUM_CHESTS); chestHalos.frustumCulled = false; worldGroup.add(chestHalos);
const prop = new THREE.Object3D(), lidAt = new THREE.Object3D(), lidM = new THREE.Matrix4(), openingChests = new Set();
function placeChest(c){
  prop.position.set(c.x,c.y,c.z); prop.quaternion.copy(c.tilt); prop.scale.setScalar(1); prop.updateMatrix(); for(const m of chestBody){ m.setMatrixAt(c.index,prop.matrix); m.instanceMatrix.needsUpdate = true; }
  lidAt.position.set(0,0.48,-0.34); lidAt.rotation.set(-1.95*smooth(c.lid),0,0); lidAt.updateMatrix(); lidM.multiplyMatrices(prop.matrix,lidAt.matrix); for(const m of chestLid){ m.setMatrixAt(c.index,lidM); m.instanceMatrix.needsUpdate = true; }
  prop.translateY(0.05); prop.scale.setScalar(c.opened ? 0 : 1.12); prop.updateMatrix(); chestHalos.setMatrixAt(c.index,prop.matrix); chestHalos.instanceMatrix.needsUpdate = true;
}
function lidOpens(c){ openingChests.add(c); }
function updateChests(dt){ for(const c of openingChests){ c.lid = Math.min(1,c.lid+dt*3.2); placeChest(c); if(c.lid>=1) openingChests.delete(c); } }
const slopeUp = new THREE.Vector3(), slopeTurn = new THREE.Quaternion();
function lieOn(x, y, z, turn, q){ // stands or lies on the ground the way it slopes
  const h = (a,b)=>clamp(floorBelow(x+a,z+b,y+0.5)-y,-0.4,0.4); slopeUp.set((h(-0.45,0)-h(0.45,0))/0.9,1,(h(0,-0.45)-h(0,0.45))/0.9).normalize();
  return q.setFromUnitVectors(THREE.Object3D.DEFAULT_UP,slopeUp).multiply(slopeTurn.setFromAxisAngle(THREE.Object3D.DEFAULT_UP,turn));
}
function addChest(x, y, z, turn){
  const rarity = rollRarity('common'), c = { kind:'chest', x, y, z, turn, tilt:lieOn(x,y,z,turn,new THREE.Quaternion()), opened:false, lid:0, rarity, index:chestObjs.length, house:houseAt(x,z) };
  chestObjs.push(c); placeChest(c); chestHalos.setColorAt(c.index,new THREE.Color(RARITIES[rarity].color));
}
const spareSpots = []; // where a chest could have stood: some things lie around there
{
  const inHouses = houses.map(h=>h.plan.chests.map(c=>({ ...outOf(h,c.x,c.z), y:h.y+c.y, turn:h.turn+c.turn*h.m })).sort(()=>Math.random()-0.5)).filter(l=>l.length);
  const first = inHouses.map(l=>l.pop()).sort(()=>Math.random()-0.5), rest = inHouses.flat().sort(()=>Math.random()-0.5), chosen = [...first.slice(0,54), ...rest.slice(0,10)];
  spareSpots.push(...rest.slice(10), ...first.slice(54));
  for(const s of chosen) addChest(s.x, s.y, s.z, s.turn);
  while(chestObjs.length<NUM_CHESTS){
    const ang = Math.random()*Math.PI*2, dist = rand(20, WORLD.spawnRadius-12), spot = tryPlace(Math.cos(ang)*dist, Math.sin(ang)*dist, 14, 7, true);
    if(spot && clearOfHouses(spot.x,spot.z,4) && groundSlope(spot.x,spot.z)<0.7) addChest(spot.x, getGroundY(spot.x,spot.z), spot.z, Math.random()*Math.PI*2);
  }
}

// --- Launch pads: big fans in the ground that blow you into the sky ---
const launchPads = [];
{
  const at = (g,x,y,z,ry=0,rx=0,rz=0)=>g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')), new THREE.Vector3(1,1,1)));
  const stone = [0.24,0.235,0.22], steel = [0.16,0.17,0.18], yellow = [0.72,0.47,0.05], black = [0.03,0.03,0.03], rim = new THREE.RingGeometry(2.74,3.12,48).rotateX(-Math.PI/2).toNonIndexed(), P = rim.attributes.position;
  const list = [inColour(new THREE.LatheGeometry([[3.35,-0.5],[3.35,0.2],[3.22,0.3],[2.66,0.3],[2.56,0.2],[2.56,-0.1]].map(p=>new THREE.Vector2(...p)),48),stone), inColour(at(rim,0,0.312,0),i=>{ const t = i-i%3, x = P.getX(t)+P.getX(t+1)+P.getX(t+2), z = P.getZ(t)+P.getZ(t+1)+P.getZ(t+2); return Math.floor((Math.atan2(z,x)/Math.PI+1)*12+0.02)%2 ? yellow : black; }), inColour(at(new THREE.CircleGeometry(2.6,32).rotateX(-Math.PI/2),0,0.03,0),[0.022,0.022,0.024])];
  for(const r of [0.62,1.12,1.62,2.12,2.54]) list.push(inColour(at(new THREE.TorusGeometry(r,0.024,4,40).rotateX(Math.PI/2),0,0.27,0),steel));
  for(let i=0;i<8;i++) list.push(inColour(at(new THREE.BoxGeometry(5.14,0.05,0.05),0,0.255,0,i*Math.PI/8),steel));
  list.push(inColour(at(new THREE.CylinderGeometry(0.34,0.40,0.14,20),0,0.27,0),[0.30,0.31,0.32]));
  for(let i=0;i<4;i++){ const a = Math.PI/4+i*QUARTER, x = Math.cos(a)*3.18, z = Math.sin(a)*3.18; list.push(inColour(at(new THREE.CylinderGeometry(0.05,0.06,0.75,8),x,0.55,z),steel)); }
  list.push(inColour(at(new THREE.CylinderGeometry(0.045,0.07,5.2,8),3.55,2.4,0),[0.55,0.55,0.55]), inColour(at(new THREE.TorusGeometry(0.30,0.02,4,18),3.55,4.82,0.02),steel));
  for(let i=0;i<5;i++) list.push(inColour(at(new THREE.CylinderGeometry(0.30-i*0.035,0.265-i*0.035,0.42,12,1,true).rotateX(-QUARTER),3.55,4.82-i*i*0.035,0.23+i*0.41,0,0.02+i*0.09),i%2 ? [0.85,0.85,0.82] : [0.80,0.20,0.04])); // a wind sock, seen from far off
  const lamps = joined(Array.from({ length:4 },(_,i)=>{ const a = Math.PI/4+i*QUARTER; return inColour(at(new THREE.SphereGeometry(0.095,10,8),Math.cos(a)*3.18,0.98,Math.sin(a)*3.18),[0.35,1.5,1.7]); }));
  const blades = joined(Array.from({ length:6 },(_,i)=>inColour(at(new THREE.BoxGeometry(1.95,0.03,0.62),1.42,0,0,0,0.42,0).applyMatrix4(new THREE.Matrix4().makeRotationY(i*Math.PI/3)),[0.42,0.44,0.45])));
  const sock = WALL_MATERIALS.plain.clone(); sock.side = THREE.DoubleSide;
  const still = [[joined(list),sock],[lamps,WALL_MATERIALS.glow]].map(([g,m])=>crowd([[g,m]],NUM_LAUNCH_PADS)[0]), fans = crowd([[blades,WALL_MATERIALS.plain]],NUM_LAUNCH_PADS)[0];
  const airMat = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, uniforms:{ uClouds:{ value:cloudMap }, uWind:windTime },
    vertexShader:'varying vec2 vAt; void main(){ vAt = uv; gl_Position = projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:'uniform sampler2D uClouds; uniform float uWind; varying vec2 vAt; void main(){ float n = texture2D(uClouds, vec2(vAt.x*5., vAt.y*0.22-uWind*0.62)).r*0.6+texture2D(uClouds, vec2(vAt.x*11., vAt.y*0.35-uWind*0.95)).r*0.4; float a = smoothstep(0.50, 0.74, n)*smoothstep(1., 0.25, vAt.y)*smoothstep(0., 0.06, vAt.y); gl_FragColor = vec4(vec3(0.93, 0.97, 1.), a*0.42); }' });
  const airGeo = joined([inColour(new THREE.CylinderGeometry(2.7,2.35,7.5,24,1,true),[1,1,1])]), uvs = new THREE.CylinderGeometry(2.7,2.35,7.5,24,1,true).toNonIndexed().attributes.uv; airGeo.setAttribute('uv',uvs); airGeo.translate(0,4,0);
  const air = crowd([[airGeo,airMat]],NUM_LAUNCH_PADS)[0]; air.castShadow = air.receiveShadow = false;
  for(let i=0;i<NUM_LAUNCH_PADS;i++){
    let spot = null;
    while(!spot || !clearOfHouses(spot.x,spot.z,6) || groundSlope(spot.x,spot.z)>0.45){ const ang = (i/NUM_LAUNCH_PADS)*Math.PI*2 + rand(-0.3,0.3), dist = rand(50, WORLD.spawnRadius-18); spot = tryPlace(Math.cos(ang)*dist, Math.sin(ang)*dist, 18, 7, true); }
    const gy = getGroundY(spot.x, spot.z); let top = gy; for(let k=0;k<12;k++) top = Math.max(top,getGroundY(spot.x+Math.cos(k)*3.1,spot.z+Math.sin(k)*3.1)-0.12);
    prop.position.set(spot.x,top,spot.z); prop.rotation.set(0,0.35,0); prop.scale.setScalar(1); prop.updateMatrix(); for(const m of [...still,air]) m.setMatrixAt(i,prop.matrix);
    launchPads.push({ x:spot.x, z:spot.z, y:gy+1.0, top, radius:3.2, cooldown:0, phase:rand(0,Math.PI*2), spin:rand(0,6) });
  }
  launchPads.turn = t=>launchPads.forEach((p,i)=>{ prop.position.set(p.x,p.top+0.14,p.z); prop.rotation.set(0,-t*13+p.spin,0); prop.scale.setScalar(1); prop.updateMatrix(); fans.setMatrixAt(i,prop.matrix); fans.instanceMatrix.needsUpdate = true; });
}
function updateLaunchPadVisuals(t){ launchPads.turn(t); }

// --- Smoke from the chimneys ---
{
  const from = houses.flatMap(h=>h.plan.smokes.map(s=>({ ...outOf(h,s.x,s.z), y:h.y+s.y }))).filter((_,i)=>i%3!==1), PUFFS = 9, pos = [], seed = [];
  for(const s of from) for(let i=0;i<PUFFS;i++){ pos.push(s.x,s.y,s.z); seed.push(i/PUFFS+rand(-0.03,0.03)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('seed',new THREE.Float32BufferAttribute(seed,1));
  const m = new THREE.Points(g,new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ uWind:windTime },
    vertexShader:`attribute float seed; uniform float uWind; varying float vA; void main(){ float t = fract(uWind*0.055+seed+position.x*0.13); vec3 p = position+vec3(t*5.5+sin(uWind*0.7+seed*20.)*t*0.7, t*5.2-t*t*1.2, t*2.2+cos(uWind*0.5+seed*31.)*t*0.7); vec4 v = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; gl_PointSize = min(${(0.9*1000).toFixed(1)}*(0.35+t*1.5)/-v.z, 220.); vA = smoothstep(0., 0.08, t)*(1.-t)*(1.-t)*0.5*exp(v.z*0.004); }`,
    fragmentShader:'varying float vA; void main(){ float r = length(gl_PointCoord-0.5)*2.; gl_FragColor = vec4(vec3(0.72, 0.72, 0.74), vA*smoothstep(1., 0.15, r)); }' }));
  m.frustumCulled = false; worldGroup.add(m);
}

// --- The storm: a wall of turning cloud with lightning in it; inside it is dark and one cannot see far ---
const STORM_TALL = 150, mistMat = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, uniforms:{ uClouds:{ value:cloudMap }, uWind:windTime, uHaze:{ value:HAZE } },
  vertexShader:'varying vec2 vAt; varying float vTall, vFar; void main(){ vAt = uv; vec4 w = modelMatrix*vec4(position,1.); vTall = w.y; vec4 v = viewMatrix*w; vFar = length(v.xyz); gl_Position = projectionMatrix*v; }',
  fragmentShader:`uniform sampler2D uClouds; uniform float uWind; uniform vec3 uHaze; varying vec2 vAt; varying float vTall, vFar;
  float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
  void main(){
    float h = vTall/${STORM_TALL}., bend = texture2D(uClouds, vec2(vAt.x*3.+uWind*0.002, h*0.5)).r;
    float a = texture2D(uClouds, vec2(vAt.x*7.+uWind*0.006+bend*0.25, h*0.9-uWind*0.012)).r, b = texture2D(uClouds, vec2(vAt.x*19.-uWind*0.011+bend*0.3, h*2.1-uWind*0.03)).r;
    float n = a*0.62+b*0.38, body = smoothstep(0.34, 0.68, n), foot = exp(-max(vTall, 0.)/16.);
    float cell = vAt.x*18., beat = floor(uWind*2.3), lit = step(0.965, rnd(vec2(floor(cell), beat)))*pow(1.-fract(uWind*2.3), 3.)*exp(-pow((fract(cell)-0.5)*3., 2.));
    vec3 c = mix(vec3(0.045, 0.035, 0.075), vec3(0.30, 0.25, 0.40), clamp((n-0.38)*3.4, 0., 1.))+vec3(0.75, 0.72, 1.)*lit*(0.35+body);
    c = mix(c, uHaze, (1.-exp(-vFar*0.0030))*0.72);
    float alpha = smoothstep(1., 0.30, h)*(0.50+0.42*body)+foot*0.24;
    gl_FragColor = vec4(c, clamp(alpha, 0., 0.93)*smoothstep(0.3, 5., vFar));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
const mistMesh = new THREE.Mesh(new THREE.CylinderGeometry(1,1,STORM_TALL+30,128,1,true), mistMat);
mistMesh.position.y = STORM_TALL/2-15; mistMesh.renderOrder = 5; scene.add(mistMesh);
// What the air is like in each world: haze and sky colour, how thick, sunlight and light from the sky
const AIR = [[0xc9dcea,0x3a74c4,0.0021,0xffeccb,3.3,0xc3daf6,1.5],[0xd9e2ea,0x7595bb,0.0032,0xf1efff,2.6,0xcfdcf2,1.55],[0xdbe6ee,0x4a86d4,0.0022,0xfff0d6,3.25,0xcfe0f4,1.55],[0xe6d6bb,0x5b83b8,0.0025,0xffd9a0,3.3,0xd6d6e2,1.4],[0xecdab6,0x4f8ac6,0.0024,0xffe4b0,3.6,0xdcdce4,1.45]]
  .map(([a,b,c,d,e,f,g])=>({ haze:new THREE.Color(a), zenith:new THREE.Color(b), dense:c, sun:new THREE.Color(d), power:e, sky:new THREE.Color(f), fill:g }));
const airNow = { haze:HAZE.clone(), zenith:ZENITH.clone(), dense:scene.fog.density, sun:sun.color.clone(), power:3.3, sky:hemi.color.clone(), fill:1.5 }, airShares = [1,0,0,0,0], airWant = { haze:new THREE.Color(), zenith:new THREE.Color(), sun:new THREE.Color(), sky:new THREE.Color() };
function changeAir(dt){ // follows the camera from one world into the next
  const k = dt>0 ? 1-Math.exp(-dt*0.9) : 0, p = camera.position, w = airWant; for(const c of [w.haze,w.zenith,w.sun,w.sky]) c.setRGB(0,0,0); let dense = 0, power = 0, fill = 0, high = clamp((p.y-60)/140,0,0.75); // from high up it all blends
  for(let i=0;i<5;i++){ const s = airShares[i] += (seasonAt(p.x,p.z,i)-airShares[i])*(changeAir.done ? k : 1), q = lerp(s,i ? 0.12 : 0.52,high), a = AIR[i]; for(const n of ['haze','zenith','sun','sky']){ w[n].r += a[n].r*q; w[n].g += a[n].g*q; w[n].b += a[n].b*q; } dense += a.dense*q; power += a.power*q; fill += a.fill*q; }
  changeAir.done = true; for(const n of ['haze','zenith','sun','sky']) airNow[n].copy(w[n]); airNow.dense = lerp(dense,0.0007,high); airNow.power = power; airNow.fill = fill;
}
const CLEAR_SKY = airNow, STORM_SKY = { haze:new THREE.Color(0x4a4358), zenith:new THREE.Color(0x2b2738), dense:0.021 };
let gloom = 0;
function weather(deep, dt){ // deep: how many metres one stands in the storm
  changeAir(dt);
  gloom += (clamp(0.35+deep/14,0,1)*(deep>0 ? 1 : 0)-gloom)*(1-Math.exp(-dt*2.5)); if(gloom<0.002) gloom = 0; skyUniforms.uGloom.value = gloom;
  HAZE.copy(CLEAR_SKY.haze).lerp(STORM_SKY.haze,gloom); ZENITH.copy(CLEAR_SKY.zenith).lerp(STORM_SKY.zenith,gloom); scene.fog.color.copy(HAZE); scene.fog.density = fogDense.value = lerp(CLEAR_SKY.dense,STORM_SKY.dense,gloom*gloom);
  sun.intensity = airNow.power*(1-gloom*0.72); hemi.intensity = airNow.fill*(1-gloom*0.35); sun.color.copy(airNow.sun); hemi.color.copy(airNow.sky);
}
