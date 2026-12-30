/* =======================================================================
   CARS AND PLANES, part 2: paint and glass, drawing them all, and where they stand
======================================================================= */
const mirrorSky = (()=>{ // what shiny paint reflects: sky, clouds, sun and grass
  const c = newCanvas(512,256), x = c.getContext('2d'), g = x.createLinearGradient(0,0,0,256);
  for(const [o,v] of [[0,'#4d84cc'],[0.30,'#86b4e4'],[0.47,'#dfeaf2'],[0.497,'#eef2f0'],[0.503,'#6f7a58'],[0.62,'#4d5a37'],[1,'#33391f']]) g.addColorStop(o,v);
  x.fillStyle = g; x.fillRect(0,0,512,256);
  for(let i=0;i<46;i++){ const px = Math.random()*512, py = rand(20,104), r = rand(14,46), q = x.createRadialGradient(px,py,0,px,py,r); q.addColorStop(0,'rgba(255,255,255,0.55)'); q.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(px-r,py-r,r*2,r*2); }
  x.fillStyle = '#3c4a2a'; for(let i=0;i<90;i++){ const px = Math.random()*512, h = rand(2,12); x.fillRect(px,128-h,rand(4,16),h+2); } // trees along the horizon
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const maker = new THREE.PMREMGenerator(renderer), env = maker.fromEquirectangular(t).texture; maker.dispose(); t.dispose(); return env;
})();
const grimeMap = earthDetail; // the same small picture as on the paths
const carMaterial = new THREE.MeshStandardMaterial({ vertexColors:true, envMap:mirrorSky, envMapIntensity:0.85, side:THREE.DoubleSide, shadowSide:THREE.DoubleSide });
carMaterial.onBeforeCompile = sh=>{
  sh.uniforms.uGrime = { value:grimeMap };
  sh.vertexShader = 'attribute vec3 stuff; attribute vec4 tone; varying vec4 vStuff; varying vec3 vSpot;\n'+sh.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n vColor.rgb = mix(vColor.rgb, vColor.rgb*tone.rgb, stuff.z); vStuff = vec4(stuff, tone.w); vSpot = position;');
  sh.fragmentShader = 'uniform sampler2D uGrime; varying vec4 vStuff; varying vec3 vSpot;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float spots = texture2D(uGrime, vec2(vSpot.z+vSpot.y*0.37, vSpot.x+vSpot.y*0.71)*0.9).b, low = smoothstep(0.95, 0.15, vSpot.y+(spots-0.5)*0.9);
    float dust = clamp(low*0.55+smoothstep(0.62, 0.85, spots)*0.12, 0., 0.7)*(1.-vStuff.w);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.24, 0.165), dust*0.62);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.016, 0.015)+vec3(0.10, 0.045, 0.02)*smoothstep(0.55, 0.8, spots), vStuff.w*0.93);`) // burnt out
   .replace('#include <roughnessmap_fragment>','float roughnessFactor = mix(clamp(vStuff.x+dust*0.55, 0.05, 1.), 0.95, vStuff.w);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor = vStuff.y*(1.-dust*0.7)*(1.-vStuff.w);');
};
const paneMaterial = new THREE.MeshStandardMaterial({ color:0x9fb4b8, transparent:true, opacity:0.20, roughness:0.04, metalness:0, envMap:mirrorSky, envMapIntensity:1.5, side:THREE.DoubleSide, depthWrite:false });
function shiny(f, crease=0.62){ // a shape with its colours and how it shines
  const g = f.geometry(crease), { slot, shade } = g.userData, n = slot.length, c = new Float32Array(n*3), s = new Float32Array(n*3);
  for(let i=0;i<n;i++){ const q = STUFF[slot[i]], k = shade[i]; c[i*3] = q.rgb[0]*k; c[i*3+1] = q.rgb[1]*k; c[i*3+2] = q.rgb[2]*k; s[i*3] = q.r; s[i*3+1] = q.m; s[i*3+2] = q.p; }
  g.setAttribute('color', new THREE.BufferAttribute(c,3)); g.setAttribute('stuff', new THREE.BufferAttribute(s,3)); g.deleteAttribute('uv'); g.userData = {}; return g;
}
const vehicles = [], MOST = 26;
class Fleet { // one shape drawn in many places
  constructor(geo, mat, most, shadow=true){
    this.mesh = new THREE.InstancedMesh(geo, mat, most); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = shadow; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if(geo.attributes.stuff){ this.tone = new THREE.InstancedBufferAttribute(new Float32Array(most*4),4); this.tone.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('tone',this.tone); } worldGroup.add(this.mesh); this.n = 0;
  }
  add(m, v, paint=true){ if(this.n>=this.mesh.instanceMatrix.count) return; this.mesh.setMatrixAt(this.n,m); if(this.tone){ const p = v.colour; if(paint) this.tone.setXYZW(this.n,p[0],p[1],p[2],v.burnt); else this.tone.setXYZW(this.n,0.86,0.80,0.66,v.burnt); } this.n++; }
  done(){ this.mesh.count = this.n; this.mesh.visible = this.n>0; this.mesh.instanceMatrix.needsUpdate = true; if(this.tone) this.tone.needsUpdate = true; this.n = 0; }
}
const made = draw=>{ const f = new Form(); draw(f); return f; }, fleet = {}, FAR = 42; // beyond so many metres a simpler shape will do
for(const key in VEHICLES){
  const plan = VEHICLES[key], f = new Form(), g = new Form(); plan.key = key; plan.build(f,g);
  fleet[key] = new Fleet(shiny(f), carMaterial, 12); fleet[key+'Far'] = new Fleet(shiny(coarse(f,0.075),0.9), carMaterial, 12); const glass = g.geometry(0.5); glass.deleteAttribute('uv'); glass.userData = {}; fleet[key+'Glass'] = new Fleet(glass, paneMaterial, 12, false); fleet[key+'Glass'].mesh.renderOrder = 3;
  plan.reach = Math.max(...plan.hull.map(b=>Math.hypot(b[0],Math.max(b[2],0),Math.max(Math.abs(b[3]),Math.abs(b[4]))))); plan.back0 = Math.min(...plan.hull.map(b=>b[3])); plan.front0 = Math.max(...plan.hull.map(b=>b[4]));
}
for(const k in WHEELS){ const f = made(f=>WHEELS[k](f)); fleet[k] = new Fleet(shiny(f), carMaterial, 110); fleet[k+'Far'] = new Fleet(shiny(coarse(f,0.2),0.9), carMaterial, 110); }
fleet.helm = new Fleet(shiny(made(steeringWheel)), carMaterial, MOST); fleet.prop = new Fleet(shiny(made(propeller)), carMaterial, 8);
const discMaterial = new THREE.MeshBasicMaterial({ map:(()=>{ const c = newCanvas(128), x = c.getContext('2d'); for(let i=0;i<150;i++){ const a = Math.random()*7, w = rand(0.05,0.5); x.strokeStyle = `rgba(${Math.random()<0.5 ? '40,34,28' : '214,190,150'},0.10)`; x.lineWidth = rand(0.5,2.5); x.beginPath(); x.arc(64,64,rand(6,60),a,a+w*4); x.stroke(); } const g = x.createRadialGradient(64,64,54,64,64,63); g.addColorStop(0,'rgba(230,170,70,0)'); g.addColorStop(0.5,'rgba(230,170,70,0.30)'); g.addColorStop(1,'rgba(230,170,70,0)'); x.fillStyle = g; x.fillRect(0,0,128,128); return new THREE.CanvasTexture(c); })(), transparent:true, depthWrite:false, side:THREE.DoubleSide });
fleet.disc = new Fleet(new THREE.CircleGeometry(1.13,28), discMaterial, 8, false); fleet.disc.mesh.renderOrder = 4;
const underMaterial = new THREE.MeshBasicMaterial({ map:softDot, color:0x000000, transparent:true, opacity:0.62, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-3 });
fleet.under = new Fleet(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2), underMaterial, MOST, false);

const vm = new THREE.Matrix4(), vm2 = new THREE.Matrix4(), vp = V3(), vq = new THREE.Quaternion(), vs = V3(), ve = new THREE.Euler(), sideOn = new THREE.Quaternion(), viewCone = new THREE.Frustum(), coneM = new THREE.Matrix4(), ballOf = new THREE.Sphere();
function drawVehicles(dt){
  coneM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse.copy(camera.matrixWorld).invert()); viewCone.setFromProjectionMatrix(coneM);
  for(const v of vehicles){
    const p = v.plan, away = v.pos.distanceToSquared(camera.position); ballOf.center.copy(v.pos); ballOf.radius = p.reach+1.5;
    if(v.gone || (away>70*70 && !viewCone.intersectsSphere(ballOf)) || away>560*560) continue;
    const far = away>FAR*FAR ? 'Far' : ''; vm.compose(v.pos, v.quat, vs.setScalar(1)); fleet[p.key+far].add(vm,v); if(!v.wreck) fleet[p.key+'Glass'].add(vm,v);
    if(away<130*130) for(let i=0;i<4;i++){ // wheels: they steer, turn and follow the ground
      const front = i<2, s = i%2 ? 1 : -1, tail = p.kind==='plane' && !front; if(tail && s>0) continue;
      const r = tail ? 0.13 : p.r; ve.set(v.spin*(p.r/r), front && p.kind==='car' ? v.steer : 0, s>0 ? 0 : Math.PI, 'YXZ'); if(s<0) ve.x = -ve.x; vq.setFromEuler(ve);
      vp.set(tail ? 0 : s*p.track, (tail ? 0.93 : r)+(v.hang[i]||0), front ? p.front : p.back); vm2.compose(vp, vq, vs.setScalar(r)).premultiply(vm); fleet[p.wheel+far].add(vm2, v, p.key==='roadster');
    }
    for(const [x,y,z,turn,k] of p.spares) if(away<90*90){ vq.setFromEuler(ve.set(0,turn,0,'YXZ')); vm2.compose(vp.set(x,y,z), vq, vs.setScalar(p.r*k)).premultiply(vm); fleet[p.wheel+far].add(vm2,v,false); }
    if(!p.helm.stick && away<60*60){ vq.setFromEuler(ve.set(-p.helm.tilt, Math.PI, 0, 'YXZ')); vq.multiply(sideOn.setFromAxisAngle(Z_AXIS, v.steer*3.2)); vm2.compose(vp.set(...p.helm.p), vq, vs.setScalar(p.helm.r)).premultiply(vm); fleet.helm.add(vm2,v,false); }
    if(p.kind==='plane'){
      v.prop += v.revs*dt*70; const blur = clamp((v.revs-0.25)*3,0,1); vq.setFromAxisAngle(Z_AXIS, v.prop);
      vm2.compose(vp.set(0,1.18,1.90), vq, vs.setScalar(1)).premultiply(vm); if(blur<0.98 || v.wreck) fleet.prop.add(vm2,v,false); if(blur>0.05 && !v.wreck) fleet.disc.add(vm2,v);
    }
    if(away<120*120 && v.high<1.4){ // the dark ground below
      const l = p.kind==='plane' ? 5.4 : (p.front0-p.back0)*1.22, w = p.kind==='plane' ? 2.2 : p.half[0]*2.75; vp.copy(v.pos).addScaledVector(v.up,0.04-Math.max(0,v.high)).addScaledVector(v.ahead,p.kind==='plane' ? -0.6 : (p.front0+p.back0)/2); vm2.compose(vp, v.quat, vs.set(w,1,l)); fleet.under.add(vm2,v);
    }
  }
  for(const k in fleet) fleet[k].done();
}
function newVehicle(key, x, z, yaw, colour){ // yaw: like everybody's, 0 looks towards -z
  const plan = VEHICLES[key], v = { plan, kind:plan.kind, pos:V3(x,getGroundY(x,z),z), yaw, pitch:0, roll:0, quat:new THREE.Quaternion(), up:V3(0,1,0), ahead:V3(0,0,-1), left:V3(-1,0,0), vel:V3(), steer:0, spin:0, hang:[0,0,0,0], hp:plan.hp, burnt:0, colour:paintOf(colour ?? pick(plan.colours)),
    driver:null, gas:0, turn:0, hand:false, trigger:false, aimYaw:yaw, aimPitch:0, speed:0, heat:0, slip:0, far:0, sway:0, dive:0, rate:0, awake:0, flooded:false, wreck:false, gone:false, revs:0, prop:rand(0,3), high:0, onGround:true, still:0, smoke:0, bump:0, hits:new Map(), index:vehicles.length };
  vehicles.push(v); restVehicle(v); return v;
}
