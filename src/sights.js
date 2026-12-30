/* =======================================================================
   SIGHTS: what makes each world its own. A giant's ribs in the desert, tulips and a windmill in spring,
   pumpkins and hay in autumn, snowmen and ice crystals in winter
======================================================================= */
const prop0 = new THREE.Object3D();
for(const f of FIELDS) markCover(f.x-f.l-f.w,f.x+f.l+f.w,f.z-f.l-f.w,f.z+f.l+f.w,1,(x,z)=>{ const dx = x-f.x, dz = z-f.z; return Math.abs(dx*f.c+dz*f.s)<f.l+1 && Math.abs(dz*f.c-dx*f.s)<f.w+1; });
function blocks(x, z, radius, height){ const e = { x, z, radius, height }; obstacles.push(e); gridInsert(e); }
// A tube through points [x,y,z,radius] that may bend any way; colour(y, t) gives its shade
function tubeAlong(pts, sides, colour, out={ pos:[], nor:[], uv:[], col:[], idx:[] }){
  const base = out.pos.length/3, up = new THREE.Vector3(), a = new THREE.Vector3(1,0.02,0.03), b = new THREE.Vector3(), v = new THREE.Vector3(); let long = 0;
  pts.forEach((p,n)=>{
    const q = pts[Math.max(0,n-1)], w = pts[Math.min(pts.length-1,n+1)]; up.set(w[0]-q[0],w[1]-q[1],w[2]-q[2]).normalize(); if(n) long += Math.hypot(p[0]-pts[n-1][0],p[1]-pts[n-1][1],p[2]-pts[n-1][2]);
    a.addScaledVector(up,-a.dot(up)); if(a.lengthSq()<0.01) a.set(up.z,up.x,up.y).addScaledVector(up,-(up.z*up.x+up.x*up.y+up.y*up.z)); a.normalize(); b.crossVectors(up,a);
    for(let i=0;i<=sides;i++){ const t = i/sides*Math.PI*2; v.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b,Math.sin(t)); out.pos.push(p[0]+v.x*p[3],p[1]+v.y*p[3],p[2]+v.z*p[3]); out.nor.push(v.x,v.y,v.z); out.uv.push(i/sides*2,long*0.3); out.col.push(...colour(p[1],n/(pts.length-1))); }
  });
  for(let k=0;k<pts.length-1;k++) for(let i=0;i<sides;i++){ const q = base+k*(sides+1)+i, w = q+sides+1; out.idx.push(q,q+1,w,w,q+1,w+1); }
  return out;
}
function asGeometry(o){ const g = new THREE.BufferGeometry(); for(const [n,a,s] of [['position',o.pos,3],['normal',o.nor,3],['uv',o.uv,2],['color',o.col,3]]) g.setAttribute(n,new THREE.Float32BufferAttribute(a,s)); g.setIndex(o.idx); return g; }
function curve(pts, n){ // a smooth line through points of any size
  const out = [], at = i=>pts[clamp(i,0,pts.length-1)];
  for(let k=0;k<pts.length-1;k++) for(let q=0;q<n;q++){ const t = q/n; out.push(pts[k].map((_,d)=>{ const [a,b,c,e] = [at(k-1)[d],at(k)[d],at(k+1)[d],at(k+2)[d]]; return 0.5*(2*b+(c-a)*t+(2*a-5*b+4*c-e)*t*t+(3*b-a-3*c+e)*t*t*t); })); }
  return [...out, pts[pts.length-1]];
}
function setUp(geo, mat, x=0, y=0, z=0, turn=0, shadow=true){ const m = new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.rotation.y = turn; m.updateMatrix(); m.matrixAutoUpdate = false; m.castShadow = shadow; m.receiveShadow = true; worldGroup.add(m); return m; }

{ // The Great Ribs: something enormous died here, face down in the sand
  const p = PLACES.find(q=>q.name==='The Great Ribs'), y0 = getGroundY(p.x,p.z), out = { pos:[], nor:[], uv:[], col:[], idx:[] };
  const bone = (y,t)=>{ const k = lerp(0.62,1,clamp((y-y0)/2.2,0,1))*rand(0.96,1.03); return [0.80*k,0.715*k,0.55*k]; }, high = a=>7.6*Math.sin(clamp((a+7)/50,0,1)*Math.PI)**0.7, at = (a,h,w)=>[p.x+w,y0+h,p.z-17+a];
  for(let i=0;i<9;i++){
    const a = i*4.1, H = high(a), W = 5.7*(H/7.6)**0.6;
    for(const s of [-1,1]){
      const broken = (i===2 && s>0) || (i===6 && s<0), pts = [[-0.9,W*0.86,0.26],[H*0.18,W*1.04,0.33],[H*0.45,W*1.1,0.36],[H*0.72,W*0.86,0.36],[H*0.93,W*0.42,0.34],[H*1.0,0.2,0.3]].slice(0,broken ? 3 : 6);
      tubeAlong(curve(pts.map(([h,w,r],k)=>[...at(a-k*0.16,h,w*s),r]),5),9,bone,out); blocks(p.x+W*0.98*s,p.z-17+a,0.5,H*0.55);
    }
  }
  tubeAlong(curve([[-8,0.8],[-4,3.6],[0,high(0)],[8,high(8)+0.3],[16,high(16)+0.35],[24,high(24)+0.2],[31,high(31)],[36,3.4],[41,1.0],[46,-0.7]].map(([a,h])=>[...at(a,h,Math.sin(a*0.13)*0.5),lerp(0.34,0.2,clamp((a-20)/26,0,1))]),6),8,bone,out);
  for(let a=-6;a<43;a+=1.36){ const h = a<0 ? lerp(high(0),1.6,-a/6) : a<31 ? high(a)+0.3 : lerp(high(31),0,(a-31)/12), k = a>26 ? lerp(1,0.4,(a-26)/17) : 1, w = Math.sin(a*0.13)*0.5; // the spine
    tubeAlong([[...at(a-0.42,h,w),0.02],[...at(a-0.4,h,w),0.52*k],[...at(a,h,w),0.44*k],[...at(a+0.4,h,w),0.52*k],[...at(a+0.42,h,w),0.02]],8,bone,out); tubeAlong([[...at(a,h+0.2*k,w),0.2*k],[...at(a+0.35,h+1.25*k,w),0.06]],5,bone,out); for(const s of [-1,1]) tubeAlong([[...at(a,h,w),0.17*k],[...at(a,h-0.1,w+s*1.0*k),0.07]],5,bone,out); }
  { // the skull: one lump, pushed into shape
    const g = new THREE.IcosahedronGeometry(1,5), q = g.attributes.position, v = new THREE.Vector3(), col = [], uv = [], eye = new THREE.Vector3(0.64,0.34,-0.42).normalize(), nose = new THREE.Vector3(0.16,0.14,-1).normalize(), side = new THREE.Vector3();
    for(let i=0;i<q.count;i++){
      v.fromBufferAttribute(q,i).normalize(); side.set(Math.abs(v.x),v.y,v.z); const front = clamp(-v.z,0,1), e = Math.acos(clamp(side.dot(eye),-1,1)), n = Math.acos(clamp(side.dot(nose),-1,1)), brow = Math.exp(-(((e-0.44)/0.13)**2));
      let k = 1+brow*0.12; const hole = smooth(clamp(1-e/0.36,0,1)), nostril = smooth(clamp(1-n/0.13,0,1)); k *= 1-hole*0.42-nostril*0.18;
      q.setXYZ(i, v.x*k*1.75*(1-front*front*0.42), v.y*k*1.55*(1-front*front*0.34)-front*front*0.32, v.z*k*(v.z<0 ? 3.1 : 1.8)); const l = (1-hole*0.86-nostril*0.8)*lerp(0.68,1,clamp(v.y+0.7,0,1))*rand(0.97,1.03); col.push(0.80*l,0.715*l,0.55*l); uv.push(v.x*2,v.y*2+v.z);
    }
    g.computeVertexNormals(); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.scale(1.25,1.25,1.25); g.rotateX(0.10); g.translate(p.x-0.3,y0+1.35,p.z-28.6);
    for(let i=0;i<9;i++) for(const s of [-1,1]) tubeAlong([[p.x-0.3+s*(0.5+i*0.1),y0+0.95,p.z-32.2+i*0.42,0.16],[p.x-0.3+s*(0.52+i*0.1),y0+0.1,p.z-32.3+i*0.42,0.03]],5,bone,out);
    for(const s of [-1,1]) tubeAlong(curve([[1.3,2.4,-27.4,0.42],[2.6,3.3,-26.2,0.36],[3.8,3.2,-27.0,0.26],[4.5,2.5,-28.8,0.14],[4.6,2.0,-30.2,0.03]].map(([w,h,a,r])=>[p.x-0.3+w*s,y0+h,p.z+a,r]),5),8,bone,out); // horns
    const mat = new THREE.MeshLambertMaterial({ map:rockDetail, vertexColors:true }); mat.onBeforeCompile = sh=>{ sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb *= 0.62+texture2D(map, vMapUv).b*0.72;'); };
    setUp(g,mat); setUp(asGeometry(out),mat); blocks(p.x-0.3,p.z-28,2.3,3); blocks(p.x-0.3,p.z-31.2,1.4,2);
  }
}
let millSails = null;
{ // The windmill at Tulip Farm
  const TURN = -2.3, x = 229, z = -205, y = getGroundY(x,z), paint = new Paint(), k = new Kit(LOOKS.white,paint,paint); paint.place(x,y,z,TURN,false);
  k.round('stone',0,0,-0.6,1.1,2.75,2.6,12,[1.1,1.05,1]); k.round('plaster',0,0,1.1,8.4,2.55,1.65,12,paintOf(0xf3ece0),false); k.round('planks',0,0,4.4,4.62,3.1,3.1,12,[0.62,0.48,0.36]); k.round('tiles',0,0,8.4,10.4,2.0,0.25,12,[0.62,0.36,0.32]); k.round('plain',0,0,10.4,10.9,0.1,0.02,6,IRON);
  for(let i=0;i<12;i++){ const a = i/12*Math.PI*2; k.trim(Math.cos(a)*3-0.04,Math.cos(a)*3+0.04,4.62,5.45,Math.sin(a)*3-0.04,Math.sin(a)*3+0.04,paintOf(0xf6f1e6)); }
  k.trim(-0.7,0.7,0.1,2.3,2.36,2.62,paintOf(0x4e7a72)); for(const [wx,wy,wz] of [[0,3.2,2.32],[0,6.1,1.98]]) k.trim(wx-0.42,wx+0.42,wy,wy+1,wz-0.1,wz+0.08,paintOf(0x35505e));
  k.trim(-0.16,0.16,7.75,8.07,1.4,2.75,DARKWOOD); for(const m of paint.meshes(WALL_MATERIALS)) worldGroup.add(m); blocks(x,z,2.75,9);
  const s = new Paint(), q = new Kit(LOOKS.white,s,s); q.trim(-0.2,0.2,-0.2,0.2,-0.15,0.15,DARKWOOD); // four sails: a beam with a lattice of canvas
  for(let i=0;i<4;i++){ const turn = i*Math.PI/2, c = Math.cos(turn), n = Math.sin(turn), bar = (u0,u1,v0,v1,w0,w1,tint,mat='plain')=>{ const P = (u,v,w)=>[u*c-v*n,u*n+v*c,w], cs = [[u0,v0],[u1,v0],[u1,v1],[u0,v1]]; s.face(mat,cs.map(([u,v])=>P(u,v,w1)),Z,X,Y,tint); s.face(mat,cs.map(([u,v])=>P(u,v,w0)).reverse(),nZ,X,Y,tint); };
    bar(-0.09,0.09,0,6.3,-0.06,0.06,DARKWOOD); bar(0.12,1.25,1.1,6.1,-0.015,0.015,paintOf(0xf4ecd8)); for(let v=1.1;v<6.2;v+=0.83) bar(-0.1,1.3,v-0.04,v+0.04,-0.04,0.04,WOOD); bar(1.22,1.3,1.1,6.14,-0.04,0.04,WOOD); }
  millSails = new THREE.Group(); for(const m of s.meshes(WALL_MATERIALS)) millSails.add(m); const c = Math.cos(TURN), n = Math.sin(TURN); millSails.position.set(x+n*2.85,y+7.91,z+c*2.85); millSails.rotation.set(0,TURN,0,'YXZ'); worldGroup.add(millSails);
}
const crops = [];
{ // Tulips and wheat stand in rows; each clump is two crossed cards
  const c = newCanvas(512,256), x = c.getContext('2d'); x.clearRect(0,0,512,256);
  const stem = (x0,y0,x1,y1,w,st)=>{ x.strokeStyle = st; x.lineWidth = w; x.beginPath(); x.moveTo(x0,y0); x.quadraticCurveTo(x0,(y0+y1)/2,x1,y1); x.stroke(); };
  for(let i=0;i<7;i++){ const px = 26+i*34, top = rand(46,92), q = px+rand(-12,12); stem(px,256,q,top,5,'#4f7a34'); for(const s of [-1,1]){ x.fillStyle = s>0 ? '#5d8c3c' : '#456d30'; x.beginPath(); x.moveTo(px,256); x.quadraticCurveTo(px+s*30,200,px+s*rand(18,30),rand(120,160)); x.quadraticCurveTo(px+s*6,190,px+s*3,256); x.fill(); }
    for(const [dx,v] of [[-9,205],[9,225],[0,250]]){ x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(q+dx,top-4,10,22,dx*0.012,0,7); x.fill(); } }
  for(let i=0;i<30;i++){ const px = 262+i*8.2, top = rand(24,80), q = px+rand(-9,9); stem(px,256,q,top+40,2.6,'#b8964a'); x.fillStyle = pick(['#d9b35c','#c79f48','#e6c674']); for(let k=0;k<6;k++) for(const s of [-1,1]){ x.beginPath(); x.ellipse(q+s*3.4,top+k*8,3.2,6.5,s*0.5,0,7); x.fill(); } stem(q,top,q+rand(-5,5),top-18,1.2,'#d8bb72'); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.MeshLambertMaterial({ map, alphaTest:0.45, side:THREE.DoubleSide });
  mat.onBeforeCompile = sh=>{ sh.uniforms.uWind = windTime;
    sh.vertexShader = 'uniform float uWind;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ vec3 o = instanceMatrix[3].xyz; float g = sin(uWind*1.6+o.x*0.4+o.z*0.3)+0.4*sin(uWind*3.7+o.x*1.7); transformed.x += position.y*g*0.07; transformed.z += position.y*cos(uWind*1.2+o.z*0.5)*0.05; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>','{ float lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)), hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)); if(hi-lo<0.05 && hi>0.25) diffuseColor.rgb *= vColor; }').replace('#include <normal_fragment_begin>','vec3 normal = normalize((viewMatrix*vec4(0., 1., 0., 0.)).xyz); vec3 nonPerturbedNormal = normal;'); };
  const clump = (u0,u1,w,h)=>{ const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = []; for(let q=0;q<2;q++){ const a = q*1.4+0.2, b = q*4; for(const [s,t] of [[-1,0],[1,0],[1,1],[-1,1]]){ pos.push(Math.cos(a)*s*w,t*h,Math.sin(a)*s*w); uv.push(s<0?u0:u1,t); } idx.push(b,b+1,b+2,b,b+2,b+3); } g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); return g; };
  const tulip = clump(0,0.5,0.34,0.62), wheat = clump(0.51,1,0.55,0.98), step = touchDevice ? 0.62 : 0.44, tint = new THREE.Color();
  for(const f of FIELDS){
    if(f.kind==='pumpkin') continue; const at = [], t = f.kind==='tulip', gapU = t ? step : step*1.7; let row = 0;
    for(let q=-f.w+0.5;q<f.w;q+=1, row++) for(let u=-f.l+0.4;u<f.l;u+=gapU) at.push([u+rand(-0.1,0.1),q+rand(-0.12,0.12),row]);
    const m = new THREE.InstancedMesh(t ? tulip : wheat,mat,at.length);
    at.forEach(([u,q,r],i)=>{ const px = f.x+u*f.c-q*f.s, pz = f.z+u*f.s+q*f.c, s = coverAt(px,pz)>1 || !clearOfHouses(px,pz,0.5) ? 0 : rand(0.8,1.15); prop0.position.set(px,getGroundY(px,pz)-0.03,pz); prop0.rotation.set(0,rand(0,6.28),0); prop0.scale.set(s,s*rand(0.9,1.1),s); prop0.updateMatrix(); m.setMatrixAt(i,prop0.matrix); m.setColorAt(i,tint.set(t ? TULIPS[(r/3|0)%6] : 0xffffff).multiplyScalar(t ? 1.35 : 1)); });
    m.receiveShadow = true; m.matrixAutoUpdate = false; worldGroup.add(m); crops.push({ m, x:f.x, z:f.z, r:f.l+(touchDevice ? 75 : 120) });
  }
}
{ // Pumpkins, hay, snowmen and ice: lumps with their own colours
  const lump = (geo,colour,mats=[])=>{ for(const m of mats) geo.applyMatrix4(m); return inColour(geo,colour); }, move = (x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z), plain = new THREE.MeshLambertMaterial({ vertexColors:true }); plain.onBeforeCompile = sh=>settleSnow(sh);
  const pumpkin = (()=>{ const g = new THREE.SphereGeometry(1,20,9), p = g.attributes.position; for(let i=0;i<p.count;i++){ const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z,x), k = 1-0.09*Math.abs(Math.cos(a*5))**6-0.02, dip = 1-0.34*Math.exp(-(x*x+z*z)*7); p.setXYZ(i,x*k,y*0.74*dip+0.66,z*k); } g.computeVertexNormals(); return joined([inColour(g,[1,1,1]),lump(new THREE.CylinderGeometry(0.06,0.11,0.42,6),[0.35,0.42,0.12],[move(0.02,1.28,0)])]); })();
  for(const f of [...FIELDS.filter(q=>q.kind==='pumpkin').map(q=>({ ...q, n:62 })), { x:-222, z:236, c:1, s:0, l:9, w:3, n:7 }, { x:-309, z:58, c:1, s:0, l:6, w:7, n:6 }]){
    const m = new THREE.InstancedMesh(pumpkin,plain,f.n), tint = new THREE.Color();
    for(let i=0;i<f.n;i++){ let x, z, s, tries = 0; do { const u = rand(-f.l+1,f.l-1), q = Math.round(rand(-f.w+1,f.w-1)/2)*2+rand(-0.4,0.4); x = f.x+u*f.c-q*f.s; z = f.z+u*f.s+q*f.c; s = rand(0.2,0.62)*(Math.random()<0.1 ? 1.5 : 1); } while(tries++<20 && (!clearOfHouses(x,z,s+0.2) || coverAt(x,z)>1 || gridQuery(x,z,2).some(o=>Math.hypot(o.x-x,o.z-z)<o.radius+s)));
      prop0.position.set(x,getGroundY(x,z)-s*0.12,z); prop0.rotation.set(rand(-0.15,0.15),rand(0,6),rand(-0.15,0.15)); prop0.scale.setScalar(s); prop0.updateMatrix(); m.setMatrixAt(i,prop0.matrix); m.setColorAt(i,tint.set(pick([0xe07a18,0xd8641a,0xe8902c,0xd98a3a])).multiplyScalar(rand(0.85,1.1))); if(s>0.42) blocks(x,z,s*0.85,s*1.25); }
    m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; worldGroup.add(m);
  }
  const straw = WALL_MATERIALS.plain, round = lump(new THREE.CylinderGeometry(0.78,0.78,1.35,22,1),(()=>{ let i = 0; return ()=>{ const k = 0.86+((i++*7)%5)*0.05; return [0.62*k,0.45*k,0.17*k]; }; })(),[new THREE.Matrix4().makeRotationZ(Math.PI/2),move(0,0.74,0)]), bales = [];
  for(const [cx,cz,r,n] of [[-206,220,20,7],[-60,196,24,6],[-336,84,16,4],[222,-240,14,3]]) for(let i=0;i<n;i++){ const s = tryPlace(cx,cz,r,3,true); if(s && clearOfHouses(s.x,s.z,1.6) && groundSlope(s.x,s.z)<0.4){ bales.push(s); blocks(s.x,s.z,0.85,1.35); } }
  { const m = new THREE.InstancedMesh(round,straw,bales.length); bales.forEach((b,i)=>{ prop0.position.set(b.x,getGroundY(b.x,b.z),b.z); prop0.rotation.set(0,rand(0,6),0); prop0.scale.setScalar(1); prop0.updateMatrix(); m.setMatrixAt(i,prop0.matrix); }); m.castShadow = m.receiveShadow = true; worldGroup.add(m); }
  const ball = (r,y,sq=0.92)=>lump(new THREE.SphereGeometry(r,18,12),[0.72,0.78,0.86],[new THREE.Matrix4().makeScale(1,sq,1),move(0,y,0)]), coal = (x,y,z,r=0.035)=>lump(new THREE.SphereGeometry(r,6,5),[0.03,0.03,0.035],[move(x,y,z)]), stick = s=>lump(new THREE.CylinderGeometry(0.015,0.025,0.8,5),[0.16,0.10,0.06],[new THREE.Matrix4().makeRotationZ(-s*1.05),move(s*0.62,1.3,0)]);
  const snowman = joined([ball(0.56,0.46),ball(0.40,1.14),ball(0.28,1.66,1),coal(-0.09,1.73,0.26),coal(0.09,1.73,0.26),coal(0,1.28,0.385),coal(0,1.1,0.40),coal(0,0.95,0.385),stick(-1),stick(1),lump(new THREE.ConeGeometry(0.05,0.34,8),[0.85,0.30,0.05],[new THREE.Matrix4().makeRotationX(Math.PI/2),move(0,1.65,0.42)]),lump(new THREE.TorusGeometry(0.27,0.065,7,18),[0.55,0.06,0.07],[new THREE.Matrix4().makeRotationX(Math.PI/2),move(0,1.42,0)]),lump(new THREE.CylinderGeometry(0.36,0.36,0.035,16),[0.04,0.04,0.05],[move(0,1.86,-0.02)]),lump(new THREE.CylinderGeometry(0.21,0.23,0.34,16),[0.04,0.04,0.05],[move(0,2.03,-0.02)])]);
  for(const [x,z,t] of [[-66,-322.5,0.4],[-84,-313.5,2.8],[-242,-224,1.2],[78,-233,-0.6],[-10,-203,1.9]]) if(clearOfHouses(x,z,0.6)){ setUp(snowman,plain,x,getGroundY(x,z),z,t); blocks(x,z,0.55,1.9); markCover(x-1,x+1,z-1,z+1,1); }
  const spikes = [0,1].map(()=>{ const list = []; for(let i=0;i<7;i++){ const h = i ? rand(1,2.6) : rand(3,3.8), r = h*rand(0.13,0.18), a = i*0.97, lean = i ? rand(0.25,0.6) : 0.08, g = new THREE.CylinderGeometry(r*0.75,r,h,6,1), t = new THREE.ConeGeometry(r*0.75,h*0.34,6,1); g.translate(0,h/2-0.3,0); t.translate(0,h*1.17-0.3,0);
    for(const q of [g,t]){ q.rotateY(rand(0,1)); q.rotateZ(-lean); q.rotateY(a); q.translate(Math.cos(a)*(i ? 0.45 : 0),0,-Math.sin(a)*(i ? 0.45 : 0)); const n = q.toNonIndexed(), P = n.attributes.position; list.push(inColour(n,j=>{ const k = clamp(P.getY(j)/3,0,1); return [lerp(0.10,0.42,k),lerp(0.30,0.68,k),lerp(0.46,0.86,k)]; })); } } const g = joined(list); g.computeVertexNormals(); return g; });
  const glassy = new THREE.MeshPhongMaterial({ vertexColors:true, flatShading:true, shininess:70, specular:0x8fb8cc, emissive:0x0c2a3a }), at = [];
  for(let i=0;i<500 && at.length<26;i++){ const s = tryPlace(WORLDS[WINTER].x*1.1,WORLDS[WINTER].z*1.1,240,9,true); if(s && seasonAt(s.x,s.z,WINTER)>0.95 && clearOfHouses(s.x,s.z,4)){ s.s = rand(0.6,1.35); at.push(s); blocks(s.x,s.z,0.85*s.s,3*s.s); } }
  spikes.forEach((g,n)=>{ const mine = at.filter((_,i)=>i%2===n), m = new THREE.InstancedMesh(g,glassy,mine.length); mine.forEach((s,i)=>{ prop0.position.set(s.x,getGroundY(s.x,s.z),s.z); prop0.rotation.set(0,rand(0,6),0); prop0.scale.setScalar(s.s); prop0.updateMatrix(); m.setMatrixAt(i,prop0.matrix); }); m.castShadow = m.receiveShadow = true; worldGroup.add(m); });
}
function updateSights(t){ millSails.rotation.z = -t*0.55; const c = camera.position; for(const f of crops) f.m.visible = Math.hypot(c.x-f.x,c.z-f.z)<f.r && c.y<150; }
