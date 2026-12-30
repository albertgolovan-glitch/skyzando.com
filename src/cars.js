/* =======================================================================
   CARS AND PLANES, part 1: how they are built. Frame of a vehicle: +z ahead, +y up, +x to its left, the ground at 0
======================================================================= */
const K = { paint:0, trim:1, chrome:2, steel:3, iron:4, rubber:5, leather:6, wood:7, canvas:8, lens:9, red:10, black:11, brass:12, dash:13, fabric:14, cream:15, amber:16, inside:17, seam:18 };
const STUFF = [ // colour, how rough, how much metal, 1: takes the colour of the vehicle
  [0xffffff,0.27,0,1],[0xffffff,0.45,0,1],[0xe3e6ea,0.13,1,0],[0x9da1a6,0.38,0.85,0],[0x2b2c2e,0.62,0.35,0],[0x1b1b1c,0.92,0,0],[0x5b3420,0.55,0,0],[0x8d6540,0.62,0,0],[0x8b8162,0.95,0,0],[0xf4f0e0,0.12,0,0],
  [0x9c1712,0.22,0,0],[0x0c0c0d,0.75,0,0],[0xb08a45,0.3,0.9,0],[0x3a2f28,0.5,0,0],[0xffffff,0.62,0,1],[0xe9ddc2,0.6,0,0],[0xd9822b,0.3,0,0],[0x26211d,0.9,0,0],[0x08080a,0.9,0,0],
].map(([c,r,m,p])=>({ rgb:paintOf(c), r, m, p }));
// A surface through rows of points; plates of any outline with holes in them
function sheet(f, rows, { c=0, shade=1, closed=false, paint }={}){
  const base = f.pos.length/3, n = rows[0].length;
  rows.forEach((row,k)=>row.forEach((p,i)=>{ const q = paint ? paint(p,i,k) : null; f.pos.push(...p); f.uv.push(0,0); f.slot.push(q ? q[0] : c); f.shade.push((q ? q[1] : 1)*shade); f.weave.push(0); f.bone.push(0,0,0,0); f.weight.push(1,0,0,0); }));
  for(let k=1;k<rows.length;k++) for(let i=0;i<(closed ? n : n-1);i++){ const a = base+(k-1)*n+i, b = base+(k-1)*n+(i+1)%n, d = a+n, e = b+n; f.tri.push(a,b,d,b,e,d); }
  return f;
}
function plate(f, outline, holes, thick, at, { c=0, shade=1, rim=c }={}){ // at(u,v,w): where a point of the drawing is; w: -thick/2 .. thick/2
  const flat = [outline,...holes].map(l=>l.map(p=>new THREE.Vector2(p[0],p[1]))); if(THREE.ShapeUtils.isClockWise(flat[0])) flat[0].reverse(); for(const h of flat.slice(1)) if(!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const faces = THREE.ShapeUtils.triangulateShape(flat[0],flat.slice(1)), all = flat.flat();
  const add = (p,w,slot)=>{ f.pos.push(...at(p.x,p.y,w)); f.uv.push(0,0); f.slot.push(slot); f.shade.push(shade); f.weave.push(0); f.bone.push(0,0,0,0); f.weight.push(1,0,0,0); return f.pos.length/3-1; };
  for(const s of [1,-1]){ const base = f.pos.length/3; all.forEach(p=>add(p,s*thick/2,c)); for(const [a,b,d] of faces) s>0 ? f.tri.push(base+a,base+b,base+d) : f.tri.push(base+a,base+d,base+b); }
  for(const l of flat) l.forEach((p,i)=>{ const q = l[(i+1)%l.length], a = add(p,thick/2,rim), b = add(q,thick/2,rim), d = add(p,-thick/2,rim), e = add(q,-thick/2,rim); f.tri.push(a,d,b,b,d,e); });
  return f;
}
function coarse(f, cell){ // the same shape for far away: points that are close together become one
  const g = new Form(), seen = new Map(), to = [], P = f.pos;
  for(let i=0;i<P.length/3;i++){
    const k = [0,1,2].map(c=>Math.round(P[i*3+c]/cell)).join()+'/'+f.slot[i]; let n = seen.get(k);
    if(n===undefined){ n = g.pos.length/3; seen.set(k,n); g.pos.push(P[i*3],P[i*3+1],P[i*3+2]); g.uv.push(0,0); g.slot.push(f.slot[i]); g.shade.push(f.shade[i]); g.weave.push(0); g.bone.push(0,0,0,0); g.weight.push(1,0,0,0); }
    to.push(n);
  }
  const had = new Set(); for(let t=0;t<f.tri.length;t+=3){ const a = to[f.tri[t]], b = to[f.tri[t+1]], c = to[f.tri[t+2]], k = [a,b,c].sort((p,q)=>p-q).join(); if(a===b || b===c || a===c || had.has(k)) continue; had.add(k); g.tri.push(a,b,c); }
  return g;
}
const bent = (pts, n=6, closed=false)=>{ // a smooth line through some points of any dimension
  const out = [], N = pts.length, get = i=>pts[closed ? (i+N)%N : clamp(i,0,N-1)];
  for(let i=0;i<(closed ? N : N-1);i++) for(let k=0;k<n;k++){ const t = k/n, [a,b,c,d] = [get(i-1),get(i),get(i+1),get(i+2)]; out.push(b.map((_,j)=>0.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t))); }
  if(!closed) out.push([...pts[N-1]]); return out;
};
const rounded = (pts, r, n=4)=>pts.flatMap((p,i)=>{ // a corner every point, rounded by r (or the third number of the point)
  const a = pts[(i+pts.length-1)%pts.length], b = pts[(i+1)%pts.length], q = p[2]??r, la = Math.hypot(a[0]-p[0],a[1]-p[1]), lb = Math.hypot(b[0]-p[0],b[1]-p[1]), k = Math.min(q,la*0.49,lb*0.49); if(k<0.002) return [[p[0],p[1]]];
  const s = [p[0]+(a[0]-p[0])/la*k,p[1]+(a[1]-p[1])/la*k], e = [p[0]+(b[0]-p[0])/lb*k,p[1]+(b[1]-p[1])/lb*k];
  return Array.from({ length:n+1 }, (_,j)=>{ const t = j/n, u = 1-t; return [u*u*s[0]+2*u*t*p[0]+t*t*e[0],u*u*s[1]+2*u*t*p[1]+t*t*e[1]]; });
});
const arcOf = (x, y, r, a0, a1, n)=>Array.from({ length:n+1 }, (_,i)=>{ const a = lerp(a0,a1,i/n); return [x+Math.cos(a)*r,y+Math.sin(a)*r]; });
function wideAt(rows, z, h){ // half the width of a body made with alongZ, at z and height h
  let k = 1; const up = rows[rows.length-1][2]>rows[0][2]; while(k<rows.length-1 && (up ? rows[k][2]<z : rows[k][2]>z)) k++;
  const a = rows[k-1], b = rows[k], t = clamp((z-a[2])/(b[2]-a[2]),0,1), [,y,,w,l,e] = a.map((v,i)=>lerp(v,b[i],t)), q = Math.abs(h-y)/l; return q>=1 ? 0 : w*Math.pow(1-Math.pow(q,e),1/e);
}
function wing(f, s, path, { c=K.paint, n=5, lip=0.022 }={}){ // a mudguard: path = [z, y, inner x, outer x, how far the outer edge comes down]
  const line = bent(path,n);
  sheet(f, line.map((p,i)=>{
    const a = line[Math.max(0,i-1)], b = line[Math.min(line.length-1,i+1)], l = Math.hypot(b[0]-a[0],b[1]-a[1])||1, nz = -(b[1]-a[1])/l*Math.sign(b[0]-a[0]||-1), ny = Math.abs(b[0]-a[0])/l, [z,y,xi,xo,drop] = p, xm = lerp(xi,xo,0.38), up = Math.sign(b[0]-a[0]||-1)<0 ? 1 : -1;
    const N = [(b[1]-a[1])/l*up, ny], pt = (x,fall)=>[s*x, y-N[1]*fall, z-N[0]*fall];
    return [pt(xi,drop*0.10), pt(xm,0), ...[0.28,0.52,0.75,0.92,1].map(v=>pt(xm+(xo-xm)*Math.sin(v*Math.PI/2),drop*(1-Math.cos(v*Math.PI/2)))), pt(xo-0.004,drop+lip), pt(xo-0.022,drop+lip)];
  }), { c });
}
const turned = (f, profile, sides, o={})=>sheet(f, profile.map(([r,x])=>Array.from({ length:sides }, (_,i)=>{ const a = i/sides*Math.PI*2; return [x,Math.cos(a)*r,Math.sin(a)*r]; })), { closed:true, ...o, paint:(p,i,k)=>[profile[k][2]??o.c??0,profile[k][3]??1] }); // turned on a lathe around the x axis
function lampOn(f, x, y, z, r, deep=0.1, shell=K.chrome){ // a round headlamp looking ahead
  alongZ(f,[[x,y,z-deep,r*0.25,r*0.25,2],[x,y,z-deep*0.72,r*0.72,r*0.72,2],[x,y,z-deep*0.3,r*0.97,r*0.97,2],[x,y,z,r*1.04,r*1.04,2],[x,y,z+0.012,r*1.0,r*1.0,2],[x,y,z+0.012,r*0.88,r*0.88,2]],16,{ c:shell, ends:[1,0] });
  alongZ(f,[[x,y,z+0.004,r*0.89,r*0.89,2],[x,y,z+0.024,r*0.62,r*0.62,2],[x,y,z+0.031,r*0.25,r*0.25,2]],14,{ c:K.lens, ends:[0,1] });
}
function tyre(f, r, w, rows, tread=0){ // the rubber: r outside, w half the width; rows: the rim inside it
  const N = tread ? 48 : 30, p = [[r*0.70,w*0.80],[r*0.80,w*0.98],[r*0.90,w],[r*0.965,w*0.88],[r,w*0.62],[r,w*0.2],[r,-w*0.2],[r,-w*0.62],[r*0.965,-w*0.88],[r*0.90,-w],[r*0.80,-w*0.98],[r*0.70,-w*0.80]];
  sheet(f, p.map(([q,x],k)=>Array.from({ length:N }, (_,i)=>{ const a = (i+(tread && k<6 ? 1 : 0))/N*Math.PI*2, d = tread && k>2 && k<9 ? (i%4<2 ? tread : 0) : 0; return [x,Math.cos(a)*(q+d),Math.sin(a)*(q+d)]; })), { closed:true, c:K.rubber });
  turned(f, rows, 24);
}
const WHEELS = {
  steel(f){ // pressed steel with five holes and a hub cap; 1 m in radius is scaled later
    tyre(f,1,0.27,[[0.71,0.215,K.trim],[0.73,0.235,K.trim],[0.70,0.24,K.trim],[0.66,0.16,K.trim],[0.60,0.10,K.trim],[0.46,0.13,K.trim],[0.33,0.17,K.trim],[0.29,0.17,K.trim]],0.028);
    turned(f,[[0.30,0.165,K.chrome],[0.28,0.215,K.chrome],[0.20,0.245,K.chrome],[0.0,0.255,K.chrome]],20); turned(f,[[0.71,-0.215,K.iron],[0.62,-0.10,K.iron],[0.30,-0.06,K.iron],[0.26,-0.20,K.iron],[0,-0.20,K.iron]],18);
    for(let i=0;i<8;i++){ const a = i/8*Math.PI*2; f.ball(0.108,Math.cos(a)*0.545,Math.sin(a)*0.545,0.012,0.045,0.045,8,4,{ c:K.black }); }
    for(let i=0;i<5;i++){ const a = i/5*Math.PI*2+0.3; f.ball(0.165,Math.cos(a)*0.385,Math.sin(a)*0.385,0.022,0.026,0.026,6,4,{ c:K.steel }); }
  },
  wire(f){ // spokes and a knock-off hub
    tyre(f,1,0.20,[[0.715,0.165,K.chrome],[0.735,0.18,K.chrome],[0.71,0.185,K.chrome],[0.665,0.12,K.chrome],[0.655,0,K.chrome],[0.665,-0.12,K.chrome],[0.71,-0.17,K.chrome]],0.014);
    turned(f,[[0.15,-0.16,K.chrome],[0.13,-0.05,K.chrome],[0.13,0.10,K.chrome],[0.17,0.13,K.chrome],[0.16,0.18,K.chrome],[0.09,0.24,K.chrome],[0,0.25,K.chrome]],16); for(const s of [0,Math.PI]) f.tube([[0.225,Math.cos(s)*0.05,Math.sin(s)*0.05,0.035],[0.235,Math.cos(s)*0.21,Math.sin(s)*0.21,0.022]],6,{ c:K.chrome });
    for(let i=0;i<36;i++){ const a = i/36*Math.PI*2, b = a+(i%2 ? 0.42 : -0.42), out = i%4<2; f.tube([[out ? 0.12 : -0.08,Math.cos(a)*0.14,Math.sin(a)*0.14,0.0085],[out ? 0.02 : -0.02,Math.cos(b)*0.66,Math.sin(b)*0.66,0.0085]],3,{ c:K.chrome, ends:[0,0] }); }
    turned(f,[[0.42,-0.20,K.iron],[0.42,-0.13,K.iron],[0.10,-0.12,K.iron]],18);
  },
};
function steeringWheel(f){ // lies in the xy plane and looks along z; radius 1
  sheet(f, Array.from({ length:9 }, (_,k)=>{ const b = k/8*Math.PI*2; return Array.from({ length:28 }, (_,i)=>{ const a = i/28*Math.PI*2, r = 1+Math.cos(b)*0.075; return [Math.cos(a)*r,Math.sin(a)*r,Math.sin(b)*0.075]; }); }), { closed:true, c:K.wood });
  for(const a of [Math.PI/2+Math.PI,Math.PI*0.08,Math.PI*0.92]) for(const o of [-0.05,0.05]) f.tube([[Math.cos(a+o*2)*0.1,Math.sin(a+o*2)*0.1,0.10,0.028],[Math.cos(a+o)*0.95,Math.sin(a+o)*0.95,0,0.022]],5,{ c:K.chrome });
  alongZ(f,[[0,0,-0.25,0.09,0.09,2],[0,0,0.08,0.17,0.17,2],[0,0,0.15,0.15,0.15,2],[0,0,0.17,0.05,0.05,2]],14,{ c:K.black });
}
const under_ = (f, z0, z1, w, y, front, back, track, r)=>{ // frame, axles, engine sump, silencer
  for(const s of [-1,1]) f.box(s*w,y,(z0+z1)/2,0.045,0.065,(z1-z0)/2,{ c:K.iron });
  for(const z of [front,back]){ f.tube([[-track,r,z,0.045],[track,r,z,0.045]],8,{ c:K.iron, up:[0,1,0] }); for(const s of [-1,1]) f.tube([[s*w*1.02,y-0.02,z-0.42,0.022],[s*w*1.02,r+0.06,z,0.028],[s*w*1.02,y-0.02,z+0.42,0.022]],5,{ c:K.iron, up:[1,0,0] }); }
  f.ball(0.08,r+0.01,back,0.16,0.14,0.15,10,7,{ c:K.iron }); f.box(0,y-0.05,front-0.15,0.2,0.13,0.3,{ c:K.iron }); f.tube([[0,y-0.06,front-0.4,0.035],[0.06,r+0.02,back+0.1,0.035]],6,{ c:K.iron });
  f.tube([[-w*0.6,y-0.09,front-0.3,0.022],[-w*0.65,y-0.12,(front+back)/2,0.024],[-w*0.65,y-0.12,back+0.7,0.055],[-w*0.65,y-0.12,back+0.35,0.055],[-w*0.65,y-0.12,back+0.3,0.022],[-w*0.72,y-0.05,back,0.022],[-w*0.72,y-0.10,z0+0.02,0.022]],7,{ c:K.iron });
};
const cushion = (f, x, y, z, w, d, h, c=K.leather, ribs=4)=>{ for(let i=0;i<ribs;i++) f.box(x-w+w*(2*i+1)/ribs,y,z,w/ribs*0.99,h,d,{ c, bevel:Math.min(h*0.75,w/ribs*0.5), sides:12, e:5 }); };
const backrest = (f, x, y, z, w, h, t, lean, c=K.leather, ribs=4)=>{ for(let i=0;i<ribs;i++) f.box(x-w+w*(2*i+1)/ribs,y,z,w/ribs*0.99,h,t,{ c, bevel:Math.min(t*0.8,w/ribs*0.5), sides:12, e:5, lz:lean }); };
const seam = (f, pts, r=0.0045, c=K.seam)=>f.tube(pts.map(p=>[...p,r]),4,{ c, ends:[0,0] });
const handle = (f, x, y, z, s)=>f.tube([[x,y,z,0.009],[x+s*0.028,y,z-0.012,0.010],[x+s*0.030,y,z-0.10,0.010],[x+s*0.012,y,z-0.115,0.008]],6,{ c:K.chrome });

const VEHICLES = {
  /* ---- an open car for the fields: flat panels, big tyres ---- */
  field:{ name:'Field Car', kind:'car', wheel:'steel', r:0.385, wide:1, track:0.66, front:1.08, back:-1.04, top:24, power:9.5, rough:0.9, hp:320, half:[0.80,1.72,1.02], from:-1.62, seat:{ x:0.35, y:0.855, z:-0.36, lean:0.10, feet:[0.55,0.20] }, helm:{ p:[0.35,1.075,0.055], tilt:0.62, r:0.195 },
    hull:[[0.76,0.40,1.0,-1.6,0.45],[0.56,0.45,1.07,0.4,1.62],[0.8,0.45,0.9,0.42,1.70]], colours:[0x4d5a34,0x6b6243,0x3f5463,0x8a5a2b],
    build(f, g){
      under_(f,-1.50,1.66,0.36,0.44,1.08,-1.04,0.60,0.385);
      const arch = arcOf(-1.04,0.40,0.475,0.12,Math.PI-0.12,9).map(([z,y])=>[z,y]);
      const side = [[0.47,0.50],[0.47,1.055],...bent([[0.36,1.045],[0.25,0.90],[0.12,0.775],[-0.02,0.755]],3),...bent([[-0.16,0.755],[-0.28,0.80],[-0.36,0.93],[-0.46,0.985]],3),[-1.555,0.985],[-1.555,0.52],...arch.slice().reverse(),[-0.50,0.455],[0.36,0.455]];
      for(const s of [-1,1]){
        plate(f,side,[],0.035,(u,v,w)=>[s*(0.735+w*s),v,u],{ c:K.paint });
        f.tube(bent([[0.735*s,1.055,0.46],[0.735*s,1.045,0.36],[0.735*s,0.90,0.25],[0.735*s,0.775,0.12],[0.735*s,0.755,-0.02],[0.735*s,0.755,-0.16],[0.735*s,0.80,-0.28],[0.735*s,0.93,-0.36],[0.735*s,0.985,-0.46],[0.735*s,0.985,-1.0],[0.735*s,0.985,-1.55]],3).map(p=>[...p,0.021]),7,{ c:K.paint }); // rolled edge
        for(const [z0,z1] of [[-1.30,-0.62]]) for(const y of [0.90]) f.box(s*0.755,y,(z0+z1)/2,0.006,0.012,(z1-z0)/2,{ c:K.paint }); // pressed bead
        f.box(s*0.585,0.70,-1.04,0.135,0.17,0.50,{ c:K.paint, sides:12 }); // wheel box
        wing(f,s,[[1.70,0.60,0.44,0.815,0.03],[1.665,0.76,0.44,0.815,0.03],[1.53,0.880,0.44,0.815,0.03],[1.10,0.905,0.44,0.815,0.03],[0.72,0.885,0.44,0.815,0.03],[0.555,0.76,0.44,0.80,0.03],[0.44,0.52,0.50,0.78,0.03]],{ n:4, lip:0.03 });
        lampOn(f,s*0.405,0.845,1.585,0.092,0.09); f.box(s*0.66,0.945,1.38,0.035,0.035,0.045,{ c:K.paint }); alongZ(f,[[s*0.66,0.945,1.425,0.027,0.027,2],[s*0.66,0.945,1.437,0.022,0.022,2]],8,{ c:K.amber });
        f.box(s*0.60,0.70,-1.585,0.045,0.045,0.02,{ c:K.iron }); alongZ(f,[[s*0.60,0.70,-1.62,0.034,0.034,2],[s*0.60,0.70,-1.60,0.036,0.036,2]],10,{ c:K.red });
        f.box(s*0.35,0.51,1.80,0.03,0.05,0.10,{ c:K.iron }); f.tube([[s*0.35,0.56,1.80,0.014],[s*0.35,0.62,1.83,0.014],[s*0.35,0.60,1.88,0.014]],5,{ c:K.red }); // tow hooks
        f.box(s*0.54,0.93,0.98,0.01,0.03,0.035,{ c:K.black }); f.tube([[s*0.50,1.02,0.86,0.007],[s*0.575,0.975,0.86,0.007],[s*0.575,0.90,0.86,0.007]],4,{ c:K.black }); // bonnet catches
      }
      plate(f,rounded([[-0.72,0.50],[0.72,0.50],[0.72,0.985],[-0.72,0.985]],0.05),[],0.035,(u,v,w)=>[u,v,-1.545+w],{ c:K.paint }); f.box(0,0.985,-1.545,0.73,0.02,0.02,{ c:K.paint });
      f.box(0,0.475,-0.52,0.72,0.02,1.02,{ c:K.paint, shade:0.55 }); f.box(0,0.50,0.02,0.66,0.012,0.36,{ c:K.rubber });
      // bonnet, radiator and dashboard
      alongZ(f,[[0,0.83,0.44,0.60,0.235,7],[0,0.83,0.70,0.585,0.235,7],[0,0.825,1.10,0.555,0.225,7],[0,0.82,1.53,0.525,0.215,7]],28,{ c:K.paint }); seam(f,[[0,1.066,0.46],[0,1.059,0.9],[0,1.037,1.52]],0.006); for(const s of [-1,1]) seam(f,[[s*0.605,0.90,0.46],[s*0.56,0.895,1.1],[s*0.53,0.89,1.52]],0.005);
      const slots = Array.from({ length:11 }, (_,i)=>rounded([[-0.27+i*0.054-0.015,0.69],[-0.27+i*0.054+0.015,0.69],[-0.27+i*0.054+0.015,0.985],[-0.27+i*0.054-0.015,0.985]],0.014,3));
      plate(f,rounded([[-0.545,0.565],[0.545,0.565],[0.545,1.06],[-0.545,1.06]],0.07),slots,0.035,(u,v,w)=>[u,v,1.555+w],{ c:K.paint }); f.box(0,0.83,1.531,0.32,0.17,0.004,{ c:K.black, bevel:0 });
      f.box(0,0.905,0.40,0.70,0.135,0.035,{ c:K.paint }); for(const [x,r] of [[0.35,0.062],[0.18,0.042],[0.52,0.042]]) alongZ(f,[[x,0.955,0.372,r,r,2],[x,0.955,0.355,r,r,2],[x,0.955,0.355,r*0.84,r*0.84,2],[x,0.955,0.362,0.004,0.004,2]].reverse(),14,{ c:K.chrome, paint:(p,t,k)=>[k===0 ? K.cream : K.chrome,1] });
      f.tube([[0.35,0.80,0.42,0.016],[0.35,1.06,0.075,0.016]],7,{ c:K.iron }); f.tube([[0.03,0.50,0.10,0.012],[0.04,0.80,-0.02,0.010]],6,{ c:K.iron }); f.ball(0.04,0.82,-0.025,0.026,0.026,0.026,8,6,{ c:K.black });
      for(const [x,z] of [[0.24,0.30],[0.36,0.30],[0.48,0.27]]) f.box(x,0.60,z,0.03,0.045,0.012,{ c:K.rubber, lz:-0.35 });
      // windscreen
      const ws = (x,y)=>[x,y,0.45-(y-1.05)*0.30], bar = (a,b,r=0.019)=>f.tube([[...ws(...a),r],[...ws(...b),r]],7,{ c:K.paint });
      bar([-0.68,1.04],[-0.68,1.53]); bar([0.68,1.04],[0.68,1.53]); bar([-0.69,1.53],[0.69,1.53]); bar([-0.68,1.09],[0.68,1.09],0.016); bar([0,1.09],[0,1.53],0.013); for(const s of [-1,1]){ sheet(g,[[ws(s*0.02,1.09),ws(s*0.66,1.09)],[ws(s*0.02,1.52),ws(s*0.66,1.52)]]); f.tube([[...ws(s*0.30,1.11),0.006],[...ws(s*0.42,1.32),0.005]],4,{ c:K.black }); }
      f.box(0,1.085,0.47,0.62,0.016,0.03,{ c:K.paint });
      // seats, things in the back, roll bar
      for(const s of [-1,1]){ cushion(f,s*0.35,0.735,-0.34,0.225,0.235,0.062,K.canvas,3); backrest(f,s*0.35,1.01,-0.615,0.215,0.21,0.042,-0.18,K.canvas,3); for(const q of [-1,1]) f.tube([[s*0.35+q*0.235,0.52,-0.14,0.013],[s*0.35+q*0.235,0.70,-0.56,0.013],[s*0.35+q*0.235,1.18,-0.67,0.013]],6,{ c:K.iron }); }
      f.tube(bent([[-0.66,0.97,-0.80],[-0.655,1.30,-0.82],[-0.56,1.47,-0.83],[0,1.49,-0.83],[0.56,1.47,-0.83],[0.655,1.30,-0.82],[0.66,0.97,-0.80]],4).map(p=>[...p,0.024]),8,{ c:K.iron }); for(const s of [-1,1]) f.tube([[s*0.62,1.40,-0.83,0.018],[s*0.62,0.98,-1.30,0.018]],7,{ c:K.iron });
      f.box(-0.02,0.64,-1.16,0.30,0.14,0.20,{ c:K.wood }); for(const x of [-0.2,0.16]) f.box(x,0.64,-1.16,0.02,0.145,0.206,{ c:K.iron }); f.tube([[-0.42,0.935,-1.40,0.075],[0.42,0.935,-1.40,0.075]],10,{ c:K.canvas }); for(const x of [-0.25,0.25]) f.tube([[x-0.012,0.935,-1.40,0.079],[x+0.012,0.935,-1.40,0.079]],10,{ c:K.leather });
      f.box(-0.44,0.79,-1.645,0.16,0.215,0.07,{ c:K.paint, bevel:0.03, shade:0.8 }); for(const s of [-1,1]) f.tube([[-0.44-0.11,0.66,-1.718,0.008],[-0.44+0.11,0.92,-1.718,0.008]].map(([x,y,z,r])=>[-0.44+(x+0.44)*s,y,z,r]),4,{ c:K.paint, shade:0.8 }); f.box(-0.44,1.02,-1.645,0.09,0.012,0.012,{ c:K.paint, shade:0.8 });
      f.box(0,0.515,1.905,0.76,0.055,0.022,{ c:K.iron, bevel:0.012 }); for(const s of [-1,1]) f.box(s*0.50,0.51,-1.61,0.22,0.045,0.03,{ c:K.iron, bevel:0.012 });
      f.tube([[0.765,0.66,-0.62,0.012],[0.765,0.66,0.32,0.012]],6,{ c:K.wood }); f.box(0.768,0.66,0.36,0.012,0.075,0.10,{ c:K.iron }); // a spade
      plate(f,[[-0.17,0.60],[0.17,0.60],[0.17,0.68],[-0.17,0.68]],[],0.006,(u,v,w)=>[u,v,1.93+w],{ c:K.cream });
      this.spares = [[0.28,0.86,-1.66,Math.PI/2,0.95]];
    } },

  /* ---- the farm truck: round nose, high cab, wooden bed ---- */
  truck:{ name:'Farm Truck', kind:'car', wheel:'steel', r:0.40, wide:0.98, track:0.70, front:1.36, back:-1.42, top:20, power:7.6, rough:0.8, hp:480, half:[0.90,2.05,1.25], from:-2.36, seat:{ x:0.33, y:0.965, z:-0.26, lean:0.04, feet:[0.60,0.36] }, helm:{ p:[0.33,1.20,0.17], tilt:0.72, r:0.205 },
    hull:[[0.82,0.45,1.25,-2.34,0.62],[0.62,0.45,1.24,0.6,1.95],[0.70,1.68,1.84,-0.70,0.5],[0.9,0.4,0.9,0.7,2.0]], colours:[0x39604f,0x7f2f26,0x33506b,0x9a7b4a],
    build(f, g){
      under_(f,-2.28,1.95,0.38,0.50,1.36,-1.42,0.64,0.40);
      const nose = [[0,0.915,0.56,0.665,0.345,3.6],[0,0.93,0.95,0.60,0.335,3.1],[0,0.94,1.35,0.49,0.325,2.8],[0,0.935,1.66,0.375,0.31,2.5],[0,0.925,1.84,0.27,0.28,2.3],[0,0.915,1.93,0.165,0.225,2.1],[0,0.91,1.965,0.06,0.11,2]];
      alongZ(f,nose,36,{ c:K.paint }); seam(f,nose.slice(0,6).map(r=>[0,r[1]+r[4]+0.001,r[2]]),0.008,K.chrome);
      for(const s of [-1,1]){ seam(f,[0.58,0.95,1.35,1.60].map(z=>[s*(wideAt(nose,z,1.05)+0.002),1.05,z])); for(let i=0;i<3;i++){ const y = 1.005-i*0.052; f.tube([0.72,0.9,1.1,1.28].map(z=>[s*(wideAt(nose,z,y)+0.003),y,z,0.0085]),5,{ c:K.chrome }); } }
      for(let i=0;i<9;i++){ // the grille: bars around the nose
        const y = 0.70+i*0.043, z1 = (()=>{ let z = 1.4; while(z<1.97 && wideAt(nose,z,y)>0.02) z += 0.01; return z; })(), z0 = 1.50+Math.abs(i-4)*0.012, l = Array.from({ length:8 }, (_,k)=>{ const z = lerp(z0,z1,1-Math.pow(1-k/7,2)); return [wideAt(nose,z,y)+0.006,y,z+0.006]; });
        f.tube([...l.slice(0,7).map(p=>[...p,0.0125]),[0,y,z1+0.012,0.0125],...l.slice(0,7).reverse().map(p=>[-p[0],p[1],p[2],0.0125])],5,{ c:K.chrome });
      }
      // the cab: what is below the windows is one body, the inside is dark
      const cab = [[0,0.885,0.62,0.655,0.355,4.2],[0,0.885,0.50,0.70,0.36,5],[0,0.885,0.10,0.745,0.362,5.5],[0,0.885,-0.40,0.750,0.362,5.5],[0,0.885,-0.62,0.715,0.36,4.8],[0,0.885,-0.72,0.63,0.335,4]];
      alongZ(f,cab,40,{ c:K.paint, paint:p=>p[1]>1.238 && Math.abs(p[0])<0.62 && p[2]<0.45 && p[2]>-0.6 ? [K.inside,1] : [K.paint,1] });
      f.box(0,1.243,-0.08,0.63,0.006,0.48,{ c:K.inside }); f.box(0,1.262,0.43,0.62,0.03,0.07,{ c:K.dash }); backrest(f,0,1.38,-0.555,0.60,0.15,0.035,-0.08,K.leather,6);
      const inX = (y,z)=>lerp(0.705,0.585,clamp((y-1.22)/0.47,0,1))-0.05*Math.pow(Math.max(0,(z+0.1)/0.65),2)-0.02*Math.pow(Math.max(0,(-z-0.2)/0.4),2);
      for(const s of [-1,1]){
        plate(f,[[0.555,1.215],[0.40,1.70],[-0.56,1.70],[-0.655,1.215]],[rounded([[0.465,1.27],[0.335,1.625],[-0.30,1.625],[-0.335,1.27]],0.05)],0.035,(u,v,w)=>[s*(inX(v,u)+w*s),v,u],{ c:K.paint });
        sheet(g,[[0.47,1.265],[0.335,1.63]].map(([z,y])=>[[s*inX(y,z),y,z],[s*inX(y,0),y,0],[s*inX(y,-0.32),y,-0.32]]));
        seam(f,[[0.50,1.20],[0.50,0.60],[0.44,0.565],[-0.34,0.565],[-0.41,0.62],[-0.41,1.20]].map(([z,y])=>[s*(wideAt(cab,z,y)+0.002),y,z])); handle(f,s*(wideAt(cab,-0.28,1.10)),1.10,-0.24,s);
        f.tube([[s*0.68,1.27,0.50,0.007],[s*0.86,1.36,0.53,0.007]],5,{ c:K.chrome }); alongZ(f,[[s*0.90,1.40,0.545,0.03,0.03,2],[s*0.90,1.40,0.525,0.075,0.075,2],[s*0.90,1.40,0.515,0.07,0.07,2]],14,{ c:K.chrome });
        // mudguards, running boards, lamps
        wing(f,s,[[2.02,0.52,0.30,0.70,0.10],[1.985,0.74,0.28,0.80,0.15],[1.80,0.925,0.30,0.88,0.19],[1.45,0.995,0.36,0.905,0.20],[1.08,0.90,0.48,0.90,0.17],[0.76,0.66,0.60,0.88,0.10],[0.55,0.50,0.62,0.87,0.04],[0.30,0.465,0.60,0.87,0.02]]);
        f.box(s*0.735,0.455,-0.22,0.135,0.02,0.56,{ c:K.paint, bevel:0.008 }); for(let i=0;i<4;i++) f.box(s*(0.66+i*0.05),0.478,-0.22,0.012,0.006,0.52,{ c:K.rubber });
        wing(f,s,[[-0.86,0.50,0.70,0.885,0.05],[-0.95,0.76,0.70,0.90,0.10],[-1.18,0.915,0.70,0.905,0.12],[-1.46,0.945,0.70,0.905,0.12],[-1.75,0.84,0.70,0.90,0.11],[-1.93,0.63,0.70,0.885,0.08],[-1.98,0.50,0.70,0.87,0.05]]);
        alongZ(f,[[s*0.605,1.02,1.45,0.015,0.015,2],[s*0.605,1.015,1.55,0.075,0.075,2],[s*0.605,1.01,1.68,0.105,0.105,2]],14,{ c:K.paint }); lampOn(f,s*0.605,1.01,1.70,0.105,0.03);
        f.box(s*0.70,0.80,-2.35,0.03,0.05,0.02,{ c:K.iron }); alongZ(f,[[s*0.70,0.80,-2.385,0.036,0.036,2],[s*0.70,0.80,-2.365,0.04,0.04,2]],10,{ c:K.red });
      }
      const ws = (x,y,w=0)=>[x*lerp(1,0.92,(y-1.22)/0.47),y,lerp(0.60,0.42,(y-1.22)/0.47)-0.16*x*x+w];
      plate(f,Array.from({ length:7 }, (_,i)=>[-0.66+i*0.22,1.215]).concat(Array.from({ length:7 }, (_,i)=>[0.66-i*0.22,1.70])),[-1,1].map(s=>rounded([[s*0.03,1.29],[s*0.33,1.29],[s*0.585,1.30],[s*0.57,1.615],[s*0.30,1.62],[s*0.03,1.62]],0.035,3)),0.03,(u,v,w)=>ws(u,v,w),{ c:K.paint });
      sheet(g,[1.28,1.63].map(y=>[-0.6,-0.4,-0.2,0,0.2,0.4,0.6].map(x=>ws(x,y)))); for(const s of [-1,1]) f.tube([[...ws(s*0.24,1.285,0.02),0.006],[...ws(s*0.42,1.50,0.022),0.005]],4,{ c:K.black });
      plate(f,[[-0.65,1.215],[0.65,1.215],[0.59,1.70],[-0.59,1.70]],[rounded([[-0.34,1.33],[0.34,1.33],[0.34,1.58],[-0.34,1.58]],0.07)],0.035,(u,v,w)=>[u,v,lerp(-0.68,-0.58,(v-1.215)/0.485)+0.05*u*u+w],{ c:K.paint }); sheet(g,[1.32,1.59].map(y=>[-0.36,0.36].map(x=>[x,y,lerp(-0.68,-0.58,(y-1.215)/0.485)])));
      f.loft([[1.665,0.595,0.53],[1.70,0.625,0.565],[1.735,0.605,0.545],[1.775,0.52,0.46],[1.80,0.37,0.32],[1.812,0.14,0.12]].map(([y,x,z])=>({ o:[0,y,-0.085], a:[x,0,0], b:[0,0,z], e:3.6 })),36,{ c:K.paint }); f.tube(Array.from({ length:7 }, (_,i)=>[-0.60+i*0.2,1.685-0.012*Math.pow(i-3,2)*0.3,0.47-0.02*Math.pow(i-3,2)*0.6,0.014]),5,{ c:K.paint });
      // the bed
      const zb = [-2.34,-0.80], xb = 0.70; f.box(0,0.74,(zb[0]+zb[1])/2,xb,0.03,(zb[1]-zb[0])/2,{ c:K.iron, bevel:0.005 }); for(let i=0;i<7;i++) f.box(-0.60+i*0.2,0.78,(zb[0]+zb[1])/2,0.092,0.012,(zb[1]-zb[0])/2-0.02,{ c:K.wood, shade:0.8+((i*37)%10)*0.03, bevel:0.004 });
      for(let i=0;i<3;i++){ const y = 0.86+i*0.155; for(const s of [-1,1]) f.box(s*(xb+0.012),y,(zb[0]+zb[1])/2,0.014,0.066,(zb[1]-zb[0])/2,{ c:K.wood, shade:0.85+((i*3+s)*7%5)*0.05, bevel:0.004 }); f.box(0,y,zb[1]-0.01,xb,0.066,0.014,{ c:K.wood, shade:0.9+i*0.04, bevel:0.004 }); f.box(0,y,zb[0]+0.005,xb-0.02,0.066,0.014,{ c:K.wood, shade:1-i*0.05, bevel:0.004 }); }
      for(const s of [-1,1]) for(const z of [-2.28,-1.83,-1.33,-0.86]) f.box(s*(xb+0.036),1.0,z,0.012,0.24,0.028,{ c:K.iron, bevel:0.003 }); for(const x of [-0.5,0.5]) f.box(x,1.0,zb[0]-0.016,0.03,0.24,0.01,{ c:K.iron, bevel:0.003 });
      f.box(-0.33,0.99,-1.22,0.28,0.20,0.34,{ c:K.wood, shade:0.8 }); for(const z of [-1.42,-1.02]) f.box(-0.33,0.99,z,0.286,0.206,0.02,{ c:K.iron }); alongY(f,[[0.795,0.20,0.20,0.34,-1.12],[0.90,0.225,0.225,0.34,-1.12],[1.20,0.225,0.225,0.34,-1.12],[1.30,0.20,0.20,0.34,-1.12]],16,{ c:K.steel, paint:p=>[K.trim,0.8] }); f.box(0.30,0.90,-1.80,0.26,0.10,0.20,{ c:K.canvas, bevel:0.07 }); f.box(-0.24,0.90,-1.86,0.24,0.10,0.21,{ c:K.canvas, bevel:0.07, shade:0.9 }); f.box(0.04,1.06,-1.84,0.25,0.09,0.20,{ c:K.canvas, bevel:0.07, shade:1.1 });
      // bumpers
      f.tube(bent([[-0.86,0.55,1.86],[-0.62,0.56,2.08],[0,0.56,2.15],[0.62,0.56,2.08],[0.86,0.55,1.86]],4).map(p=>[...p,0.036]),8,{ c:K.chrome, up:[0,1,0] }); for(const s of [-1,1]) f.box(s*0.34,0.58,2.13,0.022,0.085,0.03,{ c:K.chrome }); f.box(0,0.56,-2.42,0.72,0.045,0.02,{ c:K.iron });
      plate(f,[[-0.17,0.62],[0.17,0.62],[0.17,0.70],[-0.17,0.70]],[],0.006,(u,v,w)=>[u,v,-2.40+w],{ c:K.cream });
      this.spares = [];
    } },

  /* ---- the roadster: long bonnet, swept mudguards, wire wheels ---- */
  roadster:{ name:'Roadster', kind:'car', wheel:'wire', r:0.365, wide:0.98, track:0.63, front:1.28, back:-1.20, top:30, power:12, rough:0.62, hp:240, half:[0.80,1.86,0.95], from:-1.98, seat:{ x:0.27, y:0.665, z:-0.46, lean:0.22, feet:[0.42,0.32] }, helm:{ p:[0.27,0.945,0.02], tilt:0.42, r:0.185 },
    hull:[[0.64,0.30,0.98,-1.90,0.40],[0.52,0.30,1.0,0.3,1.52],[0.80,0.25,0.85,0.7,1.80],[0.80,0.25,0.88,-1.75,-0.7]], colours:[0x7d1218,0x14384f,0xe4d9bd,0x1f3b2c],
    build(f, g){
      under_(f,-1.72,1.62,0.30,0.38,1.28,-1.20,0.58,0.365);
      const hood = [[0,0.70,0.32,0.600,0.29,3.4],[0,0.715,0.62,0.535,0.282,3],[0,0.728,1.0,0.430,0.270,2.8],[0,0.738,1.40,0.325,0.262,2.7]], tail = [[0,0.69,-0.80,0.610,0.29,3.4],[0,0.69,-1.10,0.590,0.285,3],[0,0.665,-1.42,0.525,0.255,2.7],[0,0.62,-1.70,0.40,0.195,2.4],[0,0.585,-1.86,0.24,0.12,2.2],[0,0.57,-1.92,0.08,0.04,2]];
      alongZ(f,hood,34,{ c:K.paint }); alongZ(f,tail,34,{ c:K.paint });
      seam(f,hood.map(r=>[0,r[1]+r[4]+0.001,r[2]]),0.007,K.chrome); for(const s of [-1,1]) seam(f,[0.36,0.62,1.0,1.38].map(z=>[s*(wideAt(hood,z,0.86)+0.001),0.86,z]));
      for(const s of [-1,1]) for(let i=0;i<12;i++){ const z = 0.52+i*0.062, x = wideAt(hood,z,0.70); f.tube([[s*(wideAt(hood,z,0.80)+0.003),0.80,z,0.009],[s*(x+0.004),0.70,z,0.010],[s*(wideAt(hood,z,0.60)+0.003),0.60,z,0.009]],4,{ c:K.paint, up:[0,0,1] }); f.tube([[s*(wideAt(hood,z+0.014,0.79)+0.001),0.79,z+0.014,0.006],[s*(wideAt(hood,z+0.014,0.61)+0.001),0.61,z+0.014,0.006]],3,{ c:K.seam }); }
      // radiator
      alongZ(f,[[0,0.745,1.39,0.335,0.275,2.6],[0,0.750,1.44,0.350,0.290,2.6],[0,0.750,1.485,0.345,0.285,2.6],[0,0.750,1.49,0.300,0.245,2.6],[0,0.750,1.455,0.290,0.235,2.6]],34,{ c:K.chrome, ends:[0,1], paint:(p,t,k)=>[k===4 ? K.black : K.chrome,1] });
      for(let i=0;i<13;i++){ const x = -0.264+i*0.044, h = 0.238*Math.pow(1-Math.pow(Math.abs(x)/0.295,2.6),1/2.6); f.tube([[x,0.75-h,1.478,0.0065],[x,0.75+h,1.478,0.0065]],4,{ c:K.chrome }); } f.tube([[0,1.035,1.46,0.02],[0,1.06,1.46,0.026],[0,1.075,1.455,0.02],[0,1.125,1.40,0.004]],8,{ c:K.chrome });
      const doorTop = bent([[0.30,0.985],[0.16,0.945],[0.0,0.835],[-0.20,0.775],[-0.42,0.785],[-0.62,0.895],[-0.74,0.965],[-0.84,0.978]],3), sideX = v=>0.565+0.043*Math.sin(clamp((v-0.40)/0.60,0,1)*Math.PI*0.9);
      for(const s of [-1,1]){
        plate(f,[[0.34,0.405],[0.34,0.985],...doorTop,[-0.84,0.405]],[],0.035,(u,v,w)=>[s*(sideX(v)+w*s),v,u],{ c:K.paint });
        f.tube(doorTop.map(([z,y])=>[s*(sideX(y)-0.005),y+0.004,z,0.022]),7,{ c:K.leather });
        seam(f,[[0.15,0.93],[0.15,0.46],[-0.52,0.46],[-0.55,0.84]].map(([z,y])=>[s*(sideX(y)+0.018),y,z])); handle(f,s*(sideX(0.70)+0.018),0.70,-0.38,s);
        wing(f,s,[[1.80,0.44,0.36,0.62,0.10],[1.785,0.64,0.34,0.74,0.13],[1.60,0.815,0.34,0.79,0.15],[1.28,0.865,0.38,0.80,0.155],[0.94,0.765,0.48,0.80,0.13],[0.62,0.585,0.54,0.80,0.09],[0.28,0.435,0.56,0.80,0.05],[-0.05,0.355,0.56,0.80,0.025],[-0.40,0.340,0.56,0.80,0.02],[-0.62,0.375,0.56,0.80,0.03],[-0.78,0.56,0.55,0.80,0.09],[-0.98,0.795,0.50,0.80,0.14],[-1.24,0.875,0.42,0.80,0.155],[-1.54,0.785,0.32,0.79,0.14],[-1.75,0.58,0.26,0.76,0.11],[-1.83,0.42,0.28,0.70,0.08]],{ n:4 });
        for(let i=0;i<3;i++) f.box(s*(0.63+i*0.055),0.362,-0.22,0.010,0.006,0.30,{ c:K.chrome });
        alongZ(f,[[s*0.455,0.90,1.32,0.01,0.01,2],[s*0.455,0.90,1.38,0.085,0.085,2],[s*0.455,0.90,1.50,0.128,0.128,2]],18,{ c:K.chrome }); lampOn(f,s*0.455,0.90,1.52,0.125,0.03); f.tube([[s*0.455,0.79,1.44,0.016],[s*0.40,0.62,1.42,0.016]],6,{ c:K.chrome });
        f.box(s*0.56,0.50,-1.86,0.02,0.05,0.015,{ c:K.chrome }); alongZ(f,[[s*0.56,0.545,-1.885,0.028,0.028,2],[s*0.56,0.545,-1.865,0.032,0.032,2]],10,{ c:K.red });
      }
      f.tube([[-0.46,0.80,1.46,0.013],[0.46,0.80,1.46,0.013]],6,{ c:K.chrome });
      // inside
      f.box(0,0.345,-0.26,0.56,0.015,0.60,{ c:K.inside }); f.box(0,0.875,0.255,0.555,0.085,0.022,{ c:K.wood, bevel:0.02 }); for(const [x,r] of [[0.27,0.058],[0.12,0.04],[0,0.04],[0.42,0.04],[-0.12,0.04]]) alongZ(f,[[x,0.885,0.240,0.004,0.004,2],[x,0.885,0.236,r*0.84,r*0.84,2],[x,0.885,0.226,r*0.88,r*0.88,2],[x,0.885,0.226,r,r,2],[x,0.885,0.240,r,r,2]],14,{ c:K.chrome, paint:(p,t,k)=>[k<2 ? K.cream : K.chrome,1] });
      f.tube([[0.27,0.70,0.36,0.015],[0.27,0.93,0.04,0.015]],7,{ c:K.chrome }); f.tube([[0,0.36,0.02,0.011],[0.0,0.62,-0.06,0.009]],6,{ c:K.chrome }); f.ball(0,0.635,-0.062,0.026,0.026,0.026,8,6,{ c:K.black });
      cushion(f,0,0.505,-0.44,0.53,0.25,0.085,K.leather,8); backrest(f,0,0.785,-0.775,0.54,0.21,0.055,-0.22,K.leather,8); f.tube(bent([[-0.56,0.985,-0.80],[-0.50,1.0,-0.87],[0,1.01,-0.89],[0.50,1.0,-0.87],[0.56,0.985,-0.80]],4).map(p=>[...p,0.045]),8,{ c:K.canvas }); // the folded hood
      // windscreen
      const ws = (x,y)=>[x,y,0.30-(y-0.97)*0.42-0.10*x*x], xs = [-0.55,-0.3,0,0.3,0.55]; for(const y of [0.985,1.285]) f.tube(xs.map(x=>[...ws(x,y),0.0125]),6,{ c:K.chrome }); for(const x of [-0.555,0.555]) f.tube([[...ws(x,0.96),0.014],[...ws(x,1.29),0.013]],6,{ c:K.chrome }); sheet(g,[0.985,1.285].map(y=>xs.map(x=>ws(x,y)))); f.tube([[...ws(0,1.235),0.008],[0,1.215,0.12,0.007]],5,{ c:K.chrome }); f.box(0,1.215,0.115,0.085,0.026,0.008,{ c:K.chrome });
      // bumpers and a case on the back
      for(const [z,d] of [[1.90,-0.14],[-2.02,0.10]]) f.tube(bent([[-0.72,0.40,z+d],[-0.45,0.405,z],[0,0.405,z+Math.sign(z)*0.02],[0.45,0.405,z],[0.72,0.40,z+d]],4).map(p=>[...p,0.024]),7,{ c:K.chrome, up:[0,1,0] });
      f.tube([[-0.34,0.955,-1.15,0.010],[-0.34,0.93,-1.52,0.010],[0.34,0.93,-1.52,0.010],[0.34,0.955,-1.15,0.010]],5,{ c:K.chrome }); f.box(0,1.045,-1.33,0.29,0.085,0.17,{ c:K.leather, bevel:0.02, shade:1.25 }); for(const x of [-0.16,0.16]) f.box(x,1.045,-1.33,0.018,0.089,0.174,{ c:K.leather, shade:0.6 }); f.box(0,1.05,-1.505,0.05,0.012,0.010,{ c:K.brass });
      plate(f,[[-0.17,0.46],[0.17,0.46],[0.17,0.54],[-0.17,0.54]],[],0.006,(u,v,w)=>[u,v,-1.945+w],{ c:K.cream });
      this.spares = [];
    } },

  /* ---- the biplane ---- */
  biplane:{ name:'Biplane', kind:'plane', wheel:'steel', r:0.36, wide:0.62, track:0.86, front:1.02, back:-3.62, hp:220, half:[0.6,2.3,1.7], from:-3.9, seat:{ x:0, y:1.20, z:-0.70, lean:0.06, feet:[0.92,-0.02] }, helm:{ p:[0,1.36,-0.30], stick:true },
    hull:[[0.46,0.66,1.70,-3.7,1.85],[4.3,2.22,2.38,-0.06,1.32],[3.7,0.74,0.92,-0.34,0.92],[1.45,1.22,1.36,-3.95,-3.05],[0.05,1.2,2.25,-4.0,-3.1]], colours:[0xa8281e,0x1f4e79,0xd08a1e,0x2f5d3a],
    build(f, g){
      const body = [[0,1.18,1.42,0.445,0.455,2],[0,1.18,1.05,0.465,0.485,2.1],[0,1.18,0.40,0.445,0.505,2.4],[0,1.175,-0.30,0.425,0.510,2.6],[0,1.17,-0.95,0.405,0.500,2.6],[0,1.185,-1.70,0.320,0.420,2.4],[0,1.22,-2.60,0.205,0.300,2.2],[0,1.265,-3.45,0.095,0.185,2],[0,1.28,-3.85,0.035,0.10,2]];
      const stripe = p=>p[1]>1.13 && p[1]<1.26 && p[2]<1.0 ? [K.cream,1] : [K.paint,1]; alongZ(f,bent(body,3),32,{ c:K.paint, paint:p=>p[2]>1.0 ? [K.steel,0.9] : stripe(p) });
      for(const z of [1.02,0.42]) f.tube(Array.from({ length:25 }, (_,i)=>{ const a = i/24*Math.PI*2; return [Math.cos(a)*(z>1?0.468:0.449),1.18+Math.sin(a)*(z>1?0.488:0.507),z,0.006]; }),4,{ c:K.steel, ends:[0,0] });
      // the engine: nine cylinders in a ring
      alongZ(f,[[0,1.18,1.40,0.26,0.26,2],[0,1.18,1.62,0.25,0.25,2],[0,1.18,1.76,0.16,0.16,2],[0,1.18,1.84,0.10,0.10,2]],18,{ c:K.steel });
      for(let i=0;i<9;i++){ const a = i/9*Math.PI*2+Math.PI/2, ca = Math.cos(a), sa = Math.sin(a), at = (r,z,q)=>[ca*r,1.18+sa*r,z,q]; f.tube(Array.from({ length:13 }, (_,k)=>at(0.22+k*0.0235,1.54,k%2 ? 0.066 : 0.079)),8,{ c:K.iron, up:[0,0,1] }); f.tube([at(0.49,1.54,0.055),at(0.53,1.54,0.045)],7,{ c:K.steel, up:[0,0,1] }); for(const o of [-0.035,0.035]) f.tube([[ca*0.24-sa*o,1.18+sa*0.24+ca*o,1.66,0.008],[ca*0.51-sa*o,1.18+sa*0.51+ca*o,1.60,0.008]],4,{ c:K.chrome }); }
      sheet(f,[[0.555,1.36],[0.590,1.40],[0.600,1.50],[0.592,1.62],[0.565,1.68],[0.548,1.665],[0.552,1.55],[0.548,1.40],[0.555,1.36]].map(([r,z])=>Array.from({ length:32 }, (_,i)=>{ const a = i/32*Math.PI*2; return [Math.cos(a)*r,1.18+Math.sin(a)*r,z]; })),{ closed:true, c:K.paint });
      for(const s of [-1,1]) f.tube([[s*0.40,0.92,1.38,0.032],[s*0.47,0.80,1.10,0.034],[s*0.45,0.74,0.70,0.032]],7,{ c:K.iron });
      // cockpit: a dark opening with a padded edge, a small windscreen, a fairing behind the head
      const rim = Array.from({ length:25 }, (_,i)=>{ const a = i/24*Math.PI*2, x = Math.cos(a)*0.275, z = -0.66+Math.sin(a)*0.40; return [x,1.172+0.505*Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/0.412,2.6)),1/2.6)+0.006,z]; });
      sheet(f,[rim.slice(0,24),rim.slice(0,24).map(p=>[p[0]*0.02,1.60,-0.66])],{ closed:true, c:K.inside }); f.tube(rim.map(p=>[...p,0.026]),7,{ c:K.leather, ends:[0,0] });
      alongZ(f,[[0,1.70,-1.07,0.155,0.17,2.3],[0,1.70,-1.16,0.165,0.18,2.3],[0,1.655,-1.60,0.115,0.13,2.2],[0,1.56,-2.20,0.05,0.07,2],[0,1.49,-2.55,0.01,0.02,2]],14,{ c:K.paint }); f.box(0,1.76,-1.055,0.10,0.075,0.022,{ c:K.leather });
      const ws = (x,y)=>[x,y,-0.17-(y-1.66)*0.45-0.9*x*x], wx = [-0.25,-0.13,0,0.13,0.25]; sheet(g,[1.60,1.90].map((y,k)=>wx.map(x=>ws(x*(k?0.8:1),y-(k?x*x*1.2:0))))); f.tube([[...ws(-0.25,1.60),0.009],...wx.map(x=>[...ws(x*0.8,1.90-x*x*1.2),0.008]),[...ws(0.25,1.60),0.009]],5,{ c:K.steel });
      for(const s of [-1,1]){ pipe(f,0.35,1.32,0.021,K.iron,1.705,s*0.135,9,0.018); alongZ(f,[[s*0.135,1.70,-0.05,0.045,0.055,3],[s*0.135,1.70,0.36,0.045,0.055,3]],10,{ c:K.iron }); }
      // wings: cloth over ribs
      const foil = [[0.5,0],[0.44,0.052],[0.30,0.092],[0.10,0.110],[-0.12,0.094],[-0.34,0.050],[-0.5,0.004],[-0.34,0.006],[-0.12,0.002],[0.12,-0.012],[0.32,-0.026],[0.44,-0.026]];
      const wingOf = (x0,x1,y,z,chord,rise)=>{ const n = 13, rows = []; for(let i=0;i<=n*2;i++){ const u = i/(n*2), x = lerp(x0,x1,u), out = Math.abs(x)/4.3, tip = Math.abs(x)>Math.max(Math.abs(x0),Math.abs(x1))-0.62 ? Math.sqrt(Math.max(0.03,1-Math.pow((Math.abs(x)-(Math.max(Math.abs(x0),Math.abs(x1))-0.62))/0.62,2.2))) : 1, sag = i%2 ? 0.93 : 1; rows.push(foil.map(([c,t])=>[x, y+Math.abs(x)*rise+t*sag*lerp(0.5,1,tip), z+c*chord*tip-(1-tip)*0.05])); }
        sheet(f,rows,{ closed:true, c:K.fabric, paint:(p,i,k)=>[Math.abs(p[0])>3.35 || Math.abs(p[2]-z)>chord*0.44 && p[2]>z ? K.fabric : K.cream,(k%2 ? 0.97 : 1.03)] }); };
      wingOf(-4.3,4.3,2.24,0.63,1.38,0.006); wingOf(0.36,3.75,0.80,0.29,1.24,0.026); wingOf(-0.36,-3.75,0.80,0.29,1.24,0.026);
      const post = (a,b,r=0.026)=>f.tube([[...a,r,0.45],[...a.map((v,i)=>lerp(v,b[i],0.5)),r*1.35,0.45],[...b,r,0.45]],7,{ c:K.wood, up:[0,0,1] }), wire = (a,b)=>f.tube([[...a,0.0055],[...b,0.0055]],3,{ c:K.steel, ends:[0,0] });
      for(const s of [-1,1]){
        for(const [zt,zb] of [[1.02,0.62],[0.28,-0.10]]){ post([s*2.75,2.28,zt],[s*2.75,0.93,zb]); post([s*0.62,2.26,zt],[s*0.36,1.58,zt-0.12],0.020); } post([s*2.75,2.28,0.28],[s*2.75,0.93,0.62],0.018);
        wire([s*2.72,2.28,1.0],[s*0.42,0.90,0.60]); wire([s*2.72,2.28,0.30],[s*0.42,0.90,-0.08]); wire([s*2.72,0.95,0.60],[s*0.64,2.24,1.0]); wire([s*2.72,0.95,-0.08],[s*0.64,2.24,0.30]);
        // wheels' legs
        f.tube([[s*0.30,0.80,1.22,0.024,0.5],[s*0.76,0.38,1.02,0.024,0.5]],7,{ c:K.paint, up:[0,0,1] }); f.tube([[s*0.32,0.76,0.52,0.021,0.5],[s*0.76,0.38,1.02,0.021,0.5]],7,{ c:K.paint, up:[0,0,1] }); wire([s*0.74,0.40,1.02],[-s*0.30,0.78,1.20]);
      }
      f.tube([[-0.80,0.36,1.02,0.022],[0.80,0.36,1.02,0.022]],7,{ c:K.iron, up:[0,1,0] });
      // tail
      const half = bent([[0.03,-3.05],[0.55,-3.10],[1.10,-3.24],[1.40,-3.42],[1.44,-3.62],[1.20,-3.80],[0.55,-3.90],[0.12,-3.92],[0.03,-3.80]],3); for(const s of [-1,1]) plate(f,half,[],0.045,(u,v,w)=>[s*u,1.30+w,v],{ c:K.fabric }); for(const s of [-1,1]) seam(f,[[s*0.10,1.325,-3.52],[s*1.40,1.325,-3.55]],0.006);
      plate(f,bent([[-2.95,1.42],[-3.20,1.72],[-3.42,2.08],[-3.62,2.26],[-3.88,2.24],[-4.02,1.98],[-4.05,1.55],[-3.98,1.22],[-3.80,1.16],[-3.5,1.35]],3,true),[],0.045,(u,v,w)=>[w,v,u],{ c:K.fabric }); seam(f,[[0.025,1.25,-3.62],[0.025,2.24,-3.66]],0.006); seam(f,[[-0.025,1.25,-3.62],[-0.025,2.24,-3.66]],0.006);
      for(const s of [-1,1]){ wire([s*0.95,1.32,-3.5],[0,2.0,-3.55]); wire([s*0.95,1.28,-3.5],[s*0.06,1.08,-3.35]); const at = (u,v,w)=>[s*0.028+w,1.86+v*0.8+u*0.45,-3.62+u*0.8-v*0.45]; plate(f,[[-0.16,-0.03],[0.16,-0.03],[0.16,0.03],[-0.16,0.03]],[],0.008,at,{ c:K.cream }); for(const [u,v] of [[-0.18,-0.045],[-0.18,0.045],[0.18,-0.045],[0.18,0.045]]) plate(f,arcOf(u,v,0.055,0,Math.PI*2*0.96,10),[],0.008,at,{ c:K.cream }); } // the bone on the tail
      f.tube([[0,1.10,-3.45,0.02],[0,0.92,-3.62,0.02]],6,{ c:K.iron });
      this.spares = [];
    } },
};
function propeller(f){ // turns around z; the blades twist
  for(const s of [0,Math.PI]) sheet(f, Array.from({ length:11 }, (_,k)=>{ const u = k/10, r = 0.06+u*1.05, w = 0.055+0.10*Math.sin(Math.min(1,u*1.15)*Math.PI*0.82), a = lerp(1.05,0.30,u), t = lerp(0.045,0.012,u), e = k===10 ? 0.25 : 1; return [[1,0],[0.4,1],[-0.4,1],[-1,0],[-0.4,-1],[0.4,-1]].map(([p,q])=>{ const x = p*w*e, z = q*t*e, X = x*Math.cos(a)-z*Math.sin(a), Z = x*Math.sin(a)+z*Math.cos(a); return [X*Math.cos(s)-r*Math.sin(s),X*Math.sin(s)+r*Math.cos(s),Z]; }); }), { closed:true, c:K.wood, paint:(p,i,k)=>[k>8 ? K.amber : K.wood,1] });
  alongZ(f,[[0,0,-0.08,0.10,0.10,2],[0,0,0.05,0.12,0.12,2],[0,0,0.14,0.09,0.09,2],[0,0,0.21,0.02,0.02,2]],14,{ c:K.steel });
}
