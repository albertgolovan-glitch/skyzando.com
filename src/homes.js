/* =======================================================================
   BUILDINGS, part 6: drawing them. Houses that stand together are drawn together, rooms only from near by
======================================================================= */
const INSIDE_MATERIALS = {};
for(const name in WALL_MATERIALS){
  const out = WALL_MATERIALS[name], m = INSIDE_MATERIALS[name] = out.clone();
  out.shadowSide = THREE.FrontSide; // the sunny side of a wall throws the shadow, so the rooms behind it stay dim
  if(name!=='glow') m.onBeforeCompile = sh=>{ // daylight that has bounced around a room comes from everywhere
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
      irradiance = vec3(1.22, 1.12, 0.98)*(1.+0.12*dot(normal, (viewMatrix*vec4(0., 1., 0., 0.)).xyz));`);
  };
}
const hamlets = [];
for(const h of houses){
  const off = p=>placeDist(p,h.x,h.z)-p.r, place = PLACES.reduce((a,b)=>off(b)<off(a) ? b : a);
  let g = hamlets.find(g=>g.place===place);
  if(!g) hamlets.push(g = { place, x:0, z:0, r:0, houses:[], outside:new Paint(), inside:new Paint() });
  g.houses.push(h);
}
for(const g of hamlets){
  for(const h of g.houses){
    g.x += h.x/g.houses.length; g.z += h.z/g.houses.length;
    g.outside.place(h.x,h.y,h.z,h.turn,h.m<0); g.inside.place(h.x,h.y,h.z,h.turn,h.m<0);
    PLANS[h.plan.name](new Kit(h.look,g.outside,g.inside));
  }
  g.r = Math.max(...g.houses.map(h=>Math.hypot(h.x-g.x,h.z-g.z)+h.plan.reach));
  if(g.place.name==='Marrowgate') paveStreets(g.outside, g.place.y);
  g.rooms = new THREE.Group(); g.rooms.matrixAutoUpdate = false;
  for(const m of g.inside.meshes(INSIDE_MATERIALS)){ m.castShadow = false; g.rooms.add(m); }
  const walls = g.outside.meshes(WALL_MATERIALS); worldGroup.add(...walls, g.rooms); g.trims = walls.filter(m=>['plain','glow','boards','stone'].some(n=>m.material===WALL_MATERIALS[n])); g.near = true;
  delete g.outside; delete g.inside;
}
function paveStreets(paint, y){ // cobbles between kerb stones, and street lamps
  paint.place(0,y,0,0,false);
  const k = new Kit(LOOKS.cream,paint,paint), kerb = (axis,a,b,c)=>{ for(let p=a;p<b-0.05;p+=1.5){ const q = Math.min(b,p+1.5)-0.03, t = rand(0.86,1.08), r = axis==='x' ? [p,q,c-0.14,c+0.14] : [c-0.14,c+0.14,p,q]; k.draw('stone',r[0],r[1],-0.2,0.11,r[2],r[3],{ faces:'lrfbu', tint:[1.1*t,1.07*t,1.02*t], shade:[0.7,1] }); } };
  for(const [x0,x1,z0,z1] of STREETS) for(let x=x0;x<x1;x+=6) for(let z=z0;z<z1;z+=6) k.draw('cobble',x,Math.min(x1,x+6),0,0.03,z,Math.min(z1,z+6),{ faces:'u' });
  kerb('x',45,86,24); kerb('x',91,135.5,24); kerb('x',45,67,32); kerb('x',91,135.5,32); kerb('z',-17,24,86); kerb('z',-17,24,91); kerb('z',32,56,67); kerb('z',32,56,91); kerb('x',67,91,56);
  for(const [x,z] of [[53.5,23.4],[69,23.4],[84.8,22.6],[104.5,23.4],[120,23.4],[50,32.6],[92.3,33],[110,32.6],[127,32.6],[68.3,54.7],[89.7,54.7],[92.2,2]]){
    k.round('plain',x,z,0,0.5,0.16,0.09,8,IRON,false); k.round('plain',x,z,0.5,3.1,0.055,0.045,8,IRON,false); k.round('plain',x,z,3.1,3.2,0.05,0.17,8,IRON);
    k.round('glow',x,z,3.2,3.55,0.1,0.15,6,[1,0.9,0.66],false); k.round('plain',x,z,3.55,3.8,0.22,0.03,6,IRON);
    const e = { x, z, radius:0.12, height:3.6, post:true }; obstacles.push(e); gridInsert(e); markCover(x-1,x+1,z-1,z+1,1);
  }
}

/* ---- doors: they swing away from whoever walks up to them, and stay open: a sign that somebody has been here ---- */
const doorways = [];
for(const h of houses) h.plan.doors.forEach((d,i)=>{
  const along = d.axis==='x', p = outOf(h, along?d.at-d.w/2+0.03:d.c, along?d.c:d.at-d.w/2+0.03), q = outOf(h, along?d.at:d.c, along?d.c:d.at);
  doorways.push({ h, i, d, x:p.x, y:h.y+d.y+0.01, z:p.z, turn:Math.atan2(-(q.z-p.z),q.x-p.x), way:0 });
});
const doorMesh = (()=>{
  const paint = new Paint(), k = new Kit(LOOKS.cream,paint,paint), T = 0.03;
  k.draw('planks',0,1,0,1,-T,T,{ faces:'lrfbu', turn:true }); // one metre wide and high; every door stretches it
  const g = paint.meshes(WALL_MATERIALS)[0].geometry, uv = g.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i, uv.getY(i)*2.2, uv.getX(i)*1.3); // boards upright
  const bars = new Paint(), b = new Kit(LOOKS.cream,bars,bars); for(const s of [-1,1]) for(const y of [0.12,0.52,0.84]) b.trim(0.02,0.98,y,y+0.05,s>0?T:-T-0.015,s>0?T+0.015:-T,[0.6,0.6,0.6]);
  for(const s of [-1,1]) b.trim(0.87,0.93,0.42,0.47,s>0?T:-T-0.07,s>0?T+0.07:-T,[0.12,0.12,0.13]);
  const e = bars.meshes(WALL_MATERIALS)[0].geometry, out = [[g,WALL_MATERIALS.planks],[e,WALL_MATERIALS.plain]].map(([geo,mat])=>{ const m = new THREE.InstancedMesh(geo,mat,doorways.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; worldGroup.add(m); return m; });
  const c = new THREE.Color(); doorways.forEach((w,i)=>{ c.setRGB(...visible(w.h.look.door)); out[0].setColorAt(i,c); out[1].setColorAt(i,c); });
  return out;
})();
const hinge = new THREE.Object3D();
function placeDoor(w, n){
  hinge.position.set(w.x,w.y,w.z); hinge.rotation.set(0,w.turn+w.way*smooth(w.h.doors[w.i])*1.62,0); hinge.scale.set(w.d.w-0.06,w.d.h-0.05,1); hinge.updateMatrix();
  for(const m of doorMesh){ m.setMatrixAt(n,hinge.matrix); m.instanceMatrix.needsUpdate = true; }
}
doorways.forEach(placeDoor);
const swinging = new Set();
function updateDoors(dt){
  for(const f of allFighters()){
    if(!f.alive || f.air) continue;
    for(const h of housesNear(f.position.x,f.position.z)) h.plan.doors.forEach((d,i)=>{
      if(h.doors[i]>0) return;
      const p = into(h,f.position.x,f.position.z,pa), along = d.axis==='x' ? p.x : p.z, across = (d.axis==='x' ? p.z : p.x)-d.c;
      if(Math.abs(across)>1.35 || Math.abs(along-d.at)>d.w/2+0.35 || Math.abs(f.position.y-h.y-d.y)>1.3) return;
      const w = doorways.find(w=>w.h===h && w.i===i);
      w.way = (f.position.x-w.x)*-Math.sin(w.turn)+(f.position.z-w.z)*-Math.cos(w.turn)>0 ? -1 : 1;
      h.doors[i] = 0.01; swinging.add(w);
      const vol = f.isPlayer ? 1 : spatialVolume(f.position)**2*0.8; if(vol>0.02) playDoor(vol);
    });
  }
  for(const w of swinging){ const v = w.h.doors[w.i] = Math.min(1,w.h.doors[w.i]+dt*5.5); placeDoor(w,doorways.indexOf(w)); if(v>=1) swinging.delete(w); }
}

/* ---- window glass: mirrors the sky from afar, clear from near by, and it breaks ---- */
const glazing = [];
for(const h of houses) h.plan.panes.forEach((q,i)=>{ const c = outOf(h,q.axis==='x'?q.at:q.c,q.axis==='x'?q.c:q.at); glazing.push({ h, i, q, x:c.x, y:h.y+(q.y0+q.y1)/2, z:c.z, turn:h.turn+(q.axis==='x'?0:Math.PI/2) }); });
const glassMesh = (()=>{
  const mat = new THREE.ShaderMaterial({
    uniforms:{ ...skyUniforms, uFog:{ value:HAZE }, uDense:fogDense, uClouds:{ value:cloudMap } }, transparent:true, depthWrite:false, side:THREE.DoubleSide,
    vertexShader:'varying vec3 vAt, vN; void main(){ vec4 w = modelMatrix*instanceMatrix*vec4(position, 1.); vAt = w.xyz; vN = normalize(mat3(instanceMatrix)*vec3(0., 0., 1.)); gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader:SKY_GLSL+`uniform sampler2D uClouds; uniform vec3 uFog; uniform float uDense; varying vec3 vAt, vN;
    void main(){
      vec3 v = cameraPosition-vAt; float d = length(v); v /= d;
      vec3 n = normalize(vN+vec3(sin(vAt.y*5.+vAt.x*2.), cos(vAt.x*4.+vAt.z*3.), 0.)*0.012); if(dot(n, v)<0.) n = -n;
      vec3 r = reflect(-v, n); float f = 0.05+0.95*pow(1.-max(dot(n, v), 0.), 4.), far = smoothstep(14., 62., d);
      vec3 sky = r.y>0. ? skyColour(r) : mix(uHaze*0.6, vec3(0.22, 0.25, 0.16), min(1., -r.y*4.));
      vec3 c = mix(vec3(0.075, 0.09, 0.105), sky, max(f, 0.30)*0.9);
      float fog = 1.-exp(-uDense*uDense*d*d);
      gl_FragColor = vec4(mix(c, uFog, fog), mix(0.10+f*0.7, 1., far));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),mat,glazing.length); m.frustumCulled = false; m.renderOrder = 2;
  glazing.forEach((g,n)=>{ hinge.position.set(g.x,g.y,g.z); hinge.rotation.set(0,g.turn,0); hinge.scale.set(g.q.w,g.q.y1-g.q.y0,1); hinge.updateMatrix(); m.setMatrixAt(n,hinge.matrix); });
  worldGroup.add(m); return m;
})();
function breakPane(h, i, dx, dy, dz){ // dx, dy, dz: the way it was hit
  if(!h.panes[i]) return;
  h.panes[i] = false;
  const n = glazing.findIndex(g=>g.h===h && g.i===i), g = glazing[n], at = new THREE.Vector3(g.x,g.y,g.z), l = Math.hypot(dx,dy,dz)||1;
  glassMesh.setMatrixAt(n,hinge.matrix.makeScale(0,0,0)); glassMesh.instanceMatrix.needsUpdate = true;
  spawnShards(at, g.turn, g.q.w, g.q.y1-g.q.y0, dx/l, dy/l, dz/l);
  const vol = spatialVolume(at); if(vol>0.02) playGlass(vol*vol);
}
function breakGlass(ax, ay, az, bx, by, bz){ // a shot from a to b goes through every window on its way
  const dx = bx-ax, dz = bz-az, len2 = dx*dx+dz*dz || 1e-9;
  for(const h of houses){
    const t = clamp(((h.x-ax)*dx+(h.z-az)*dz)/len2,0,1), ex = ax+dx*t-h.x, ez = az+dz*t-h.z;
    if(ex*ex+ez*ez>h.plan.reach**2 || !h.plan.panes.length) continue;
    const a = into(h,ax,az,pa), b = into(h,bx,bz,pb);
    h.plan.panes.forEach((q,i)=>{
      if(!h.panes[i]) return;
      const x = q.axis==='x', a0 = (x?a.z:a.x)-q.c, b0 = (x?b.z:b.x)-q.c; if(a0*b0>0 || a0===b0) return;
      const k = a0/(a0-b0), p = lerp(x?a.x:a.z,x?b.x:b.z,k), y = lerp(ay,by,k)-h.y;
      if(Math.abs(p-q.at)<q.w/2 && y>q.y0 && y<q.y1) breakPane(h,i,dx,by-ay,dz);
    });
  }
}
function breakThrough(f){ // somebody jumps through a window
  const v = f.position; if(f.grounded && Math.abs(f.vel.x)+Math.abs(f.vel.z)<0.5) return;
  for(const h of housesNear(v.x,v.z)) h.plan.panes.forEach((q,i)=>{
    if(!h.panes[i]) return;
    const p = into(h,v.x,v.z,pa), x = q.axis==='x', y = v.y-h.y;
    if(Math.abs((x?p.z:p.x)-q.c)<0.42 && Math.abs((x?p.x:p.z)-q.at)<q.w/2+0.1 && y+1.6>q.y0+0.1 && y+0.3<q.y1) breakPane(h,i,f.vel.x,0,f.vel.z);
  });
}
const TRIMS_FROM = touchDevice ? 210 : 330;
function updateHouses(dt){ // every frame: doors in motion, and the rooms near the camera
  updateDoors(dt);
  const c = camera.position;
  for(const g of hamlets){
    const d = Math.hypot(c.x-g.x,c.z-g.z)-g.r, near = d<TRIMS_FROM*(zoomed ? 2.5 : 1); g.rooms.visible = d<95 && c.y<g.place.y+70;
    if(near!==g.near){ g.near = near; for(const m of g.trims) m.visible = near; }
  }
  const far = (zoomed ? 2.5 : 1)*(touchDevice ? 85 : 130); for(const o of groundItems) o.mesh.visible = Math.abs(o.x-c.x)<far && Math.abs(o.z-c.z)<far && c.y-o.y<far; // what lies about can only be made out from near
}
