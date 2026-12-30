/* =======================================================================
   SMOOTH SHAPES: everything that is not a building is made of rings of points
======================================================================= */
const V3 = (x,y,z)=>new THREE.Vector3(x,y,z);
class Form {
  constructor(){ this.pos = []; this.uv = []; this.slot = []; this.shade = []; this.weave = []; this.bone = []; this.weight = []; this.tri = []; this.detail = 1; }
  // rings: { o:middle, a, b:the two half axes, e:2 round to 8 boxy, w:[bone, bone, share of the second] }; c: colour slot; weave: how much cloth it shows
  loft(rings, sides, { c=0, weave=0, shade=1, ends=[1,1], paint, bump, move, angles, u0=0 }={}){
    if(this.detail<1){ // for people far away: every other ring and fewer points around
      sides = Math.max(5,Math.round(sides*this.detail)); if(rings.length>6){ const list = rings.map((r,i)=>i).filter(i=>i%2===0 || i===rings.length-1); if(paint){ const p = paint; paint = (a,t,k)=>p(a,t,list[k]); } if(move){ const m = move; move = (a,t,k)=>m(a,t,list[k]); } if(bump){ const u = bump; bump = (t,k,r)=>u(t,list[k],r); } rings = list.map(i=>rings[i]); }
    }
    angles = angles && angles(sides);
    const base = this.pos.length/3, n = sides+1, d = rings[1].o.map((v,i)=>v-rings[0].o[i]), a = rings[0].a, b = rings[0].b, r1 = rings[1];
    let turn = (a[1]*b[2]-a[2]*b[1])*d[0]+(a[2]*b[0]-a[0]*b[2])*d[1]+(a[0]*b[1]-a[1]*b[0])*d[2];
    if(Math.abs(turn)<1e-12) turn = (r1.a[1]*r1.b[2]-r1.a[2]*r1.b[1])*d[0]+(r1.a[2]*r1.b[0]-r1.a[0]*r1.b[2])*d[1]+(r1.a[0]*r1.b[1]-r1.a[1]*r1.b[0])*d[2];
    let along = 0;
    rings.forEach((r,k)=>{
      if(k) along += Math.hypot(...r.o.map((v,i)=>v-rings[k-1].o[i]));
      const e = r.e||2, ra = Math.hypot(...r.a), rb = Math.hypot(...r.b), w = r.w||[0,0,0];
      for(let i=0;i<=sides;i++){
        const j0 = i===sides ? 0 : i, t = angles ? angles[j0] : j0/sides*Math.PI*2, cs = Math.cos(t), sn = Math.sin(t); let f = e===2 ? 1 : Math.pow(Math.pow(Math.abs(cs),e)+Math.pow(Math.abs(sn),e),-1/e);
        if(bump) f *= bump(t, k, r);
        const p = [0,1,2].map(j=>r.o[j]+(r.a[j]*cs+r.b[j]*sn)*f);
        if(move) move(p, t, k);
        this.pos.push(...p); this.uv.push((u0+i/sides*Math.PI*2*(ra+rb)*0.5)*4.5, along*4.5);
        const q = paint ? paint(p, t, k) : null;
        this.slot.push(q ? q[0] : c); this.shade.push((q ? q[1] : 1)*shade*(r.s||1)); this.weave.push(q && q[2]!==undefined ? q[2] : weave);
        this.bone.push(w[0],w[1],0,0); this.weight.push(1-w[2],w[2],0,0);
      }
      if(k) for(let i=0;i<sides;i++){ const p = base+(k-1)*n+i, q = p+n; if(turn>0) this.tri.push(p,p+1,q,p+1,q+1,q); else this.tri.push(p,q,p+1,p+1,q,q+1); }
    });
    ends.forEach((on,z)=>{ // close the ends
      if(!on) return;
      const k = z ? rings.length-1 : 0, r = rings[k], m = this.pos.length/3, w = r.w||[0,0,0], q = paint ? paint(r.o,0,k) : null;
      this.pos.push(...r.o); this.uv.push(0,along*4.5); this.slot.push(q ? q[0] : c); this.shade.push((q ? q[1] : 1)*shade*(r.s||1)); this.weave.push(weave); this.bone.push(w[0],w[1],0,0); this.weight.push(1-w[2],w[2],0,0);
      for(let i=0;i<sides;i++){ const p = base+k*n+i; if((turn>0)===!!z) this.tri.push(p,p+1,m); else this.tri.push(p+1,p,m); }
    });
    return this;
  }
  tube(points, sides, o={}){ // points: [x,y,z,radius]; follows the path
    const up = o.up||[0.0123,1,0.0371];
    return this.loft(points.map((p,k)=>{
      const q = points[Math.min(points.length-1,k+1)], r = points[Math.max(0,k-1)], d = V3(q[0]-r[0],q[1]-r[1],q[2]-r[2]).normalize(), a = V3(...up).cross(d).normalize(), b = d.clone().cross(a), flat = p[4]||1;
      return { o:[p[0],p[1],p[2]], a:a.multiplyScalar(p[3]*flat).toArray(), b:b.multiplyScalar(p[3]).toArray(), e:o.e, w:o.w };
    }), sides, o);
  }
  ball(x, y, z, rx, ry, rz, sides, rows, o={}){
    return this.loft(Array.from({ length:rows+1 }, (_,k)=>{ const t = k/rows*Math.PI, r = Math.max(0.0005,Math.sin(t)); return { o:[x,y-Math.cos(t)*ry,z], a:[rx*r,0,0], b:[0,0,rz*r], e:o.e, w:o.w }; }), sides, { ...o, ends:[0,0] });
  }
  box(x, y, z, sx, sy, sz, o={}){ // half sizes; rounded edges
    const b = o.bevel??Math.min(sx,sy,sz)*0.3, w = o.w, r = (dy,k)=>({ o:[x+(o.lx||0)*dy,y+dy,z+(o.lz||0)*dy], a:[(sx-k)*(1+(o.taper||0)*dy/sy),0,0], b:[0,0,(sz-k)*(1+(o.taper||0)*dy/sy)], e:o.e||9, w });
    return this.loft([r(-sy,b),r(-sy+b,0),r(sy-b,0),r(sy,b)], o.sides||12, o);
  }
  // Smooth surfaces for bodies; crease: edges sharper than this angle stay sharp (tools and weapons)
  geometry(crease=0){
    const g = new THREE.BufferGeometry(), P = this.pos, T = this.tri, F = new Float32Array(T.length), at = new Map(), key = i=>Math.round(P[i*3]*2e4)+','+Math.round(P[i*3+1]*2e4)+','+Math.round(P[i*3+2]*2e4), keys = Array.from({ length:P.length/3 }, (_,i)=>key(i));
    for(let t=0;t<T.length;t+=3){
      const [a,b,c] = [T[t]*3,T[t+1]*3,T[t+2]*3], ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], vx = P[c]-P[a], vy = P[c+1]-P[a+1], vz = P[c+2]-P[a+2], n = [uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];
      F.set(n,t);
      for(let k=0;k<3;k++){ const i = keys[T[t+k]]; let l = at.get(i); if(!l) at.set(i,l=[]); l.push(t); }
    }
    const limit = Math.cos(crease), normalAt = (i,t)=>{ // t: the face it belongs to
      let x = 0, y = 0, z = 0; const fl = Math.hypot(F[t],F[t+1],F[t+2])||1;
      for(const s of at.get(keys[i])||[]){ if(crease){ const l = Math.hypot(F[s],F[s+1],F[s+2])||1; if((F[s]*F[t]+F[s+1]*F[t+1]+F[s+2]*F[t+2])/(l*fl)<limit) continue; } x += F[s]; y += F[s+1]; z += F[s+2]; }
      const l = Math.hypot(x,y,z)||1; return [x/l,y/l,z/l];
    };
    const list = crease ? T : P.length/3, count = crease ? T.length : P.length/3, nor = [];
    if(crease){ for(let t=0;t<T.length;t++) nor.push(...normalAt(T[t],t-t%3)); } else for(let i=0;i<count;i++) nor.push(...normalAt(i,0));
    const pick = (a,s)=>{ if(!crease) return a; const r = []; for(const i of list) for(let k=0;k<s;k++) r.push(a[i*s+k]); return r; };
    g.setAttribute('position', new THREE.Float32BufferAttribute(pick(P,3),3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pick(this.uv,2),2));
    if(!crease) g.setIndex(T);
    g.userData = { slot:pick(this.slot,1), shade:pick(this.shade,1), weave:pick(this.weave,1), bone:pick(this.bone,4), weight:pick(this.weight,4) };
    return g;
  }
}
// The colours come last: palette is a list of [r,g,b] by slot
function coloured(geo, palette){
  const { slot, shade, weave } = geo.userData, c = new Float32Array(slot.length*4);
  for(let i=0;i<slot.length;i++){ const p = palette[slot[i]], k = shade[i]; c[i*4] = p[0]*k; c[i*4+1] = p[1]*k; c[i*4+2] = p[2]*k; c[i*4+3] = weave[i]; }
  return new THREE.BufferAttribute(c,4);
}
const clothMap = (()=>{ // threads and soft creases
  const S = 256, c = newCanvas(S), x = c.getContext('2d'), im = x.createImageData(S,S), d = im.data;
  for(let j=0,k=0;j<S;j++) for(let i=0;i<S;i++,k+=4){
    const u = i/S, v = j/S, thread = ((i%4<2)!==(j%4<2) ? 0.06 : -0.06)+rand(-0.05,0.05), crease = (loopNoise(u,v,5,8)-0.5)*0.24+(loopNoise(u,v,17,9)-0.5)*0.16;
    d[k] = d[k+1] = d[k+2] = clamp(0.86+thread+crease,0,1)*255; d[k+3] = 255;
  }
  x.putImageData(im,0,0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
})();
function clothed(mat){ // the alpha of the vertex colour says how much of the threads shows
  mat.onBeforeCompile = sh=>{ sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>','diffuseColor.rgb *= vColor.rgb*mix(1., texture2D(map, vMapUv).r*1.18, vColor.a);'); };
  return mat;
}
