/* =======================================================================
   TREES, BUSHES, ROCKS AND GRASS
======================================================================= */
// Leaves are painted on cards: one picture for the colours, one for the outlines. Left: a cluster of leaves, right: a fir branch, below: bark
const foliage = (()=>{
  const S = 1024, c = newCanvas(S), a = newCanvas(S), x = c.getContext('2d'), m = a.getContext('2d');
  x.fillStyle = '#4f6b2c'; x.fillRect(0,0,512,512); x.fillStyle = '#2f4a2a'; x.fillRect(512,0,512,512); m.fillStyle = '#000'; m.fillRect(0,0,S,512); m.fillStyle = '#fff'; m.fillRect(0,512,S,512);
  const leaf = (px,py,r,l,w,k)=>{
    for(const [t,st] of [[x,`rgb(${tone([104,136,58],k)})`],[m,'#fff']]){ t.save(); t.translate(px,py); t.rotate(r); t.fillStyle = st; t.beginPath(); t.moveTo(0,0); t.quadraticCurveTo(l*0.45,-w,l,0); t.quadraticCurveTo(l*0.45,w,0,0); t.fill(); if(t===x){ t.strokeStyle = `rgba(${tone([150,170,95],k)},0.7)`; t.lineWidth = 1.2; t.beginPath(); t.moveTo(2,0); t.lineTo(l*0.9,0); t.stroke(); } t.restore(); }
  };
  for(let i=0;i<8;i++){ const r = i/8*6.283+rand(-0.3,0.3), l = rand(120,205); for(const [t,st] of [[x,'#5a4630'],[m,'#fff']]){ t.strokeStyle = st; t.lineWidth = 4; t.beginPath(); t.moveTo(256,256); t.lineTo(256+Math.cos(r)*l,256+Math.sin(r)*l); t.stroke(); } }
  for(let i=0;i<330;i++){ const r = Math.random()*6.283, d = Math.sqrt(Math.random())*205*(0.82+0.18*Math.sin(r*5+1)), deep = i/330; leaf(256+Math.cos(r)*d, 256+Math.sin(r)*d, r+rand(-1.1,1.1), rand(26,44), rand(8,13), lerp(0.55,1.18,deep)*rand(0.88,1.12)); }
  // fir branch: grows from the left edge to the right
  const twig = (x0,y0,x1,y1,l,k)=>{
    const n = Math.hypot(x1-x0,y1-y0)/2.1, dir = Math.atan2(y1-y0,x1-x0);
    for(let i=0;i<n;i++){ const t = i/n, px = lerp(x0,x1,t), py = lerp(y0,y1,t); for(const s of [-1,1]){ const r = dir+s*rand(0.55,1.05), q = l*rand(0.75,1.1)*(1-t*0.35), v = k*rand(0.7,1.25); for(const [ctx,st,w] of [[x,`rgb(${tone([62,92,54],v)})`,3],[m,'#fff',4.2]]){ ctx.strokeStyle = st; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px+Math.cos(r)*q,py+Math.sin(r)*q); ctx.stroke(); } } }
    for(const [ctx,st] of [[x,'#4a3a28'],[m,'#fff']]){ ctx.strokeStyle = st; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke(); }
  };
  x.save(); m.save(); for(const t of [x,m]){ t.beginPath(); t.rect(514,2,508,508); t.clip(); }
  for(let i=0;i<11;i++){ const t = 0.04+i*0.083, px = 524+t*462, l = 222*Math.pow(1-t*0.8,1.1); for(const s of [-1,1]) twig(px,256,px+l*0.74,256+s*l*0.84,27,0.85+i*0.03); }
  twig(520,256,994,256,30,1.1); x.restore(); m.restore();
  // bark: oak, fir, birch
  for(const [x0,base,dark,light] of [[0,[104,84,64],[52,40,30],[142,120,96]],[256,[96,70,54],[46,32,25],[134,100,78]],[512,[206,202,192],[52,48,46],[236,234,226]]]){
    x.save(); x.beginPath(); x.rect(x0,512,256,512); x.clip(); x.fillStyle = `rgb(${base})`; x.fillRect(x0,512,256,512);
    for(let i=0;i<(x0===512?90:520);i++){ const px = x0+Math.random()*256, py = 512+Math.random()*512; x.strokeStyle = `rgba(${Math.random()<0.6?dark:light},${rand(0.25,0.75)})`; x.lineWidth = rand(1,x0===512?5:4.5); x.beginPath(); x.moveTo(px,py); if(x0===512) x.lineTo(px+rand(10,60),py+rand(-2,2)); else x.bezierCurveTo(px+rand(-7,7),py+20,px+rand(-7,7),py+40,px+rand(-9,9),py+rand(40,110)); x.stroke(); }
    x.restore();
  }
  // a palm leaf, growing upwards in the last quarter
  x.fillStyle = '#5d7434'; x.fillRect(768,512,256,512); m.fillStyle = '#000'; m.fillRect(768,512,256,512);
  for(let i=0;i<150;i++){ const s = i%2 ? 1 : -1, q = i/150, y = 1004-q*462, l = lerp(118,34,q*q)*Math.min(1,0.35+q*5)*rand(0.86,1.05), k = rand(0.72,1.2), up = lerp(0.55,1.15,q)*l; for(const [ctx,st] of [[x,`rgb(${tone([112,138,62],k)})`],[m,'#fff']]){ ctx.fillStyle = st; ctx.beginPath(); ctx.moveTo(896,y+4); ctx.quadraticCurveTo(896+s*l*0.55,y-up*0.62,896+s*l,y-up*0.62+l*0.16); ctx.quadraticCurveTo(896+s*l*0.5,y-up*0.42,896,y-3); ctx.fill(); } }
  for(const [ctx,st] of [[x,'#a08a4c'],[m,'#fff']]){ ctx.strokeStyle = st; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(896,1022); ctx.lineTo(896,530); ctx.stroke(); }
  const map = new THREE.CanvasTexture(c), alphaMap = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = alphaMap.anisotropy = 4;
  return { map, alphaMap };
})();
const SWAY_GLSL = 'uniform float uWind; attribute float sway;\n';
function leafMaterial(tex, o={}, dyed=false){ // dyed: the tint alone gives the colour (blossom, autumn leaves) // cards seen from both sides, lit as one round crown, moving in the wind
  const mat = new THREE.MeshLambertMaterial({ map:tex.map, alphaMap:tex.alphaMap, alphaTest:0.5, side:THREE.DoubleSide, vertexColors:true, ...o });
  mat.customProgramCacheKey = ()=>'leaves'+dyed;
  mat.onBeforeCompile = sh=>{
    sh.uniforms.uWind = windTime; sh.uniforms.uSeason = { value:seasonMap };
    sh.vertexShader = SWAY_GLSL+SNOW_VERTEX+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 root = vec3(0.);
      #ifdef USE_INSTANCING
        root = instanceMatrix[3].xyz;
      #endif
      float gust = sin(uWind*1.25+root.x*0.13+root.z*0.09)+0.45*sin(uWind*2.9+root.x*0.5+position.y*0.8);
      transformed.x += sway*gust*0.10; transformed.z += sway*cos(uWind*1.05+root.z*0.17)*0.07; transformed.y += sway*sin(uWind*3.1+position.x*2.3+position.z*1.7)*0.025;
      snowAt(transformed, normal);${dyed ? `
      if(uv.y<0.5 && uv.x<0.75) vColor.xyz = color*0.8;` : ''}`); // bark keeps its own colour
    sh.fragmentShader = SNOW_FRAGMENT+sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))
      .replace('#include <alphatest_fragment>',`vec2 tx = vMapUv*1024., dx = dFdx(tx), dy = dFdy(tx); // keeps far trees as full as near ones
      diffuseColor.a *= 1.+max(0., 0.5*log2(max(dot(dx,dx), dot(dy,dy))))*0.32;
      #include <alphatest_fragment>`)
      .replace('#include <map_fragment>',dyed ? `#include <map_fragment>
      if(vMapUv.y>0.5) diffuseColor.rgb = vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))*4.3);` : '#include <map_fragment>')
      .replace('#include <color_fragment>',`#include <color_fragment>
      { vec3 face = normalize(cross(dFdx(vSnowAt), dFdy(vSnowAt))); float lum = dot(texture2D(map, vMapUv).rgb, vec3(3., 6., 1.));
        float s = vSnow*smoothstep(0.0, 0.8, face.y*0.8+(min(lum, 1.6)-0.8)*1.1+(vMapUv.y<0.5 ? -0.2 : 0.12)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.69, 0.79)*(0.42+min(lum, 1.15)*0.62), s*0.92); }`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vec3('+(dyed ? '0.13, 0.12, 0.10' : '0.10, 0.12, 0.04')+');'); // light shining through the leaves
  };
  return mat;
}
class Plant { // collects tubes and cards into one geometry
  constructor(){ this.pos = []; this.nor = []; this.uv = []; this.col = []; this.sway = []; this.idx = []; }
  tube(pts, sides, u0, tint=1){ // pts: [x,y,z,radius]; u0: which bark
    const base = this.pos.length/3, rows = pts.length;
    pts.forEach(([x,y,z,r],k)=>{ for(let i=0;i<=sides;i++){ const a = i/sides*Math.PI*2; this.pos.push(x+Math.cos(a)*r,y,z+Math.sin(a)*r); this.nor.push(Math.cos(a),0.1,Math.sin(a)); this.uv.push((u0+4+i/sides*248)/1024, 0.5-(k/(rows-1))*0.49); const v = tint*(k ? 1 : 0.7); this.col.push(v,v,v); this.sway.push(Math.max(0,y-1.5)*0.05); } });
    for(let k=0;k<rows-1;k++) for(let i=0;i<sides;i++){ const a = base+k*(sides+1)+i, b = a+sides+1; this.idx.push(a,b,a+1,b,b+1,a+1); }
  }
  card(p, right, up, uv, normalAt, shade, sway){ // p: middle of the lower edge if up goes one way; corners p±right, p±right+up
    const base = this.pos.length/3, [u0,v0,u1,v1] = uv;
    [[-1,0,u0,v0],[1,0,u1,v0],[1,1,u1,v1],[-1,1,u0,v1]].forEach(([a,b,u,v])=>{
      const q = [p[0]+right[0]*a+up[0]*b, p[1]+right[1]*a+up[1]*b, p[2]+right[2]*a+up[2]*b], n = normalAt(q), l = Math.hypot(...n), k = shade(q);
      this.pos.push(...q); this.nor.push(n[0]/l,n[1]/l,n[2]/l); this.uv.push(u,v); this.col.push(k,k,k); this.sway.push(sway);
    });
    this.idx.push(base,base+1,base+2,base,base+2,base+3);
  }
  geometry(){
    const g = new THREE.BufferGeometry(); for(const [n,a,s] of [['position',this.pos,3],['normal',this.nor,3],['uv',this.uv,2],['color',this.col,3],['sway',this.sway,1]]) g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));
    g.setIndex(this.idx); return g;
  }
}
const LEAF_UV = [0.004,0.504,0.496,0.996], FIR_UV = [0.502,0.504,0.998,0.996];
function crown(plant, centres, size, middle, low, high, cards, uv=LEAF_UV){ // clumps of leaf cards around the given points [x,y,z,radius]
  const normalAt = q=>[q[0]-middle[0],(q[1]-middle[1])*0.8+0.9,q[2]-middle[2]], shade = q=>lerp(0.62,1.12,clamp((q[1]-low)/(high-low),0,1))*clamp(0.72+Math.hypot(q[0]-middle[0],q[2]-middle[2])*0.13,0.7,1.05);
  for(const [cx,cy,cz,r] of centres) for(let i=0;i<cards;i++){
    const a = Math.random()*6.283, t = Math.acos(rand(-1,1)), d = r*rand(0.55,1), px = cx+Math.sin(t)*Math.cos(a)*d, py = cy+Math.cos(t)*d*0.8, pz = cz+Math.sin(t)*Math.sin(a)*d, s = size*rand(0.8,1.2);
    const b = Math.random()*6.283, e = rand(-0.9,0.9), right = [Math.cos(b)*s,Math.sin(e)*s*0.4,Math.sin(b)*s], tilt = rand(-0.7,0.7), up = [-Math.sin(b)*Math.sin(tilt)*2*s,Math.cos(tilt)*2*s,Math.cos(b)*Math.sin(tilt)*2*s];
    plant.card([px-up[0]/2,py-up[1]/2,pz-up[2]/2],right,up,uv,normalAt,shade,0.8);
  }
}
function broadleaf(bark, h, spread, far=false){ // far: how it looks from a distance, with a third of the leaves, each three times as big
  const p = new Plant(), bend = far ? [0,0] : [rand(-0.25,0.25),rand(-0.25,0.25)], top = h*0.62, at = (y,r)=>[bend[0]*Math.sin(y/h*2.2),y,bend[1]*Math.sin(y/h*2.6),r];
  p.tube(far ? [at(-0.6,0.36),at(top,0.15)] : [at(-0.6,0.42),at(0.25,0.31),at(1.4,0.25),at(top*0.7,0.2),at(top,0.13)],far ? 4 : 8,bark);
  const clumps = [[bend[0],h*0.84,bend[1],spread*0.55]];
  for(let i=0;i<6;i++){ const a = i/6*6.283+rand(-0.4,0.4), y0 = top*rand(0.6,0.95), l = spread*rand(0.5,0.78), y1 = h*rand(0.52,0.76), s = at(y0,0); if(!far) p.tube([[s[0],y0,s[2],0.1],[s[0]+Math.cos(a)*l*0.5,lerp(y0,y1,0.6),s[2]+Math.sin(a)*l*0.5,0.07],[s[0]+Math.cos(a)*l,y1,s[2]+Math.sin(a)*l,0.03]],5,bark); clumps.push([s[0]+Math.cos(a)*l,y1+0.25,s[2]+Math.sin(a)*l,spread*rand(0.4,0.52)]); }
  crown(p, clumps, far ? 1.36 : 0.82, [bend[0],h*0.62,bend[1]], h*0.42, h, far ? 3 : 9);
  return p.geometry();
}
function fir(h, far=false){
  const p = new Plant(); p.tube(far ? [[0,-0.6,0,0.28],[0,h*0.95,0,0.03]] : [[0,-0.6,0,0.32],[0,0.3,0,0.24],[0,h*0.5,0,0.14],[0,h*0.98,0,0.02]],far ? 3 : 7,256,0.9);
  const n = far ? 26 : 64, low = h*0.17;
  for(let i=0;i<n;i++){ // branches wind up the trunk, shorter and steeper towards the top
    const t = i/(n-1), y = lerp(low,h*0.94,Math.pow(t,0.86))+rand(-0.12,0.12), a = i*2.4+rand(-0.25,0.25), l = lerp(h*0.265,0.42,Math.pow(t,0.9))*rand(0.8,1.12)*(t<0.06 ? 0.7 : 1), droop = lerp(0.34,-0.5,t*t)+rand(-0.1,0.1), ca = Math.cos(a), sa = Math.sin(a), w = l*(far ? 0.78 : 0.44);
    const normalAt = v=>[v[0],0.55+(v[1]-y+0.5)*0.7,v[2]], shade = v=>lerp(0.42,1.08,clamp(Math.hypot(v[0],v[2])/(l*0.9+0.1),0,1))*lerp(0.8,1.15,t);
    if(far){ p.card([0,y,0],[-sa*w,0,ca*w],[ca*l*Math.cos(droop+0.16),-Math.sin(droop+0.16)*l,sa*l*Math.cos(droop+0.16)],[0,0,1,1],normalAt,shade,0.2); const base = p.pos.length/3-4; [[0,1],[0,3],[2,3],[2,1]].forEach(([u,v],c)=>{ p.uv[(base+c)*2] = FIR_UV[u]; p.uv[(base+c)*2+1] = FIR_UV[v]; }); }
    else for(const roll of [0.5,-0.5]){ // two leaning cards per branch: it looks full from every side. The outer half bends down
      const right = [-sa*w*Math.cos(roll),Math.sin(roll)*w,ca*w*Math.cos(roll)]; let from = [0,y,0], u = FIR_UV[0];
      for(const [part,bend] of [[0.5,0],[0.5,0.32]]){
        const d = droop+bend, q = l*part, up = [ca*q*Math.cos(d),-Math.sin(d)*q,sa*q*Math.cos(d)], base = p.pos.length/3, u1 = u+(FIR_UV[2]-FIR_UV[0])*part;
        p.card(from,right,up,[0,0,1,1],normalAt,shade,0.2+(1-t)*0.35+(bend ? 0.2 : 0));
        [[u,FIR_UV[1]],[u,FIR_UV[3]],[u1,FIR_UV[3]],[u1,FIR_UV[1]]].forEach(([pu,pv],c)=>{ p.uv[(base+c)*2] = pu; p.uv[(base+c)*2+1] = pv; }); // the branch grows outwards
        from = from.map((v,c)=>v+up[c]); u = u1;
      }
    }
  }
  return p.geometry();
}
function shrub(far=false){
  const p = new Plant(); crown(p, [[0,0.62,0,0.62],[0.55,0.45,0.25,0.5],[-0.5,0.42,0.3,0.5],[0.05,0.42,-0.55,0.52]], far ? 0.76 : 0.5, [0,0.1,0], 0, 1.3, far ? 2 : 6);
  return p.geometry();
}

function bare(h, far=false){ // a tree without leaves: every branch splits twice
  const p = new Plant(), limb = (x,y,z,yaw,lift,l,r,depth)=>{
    const ex = x+Math.cos(yaw)*Math.cos(lift)*l, ey = y+Math.sin(lift)*l, ez = z+Math.sin(yaw)*Math.cos(lift)*l;
    p.tube([[x,y,z,r],[lerp(x,ex,0.5)+rand(-0.06,0.06)*l,lerp(y,ey,0.5),lerp(z,ez,0.5)+rand(-0.06,0.06)*l,r*0.8],[ex,ey,ez,r*0.55]],far ? 3 : depth>1 ? 6 : 4,0,0.85);
    if(depth>0) for(let i=0, n=depth>1 ? 3 : 2+(Math.random()<0.5 ? 1 : 0);i<n;i++) limb(ex,ey,ez,yaw+(i-(n-1)/2)*rand(0.8,1.3)+rand(-0.3,0.3),clamp(lift+rand(-0.45,0.25),0.05,1.3),l*rand(0.55,0.78),r*0.55,depth-1);
  };
  p.tube([[0,-0.6,0,0.30],[0,0.3,0,0.22],[rand(-0.1,0.1),h*0.38,rand(-0.1,0.1),0.16]],far ? 4 : 7,0,0.85);
  for(let i=0;i<5;i++) limb(0,h*(0.30+i*0.035),0,i*2.4+rand(-0.3,0.3),rand(0.5,0.95),h*rand(0.24,0.32),0.11,far ? 1 : 2);
  return p.geometry();
}
const PALM_UV = [0.755,0.004,0.995,0.496];
function palm(h, far=false){ // a bent trunk with rings and a crown of long leaves
  const p = new Plant(), lean = rand(0.7,1.5), at = t=>[lean*t*t,h*t], trunk = [[0,-0.6,0,0.30]], n = far ? 3 : 11;
  for(let i=0;i<=n;i++){ const t = i/n, [x,y] = at(t); trunk.push([x,y,0,lerp(0.24,0.13,t)*(far ? 1 : i%2 ? 0.94 : 1.1)]); } p.tube(trunk,far ? 4 : 8,256,1.25);
  const [tx,ty] = at(1), leaves = far ? 9 : 15;
  for(let i=0;i<leaves;i++){
    const a = i*2.4+rand(-0.2,0.2), high = i/leaves, l = rand(2.5,3.1), w = 0.62, ca = Math.cos(a), sa = Math.sin(a), right = [-sa*w,0,ca*w]; let from = [tx,ty,0], d = lerp(0.12,-1.0,high);
    const normalAt = v=>[v[0]-tx,1.3+(v[1]-ty)*0.5,v[2]], shade = v=>lerp(0.72,1.12,clamp((v[1]-ty+1.4)/2.4,0,1)), bends = far ? 2 : 3;
    for(let k=0;k<bends;k++){ const q = l/bends, up = [ca*q*Math.cos(d),-Math.sin(d)*q,sa*q*Math.cos(d)], v = lerp(PALM_UV[1],PALM_UV[3],k/bends), v1 = lerp(PALM_UV[1],PALM_UV[3],(k+1)/bends); p.card(from,right,up,[PALM_UV[0],v,PALM_UV[2],v1],normalAt,shade,0.35+k*0.35); from = from.map((c,e)=>c+up[e]); d += lerp(0.42,0.62,high)*3/bends; }
  }
  return p.geometry();
}

// --- Generic placement helper (rejection sampling, keeps off water, roads, houses and obstacles) ---
function tryPlace(cx, cz, radius, minDist, avoidWater){
  for(let tries=0; tries<26; tries++){
    const a = Math.random()*Math.PI*2;
    const d = Math.sqrt(Math.random())*radius;
    const x = cx+Math.cos(a)*d, z = cz+Math.sin(a)*d;
    if(Math.hypot(x,z) > WORLD.spawnRadius-6 || coverAt(x,z)) continue;
    if(avoidWater && Math.hypot(x-LAKE.x,z-LAKE.z) < LAKE.r+14) continue;
    let ok=true;
    for(const o of gridQuery(x,z,minDist)){ if(Math.hypot(o.x-x,o.z-z)<minDist){ ok=false; break; } }
    if(ok) return {x,z};
  }
  return null;
}
const dummy = new THREE.Object3D();
// Many copies of some shapes. Near ones are drawn in full, far ones simply, those outside the picture not at all: sorted out anew whenever the view changes
const NEAR = touchDevice ? 52 : 80, groves = [];
function plantAll(shapes, mat, spots, { place, simple, reach=900, shadow=true }={}){ // spots are {x, z, s, tint}; simple: the same shapes for far away
  shapes.forEach((geo,n)=>{
    const mine = spots.filter((_,i)=>i%shapes.length===n), N = mine.length; if(!N) return;
    const at = new Float32Array(N*4), all = new Float32Array(N*16), tint = new Float32Array(N*3); geo.computeBoundingSphere(); const ball = geo.boundingSphere;
    mine.forEach((p,i)=>{ dummy.position.set(p.x, getGroundY(p.x,p.z), p.z); dummy.rotation.set(0, Math.random()*Math.PI*2, 0); dummy.scale.setScalar(p.s); if(place) place(dummy,p); dummy.updateMatrix(); dummy.matrix.toArray(all,i*16); p.tint.toArray(tint,i*3); at.set([p.x,dummy.position.y+ball.center.y*p.s,p.z,(ball.radius+Math.hypot(ball.center.x,ball.center.z))*p.s*1.1],i*4); });
    const mesh = g=>{ const m = new THREE.InstancedMesh(g, mat, N); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N*3),3); for(const a of [m.instanceMatrix,m.instanceColor]) a.setUsage(THREE.DynamicDrawUsage); m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 0; worldGroup.add(m); return m; };
    const near = mesh(geo), far = simple ? mesh(simple[n%simple.length]) : near; near.castShadow = shadow; groves.push({ N, at, all, tint, near, far, reach });
  });
}
const lastView = { x:1e9, y:0, z:0, q:new THREE.Quaternion(), p:0 }, sides = Array.from({ length:4 }, ()=>new THREE.Plane()), viewM = new THREE.Matrix4(), aheadV = new THREE.Vector3();
function sortPlants(cam){
  const p = cam.matrixWorld.elements, x = p[12], y = p[13], z = p[14], q = cam.quaternion, wide = cam.projectionMatrix.elements[0]+cam.projectionMatrix.elements[5]*10;
  if(Math.hypot(x-lastView.x,y-lastView.y,z-lastView.z)<1.2 && Math.abs(q.dot(lastView.q))>0.99985 && wide===lastView.p) return; // within two degrees: the margin covers it
  lastView.x = x; lastView.y = y; lastView.z = z; lastView.q.copy(q); lastView.p = wide;
  const e = viewM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements; // the four sides of the picture
  [[1,0],[-1,0],[1,1],[-1,1]].forEach(([s,k],i)=>sides[i].setComponents(e[3]+s*e[k],e[7]+s*e[4+k],e[11]+s*e[8+k],e[15]+s*e[12+k]).normalize());
  for(const g of groves){
    let a = 0, b = 0; const { at, all, tint, near, far } = g, one = near===far, nm = near.instanceMatrix.array, nc = near.instanceColor.array, fm = far.instanceMatrix.array, fc = far.instanceColor.array, reach = g.reach*g.reach;
    for(let i=0;i<g.N;i++){
      const px = at[i*4], py = at[i*4+1], pz = at[i*4+2], r = at[i*4+3], d = (px-x)**2+(py-y)**2+(pz-z)**2; if(d>reach) continue;
      const close = d<NEAR*NEAR;
      if(d>1600){ const m = r+1.5+Math.sqrt(d)*0.045; let out = false; for(const s of sides) if(s.normal.x*px+s.normal.y*py+s.normal.z*pz+s.constant<-m){ out = true; break; } if(out && !(close && d<3600)) continue; } // whatever is close by still throws its shadow into the picture
      if(close || one){ for(let k=0;k<16;k++) nm[a*16+k] = all[i*16+k]; nc[a*3] = tint[i*3]; nc[a*3+1] = tint[i*3+1]; nc[a*3+2] = tint[i*3+2]; a++; }
      else { for(let k=0;k<16;k++) fm[b*16+k] = all[i*16+k]; fc[b*3] = tint[i*3]; fc[b*3+1] = tint[i*3+1]; fc[b*3+2] = tint[i*3+2]; b++; }
    }
    for(const [m,n] of one ? [[near,a]] : [[near,a],[far,b]]){ m.count = n; m.visible = n>0; if(!n) continue; for(const [v,s] of [[m.instanceMatrix,16],[m.instanceColor,3]]){ v.clearUpdateRanges(); v.addUpdateRange(0,n*s); v.needsUpdate = true; } }
  }
}
scene.onBeforeRender = (r,s,cam)=>{ if(cam.isPerspectiveCamera) sortPlants(cam); };
const tintOf = (h,s,l)=>new THREE.Color().setHSL(h,s,l).multiplyScalar(1.9);
const seasonsHere = (x,z)=>{ const r = Math.random(); let sum = 0; for(let i=1;i<5;i++){ sum += seasonAt(x,z,i); if(r<sum) return i; } return 0; }; // near a border the trees mix
{ // Trees: every world has its own
  const mat = leafMaterial(foliage), dyed = leafMaterial(foliage, {}, true), firs = [], oaks = [], birches = [], bares = [], blossoms = [], flames = [], palms = [], cacti = [];
  const stand = (list,spot,s,radius,height,tint)=>{ list.push({ ...spot, s, tint }); const e = { x:spot.x, z:spot.z, radius:radius*s, height:height*s }; obstacles.push(e); gridInsert(e); };
  const green = ()=>tintOf(rand(0.16,0.3),rand(0.05,0.28),rand(0.44,0.58)), dye = (list,lo=0.8,hi=1.1)=>new THREE.Color(pick(list)).multiplyScalar(rand(lo,hi)), PINKS = [0xf29dbb,0xf6b4ca,0xf7cfdc,0xee86aa,0xfbe9ee], REDS = [0xd8641c,0xe08a22,0xc23c1a,0xe3a92c,0xb02f1c,0xd2741e];
  const GROW = {
    fir:s=>stand(firs, s, rand(0.75,1.25), 0.3, 9, tintOf(rand(0.25,0.34),rand(0.05,0.2),rand(0.42,0.56))),
    oak:s=>stand(oaks, s, rand(0.8,1.3), 0.36, 7, green()),
    birch:s=>stand(birches, s, rand(0.8,1.15), 0.26, 8, tintOf(rand(0.17,0.24),rand(0.15,0.4),rand(0.52,0.62))),
    bare:s=>stand(bares, s, rand(0.8,1.25), 0.3, 6, new THREE.Color(1,1,1).multiplyScalar(rand(0.75,1.05))),
    dead:s=>stand(bares, s, rand(0.55,0.85), 0.3, 6, new THREE.Color(1.35,1.2,1.0).multiplyScalar(rand(0.9,1.15))),
    blossom:s=>stand(blossoms, s, rand(0.85,1.3), 0.34, 5.6, dye(PINKS)),
    flame:s=>stand(flames, s, rand(0.85,1.3), 0.36, 7, dye(REDS)),
    gold:s=>stand(flames, s, rand(0.75,1.05), 0.32, 7, dye([0xe8bc34,0xdca52a,0xeccb58])),
    palm:s=>stand(palms, s, rand(0.85,1.25), 0.28, 6, tintOf(rand(0.17,0.24),rand(0.1,0.3),rand(0.5,0.6))),
    cactus:s=>stand(cacti, s, rand(0.8,1.35), 0.42, 3, new THREE.Color(1,1,1).multiplyScalar(rand(0.8,1.15))),
  };
  const woods = i=>FOREST_ZONES.filter(f=>worldAt(f.x,f.z)===i), plant = (kind,n,world,zones,gapWide=5)=>{ // n of them somewhere in that world, or in its woods
    let left = n; for(let i=0;i<n*14 && left>0;i++){
      const f = zones && pick(zones), w = WORLDS[world], spot = f ? tryPlace(f.x,f.z,f.r,4.6,true) : tryPlace(world ? w.x*1.12 : 20,world ? w.z*1.12 : 20,world ? 250 : 170,gapWide,true);
      if(!spot || seasonsHere(spot.x,spot.z)!==world || !clearOfHouses(spot.x,spot.z,3.6) || groundSlope(spot.x,spot.z)>0.78) continue;
      if(kind==='palm' && !f && getGroundY(spot.x,spot.z)>9) continue; GROW[kind](spot); left--;
    }
  };
  for(const [kind,n,world,inWoods] of [['fir',14,SUMMER],['oak',62,SUMMER],['birch',24,SUMMER], ['fir',128,WINTER,1],['fir',78,WINTER],['bare',34,WINTER], ['blossom',62,SPRING,1],['blossom',52,SPRING],['oak',30,SPRING],['birch',26,SPRING],
    ['flame',74,AUTUMN,1],['gold',26,AUTUMN,1],['flame',72,AUTUMN],['gold',34,AUTUMN],['fir',26,AUTUMN], ['cactus',84,DESERT],['dead',14,DESERT],['palm',16,DESERT]]) plant(kind,n,world,inWoods && woods(world));
  { const o = PLACES.find(p=>p.pond); plant('palm',19,DESERT,[{ x:o.x, z:o.z, r:o.r+3 }]); }
  const far = [broadleaf(0,7,3.1,true)];
  plantAll([fir(9.6),fir(11)], mat, firs, { simple:[fir(9.6,true),fir(11,true)] }); plantAll([broadleaf(0,7.4,2.9),broadleaf(0,6.6,3.2)], mat, oaks, { simple:far }); plantAll([broadleaf(512,8.2,2.1)], mat, birches, { simple:[broadleaf(512,8.2,2.1,true)] });
  plantAll([broadleaf(0,5.4,3.3),broadleaf(0,6,3.0)], dyed, blossoms, { simple:[broadleaf(0,5.6,3.2,true)] }); plantAll([broadleaf(0,7.4,2.9),broadleaf(512,7.8,2.5)], dyed, flames, { simple:far });
  plantAll([bare(6.4),bare(7.2)], mat, bares, { simple:[bare(6.4,true),bare(7.2,true)] }); plantAll([palm(6.2),palm(7.2)], mat, palms, { simple:[palm(6.2,true),palm(7.2,true)] });
  // Cacti: ribbed columns with arms
  const cactus = arms=>{
    const pos = [], nor = [], col = [], idx = [], column = (pts,r)=>{ const base = pos.length/3, S = 20; pts.forEach(([x,y,z,k],n)=>{ const a = pts[Math.max(0,n-1)], b = pts[Math.min(pts.length-1,n+1)], up = new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(), side = new THREE.Vector3(0,0,1), out = new THREE.Vector3().crossVectors(up,side).normalize(), v = new THREE.Vector3();
      for(let i=0;i<=S;i++){ const t = i/S*Math.PI*2, rib = i%2, q = r*k*(rib ? 0.84 : 1.08); v.copy(out).multiplyScalar(Math.cos(t)).addScaledVector(side,Math.sin(t)); pos.push(x+v.x*q,y+v.y*q,z+v.z*q); const cap = n>pts.length-3 ? 0.9 : 0.05; nor.push(v.x+up.x*cap,v.y+up.y*cap,v.z+up.z*cap); const l = (rib ? 0.55 : 1.15)*lerp(0.75,1.1,clamp(y/3,0,1)); col.push(0.155*l,0.235*l,0.095*l); } });
      for(let k=0;k<pts.length-1;k++) for(let i=0;i<S;i++){ const a = base+k*(S+1)+i, b = a+S+1; idx.push(a,a+1,b,b,a+1,b+1); } };
    const tall = rand(2.9,3.7); column([[0,-0.4,0,0.8],[0,0.4,0,0.95],[0,tall*0.6,0,1.05],[0,tall-0.22,0,0.92],[0,tall-0.06,0,0.6],[0,tall,0,0.05]],0.30);
    for(const [s,y,l] of arms) column([[0,y,0,0.7],[s*0.38,y+0.02,0,0.95],[s*0.66,y+0.14,0,1],[s*0.76,y+0.42,0,1],[s*0.77,y+l*0.7,0,1.02],[s*0.77,y+l-0.12,0,0.85],[s*0.77,y+l,0,0.06]],0.19);
    const g = new THREE.BufferGeometry(); for(const [n,a] of [['position',pos],['normal',nor],['color',col]]) g.setAttribute(n,new THREE.Float32BufferAttribute(a,3)); g.setIndex(idx); return g;
  };
  plantAll([cactus([[1,1.1,1.3],[-1,1.55,1.0]]),cactus([[-1,0.95,1.2]]),cactus([])], new THREE.MeshLambertMaterial({ vertexColors:true, side:THREE.DoubleSide }), cacti);
  // Bushes: they hide you, but stop nothing
  const shrubs = [], bright = [];
  for(let i=0;i<1500 && shrubs.length+bright.length<390;i++){
    const spot = tryPlace(0, 0, WORLD.spawnRadius-8, 2.6, true); if(!spot || !clearOfHouses(spot.x,spot.z,0.6)) continue;
    const w = seasonsHere(spot.x,spot.z), s = rand(0.85,1.4), r = Math.random(); if(w===DESERT && r<0.55) continue;
    if(w===AUTUMN || (w===SPRING && r<0.55) || w===DESERT) bright.push({ ...spot, s, tint:w===AUTUMN ? dye(REDS,0.6,0.95) : w===SPRING ? dye([0xf6b4ca,0xfbeef2,0xf0d060,0xe48ab0]) : dye([0xa8925a,0x9a8a52,0xb59e68],0.7,1) });
    else shrubs.push({ ...spot, s, tint:tintOf(rand(0.2,0.31),rand(0.05,0.25),rand(0.38,0.52)) });
    bushes.push({ x:spot.x, z:spot.z, radius:1.3*s });
  }
  plantAll([shrub(),shrub()], mat, shrubs, { simple:[shrub(true)], reach:330 }); plantAll([shrub(),shrub()], dyed, bright, { simple:[shrub(true)], reach:330 });
}
{ // Boulders: lumpy, with moss on top
  const shapes = [1,2,3].map(seed=>{
    const g = new THREE.IcosahedronGeometry(1,2), p = g.attributes.position, uv = [], col = [], v = new THREE.Vector3();
    for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); const n = valueNoise(v.x*1.3+seed*9,v.y*1.3+v.z*1.7+seed*5)+0.5*valueNoise(v.x*3+seed*3+v.y*2,v.z*3-v.y*2.4), k = 0.62+n*0.42; p.setXYZ(i, v.x*k*1.1, v.y*k*0.82, v.z*k); }
    g.computeVertexNormals(); // the faces stay flat: broken stone
    const n = g.attributes.normal;
    for(let i=0;i<p.count;i+=3){ const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)); for(let k=i;k<i+3;k++){ const x = p.getX(k), y = p.getY(k), z = p.getZ(k); uv.push(...(ny>nx && ny>nz ? [x,z] : nx>nz ? [z,y] : [x,y]).map(q=>q*0.42)); const moss = smooth(clamp((n.getY(k)-0.45)*2.2,0,1))*valueNoise(x*3+seed*7,z*3)*0.9, low = lerp(0.62,1,clamp(y+0.9,0,1)); col.push(...[lerp(0.74,0.42,moss)*low,lerp(0.71,0.5,moss)*low,lerp(0.66,0.24,moss)*low]); } }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col,3));
    return g;
  });
  const mat = new THREE.MeshLambertMaterial({ map:rockDetail, vertexColors:true });
  mat.onBeforeCompile = sh=>{ sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb *= 0.3+texture2D(map, vMapUv).b*1.4;'); settleSnow(sh, 0.25); };
  const rocks = [], white = new THREE.Color(1.02,1.0,0.96);
  const put = (x,z,s)=>{ rocks.push({ x, z, s, tint:white.clone().lerp(new THREE.Color(1.28,0.74,0.46),seasonAt(x,z,DESERT)*0.9).multiplyScalar(rand(0.8,1.1)) }); const e = { x, z, radius:s*0.86, height:s*1.15 }; obstacles.push(e); gridInsert(e); };
  for(let i=0;i<17;i++){ // groups of big ones: cover in the open
    const a = i*2.4+rand(-0.25,0.25), d = lerp(80,WORLD.spawnRadius-40,Math.sqrt(i/16)), c = tryPlace(Math.cos(a)*d, Math.sin(a)*d, 24, 7, true); if(!c) continue;
    put(c.x, c.z, rand(1.8,2.6)); for(let k=0, n=2+(Math.random()*3|0);k<n;k++){ const s = tryPlace(c.x, c.z, 6.5, 2.9, true); if(s) put(s.x, s.z, rand(0.8,1.6)); }
  }
  for(let i=0;i<1100 && rocks.length<225;i++){
    const spot = tryPlace(0, 0, WORLD.spawnRadius-8, 3.2, true); if(!spot) continue;
    put(spot.x, spot.z, groundSlope(spot.x,spot.z)>0.4 ? rand(1.3,2.9) : rand(0.5,1.4));
  }
  plantAll(shapes, mat, rocks, { place(d,p){ d.position.y += p.s*0.22; d.rotation.set(rand(-0.3,0.3), d.rotation.y, rand(-0.3,0.3)); d.scale.set(p.s*rand(0.9,1.1), p.s*rand(0.8,1.05), p.s*rand(0.9,1.1)); } });
}

/* ---- Grass: thousands of tufts on a carpet that travels with the camera ---- */
const grassTufts = (()=>{
  const c = newCanvas(1024,256), a = newCanvas(1024,256), x = c.getContext('2d'), m = a.getContext('2d');
  x.fillStyle = '#8a8a78'; x.fillRect(0,0,1024,256); m.fillStyle = '#000'; m.fillRect(0,0,1024,256);
  const blade = (px,l,lean,w,k,tip)=>{ for(const [t,st] of [[x,null],[m,'#fff']]){ if(!st){ const g = t.createLinearGradient(0,256,0,256-l); g.addColorStop(0,`rgb(${tone([84,88,66],k)})`); g.addColorStop(1,`rgb(${tone(tip||[168,172,120],k)})`); t.fillStyle = g; } else t.fillStyle = st; t.beginPath(); t.moveTo(px-w,256); t.quadraticCurveTo(px-w*0.4+lean*0.3,256-l*0.6,px+lean,256-l); t.quadraticCurveTo(px+w*0.9+lean*0.35,256-l*0.55,px+w,256); t.fill(); } };
  for(const [x0,n,l0,l1] of [[0,46,70,175],[256,34,120,240],[512,46,60,150],[768,40,80,170]]) for(let i=0;i<n;i++){ const t = (i+Math.random())/n, side = (t-0.5)*2; blade(x0+34+t*188, rand(l0,l1)*(1-Math.abs(side)*0.35), side*34+rand(-16,16), rand(2.4,4.6), rand(0.75,1.2)); }
  for(let i=0;i<9;i++){ const px = 256+50+Math.random()*156, py = rand(14,60); for(const [t,st] of [[x,'#cdbd86'],[m,'#fff']]){ t.fillStyle = t===x ? '#a9a07c' : st; for(let k=0;k<7;k++){ t.beginPath(); t.ellipse(px+rand(-5,5),py+k*7,3.4,5.5,rand(-0.5,0.5),0,7); t.fill(); } } } // seed heads
  for(let i=0;i<11;i++){ const px = 512+44+Math.random()*168, py = rand(70,170), col = pick(['#f2efe6','#f0d65a','#e8e4f2']); for(let k=0;k<6;k++){ const r = k*1.047; for(const [t,st] of [[x,col],[m,'#fff']]){ t.fillStyle = st; t.beginPath(); t.ellipse(px+Math.cos(r)*6,py+Math.sin(r)*6,5.5,3.4,r,0,7); t.fill(); } } x.fillStyle = '#d9a52c'; x.beginPath(); x.arc(px,py,4,0,7); x.fill(); } // daisies
  for(let i=0;i<34;i++){ const px = 768+40+Math.random()*176, py = rand(120,246), r = rand(-0.9,0.9), k = rand(0.7,1.15); for(const [t,st] of [[x,`rgb(${tone([128,146,96],k)})`],[m,'#fff']]){ t.fillStyle = st; t.save(); t.translate(px,py); t.rotate(r); t.beginPath(); t.ellipse(0,-16,8,20,0,0,7); t.fill(); t.restore(); } } // broad leaves
  const map = new THREE.CanvasTexture(c), alphaMap = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace;
  const FIELD = 46, count = touchDevice ? 5200 : 12000, geo = new THREE.InstancedBufferGeometry(), pos = [], uv = [], idx = [];
  for(let q=0;q<3;q++){ const r = q*Math.PI/3, b = q*4; for(const [s,h] of [[-1,0],[1,0],[1,1],[-1,1]]){ pos.push(Math.cos(r)*s*0.5,h,Math.sin(r)*s*0.5); uv.push((s+1)/2,h); } idx.push(b,b+1,b+2,b,b+2,b+3); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); geo.setIndex(idx);
  const seed = new Float32Array(count*4); for(let i=0;i<count;i++) seed.set([Math.random()*FIELD,Math.random()*FIELD,Math.random(),Math.random()],i*4);
  geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seed,4)); geo.instanceCount = count;
  const mat = new THREE.MeshLambertMaterial({ map, alphaMap, alphaTest:0.42, side:THREE.DoubleSide });
  mat.onBeforeCompile = sh=>{
    Object.assign(sh.uniforms, isleUniforms);
    sh.vertexShader = ISLE_GLSL+'\nattribute vec4 seed; varying vec3 vTint; varying vec4 vBloom;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      vec2 spot = seed.xy+${FIELD}.*floor((cameraPosition.xz-seed.xy)/${FIELD}.+0.5), at = isleAt(spot);
      vec3 what = texture2D(uMatter, at).rgb, ground = texture2D(uColour, at).rgb;
      float away = distance(spot, cameraPosition.xz), patchy = texture2D(uMatter, fract(at*7.3)).r, kind = fract(seed.z*7.);
      vec4 season = seasonOf(spot); float hard = max(season.x, season.w);
      float size = (0.55+seed.w*0.55)*smoothstep(0.62, 0.3, what.b+(seed.z-0.5)*0.3-hard*0.02)*smoothstep(${FIELD/2}., ${FIELD*0.36}, away)*(1.-hard*0.35)*(1.-hard*step(0.38, fract(seed.z*13.7)));
      float bloom = 0.04+season.y*0.20*step(0.45, texture2D(uMatter, fract(at*5.1+0.3)).b+season.y*0.4);
      kind = hard>0.5 ? (kind<0.55 ? 0. : 1.) : kind<0.78-bloom*0.6 ? 0. : kind<0.86-bloom*0.6 ? 1. : kind<0.86+bloom*0.4 ? 2. : 3.;
      float turn = seed.z*40., cs = cos(turn), sn = sin(turn), tall = position.y*size*(kind==1. ? 0.72 : 0.5);
      vec3 transformed = vec3(position.x*cs-position.z*sn, 0., position.x*sn+position.z*cs)*size*1.15;
      float gust = sin(uWind*1.7+spot.x*0.35+spot.y*0.21)+0.5*sin(uWind*4.1+spot.x*1.3);
      transformed.y = heightAt(spot+transformed.xz)-0.03+tall; // rooted in the slope
      transformed.xz += spot+tall*vec2(gust*0.16+seed.w*0.3-0.15, cos(uWind*1.3+spot.y*0.4)*0.1+seed.z*0.3-0.15);
      vTint = mix(ground*mix(1.05, 1.85, position.y), mix(vec3(0.20, 0.17, 0.10), vec3(0.42, 0.33, 0.17), position.y), hard)*(0.8+seed.w*0.4); vBloom = kind==2. ? vec4(seed.y>30. ? vec3(0.95, 0.42, 0.62) : seed.y>18. ? vec3(0.98, 0.78, 0.15) : seed.y>9. ? vec3(0.62, 0.42, 0.95) : vec3(0.95), 1.) : vec4(0.); vMapUv.x = (vMapUv.x+kind)*0.25; vAlphaMapUv = vMapUv;`);
    sh.fragmentShader = 'varying vec3 vTint; varying vec4 vBloom;\n'+sh.fragmentShader.replace('#include <map_fragment>','vec4 leafy = texture2D(map, vMapUv); diffuseColor.rgb = vTint*leafy.rgb*2.6; diffuseColor.rgb = mix(diffuseColor.rgb, vBloom.rgb*leafy.rgb, vBloom.a*smoothstep(0.55, 0.75, leafy.r)); // dyed like the ground it grows on, but for the flowers')
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'));
  };
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.receiveShadow = true;
  scene.add(mesh);
  return { mesh, full:count };
})();
