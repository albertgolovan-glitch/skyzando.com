/* =======================================================================
   BUILDINGS, part 1: the kit
   A building is a list of solid blocks in its own frame: x across the front, z towards the street,
   y up from the ground floor. The same blocks are drawn, walked on, bumped into, seen past and
   shot at, so what you see is always what is there.
======================================================================= */
const GROUND = -0.3;  // the ground outside, seen from the ground floor
const WALL = 0.25;    // how thick an outside wall is
const paintOf = hex=>{ const c = new THREE.Color(hex); return [c.r,c.g,c.b]; };
const WHITE = [1,1,1], IRON = paintOf(0x3b3d40);
const WOOD = paintOf(0xb08c63), DARKWOOD = paintOf(0x664a35);              // plain painted wood
const PINE = [0.95,0.82,0.66], OAK = [0.62,0.47,0.36], WALNUT = [0.42,0.31,0.23]; // stains for the wooden surfaces

// Collects faces per surface and turns them into one mesh each
class Paint {
  constructor(){ this.parts = {}; this.place(0,0,0,0,false); }
  place(x, y, z, rot, flip){ this.x = x; this.y = y; this.z = z; this.c = Math.cos(rot); this.s = Math.sin(rot); this.m = flip ? -1 : 1; }
  // pts: corners, counterclockwise seen from outside; n: normal; u, v: the way the texture runs; shade: brightness per corner
  face(mat, pts, n, u, v, tint, shade){
    const q = this.parts[mat] || (this.parts[mat] = { pos:[], nor:[], uv:[], col:[], idx:[] }), { c, s, m } = this, base = q.pos.length/3, nx = n[0]*m;
    for(let i=0;i<pts.length;i++){
      const p = pts[i], px = p[0]*m, k = shade ? shade[i] : 1;
      q.pos.push(this.x+px*c+p[2]*s, this.y+p[1], this.z-px*s+p[2]*c);
      q.nor.push(nx*c+n[2]*s, n[1], -nx*s+n[2]*c);
      q.uv.push(p[0]*u[0]+p[1]*u[1]+p[2]*u[2], p[0]*v[0]+p[1]*v[1]+p[2]*v[2]);
      q.col.push(tint[0]*k, tint[1]*k, tint[2]*k);
    }
    for(let i=1;i<pts.length-1;i++){ if(m>0) q.idx.push(base,base+i,base+i+1); else q.idx.push(base,base+i+1,base+i); }
  }
  meshes(materials=WALL_MATERIALS){
    return Object.entries(this.parts).map(([mat,q])=>{
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(q.pos,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.nor,3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv,2)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.col,3));
      g.setIndex(q.idx);
      const m = new THREE.Mesh(g, materials[mat]);
      m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false;
      return m;
    });
  }
}
// Snow settles on everything that lies open to the sky where it is winter
const SNOW_VERTEX = `uniform sampler2D uSeason; varying float vSnow; varying vec3 vSnowAt, vSnowUp;
void snowAt(vec3 at, vec3 n){
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = modelMatrix*instanceMatrix;
  #endif
  vec4 w = m*vec4(at, 1.); vSnowAt = w.xyz; vSnowUp = mat3(m)*n; vSnow = smoothstep(0.35, 0.65, texture2D(uSeason, (w.xz+${HALF}.)/${(4*SEA_N).toFixed(1)}+${(0.5/SEA_N).toFixed(6)}).r);
}
`, SNOW_FRAGMENT = 'varying float vSnow; varying vec3 vSnowAt, vSnowUp;\n';
function settleSnow(sh, from=0.45){ // from: how steep it may still be, 1 is level
  sh.uniforms.uSeason = { value:seasonMap };
  sh.vertexShader = SNOW_VERTEX+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsnowAt(transformed, normal);');
  sh.fragmentShader = SNOW_FRAGMENT+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    { float up = normalize(vSnowUp).y+sin(vSnowAt.x*3.1+sin(vSnowAt.z*2.3)*1.4)*sin(vSnowAt.z*2.7+vSnowAt.y*1.9)*0.07; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.69, 0.78)*(0.94+0.06*sin(vSnowAt.x*1.3)*sin(vSnowAt.z*1.7)), vSnow*smoothstep(${from.toFixed(2)}, ${(from+0.2).toFixed(2)}, up)); }`);
}
const WALL_MATERIALS = {}, DRY_MATERIALS = {}; // dry: for things that stand in rooms
for(const [name, s] of Object.entries(SURFACES)){ // most surfaces are matte; metal, tiles and paving shine a little
  const o = { map:s.map, normalMap:s.normalMap, vertexColors:true }, shine = { metal:[0.55,0.35], tiles:[0.8,0], cobble:[0.75,0] }[name];
  WALL_MATERIALS[name] = shine ? new THREE.MeshStandardMaterial({ ...o, roughness:shine[0], metalness:shine[1] }) : new THREE.MeshLambertMaterial(o);
}
WALL_MATERIALS.plain = new THREE.MeshLambertMaterial({ vertexColors:true });
WALL_MATERIALS.glow = new THREE.MeshBasicMaterial({ vertexColors:true });
for(const name in WALL_MATERIALS){ DRY_MATERIALS[name] = WALL_MATERIALS[name].clone(); if(!['glow','boards','plaster','cobble'].includes(name)) WALL_MATERIALS[name].onBeforeCompile = sh=>settleSnow(sh); }

// Painted boards: the wood under it darkens every colour, so lift it a little
const visible = c=>{ const m = Math.max(...c), q = c.map((v,i)=>Math.max(v,m*(i<2 ? 0.42 : 0.38))), k = Math.max(1.7, 0.27/(q[0]*0.3+q[1]*0.6+q[2]*0.1)); return q.map(v=>v*k); };
const X = [1,0,0], Y = [0,1,0], Z = [0,0,1], nZ = [0,0,-1];
// Openings in a wall: at = its middle, w = width, y0..y1 = height above the floor of that storey
const door = (at, w=1.4, h=2.25)=>({ kind:'door', at, w, y0:0, y1:h });
const gap = (at, w=1.4, h=2.3)=>({ kind:'gap', at, w, y0:0, y1:h });
const gate = (at, w=3, h=3)=>({ kind:'gate', at, w, y0:0, y1:h });
const win = (at, w=1.3, y0=0.95, y1=2.25)=>({ kind:'window', at, w, y0, y1 });

class Kit {
  constructor(look, outside, inside){
    Object.assign(this, { look, paint:outside, outside, inside, solids:[], doors:[], panes:[], chests:[], posts:[], smokes:[] });
  }
  indoors(on=true){ this.paint = on ? this.inside : this.outside; return this; } // furniture is only drawn when somebody is near
  solid(x0, x1, y0, y1, z0, z1, o={}){
    const [t0,tx,tz] = o.top||[y1,0,0], [b0,bx,bz] = o.bot||[y0,0,0];
    this.solids.push({ x0, x1, z0, z1, t0, tx, tz, b0, bx, bz, thin:!!o.thin }); // thin: railings, which nobody hides behind
  }
  // The faces of a block that can be seen: l r = left, right; f b = front, back; u d = up, down. top/bot: [height, slope along x, slope along z]
  draw(mat, x0, x1, y0, y1, z0, z1, { faces='lrfbu', tint=WHITE, shade=[0.84,1], top, bot, turn }={}){
    const T = top ? (x,z)=>top[0]+top[1]*x+top[2]*z : ()=>y1, B = bot ? (x,z)=>bot[0]+bot[1]*x+bot[2]*z : ()=>y0, [lo,hi] = shade, side = [lo,lo,hi,hi];
    const t = (x,z)=>[x,T(x,z),z], b = (x,z)=>[x,B(x,z),z], put = (pts,n,u,v,s)=>this.paint.face(mat,pts,n,u,v,tint,s);
    for(const f of faces){
      if(f==='f') put([b(x0,z1),b(x1,z1),t(x1,z1),t(x0,z1)], Z, X, Y, side);
      else if(f==='b') put([b(x1,z0),b(x0,z0),t(x0,z0),t(x1,z0)], nZ, X, Y, side);
      else if(f==='r') put([b(x1,z1),b(x1,z0),t(x1,z0),t(x1,z1)], X, Z, Y, side);
      else if(f==='l') put([b(x0,z0),b(x0,z1),t(x0,z1),t(x0,z0)], [-1,0,0], Z, Y, side);
      else {
        const up = f==='u', [,sx,sz] = (up?top:bot)||[0,0,0], l = Math.hypot(sx,1,sz), n = up ? [-sx/l,1/l,-sz/l] : [sx/l,-1/l,sz/l], h = Math.hypot(sx,sz);
        let u = X, v = turn ? Z : nZ; if(turn){ u = Z; v = X; }
        if(h>0){ const k = h*Math.sqrt(1+h*h); v = [sx/k,h*h/k,sz/k]; u = up ? [v[1]*n[2]-v[2]*n[1],v[2]*n[0]-v[0]*n[2],v[0]*n[1]-v[1]*n[0]] : [Math.abs(sz)/h,0,Math.abs(sx)/h]; } // roof tiles run up the slope
        put(up ? [t(x0,z1),t(x1,z1),t(x1,z0),t(x0,z0)] : [b(x0,z0),b(x1,z0),b(x1,z1),b(x0,z1)], n, u, v, up ? [hi,hi,hi,hi] : [lo,lo,lo,lo]);
      }
    }
  }
  block(mat, x0, x1, y0, y1, z0, z1, o={}){ this.solid(x0,x1,y0,y1,z0,z1,o); this.draw(mat,x0,x1,y0,y1,z0,z1,o); }
  trim(x0, x1, y0, y1, z0, z1, tint, o={}){ this.draw('plain',x0,x1,y0,y1,z0,z1,{ faces:'lrfbud', tint:tint||this.look.trim, shade:[0.9,1], ...o }); }

  /* ---- walls ---- */
  // Along x or z from a to b, between c0 and c1 across. side: which face looks outside (1: the one at c1, -1: at c0, 0: none)
  wall(axis, a, b, c0, c1, y0, y1, holes=[], side=0, o={}){
    const { look } = this, alongX = axis==='x', shade = (y,out)=>(out ? 0.76 : 0.72)+(out ? 0.24 : 0.16)*(y-y0)/(y1-y0);
    const box = (p0,p1,q0,q1,d0=c0,d1=c1)=>alongX ? [p0,p1,q0,q1,d0,d1] : [d0,d1,q0,q1,p0,p1];
    const inner = o.inner || look.inner || 'plaster', innerTint = o.innerTint || look.innerTint || paintOf(0xe9dfca), outer = o.outer || look.wall, outerTint = o.outerTint || look.wallTint;
    const piece = (p0,p1,q0,q1,extra='')=>{
      if(p1-p0<0.01 || q1-q0<0.01) return;
      const r = box(p0,p1,q0,q1);
      this.solid(...r);
      for(const s of [-1,1]){
        const out = side===s, face = alongX ? (s<0?'b':'f') : (s<0?'l':'r'), was = this.paint;
        this.paint = out ? this.outside : side ? this.inside : was;
        this.draw(out?outer:inner, ...r, { faces:face, tint:out?outerTint:innerTint, shade:[shade(q0,out),shade(q1,out)] });
        this.paint = was;
      }
      if(extra) this.draw(side?outer:inner, ...r, { faces:extra, tint:side?outerTint:innerTint });
    };
    let at = a;
    for(const h of [...holes].sort((p,q)=>p.at-q.at)){
      const h0 = h.at-h.w/2, h1 = h.at+h.w/2;
      piece(at, h0, y0, y1);
      piece(h0, h1, y0, y0+h.y0);
      piece(h0, h1, y0+h.y1, y1);
      this.opening(h, axis, h0, h1, c0, c1, y0, side);
      at = h1;
    }
    piece(at, b, y0, y1);
    if(o.ends){ const r0 = box(a,a,y0,y1), r1 = box(b,b,y0,y1); this.draw(outer,...r0,{ faces:alongX?'l':'b', tint:outerTint }); this.draw(outer,...r1,{ faces:alongX?'r':'f', tint:outerTint }); }
    if(o.cap) this.draw(outer, ...box(a,b,y1,y1), { faces:'u', tint:outerTint });
  }
  opening(h, axis, h0, h1, c0, c1, y, side){
    const { look } = this, alongX = axis==='x', y0 = y+h.y0, y1 = y+h.y1, was = this.paint, e = 0.035, f = 0.08, mid = (c0+c1)/2;
    const box = (p0,p1,q0,q1,d0,d1)=>alongX ? [p0,p1,q0,q1,d0,d1] : [d0,d1,q0,q1,p0,p1];
    if(side) this.paint = this.outside;
    const d0 = c0-e, d1 = c1+e, frame = (p0,p1,q0,q1)=>this.trim(...box(p0,p1,q0,q1,d0,d1));
    frame(h0-f/2,h0+f/2,y0,y1+f/2); frame(h1-f/2,h1+f/2,y0,y1+f/2); frame(h0-f/2,h1+f/2,y1-f/2,y1+f/2);
    if(h.kind==='window'){
      const out = side||1, s0 = side<0 ? c0-0.12 : c0-0.05, s1 = side>0 ? c1+0.12 : c1+0.05;
      this.trim(...box(h0-0.1,h1+0.1,y0-0.07,y0+0.03,s0,s1));                 // sill
      this.trim(...box(h.at-0.025,h.at+0.025,y0,y1,mid-0.025,mid+0.025));      // glazing bars
      this.trim(...box(h0,h1,(y0+y1)/2+0.1,(y0+y1)/2+0.15,mid-0.025,mid+0.025));
      this.panes.push({ axis, at:h.at, c:mid, w:h.w, y0, y1 });
      if(look.shutters && side && h.w<1.5) for(const [p0,p1] of [[h0-h.w/2-0.08,h0-0.08],[h1+0.08,h1+h.w/2+0.08]]){
        const q0 = out>0 ? c1 : c0-0.05, q1 = out>0 ? c1+0.05 : c0;
        this.draw('planks', ...box(p0,p1,y0,y1,q0,q1), { tint:visible(look.shutters), faces:'lrfbud' });
      }
    } else if(h.kind==='door') this.doors.push({ axis, at:h.at, c:mid, w:h.w, h:h.y1, y });
    else if(h.kind==='gate' && side) for(const s of [-1,1]){ // big barn doors, folded back against the wall
      const p0 = s<0 ? h0-h.w/2-0.06 : h1+0.06, q0 = side>0 ? c1+0.03 : c0-0.11, r = box(p0,p0+h.w/2,y0+0.04,y1,q0,q0+0.08);
      this.draw('planks', ...r, { tint:visible(look.door), faces:'lrfbu' });
      const g = (pa,pb,qa,qb)=>this.trim(...box(pa,pb,qa,qb,q0-0.02,q0+0.1), look.trim);
      g(p0,p0+h.w/2,y0+0.3,y0+0.45); g(p0,p0+h.w/2,y1-0.45,y1-0.3);
    }
    this.paint = was;
  }
  // The four outside walls around a room of 2W by 2D. sides: openings in front (f), back (b), left (l) and right (r)
  walls(W, D, y0, y1, { f=[], b=[], l=[], r=[] }={}, o={}){
    this.wall('x', -W-WALL, W+WALL, D, D+WALL, y0, y1, f, 1, o);
    this.wall('x', -W-WALL, W+WALL, -D-WALL, -D, y0, y1, b, -1, o);
    this.wall('z', -D, D, -W-WALL, -W, y0, y1, l, -1, o);
    this.wall('z', -D, D, W, W+WALL, y0, y1, r, 1, o);
    this.corners(W, D, y0, y1, o);
  }
  corners(W, D, y0, y1, o={}){ // the walls meet here: close the ends of the long ones, with corner stones or boards
    for(const sx of [-1,1]) for(const sz of [-1,1]){
      const x = sx*(W+WALL), z = sz*(D+WALL), q = sx*0.03, r = sz*0.03, k = 0.32, a = Math.min, b = Math.max, look = { faces:'lrfbd', tint:this.look.cornerTint||this.look.trim, shade:[0.8,1] };
      this.draw(o.outer||this.look.wall, x,x,y0,y1, sz>0?D:-D-WALL, sz>0?D+WALL:-D, { faces:sx>0?'r':'l', tint:o.outerTint||this.look.wallTint, shade:[0.76,1] });
      if(!this.look.corner) continue;
      this.draw(this.look.corner, a(x-sx*k,x+q), b(x-sx*k,x+q), y0, y1, a(z,z+r), b(z,z+r), look);
      this.draw(this.look.corner, a(x,x+q), b(x,x+q), y0, y1, a(z-sz*k,z), b(z-sz*k,z), look);
    }
  }
  // Stone foundation with floor boards on top
  base(W, D, floor='boards', tint=WHITE){
    const w = W+WALL+0.06, d = D+WALL+0.06;
    this.solid(-w,w,GROUND-1.6,0,-d,d);
    this.draw('stone',-w,w,GROUND-1.6,0,-d,d,{ tint:this.look.stone||WHITE, shade:[0.6,0.92] });
    this.indoors(); this.draw(floor,-W,W,0,0.004,-D,D,{ faces:'u', tint, shade:[0.8,0.82] }); this.indoors(false);
  }
  step(x, z, w=1.9, dir='f'){ // a flat stone in front of a door
    const r = dir==='f' ? [x-w/2,x+w/2,z,z+0.62] : dir==='b' ? [x-w/2,x+w/2,z-0.62,z] : dir==='l' ? [x-0.62,x,z-w/2,z+w/2] : [x,x+0.62,z-w/2,z+w/2];
    this.block('stone', r[0],r[1],GROUND-0.4,-0.15,r[2],r[3], { tint:this.look.stone||WHITE });
  }
  // A floor or ceiling with holes ([x0,x1,z0,z1]) for stairs; y is its upper side
  slab(x0, x1, z0, z1, y, th=0.2, holes=[], { top='boards', topTint=WHITE, bot='plaster', botTint=paintOf(0xd9cfba) }={}){
    let parts = [[x0,x1,z0,z1]];
    for(const [a,b,c,d] of holes) parts = parts.flatMap(([p,q,r,s])=>{
      if(b<=p || a>=q || d<=r || c>=s) return [[p,q,r,s]];
      const out = [], m0 = Math.max(r,c), m1 = Math.min(s,d);
      if(c>r) out.push([p,q,r,c]);
      if(d<s) out.push([p,q,d,s]);
      if(a>p) out.push([p,a,m0,m1]);
      if(b<q) out.push([b,q,m0,m1]);
      return out;
    });
    for(const [p,q,r,s] of parts){
      this.solid(p,q,y-th,y,r,s);
      if(top) this.draw(top,p,q,y-th,y,r,s,{ faces:'u', tint:topTint, shade:[0.8,0.84] });
      if(bot) this.draw(bot,p,q,y-th,y,r,s,{ faces:'d', tint:botTint, shade:[0.62,1] });
    }
    for(const [a,b,c,d] of holes) for(const r of [[a-0.02,a+0.03,c,d],[b-0.03,b+0.02,c,d],[a,b,c-0.02,c+0.03],[a,b,d-0.03,d+0.02]]) this.trim(r[0],r[1],y-th-0.02,y+0.01,r[2],r[3],WOOD);
  }
  // Stairs from y0 to y1; dir is the way up. You walk on a slope through the middle of the steps
  stairs(x0, x1, z0, z1, y0, y1, dir, { closed=true, rail='' }={}){
    const along = dir[0], up = dir[1]==='+' ? 1 : -1, a0 = along==='x'?x0:z0, a1 = along==='x'?x1:z1, k = (y1-y0)/(a1-a0)*up, h0 = up>0 ? y0-k*a0 : y0-k*a1;
    const plane = d=>along==='x' ? [h0+d,k,0] : [h0+d,0,k], bot = closed ? undefined : plane(-0.3);
    this.solid(x0,x1,y0,y1,z0,z1,{ top:plane(0), bot });
    if(!closed) this.draw('planks',x0+0.02,x1-0.02,y0,y1,z0,z1,{ top:plane(-0.02), bot:plane(-0.26), faces:'lrfbd', tint:OAK, shade:[0.8,1] });
    const n = Math.round((y1-y0)/0.19), rise = (y1-y0)/n, run = (a1-a0)/n, front = along==='x' ? (up>0?'l':'r') : (up>0?'b':'f');
    for(let i=0;i<n;i++){
      const y = y0+(i+0.6)*rise, p = up>0 ? a0+i*run : a1-(i+1)*run, low = closed ? y0 : y-rise, r = along==='x' ? [p,p+run,low,y,z0,z1] : [x0,x1,low,y,p,p+run];
      this.draw('boards', ...r, { faces:(along==='x'?'fb':'lr')+front, tint:[0.72,0.6,0.5], shade:[0.7,0.8] });
      this.draw('boards', ...(along==='x' ? [p-0.02,p+run+0.02,y-0.04,y+0.012,z0-0.02,z1+0.02] : [x0-0.02,x1+0.02,y-0.04,y+0.012,p-0.02,p+run+0.02]), { faces:'lrfbu', tint:[1,0.9,0.78], shade:[0.7,0.95], turn:along==='x' });
    }
    for(const s of rail){ // banister on the open side
      const c = { l:x0, r:x1-0.07, b:z0, f:z1-0.07 }[s], r = along==='x' ? [x0,x1,0,0,c,c+0.07] : [c,c+0.07,0,0,z0,z1];
      this.solid(...r,{ top:plane(0.95), bot:plane(0), thin:true });
      this.draw('plain',...r,{ top:plane(1), bot:plane(0.9), faces:'lrfbud', tint:DARKWOOD });
      for(let i=0;i<n;i+=1){ const p = a0+(i+0.5)*run, y = (up>0 ? (i+0.5) : (n-i-0.5))*rise+y0, q = along==='x' ? [p-0.025,p+0.025,y,y+0.92,c+0.01,c+0.06] : [c+0.01,c+0.06,y,y+0.92,p-0.025,p+0.025]; this.trim(...q,DARKWOOD,{ faces:'lrfb' }); }
    }
  }
  railing(axis, a, b, c, y, h=0.95, tint=DARKWOOD){
    const n = Math.max(1,Math.round((b-a)/0.24)), box = (p0,p1,q0,q1,w)=>axis==='x' ? [p0,p1,q0,q1,c-w,c+w] : [c-w,c+w,q0,q1,p0,p1];
    this.solid(...box(a,b,y,y+h,0.04),{ thin:true });
    this.trim(...box(a,b,y+h-0.07,y+h,0.045),tint);
    this.trim(...box(a,b,y+0.08,y+0.13,0.03),tint);
    for(let i=0;i<=n;i++){ const p = a+(b-a)*i/n, big = i===0||i===n||i%8===0; this.trim(...box(p-(big?0.05:0.02),p+(big?0.05:0.02),y,y+h+(big?0.05:-0.05),big?0.05:0.02),tint,{ faces:big?'lrfbu':'lrfb' }); }
  }

  /* ---- roofs ---- */
  // Pitched roof on walls around 2W by 2D, ridge along x or z; y: top of the walls
  gable(axis, W, D, y, pitch, { over=0.45, open=false, roof, roofTint, attic=true }={}){
    const { look } = this, alongX = axis==='x', H = (alongX?D:W)+WALL, L = (alongX?W:D)+WALL, th = 0.18, ridge = y+pitch*H, far = H+over, end = L+over, mat = roof||look.roof||'tiles', tint = roofTint||look.roofTint||WHITE;
    const plane = (d,s)=>alongX ? [ridge+d,0,-pitch*s] : [ridge+d,-pitch*s,0];
    for(const s of [-1,1]){
      const lo = s<0?-far:0, hi = s<0?0:far, r = alongX ? [-end,end,0,0,lo,hi] : [lo,hi,0,0,-end,end], eave = alongX ? (s<0?'b':'f') : (s<0?'l':'r');
      this.solid(...r,{ top:plane(th,s), bot:plane(0,s) });
      this.draw(mat,...r,{ top:plane(th,s), bot:plane(0,s), faces:'u', tint });
      this.draw('planks',...r,{ top:plane(th,s), bot:plane(0,s), faces:'d', tint:[0.55,0.44,0.36], shade:[0.7,1] });
      this.draw('plain',...r,{ top:plane(th+0.02,s), bot:plane(-0.06,s), faces:eave+(alongX?'lr':'fb'), tint:look.trim });
      // gable ends: the triangle between the walls and the roof
      const g0 = s<0?-H:0, g1 = s<0?0:H;
      for(const e of [-1,1]){
        const p0 = e<0?-L:L-WALL, p1 = e<0?-L+WALL:L, q = alongX ? [p0,p1,y,y,g0,g1] : [g0,g1,y,y,p0,p1], out = alongX ? (e<0?'l':'r') : (e<0?'b':'f'), back = alongX ? (e<0?'r':'l') : (e<0?'f':'b');
        this.solid(...q,{ top:plane(0,s) });
        this.draw(look.gable||look.wall,...q,{ top:plane(0,s), faces:out, tint:look.gableTint||look.wallTint });
        if(open) this.draw('planks',...q,{ top:plane(0,s), faces:back, tint:[0.62,0.5,0.4], shade:[0.6,0.7] });
      }
    }
    const cap = paintOf(mat==='metal'?0x8d9498:0x96543a).map((v,i)=>v*tint[i]*0.9);
    this.draw('plain',...(alongX ? [-end,end,ridge+th-0.05,ridge+th+0.06,-0.12,0.12] : [-0.12,0.12,ridge+th-0.05,ridge+th+0.06,-end,end]),{ faces:'lrfbu', tint:cap });
    if(attic) for(const e of [-1,1]){ // a little window up in the gable
      const c = e*(L+0.02), r = 0.38, my = y+pitch*H*0.42, q = (a,b,p,s,d)=>alongX ? [Math.min(c,c+e*d),Math.max(c,c+e*d),p,s,a,b] : [a,b,p,s,Math.min(c,c+e*d),Math.max(c,c+e*d)];
      this.trim(...q(-r-0.08,r+0.08,my-r-0.08,my+r+0.08,0.03)); this.trim(...q(-r,r,my-r,my+r,0.045),paintOf(0x2b3942)); this.trim(...q(-0.02,0.02,my-r,my+r,0.06)); this.trim(...q(-r,r,my-0.02,my+0.02,0.06));
    }
    return ridge+th;
  }
  chimney(x0, x1, z0, z1, y0, y1){
    this.smokes.push({ x:(x0+x1)/2, y:y1+0.45, z:(z0+z1)/2 });
    this.block('brick',x0,x1,y0,y1,z0,z1,{ tint:[0.8,0.74,0.7] });
    this.block('stone',x0-0.07,x1+0.07,y1,y1+0.14,z0-0.07,z1+0.07,{ faces:'lrfbud', tint:[0.8,0.8,0.8] });
    this.trim((x0+x1)/2-0.12,(x0+x1)/2+0.12,y1+0.14,y1+0.42,(z0+z1)/2-0.12,(z0+z1)/2+0.12,paintOf(0x9a5a3e));
  }
  // A lean-to roof on posts along the front
  porch(x0, x1, z0, z1, y0, y1, posts, rail=[]){
    const k = (y0-y1)/(z1-z0), top = [y0-k*z1+0.12,0,k], bot = [y0-k*z1,0,k];
    this.block(this.look.roof||'tiles',x0,x1,0,0,z0,z1,{ top, bot, faces:'u', tint:this.look.roofTint });
    this.draw('plain',x0,x1,0,0,z0,z1,{ top:[top[0]+0.01,0,k], bot:[bot[0]-0.05,0,k], faces:'lrf', tint:this.look.trim });
    this.draw('planks',x0,x1,0,0,z0,z1,{ top, bot, faces:'d', tint:[0.6,0.5,0.42] });
    this.trim(x0+0.05,x1-0.05,y0-0.18,y0-0.02,z1-0.28,z1-0.14,WOOD);
    for(const x of posts){ this.solid(x-0.08,x+0.08,GROUND-0.5,y0,z1-0.29,z1-0.13); this.trim(x-0.08,x+0.08,GROUND-0.5,y0-0.1,z1-0.29,z1-0.13,WOOD); }
  }

  /* ---- furniture ---- */
  table(x, z, w, d, y=0, h=0.78){
    this.solid(x-w/2,x+w/2,y,y+h,z-d/2,z+d/2);
    this.draw('boards',x-w/2,x+w/2,y+h-0.06,y+h,z-d/2,z+d/2,{ faces:'lrfbud', tint:[0.95,0.8,0.65] });
    for(const sx of [-1,1]) for(const sz of [-1,1]) this.trim(x+sx*(w/2-0.08)-0.035,x+sx*(w/2-0.08)+0.035,y,y+h-0.05,z+sz*(d/2-0.08)-0.035,z+sz*(d/2-0.08)+0.035,DARKWOOD,{ faces:'lrfb' });
  }
  chair(x, z, back, y=0){ // back: the side of its back rest; low enough to step over
    this.solid(x-0.21,x+0.21,y,y+0.45,z-0.21,z+0.21);
    this.trim(x-0.21,x+0.21,y+0.41,y+0.46,z-0.21,z+0.21,WOOD);
    for(const sx of [-1,1]) for(const sz of [-1,1]) this.trim(x+sx*0.18-0.02,x+sx*0.18+0.02,y,y+0.42,z+sz*0.18-0.02,z+sz*0.18+0.02,WOOD,{ faces:'lrfb' });
    const q = { l:[x-0.21,x-0.17,z-0.21,z+0.21], r:[x+0.17,x+0.21,z-0.21,z+0.21], b:[x-0.21,x+0.21,z-0.21,z-0.17], f:[x-0.21,x+0.21,z+0.17,z+0.21] }[back];
    this.trim(q[0],q[1],y+0.62,y+0.92,q[2],q[3],WOOD); this.trim(q[0],q[1],y+0.45,y+0.62,q[2]+(q[3]-q[2])*0.42,q[2]+(q[3]-q[2])*0.58,WOOD);
  }
  bed(x0, x1, z0, z1, head, tint=paintOf(0x7d3b35), y=0){ // head: 'b' or 'f'
    this.solid(x0,x1,y,y+0.52,z0,z1);
    this.draw('planks',x0,x1,y+0.1,y+0.34,z0,z1,{ tint:WALNUT });
    this.trim(x0+0.04,x1-0.04,y+0.34,y+0.52,z0+0.04,z1-0.04,paintOf(0xe8e2d2),{ faces:'lrfbu' });
    const h = head==='b', p0 = h ? z0+0.08 : z1-0.5, b0 = h ? z0+0.62 : z0+0.02, b1 = h ? z1-0.02 : z1-0.62;
    this.trim(x0+0.18,x1-0.18,y+0.52,y+0.62,p0,p0+0.42,paintOf(0xf4f0e6)); this.trim(x0+0.01,x1-0.01,y+0.3,y+0.56,b0,b1,tint);
    this.solid(x0,x1,y,y+0.95,h?z0-0.06:z1,h?z0:z1+0.06); this.draw('planks',x0,x1,y,y+0.95,h?z0-0.06:z1,h?z0:z1+0.06,{ tint:WALNUT });
  }
  cabinet(x0, x1, z0, z1, h=2, y=0, tint=OAK){
    this.solid(x0,x1,y,y+h,z0,z1); this.draw('planks',x0,x1,y,y+h,z0,z1,{ tint });
    this.draw('planks',x0-0.03,x1+0.03,y+h-0.06,y+h+0.02,z0-0.03,z1+0.03,{ faces:'lrfbud', tint:tint.map(v=>v*0.75) });
  }
  shelf(x0, x1, z0, z1, h=2, y=0){ // an open rack full of things
    this.solid(x0,x1,y,y+h,z0,z1);
    const alongX = x1-x0>z1-z0, n = 4, colors = [0x8c3a2e,0x33566b,0x5d6b3a,0xb08a4a,0x6d5a86,0xd8cfb8];
    for(const e of [0,1]){ const p = alongX ? (e?x1-0.04:x0) : (e?z1-0.04:z0); this.draw('planks',...(alongX ? [p,p+0.04,y,y+h,z0,z1] : [x0,x1,y,y+h,p,p+0.04]),{ tint:PINE }); }
    for(let i=0;i<n;i++){
      const q = y+0.12+i*(h-0.2)/(n-0.4); this.trim(x0,x1,q-0.03,q,z0,z1,WOOD);
      for(let p=(alongX?x0:z0)+0.1, k=i; p<(alongX?x1:z1)-0.25; k++){ const w = 0.1+((k*37+i*17)%5)*0.05, t = 0.14+((k*53+i*29)%4)*0.05; if((k*7+i*3)%6) this.trim(...(alongX ? [p,p+w,q,q+t,z0+0.06,z1-0.06] : [x0+0.06,x1-0.06,q,q+t,p,p+w]),paintOf(colors[(k*5+i)%6]),{ faces:'lrfbu' }); p += w+0.03; }
    }
  }
  counter(x0, x1, z0, z1, y=0, h=1.02){ this.solid(x0,x1,y,y+h,z0,z1); this.draw('planks',x0,x1,y,y+h-0.05,z0,z1,{ tint:[0.6,0.44,0.32] }); this.draw('boards',x0-0.05,x1+0.05,y+h-0.05,y+h,z0-0.05,z1+0.05,{ faces:'lrfbud', tint:[0.9,0.74,0.58] }); }
  stove(x0, x1, z0, z1, y=0){ this.block('plain',x0,x1,y,y+0.95,z0,z1,{ tint:IRON }); this.trim(x0+0.1,x1-0.1,y+0.95,y+0.97,z0+0.1,z1-0.1,paintOf(0x1a1a1c)); }
  hearth(x0, x1, z0, z1, side, y=0){ // open fireplace; side: the way it looks
    this.block('stone',x0,x1,y,y+1.35,z0,z1,{ tint:[0.8,0.78,0.76] });
    const c = side==='r' ? [x1,x1+0.012,y+0.1,y+0.85,(z0+z1)/2-0.42,(z0+z1)/2+0.42] : [(x0+x1)/2-0.42,(x0+x1)/2+0.42,y+0.1,y+0.85,z1,z1+0.012];
    this.trim(...c,paintOf(0x120e0c));
    const g = side==='r' ? [x1+0.013,x1+0.02,y+0.12,y+0.3,(z0+z1)/2-0.26,(z0+z1)/2+0.26] : [(x0+x1)/2-0.26,(x0+x1)/2+0.26,y+0.12,y+0.3,z1+0.013,z1+0.02];
    this.draw('glow',...g,{ faces:side==='r'?'r':'f', tint:[1.6,0.5,0.1], shade:[1.4,0.5] });
    this.trim(x0,x1+(side==='r'?0.1:0),y+1.35,y+1.42,z0,z1+(side==='r'?0:0.1),WOOD);
  }
  sofa(x0, x1, z0, z1, back, y=0, tint=paintOf(0x5b6b52)){
    this.solid(x0,x1,y,y+0.45,z0,z1); this.trim(x0,x1,y+0.08,y+0.45,z0,z1,tint);
    const b = { b:[x0,x1,z0,z0+0.2], f:[x0,x1,z1-0.2,z1], l:[x0,x0+0.2,z0,z1], r:[x1-0.2,x1,z0,z1] }[back];
    this.solid(b[0],b[1],y,y+0.92,b[2],b[3]); this.trim(b[0],b[1],y+0.45,y+0.92,b[2],b[3],tint.map(v=>v*0.88));
  }
  rug(x0, x1, z0, z1, tint, y=0){ this.trim(x0,x1,y,y+0.014,z0,z1,tint,{ faces:'u' }); this.trim(x0+0.14,x1-0.14,y,y+0.018,z0+0.14,z1-0.14,tint.map(v=>Math.min(1,v*1.7+0.05)),{ faces:'u' }); this.trim(x0+0.24,x1-0.24,y,y+0.022,z0+0.24,z1-0.24,tint,{ faces:'u' }); }
  crate(x, z, s=1.1, y=0, tint=[1,0.88,0.7]){ // chest high: jump on top
    const a = s/2; this.solid(x-a,x+a,y,y+s,z-a,z+a); this.draw('planks',x-a+0.03,x+a-0.03,y+0.03,y+s-0.03,z-a+0.03,z+a-0.03,{ tint });
    for(const sx of [-1,1]) for(const sz of [-1,1]) this.trim(x+sx*(a-0.05)-0.05,x+sx*(a-0.05)+0.05,y,y+s,z+sz*(a-0.05)-0.05,z+sz*(a-0.05)+0.05,WOOD,{ faces:'lrfb' });
    for(const q of [y,y+s-0.1]) for(const e of [-1,1]){ this.trim(x-a,x+a,q,q+0.1,z+e*(a-0.03)-0.03,z+e*(a-0.03)+0.03,WOOD); this.trim(x+e*(a-0.03)-0.03,x+e*(a-0.03)+0.03,q,q+0.1,z-a,z+a,WOOD); }
  }
  round(mat, x, z, y0, y1, r0, r1, sides, tint=WHITE, cap=true){ // drawn only: a cylinder or cone
    for(let i=0;i<sides;i++){
      const a = i/sides*Math.PI*2, b = (i+1)/sides*Math.PI*2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), m = (a+b)/2;
      this.paint.face(mat,[[x+ca*r0,y0,z+sa*r0],[x+ca*r1,y1,z+sa*r1],[x+cb*r1,y1,z+sb*r1],[x+cb*r0,y0,z+sb*r0]],[Math.cos(m),0,Math.sin(m)],[-Math.sin(m),0,Math.cos(m)],Y,tint,[0.8,1,1,0.8]);
      if(cap) this.paint.face(mat,[[x,y1,z],[x+cb*r1,y1,z+sb*r1],[x+ca*r1,y1,z+sa*r1]],Y,X,Z,tint);
    }
  }
  barrel(x, z, y=0){
    this.solid(x-0.3,x+0.3,y,y+0.92,z-0.3,z+0.3);
    this.round('planks',x,z,y,y+0.46,0.27,0.34,10,[0.72,0.54,0.38],false); this.round('planks',x,z,y+0.46,y+0.92,0.34,0.27,10,[0.72,0.54,0.38]);
    for(const [q,r] of [[0.12,0.292],[0.76,0.31]]) this.round('plain',x,z,y+q,y+q+0.06,r+0.012,r+0.018,10,IRON,false);
  }
  bale(x, z, turned, y=0){ const a = turned?0.42:0.62, b = turned?0.62:0.42; this.block('straw',x-a,x+a,y,y+0.8,z-b,z+b,{ tint:[1.05,1,0.9], turn:turned }); }
  lamp(x, z, y, on=0.55){ this.trim(x-0.012,x+0.012,y-on,y,z-0.012,z+0.012,IRON,{ faces:'lrfb' }); this.round('plain',x,z,y-on-0.12,y-on,0.2,0.05,8,IRON,false); this.draw('glow',x-0.05,x+0.05,y-on-0.13,y-on-0.03,z-0.05,z+0.05,{ faces:'lrfbd', tint:[1.5,1.1,0.6] }); }
  picture(face, a, c, y, w=0.7, h=0.5, tint=paintOf(0x5a7a8c)){ // on an inside wall; face: the way it looks
    const e = 0.03, r = (p,q,s,t,d)=>face==='f' ? [p,q,s,t,c,c+d] : face==='b' ? [p,q,s,t,c-d,c] : face==='r' ? [c,c+d,s,t,p,q] : [c-d,c,s,t,p,q];
    this.trim(...r(a-w/2,a+w/2,y-h/2,y+h/2,e),DARKWOOD); this.trim(...r(a-w/2+0.05,a+w/2-0.05,y-h/2+0.05,y+h/2-0.05,e+0.006),tint); this.trim(...r(a-w/2+0.05,a+w/2-0.05,y-h/2+0.05,y-h*0.05,e+0.01),tint.map(v=>v*0.55+0.04));
  }
  fence(axis, a, b, c, y=GROUND, h=1.02, tint=paintOf(0xd9d2c2)){
    const n = Math.max(1,Math.round((b-a)/0.22)), box = (p0,p1,q0,q1,w0,w1)=>axis==='x' ? [p0,p1,q0,q1,c+w0,c+w1] : [c+w0,c+w1,q0,q1,p0,p1];
    this.solid(...box(a,b,y-0.4,y+h,-0.05,0.05));
    for(const q of [0.28,0.72]) this.draw('planks',...box(a,b,y+q,y+q+0.09,-0.02,0.02),{ tint, faces:'lrfbud' });
    for(let i=0;i<=n;i++){ const p = a+(b-a)*i/n, big = i%9===0||i===n; this.draw('planks',...box(p-(big?0.06:0.045),p+(big?0.06:0.045),y-0.3,y+h+(big?0.08:-(i%2)*0.04),big?-0.06:0.02,big?0.06:0.045),{ tint, faces:big?'lrfbu':'lrfbu' }); }
  }
  chest(x, z, turn=0, y=0){ this.chests.push({ x, y, z, turn }); }       // where a treasure chest may stand
  post(x, z, look, y=0){ this.posts.push({ x, y, z, look:{ f:[0,1], b:[0,-1], l:[-1,0], r:[1,0] }[look] }); } // a good place at a window
}
