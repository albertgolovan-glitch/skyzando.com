/* =======================================================================
   REAL PEOPLE: bodies, faces, clothes and hair made from the public-domain (CC0) MakeHuman collection
   (www.makehumancommunity.org), fitted to the bones of the game and kept in the folder people/ next to this page.
   If that folder cannot be loaded, the simple people from the chapter before are used.
======================================================================= */
let folk = null; // everything from people/people.json, once it is there
const FOLK_KIND = { skin:0, cloth:1, hair:2, eye:3 }, FOLK_SKIN = 9; // from this layer of the pictures on: skins
const HATS = new Set(['beanie','cap','helmet','band','fedora']);
const HAIR_OF = { short:'short02', beard:'short02', crop:'short04', quiff:'short01', long:'long01', tail:'ponytail01', bun:'bun', bob:'bob02', afro:'afro01', braid:'braid01', side:'short03' };
const folkMap = { value:null };
async function loadFolk(progress=()=>{}){
  const stop = new AbortController(); let quiet = 0; const awake = ()=>{ clearTimeout(quiet); quiet = setTimeout(()=>stop.abort(), 20000); }; awake(); // nothing for twenty seconds: go on without
  const bytes = async name=>{ const r = await fetch('people/'+name, { signal:stop.signal }); if(!r.ok) throw new Error(name+' '+r.status); const reader = r.body.getReader(), list = []; for(;;){ const { done, value } = await reader.read(); if(done) break; list.push(value); awake(); progress(value.length); } return new Blob(list); };
  const picture = async name=>createImageBitmap(await bytes(name), { premultiplyAlpha:'none', colorSpaceConversion:'none' });
  const [data, skins, cloth, folds, hair] = await Promise.all([bytes('people.json').then(b=>b.text()).then(JSON.parse), picture('skins.webp'), picture('cloth.webp'), picture('folds.webp'), picture('hair.webp')]);
  clearTimeout(quiet);
  const raw = (s, T)=>{ const t = atob(s), u = new Uint8Array(t.length); for(let i=0;i<t.length;i++) u[i] = t.charCodeAt(i); return new T(u.buffer); };
  for(const p of Object.values(data.parts)){
    p.map = raw(p.map,Uint16Array); p.uv = raw(p.uv,Uint16Array); p.bone = raw(p.bone,Uint8Array); p.weight = raw(p.weight,Uint8Array); p.lod = p.lod.map(l=>raw(l,Uint16Array)); p.n = p.map.length;
    for(const k in p.pos) p.pos[k] = raw(p.pos[k],Int16Array); for(const k in p.d) p.d[k] = { k:p.d[k][0]/(p.d[k][2] ? 32767 : 127), v:raw(p.d[k][1],p.d[k][2] ? Int16Array : Int8Array) };
    for(const k of ['slot','shade']) if(typeof p[k]==='string') p[k] = raw(p[k],Uint8Array);
  }
  // all pictures become layers of one texture, so that a person is drawn in one go
  const size = matchMedia('(pointer:coarse)').matches ? 512 : 1024, count = FOLK_SKIN+6, layers = new Uint8Array(size*size*4*count), c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently:true });
  const tile = (img, i, across, down)=>{ x.clearRect(0,0,size,size); const w = img.width/across, h = img.height/down; x.drawImage(img, i%across*w, Math.floor(i/across)*h, w, h, 0, 0, size, size); return x.getImageData(0,0,size,size).data; };
  const at = n=>layers.subarray(n*size*size*4, (n+1)*size*size*4);
  for(let i=0;i<6;i++){ const l = at(i), a = tile(cloth,i,3,2), nx = tile(folds,i,3,4), ny = tile(folds,i+6,3,4); for(let k=0;k<l.length;k+=4){ l[k] = a[k]; l[k+1] = nx[k]; l[k+2] = ny[k]; l[k+3] = 255; } }
  for(let i=0;i<3;i++){ const l = at(6+i), a = tile(hair,i,3,2), h = tile(hair,i+3,3,2); for(let k=0;k<l.length;k+=4){ l[k] = a[k]; l[k+1] = l[k+2] = 128; l[k+3] = h[k]; } } // how light, and whether there is a hair at all
  for(let i=0;i<6;i++) at(FOLK_SKIN+i).set(tile(skins,i,3,2));
  for(const b of [skins,cloth,folds,hair]) b.close();
  const t = new THREE.DataArrayTexture(layers, size, size, count); t.format = THREE.RGBAFormat; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; folkMap.value = t;
  for(const g of ['M','F']){ // bones: where they are in the meshes, and how they sit in each other when everything hangs down
    const bind = data.bind[g], m = {}; for(const n in bind) m[n] = new THREE.Matrix4().compose(V3(...bind[n]), new THREE.Quaternion(...bind[n].slice(3)), V3(1,1,1));
    data['bones'+g] = data.bones.map(([name,parent],i)=>{
      const main = BONES[i], b = { name, parent, inverse:m[name].clone().invert(), p:V3(), q:new THREE.Quaternion() };
      if(main){ b.p.set(main[2],main[3],main[4]); if(/^(arm|thigh)/.test(name)) b.p.x = bind[name][0]; }
      else if(name.startsWith('del')) b.p.set(bind[name][0],BONES[5][3],BONES[5][4]);
      else if(!name.startsWith('tw')) m[parent].clone().invert().multiply(m[name]).decompose(b.p, b.q, V3());
      return b;
    });
  }
  folk = data;
}
/* ---- one material for skin, cloth, hair and eyes ---- */
function folkShader(mat, fine){ // fine: folds and pores for people close by
  mat.onBeforeCompile = sh=>{
    sh.uniforms.folkMap = folkMap;
    sh.vertexShader = sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 info; varying vec2 vPu; flat varying vec2 vInfo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPu = uv; vInfo = info;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>',`#include <common>
uniform mediump sampler2DArray folkMap; varying vec2 vPu; flat varying vec2 vInfo; float folkRough = 0.9; vec4 folkT;`)
    .replace('#include <map_fragment>',`folkT = texture(folkMap, vec3(vPu, vInfo.x));
      if(vInfo.y<0.5){ diffuseColor.rgb *= pow(folkT.rgb,vec3(2.2))*vColor.rgb; folkRough = 0.56; }
      else if(vInfo.y<1.5){ diffuseColor.rgb *= vColor.rgb*folkT.r*folkT.r*4.0; folkRough = 0.88; }
      else if(vInfo.y<2.5){ diffuseColor.a = clamp((folkT.a-0.45)/max(fwidth(folkT.a),0.02)+0.5,0.0,1.0); if(diffuseColor.a<0.02) discard; diffuseColor.rgb *= vColor.rgb*folkT.r*folkT.r*4.0; folkRough = vInfo.x>6.5 && vInfo.x<7.5 && vPu.x>0.5 && vPu.y>0.5 ? 0.92 : 0.52; }
      else { diffuseColor.rgb *= mix(vec3(0.80,0.76,0.72)*folkT.r*1.6, vColor.rgb*folkT.r*2.2, folkT.a); folkRough = 0.12; }`)
    .replace('#include <color_fragment>','');
    if(fine) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor = folkRough;').replace('#include <normal_fragment_maps>',`
      if(vInfo.y>0.5 && vInfo.y<1.5){ vec2 s = (folkT.gb*2.0-1.0)*1.25; vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec2 tx = dFdx(vPu), ty = dFdy(vPu); vec3 ax = cross(dy,normal), ay = cross(normal,dx), T = ax*tx.x+ay*ty.x, B = ax*tx.y+ay*ty.y; float d = max(dot(T,T),dot(B,B)), q = d>0.0 ? inversesqrt(d) : 0.0; normal = normalize(T*(s.x*q)-B*(s.y*q)*1.0+normal); }`);
  };
  mat.customProgramCacheKey = ()=>'folk'+fine;
  return mat;
}
// the ends of the hair cover a part of a pixel; the picture itself always stays solid
const folkSet = { vertexColors:true, side:THREE.DoubleSide, shadowSide:THREE.DoubleSide, alphaToCoverage:true, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.ZeroFactor, blendSrcAlpha:THREE.ZeroFactor, blendDstAlpha:THREE.OneFactor };
const folkView = folkShader(new THREE.MeshStandardMaterial({ vertexColors:true, side:THREE.DoubleSide, metalness:0, transparent:true }), true); // your own arms
const folkNear = folkShader(new THREE.MeshStandardMaterial({ ...folkSet, metalness:0 }), true), folkFar = folkShader(new THREE.MeshLambertMaterial(folkSet), false);

/* ---- one person ---- */
function folkGeometry(who, names, arms){ // who: { g, heavy, face, slots:{ part:{slot:colour} }, palette, skinLayer }
  const list = names.map(n=>[n,folk.parts[n]]).filter(e=>e[1]); let n = 0; for(const [,p] of list) n += p.n;
  const pos = new Float32Array(n*3), nor = new Float32Array(n*3), uv = new Float32Array(n*2), col = new Float32Array(n*3), info = new Float32Array(n*2), bone = new Uint8Array(n*4), weight = new Uint8Array(n*4); let o = 0; const starts = [];
  for(const [name,p] of list){
    const base = p.pos[who.g] || p.pos.M || p.pos.F, m = base.length/3, P = new Float32Array(m*3), N = new Float32Array(m*3), heavy = p.d[who.g+'h'], face = who.face ? p.d[who.g+who.face] : null, under = who.hat && name.startsWith('hair_') ? p.d[who.g+who.hat] : null; starts.push(o);
    for(let i=0;i<m*3;i++) P[i] = base[i]/16000+(heavy ? heavy.v[i]*heavy.k*who.heavy : 0)+(face ? face.v[i]*face.k : 0)+(under ? under.v[i]*under.k : 0);
    const T = p.lod[0], M = p.map; // smooth over the seams of the picture
    for(let t=0;t<T.length;t+=3){ const a = M[T[t]]*3, b = M[T[t+1]]*3, c = M[T[t+2]]*3, ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], vx = P[c]-P[a], vy = P[c+1]-P[a+1], vz = P[c+2]-P[a+2], x = uy*vz-uz*vy, y = uz*vx-ux*vz, z = ux*vy-uy*vx; for(const q of [a,b,c]){ N[q] += x; N[q+1] += y; N[q+2] += z; } }
    for(let i=0;i<m*3;i+=3){ const l = Math.hypot(N[i],N[i+1],N[i+2])||1; N[i] /= l; N[i+1] /= l; N[i+2] /= l; }
    const layer = p.layer===FOLK_SKIN ? who.skinLayer : p.layer, one = typeof p.slot==='number', flat = typeof p.shade==='number';
    for(let i=0;i<p.n;i++){
      const q = M[i]*3, k = (o+i)*3, c = who.palette[one ? p.slot : p.slot[i]], s = flat ? p.shade : p.shade[i]/128;
      pos[k] = P[q]; pos[k+1] = P[q+1]; pos[k+2] = P[q+2]; nor[k] = N[q]; nor[k+1] = N[q+1]; nor[k+2] = N[q+2]; col[k] = c[0]*s; col[k+1] = c[1]*s; col[k+2] = c[2]*s;
      uv[(o+i)*2] = p.uv[i*2]/65535; uv[(o+i)*2+1] = p.uv[i*2+1]/65535; info[(o+i)*2] = layer; info[(o+i)*2+1] = p.kind;
      for(let j=0;j<4;j++){ bone[(o+i)*4+j] = p.bone[M[i]*4+j]; weight[(o+i)*4+j] = p.weight[M[i]*4+j]; }
    }
    o += p.n;
  }
  const at = { position:new THREE.BufferAttribute(pos,3), normal:new THREE.BufferAttribute(nor,3), uv:new THREE.BufferAttribute(uv,2), color:new THREE.BufferAttribute(col,3), info:new THREE.BufferAttribute(info,2), skinIndex:new THREE.Uint8BufferAttribute(bone,4), skinWeight:new THREE.BufferAttribute(weight,4,true) };
  const brim = who.hat==='hat' ? folk.brim[who.g] : null, high = i=>(pos[i*3]-brim[0])*brim[3]+(pos[i*3+1]-brim[1])*brim[4]+(pos[i*3+2]-brim[2])*brim[5]>0.012; // hair under a hat is not drawn
  const isArm = arms && folk.bones.map(([n])=>/^(arm|fore|hand|del|tw|f\d)/.test(n)), out = i=>{ let s = 0; for(let j=0;j<4;j++) if(isArm[bone[i*4+j]]) s += weight[i*4+j]; return s<150; };
  const ix = [], levels = (arms ? [0] : [0,1,2]).map(d=>{ // all levels of detail, one after the other
    const start = ix.length; list.forEach(([name,p],j)=>{ const l = p.lod[d], s = starts[j], cut = brim && name.startsWith('hair_'); for(let t=0;t<l.length;t+=3){ const a = l[t]+s, b = l[t+1]+s, c = l[t+2]+s; if((!cut || !high(a) || !high(b) || !high(c)) && !(arms && (out(a) || out(b) || out(c)))) ix.push(a,b,c); } });
    return [start,ix.length-start];
  });
  const geo = new THREE.BufferGeometry(); for(const a in at) geo.setAttribute(a, at[a]); geo.setIndex(new THREE.BufferAttribute(n>65535 ? new Uint32Array(ix) : new Uint16Array(ix),1)); geo.boundingSphere = new THREE.Sphere(V3(0,1,0),1.9); geo.userData = { levels }; geo.setDrawRange(...levels[0]); return geo;
}
function folkBones(g){
  const list = folk['bones'+g].map(b=>{ const o = new THREE.Bone(); o.name = b.name; o.position.copy(b.p); o.quaternion.copy(b.q); o.userData.rest = b.q; return o; }), by = Object.fromEntries(list.map(b=>[b.name,b]));
  folk['bones'+g].forEach((b,i)=>{ if(b.parent) by[b.parent].add(list[i]); }); list[0].updateMatrixWorld(true);
  return { list, by, skeleton:new THREE.Skeleton(list, folk['bones'+g].map(b=>b.inverse.clone())) };
}
/* ---- the small bones that nobody has to think of: shoulders, wrists, fingers, eyes ---- */
const fq = new THREE.Quaternion(), fq2 = new THREE.Quaternion(), FZ = V3(0,0,1), FX = V3(1,0,0), ONE = new THREE.Quaternion();
const twistOf = (q, out)=>{ const l = Math.hypot(q.y,q.w)||1, s = q.w<0 ? -1 : 1; return out.set(0,q.y/l*s,0,q.w/l*s); };
function smallBones(b){
  if(!b.delR) return;
  for(const s of ['R','L']){
    twistOf(b['arm'+s].quaternion, fq); fq.slerp(ONE,0.25); b['del'+s].quaternion.copy(b['arm'+s].quaternion).multiply(fq.conjugate()); // the shoulder swings but hardly twists
    twistOf(b['hand'+s].quaternion, fq); b['tw'+s].quaternion.copy(ONE).slerp(fq,0.62); // the forearm twists with the hand
  }
}
const CURL = { // for each finger and joint: open hand, and closed around a handle
  open:[[0.05,0.06,0.04],[0.10,0.10,0.06],[0.14,0.12,0.06],[0.18,0.14,0.06]], grip:[[0.95,1.35,0.75],[1.05,1.40,0.75],[1.12,1.42,0.75],[1.20,1.40,0.75]], thumb:{ open:[0,0,0], grip:[0.35,0.45,0.55] } };
function closeHand(b, side, k){ // k: 0 open .. 1 a fist around something
  const h = b['hand'+side]; if(!b.f11R || Math.abs((h.userData.grip??-9)-k)<0.012) return; h.userData.grip = k; const sg = side==='R' ? 1 : -1;
  for(let f=2;f<=5;f++) for(let j=0;j<3;j++){ const o = b[`f${f}${j+1}${side}`]; o.quaternion.copy(o.userData.rest).multiply(fq.setFromAxisAngle(FZ, sg*lerp(CURL.open[f-2][j],CURL.grip[f-2][j],k))); }
  for(let j=0;j<3;j++){ const o = b[`f1${j+1}${side}`]; o.quaternion.copy(o.userData.rest).multiply(fq.setFromAxisAngle(FZ, sg*lerp(CURL.thumb.open[j],CURL.thumb.grip[j],k))); }
}

/* ---- who is who ---- */
const FACE_FOR = [0,5,2,4,4,1], FACES_FOR = [[0,3,5,2,0],[0,2,3,5],[0,2,4,5],[4,2,0],[4,1],[1,4]], BROWS = { M:[0,2,0,2,3,0], F:[3,0,3,0,3,3] }; // faces that go with a skin
const HAIR_PARTS = { beanie:['short02','long01'], cap:['short02','ponytail01'], helmet:['short04','ponytail01'], band:['short02','ponytail01'], beard:['short02'], short:['short02','short02'] };
function makeFolk(color, look){ // look: chosen in the locker; without one it is anybody
  const c = hex=>paintOf(hex), mix2 = (a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)), woman = look ? look.woman : Math.random()<0.42, g = woman ? 'F' : 'M', wear = look ? look.wear : pick(['jacket','jacket','hoodie','hoodie','vest','overalls','shirt']), style = look ? look.style : pick(STYLES_FOR[woman ? 1 : 0]);
  const tone = look ? SKINS.indexOf(look.paint.skin) : Math.floor(Math.random()*SKINS.length), face = look && look.face!==undefined ? look.face : look ? FACE_FOR[tone] : pick(FACES_FOR[tone]), dark = tone>=4, older = face===3 || (!look && Math.random()<0.25), layer = (woman ? 3 : 0)+(dark ? 2 : older ? 1 : 0), avg = folk.skins[layer], want = c(SKINS[tone]);
  const top = mix2(c(color),[0.085,0.080,0.070],0.42), leather = c(pick([0x3c2a1d,0x4e3726,0x2a2522])), hair = c(tone>=3 && !look ? pick(HAIRS.slice(0,3)) : pick(HAIRS));
  const palette = [want.map((v,i)=>lerp(1,v/avg[i],0.8)), [1,1,1], hair, top, top.map(v=>v*0.55), c(pick([0x9a958a,0x3a3d42,0x6b6f72,0x8b8270])), c(pick(LEGS)), c(pick([0x3a2c22,0x4a3626,0x26231f])), [0.018,0.017,0.016], leather, c(pick(PACKS)), [0.42,0.40,0.36], [1,1,1], c(dark ? EYES[0] : pick(EYES)), [0.006,0.005,0.004], leather, mix2(c(pick([0x3c4238,0x2f3138,0x5d4a36,0x4a3030])),top,0.25)];
  if(look){ for(const k in look.paint) if(k!=='skin') palette[C[k]] = c(look.paint[k]); palette[C.iris] = c(EYES[dark ? 0 : (look.face||0)%EYES.length]); }
  const hat = HATS.has(style), cut = (HAIR_PARTS[style]||[HAIR_OF[style],HAIR_OF[style]])[woman ? 1 : 0] || HAIR_OF[style], beard = woman ? 0 : style==='beard' ? 3 : !look && Math.random()<0.25 ? 1 : 0;
  const names = ['head','hands','skin_'+wear,'eyes','lashes','brow'+BROWS[g][face],'suit_'+wear,'shoes','hair_'+cut,'pack','straps_'+wear]; if(hat) names.push('hat_'+style); if(cut==='bun') names.push('bunball'); if(wear==='hoodie') names.push('hood'); if(wear==='vest') names.push('vest'); for(let i=0;i<beard;i++) names.push('beard'+i);
  const who = { g, wear, palette, skinLayer:FOLK_SKIN+layer, face, heavy:look ? 0 : Math.max(0,rand(-1,1)), hat:style==='band' ? 'band' : hat ? 'hat' : null };
  const { list, by, skeleton } = folkBones(g), mesh = new THREE.SkinnedMesh(folkGeometry(who, names), folkNear), group = new THREE.Group(); mesh.bind(skeleton, new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(V3(0,1,0),1.9); mesh.castShadow = mesh.receiveShadow = true;
  group.add(list[0], mesh); smallBones(by); closeHand(by,'R',0.2); closeHand(by,'L',0.2);
  return { g:group, body:[mesh], height:(woman ? 0.965 : 1)*(look ? 1 : rand(0.97,1.03)), bones:by, palette, woman, wear, who };
}
function makePerson(color, look){ return folk ? makeFolk(color, look) : makePlainPerson(color, look); }
const FINE = matchMedia('(pointer:coarse)').matches ? [4,18] : [7,26];
function showBody(u, away){ // away: distance squared. Far away a person is made of fewer triangles
  const d = Math.sqrt(away)*(zoomed ? 0.3 : 1), b = u.body; if(b.length>1){ b[0].visible = d<34; b[1].visible = d>=34; return; }
  const m = b[0], level = d<FINE[0] ? 0 : d<FINE[1] ? 1 : 2; if(m.userData.level===level) return; m.userData.level = level;
  const [start,count] = m.geometry.userData.levels[level], mat = level<2 ? folkNear : folkFar; m.geometry.setDrawRange(start,count); if(u.ghost) m.userData.own = mat; else m.material = mat;
}
function dropBody(u){ for(const m of u.body) m.geometry.dispose(); }
function liveFace(u, dt, mood=0, shut=0){ // blinking, glancing about, a smile. mood: 0 calm .. 1 happy
  const b = u.bones; if(!b.lids || u.body[0].userData.level>1) return; const s = u.face || (u.face = { next:rand(0.5,4), t:9, look:0, x:0, y:0, tx:0, ty:0, mood:0 });
  s.next -= dt; s.t += dt; if(s.next<=0){ s.t = 0; s.next = Math.random()<0.15 ? 0.28 : rand(1.8,5.5); }
  s.look -= dt; if(s.look<=0){ s.look = rand(0.5,2.6); s.tx = rand(-1,1)*rand(0,0.32); s.ty = rand(-0.10,0.12); }
  const e = 1-Math.exp(-dt*28); s.x += (s.tx-s.x)*e; s.y += (s.ty-s.y)*e; s.mood += (mood-s.mood)*(1-Math.exp(-dt*5));
  const blink = Math.max(shut, s.t<0.17 ? Math.sin(s.t/0.17*Math.PI) : 0); b.lids.rotation.x = blink*LID+s.y*0.35;
  for(const o of [b.eyeR,b.eyeL]) o.rotation.set(s.y+blink*0.1, s.x, 0);
  const rest = o=>o.userData.at || (o.userData.at = o.position.clone()); b.smileR.position.copy(rest(b.smileR)).add(gp.set(-0.0045,0.0065,-0.003).multiplyScalar(s.mood)); b.smileL.position.copy(rest(b.smileL)).add(gp.set(0.0045,0.0065,-0.003).multiplyScalar(s.mood)); b.brow.position.copy(rest(b.brow)).add(gp.set(0,0.003,0).multiplyScalar(s.mood)); b.jaw.rotation.x = 0.03*s.mood+shut*0.06;
}
const LID = 0.55;
const folkArms = (names, who)=>folkGeometry(who, names, true); // sleeves and hands only
