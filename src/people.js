/* =======================================================================
   PEOPLE: a body of about 1.80 m with bones, dressed differently for everybody.
   Built facing +z with the arms hanging down; the right hand is at -x.
======================================================================= */
const BONES = [ // name, parent, position relative to it
  ['hips',-1,0,0.95,0], ['spine',0,0,0.12,0], ['chest',1,0,0.16,0], ['neck',2,0,0.26,-0.012], ['head',3,0,0.085,0.004],
  ['armR',2,-0.177,0.186,-0.005], ['foreR',5,0,-0.28,0], ['handR',6,0,-0.255,0], ['armL',2,0.177,0.186,-0.005], ['foreL',8,0,-0.28,0], ['handL',9,0,-0.255,0],
  ['thighR',0,-0.093,-0.02,0], ['shinR',11,0,-0.43,0], ['footR',12,0,-0.415,0], ['thighL',0,0.093,-0.02,0], ['shinL',14,0,-0.43,0], ['footL',15,0,-0.415,0],
];
const B = Object.fromEntries(BONES.map((b,i)=>[b[0],i]));
const C = { skin:0, lip:1, hair:2, top:3, trim:4, shirt:5, legs:6, boots:7, sole:8, leather:9, pack:10, metal:11, white:12, iris:13, black:14, glove:15, hat:16 };
const ring = (x,y,z,rx,rz,w,e,s)=>({ o:[x,y,z], a:[rx,0,0], b:[0,0,rz], w, e, s });

/* ---- heads ---- */
const CHIN = 1.564; // heights in the face are counted from the chin
const SKULL = [[0,0.019,0.077,0.036],[0.006,0.033,0.087,0.022],[0.014,0.041,0.0905,0.006],[0.025,0.0485,0.0905,-0.014],[0.045,0.0575,0.0895,-0.046],[0.065,0.0635,0.0895,-0.068],[0.085,0.068,0.0895,-0.080],[0.105,0.0720,0.0885,-0.089],[0.120,0.0740,0.0875,-0.094],
  [0.135,0.0755,0.0890,-0.097],[0.155,0.0765,0.0885,-0.099],[0.175,0.0750,0.0825,-0.097],[0.195,0.0690,0.0700,-0.088],[0.212,0.0575,0.0515,-0.070],[0.225,0.0410,0.0300,-0.046],[0.232,0.0245,0.0110,-0.026],[0.2355,0.004,-0.005,-0.012]];
function skullAt(y){ let k = 1; while(k<SKULL.length-1 && SKULL[k][0]<y) k++; const a = SKULL[k-1], b = SKULL[k], t = clamp((y-a[0])/(b[0]-a[0]),0,1); return [lerp(a[1],b[1],t), lerp(a[2],b[2],t), lerp(a[3],b[3],t)]; }
function onSkull(t, y, off=0){ const [w,f,b] = skullAt(y), c = Math.cos(t), s = Math.sin(t), q = Math.pow(Math.pow(Math.abs(c),2.25)+Math.pow(Math.abs(s),2.25),-1/2.25); return [(w+off)*c*q, y, (f+b)/2+((f-b)/2+off)*s*q]; }
const hill = (v,m,w)=>Math.exp(-(((v-m)/w)**2));
function faceDepth(x, y){ // how far the face stands out from a plain egg
  const a = Math.abs(x), nose = y>0.080 && y<0.128 ? (y>0.092 ? lerp(0.0225,0.005,(y-0.092)/0.036) : lerp(0.008,0.0225,(y-0.080)/0.012)) : 0, wide = lerp(0.0105,0.0062,clamp((y-0.088)/0.03,0,1));
  return nose*hill(x,0,wide)+0.0065*hill(a,0.0115,0.005)*hill(y,0.0865,0.0055) - 0.0085*hill(a,0.032,0.0155)*hill(y,0.1175,0.0105) + 0.0040*hill(a,0.028,0.022)*hill(y,0.134,0.0065)
    + 0.0045*hill(a,0.046,0.016)*hill(y,0.092,0.015) - 0.0035*hill(a,0.052,0.012)*hill(y,0.052,0.016) + 0.0042*hill(x,0,0.017)*hill(y,0.0525,0.0036) + 0.0052*hill(x,0,0.015)*hill(y,0.0415,0.0040) - 0.0022*hill(x,0,0.02)*hill(y,0.0470,0.0014)
    - 0.0040*hill(x,0,0.018)*hill(y,0.0305,0.0055) + 0.0045*hill(x,0,0.016)*hill(y,0.013,0.009);
}
const FACE_ANGLES = (k=0.62)=>n=>Array.from({ length:n }, (_,i)=>{ const p = -Math.PI/2+i/n*Math.PI*2; return p+k*Math.cos(p); }); // more points in the face than at the back
function headForm(woman, style, detail){
  const f = Object.assign(new Form(), { detail }), w = [B.neck,B.head,1], N = 30, rows = [0,0.006,0.014,0.022,0.030,0.036,0.0405,0.0440,0.0470,0.0498,0.0535,0.059,0.067,0.075,0.0805,0.0855,0.0905,0.097,0.104,0.111,0.118,0.125,0.133,0.142,0.156,0.172,0.187,0.201,0.214,0.225,0.232,0.2355];
  const jaw = woman ? 0.93 : 1.02, slim = y=>lerp(jaw,1,clamp(y/0.10,0,1)), beard = style==='beard';
  const place = (p,t,y,off=0)=>{ const q = onSkull(t,y,off), front = smooth(clamp(Math.sin(t)*2.2-0.35,0,1)); p[0] = q[0]*slim(y); p[1] = CHIN+y; p[2] = q[2]+faceDepth(p[0],y)*front*(woman?0.9:1); };
  f.loft(rows.map(y=>ring(0,CHIN+y,0,0.05,0.05,w)), N, { angles:FACE_ANGLES(), c:C.skin, move:(p,t,k)=>place(p,t,rows[k]), paint:(p,t,k)=>{
    const y = p[1]-CHIN, a = Math.abs(p[0]), front = Math.sin(t)>0.3;
    if(front && y>0.0395 && y<0.0545 && a<0.0225-Math.abs(y-0.047)*0.9) return [C.lip, k===8 ? 0.55 : woman ? 1.05 : 0.95];
    return [C.skin, (1-0.16*hill(a,0.032,0.016)*hill(y,0.1175,0.010)*(front?1:0))*(y<0.02 ? 0.86 : 1)*(front && !woman && y<0.07 && y>0 ? 0.93 : 1)];
  } });
  f.loft([ring(0,1.455,-0.016,0.074,0.066,[B.chest,B.neck,0.3]),ring(0,1.50,-0.014,0.0585,0.059,[B.chest,B.neck,0.8]),ring(0,1.545,-0.012,0.054,0.057,[B.neck,B.head,0.2]),ring(0,1.605,-0.012,0.055,0.060,[B.neck,B.head,0.8])], 12, { c:C.skin, shade:0.9, ends:[0,0], bump:()=>woman?0.9:1.04 });
  for(const s of [-1,1]){
    const y = 0.1178, x = 0.0318*s, z = 0.0652, R = 0.0122;
    f.loft([0.03,0.24,0.27,0.50,0.54,0.95,1.5].map(a=>({ o:[x,CHIN+y,z+Math.cos(a)*R], a:[Math.sin(a)*R,0,0], b:[0,Math.sin(a)*R,0], w })), 10, { ends:[1,0], paint:(p,t,k)=>[k<2 ? C.black : k<4 ? C.iris : C.white, 1] });
    const lid = R+0.0011; // eyelids
    f.loft([0.0042,0.0068,0.0098,lid-0.0004].map(h=>ring(x,CHIN+y+h,z,Math.sqrt(lid*lid-h*h)*1.12,Math.sqrt(lid*lid-h*h),w)), 10, { c:C.skin, shade:0.86, ends:[1,1] });
    f.loft([-lid+0.0004,-0.0095,-0.0058].map(h=>ring(x,CHIN+y+h,z,Math.sqrt(lid*lid-h*h)*1.12,Math.sqrt(lid*lid-h*h),w)), 10, { c:C.skin, shade:0.92, ends:[1,1] });
    const brow = [[0.013,0.1315],[0.026,0.1372],[0.040,0.1378],[0.052,0.1325]].map(([a,b],i)=>{ const q = [0,0,0]; place(q,Math.PI/2-s*Math.asin(clamp(a/0.0755,-1,1)),b); return [a*s,CHIN+b,q[2]+0.0008,(woman?0.0021:0.0031)*(i===3?0.5:1)]; });
    f.tube(brow, 5, { c:C.hair, w, shade:0.8 });
    f.ball(0.0765*s*slim(0.104), CHIN+0.103, -0.012, 0.0075, 0.030, 0.0175, 8, 6, { c:C.skin, w, shade:0.92 });
  }
  // ---- hair, beards and hats: a second skin over the skull that starts at the hairline
  const shell = (line, thick, c, o={})=>{ // line(t): where it starts at this angle, thick(t,u): how far out, u 0..1 from the hairline to the crown
    const K = o.rows||9, top = o.top??0.2355;
    f.loft(Array.from({ length:K+1 }, (_,k)=>ring(0,CHIN+0.1+k*0.01,0,0.08,0.09,w)), 22, { c, ends:[0,0], angles:FACE_ANGLES(0.2), weave:o.weave||0, move:(p,t,k)=>{
      const u = k/K, l = line(t), y = l+(top-l)*(o.even ? u : 1-Math.pow(1-u,1.35)), q = onSkull(t,Math.max(y,o.floor??0.06),thick(t,u));
      p[0] = q[0]*(y<0.1 ? slim(Math.max(0,y)) : 1); p[1] = CHIN+y+(u>0.8 ? thick(t,u)*0.8 : 0); p[2] = q[2];
    }, paint:(p,t,k)=>[c, (o.shade ? o.shade(t,k/K) : 0.88+0.22*Math.sin(t*23+k*0.7)*Math.sin(t*9+1))*(k===0?0.8:1)] });
  };
  const side = t=>Math.sin(t), hairline = (low)=>t=>{ const s = side(t); return s>0.55 ? lerp(0.158,0.180,(s-0.55)/0.45) : s>0.12 ? lerp(0.096,0.158,smooth((s-0.12)/0.43)) : s>-0.25 ? lerp(low+0.02,0.096,smooth((s+0.25)/0.37)) : low; };
  if(style==='short' || beard) shell(hairline(0.028), (t,u)=>u<0.02 ? 0.0012 : 0.0065+0.0045*u+0.0025*Math.sin(t*7+u*9), C.hair);
  if(style==='crop') shell(hairline(0.035), (t,u)=>u<0.02 ? 0.0008 : 0.0032, C.hair);
  if(style==='quiff') shell(hairline(0.030), (t,u)=>u<0.02 ? 0.001 : 0.005+0.020*smooth(u)*Math.max(0,0.35+side(t)*0.9), C.hair);
  if(style==='long' || style==='tail') shell(hairline(style==='long' ? -0.075 : 0.022), (t,u)=>u<0.02 ? 0.002 : 0.0085+0.005*u+0.0022*Math.sin(t*9+u*4)+(style==='long' && side(t)<0.1 ? 0.012*(1-u) : 0), C.hair, { rows:style==='long'?13:9, floor:0.10 });
  if(style==='tail') f.tube([[0,CHIN+0.155,-0.100,0.012],[0,CHIN+0.158,-0.128,0.021],[0,CHIN+0.110,-0.152,0.023],[0,CHIN+0.035,-0.148,0.019],[0,CHIN-0.03,-0.135,0.006]], 9, { c:C.hair, w });
  if(style==='bun') { shell(hairline(0.025), (t,u)=>u<0.02 ? 0.001 : 0.006+0.003*u, C.hair); f.ball(0,CHIN+0.215,-0.082,0.033,0.030,0.032,10,8,{ c:C.hair, w, shade:0.95 }); }
  if(style==='beanie'){ shell(hairline(0.03), (t,u)=>0.004, C.hair); shell(t=>0.134+0.012*Math.max(0,side(t))-0.012*Math.max(0,-side(t)), (t,u)=>0.012+0.004*Math.sin(u*5), C.hat, { weave:1, shade:(t,u)=>(0.93+0.07*Math.sin(t*44))*(u<0.12?0.8:1) }); f.loft([0,0.008,0.030,0.038].map((h,k)=>ring(0,CHIN+0.128+h,-0.004,k%3?0.0945:0.089,k%3?0.1115:0.106,w)), 22, { c:C.hat, weave:1, shade:1.1, ends:[0,0], paint:(p,t)=>[C.hat,1.05+0.1*Math.sin(t*44)] }); }
  if(style==='cap'){ shell(hairline(0.03), ()=>0.004, C.hair); shell(t=>0.150-0.006*side(t), (t,u)=>0.0095+0.006*Math.sin(u*3.1), C.hat, { weave:0.6, shade:()=>1 });
    f.loft([0,0.35,0.7,1].map(u=>({ o:[0,CHIN+0.151-u*0.012,0.066+u*0.088], a:[0.073*Math.sqrt(1-u*u*0.72),0,0], b:[0,0.0035,0], e:2.6, w })), 12, { c:C.hat, weave:0.6, shade:0.92, move:p=>{ p[1] -= p[0]*p[0]*2.6; } }); f.ball(0,CHIN+0.249,-0.008,0.007,0.004,0.007,6,3,{ c:C.hat, w }); }
  if(style==='helmet'){ shell(t=>0.128-0.045*smooth(clamp(-side(t)*1.4+0.45,0,1)), (t,u)=>u<0.02 ? 0.012 : 0.021+0.006*Math.sin(u*2.6), C.hat, { weave:0.35, shade:()=>1 }); for(const s of [-1,1]) f.tube([[s*0.092,CHIN+0.10,0.01,0.0035,2],[s*0.074,CHIN+0.045,0.022,0.0035,2],[s*0.040,CHIN+0.004,0.05,0.0035,2],[0,CHIN-0.006,0.062,0.0035,2]], 5, { c:C.leather, w }); f.tube([[0.088,CHIN+0.146,-0.05,0.006,1.6],[0.075,CHIN+0.146,0.068,0.006,1.6],[0,CHIN+0.150,0.1165,0.006,1.6],[-0.075,CHIN+0.146,0.068,0.006,1.6],[-0.088,CHIN+0.146,-0.05,0.006,1.6]], 6, { c:C.leather, w }); }
  if(style==='band'){ shell(hairline(0.028), (t,u)=>u<0.02 ? 0.001 : 0.007+0.003*Math.sin(t*8), C.hair); f.loft([0,0.004,0.030,0.034].map((h,k)=>ring(0,CHIN+0.142+h-0.004,-0.004,k%3?0.0875:0.083,k%3?0.1035:0.099,w)), 22, { c:C.hat, weave:1, ends:[0,0], move:(p,t)=>{ p[1] -= 0.010*Math.max(0,-side(t)); } }); f.tube([[0.004,CHIN+0.142,-0.104,0.010,1.7],[0.018,CHIN+0.10,-0.122,0.011,1.9],[0.024,CHIN+0.055,-0.118,0.008,1.9]], 6, { c:C.hat, w }); }
  if(beard || style==='cap2'){ const K = 6; f.loft(Array.from({ length:K+1 }, (_,k)=>ring(0,CHIN-0.01+k*0.012,0,0.06,0.09,w)), 18, { c:C.hair, ends:[1,0], angles:FACE_ANGLES(0.3), move:(p,t,k)=>{
      const s = side(t), edge = s>0.86 ? 0.037 : s>-0.2 ? lerp(0.098,0.040,smooth(clamp((s-0.05)/0.75,0,1))) : 0.03, y = lerp(-0.010,edge,k/K), q = [0,0,0]; place(q,t,Math.max(0,y),k===K ? 0.0006 : 0.0075); p[0] = q[0]; p[1] = CHIN+y; p[2] = q[2]-(s<0 ? 0.004 : 0);
    }, paint:(p,t,k)=>[C.hair,0.85+0.2*Math.sin(t*31+k)] });
    f.tube([[-0.024,CHIN+0.050,0.0835,0.0035],[-0.012,CHIN+0.0585,0.0945,0.0052],[0,CHIN+0.0605,0.0965,0.0045],[0.012,CHIN+0.0585,0.0945,0.0052],[0.024,CHIN+0.050,0.0835,0.0035]], 6, { c:C.hair, w, shade:0.92 }); }
  return f;
}

/* ---- bodies ---- */
function fist(f, s, w, bare, grip=0.0135){ // a closed hand; the thing it holds runs through (0.024 s, -0.083, 0) along z. s: 1 for the right hand
  const c = bare ? C.skin : C.glove, y0 = 0.876, x0 = -0.177*s, at = (x,y,z)=>[x0+x*s,y0+y,z-0.005];
  f.loft([[0.012,0.026,0.021],[-0.020,0.027,0.024],[-0.048,0.0165,0.038],[-0.078,0.0145,0.042],[-0.096,0.012,0.040]].map(([y,rx,rz],k)=>({ o:at(k<2?0:-0.004,y,k<2?0:0.002), a:[rx,0,0], b:[0,0,rz], e:k<2?2:3, w })), 10, { c });
  for(let i=0;i<4;i++){ // fingers curl around the grip
    const z = 0.033-i*0.0215, r = i===3 ? 0.0082 : 0.0096, k = i===3 ? 0.9 : 1, g = grip+r;
    f.tube([[-0.006,-0.088],[0.002,-0.083-g*1.02*k-0.004],[0.024,-0.083-g*1.08*k],[0.024+g*0.86*k,-0.083-g*0.45],[0.024+g*0.9*k,-0.083+g*0.35],[0.024+g*0.35,-0.083+g*0.98]].map(([x,y],j)=>[...at(x,y,z),j===5 ? r*0.7 : r]), 6, { c:C.skin, w, up:[0,0,1], shade:1-0.05*(i%2) });
  }
  f.tube([[-0.004,-0.040,0.030,0.0125],[0.010,-0.056,0.049,0.0118],[0.028,-0.070+grip*0.6,0.050,0.0105],[0.024+grip*1.6,-0.080-grip*0.3,0.041,0.0082]].map(([x,y,z,r])=>[...at(x,y,z),r]), 7, { c:C.skin, w, up:[1,0,0] });
}
function armsForm(f, woman, wear){
  const vest = wear==='vest', hood = wear==='hoodie', col = C.top;
  for(const [s,U,L,H] of [[1,B.armR,B.foreR,B.handR],[-1,B.armL,B.foreL,B.handL]]){
    const x = -0.177*s, b = y=>clamp((1.176-y)/0.09,0,1), g = (woman ? 0.88 : 1)*(vest ? 0.93 : hood ? 1.06 : 1);
    f.loft([[1.462,0.022,0.030],[1.452,0.042,0.052],[1.432,0.0560,0.065],[1.398,0.0640,0.0705],[1.345,0.0635,0.0680],[1.28,0.0585,0.0625],[1.21,0.0550,0.0590],[1.16,0.0540,0.0575],[1.11,0.0545,0.0580],[1.05,0.0510,0.0540],[0.98,0.0455,0.0475],[0.92,0.0410,0.0425],[0.905,0.0435,0.0450],[0.880,0.0425,0.0440]].map(([y,rx,rz],i)=>ring(x+[0.030,0.022,0.010,0.002][i<4?i:3]*s*(i<4?1:0),y,-0.005,rx*g,rz*g,y>1.43 ? [U,B.chest,0.3] : [U,L,b(y)],2.1,i<4 ? 0.9+i*0.033 : 1)), 12, { c:vest ? C.shirt : col, weave:1, bump:(t,j)=>1+0.016*Math.sin(t*2+j*2.6)+0.013*Math.sin(t*4-j*2.1), paint:(p,t,j)=>[j>10 ? (vest ? C.shirt : C.trim) : vest ? C.shirt : col, j>10 ? 0.92 : 1] });
    fist(f, s, [L,H,1], woman || vest);
  }
  return f;
}
function bodyForm(woman, wear, detail){
  const f = Object.assign(new Form(), { detail }), k = woman ? { sh:0.90, chest:0.93, waist:0.86, hip:1.05, arm:0.88, leg:0.95 } : { sh:1, chest:1, waist:1, hip:1, arm:1, leg:1 };
  const folds = (n,a)=>(t,j)=>1+a*Math.sin(t*3+j*2.1)+a*0.8*Math.sin(t*5-j*1.7), vest = wear==='vest', hood = wear==='hoodie', col = C.top;
  // legs
  for(const [s,T,S] of [[1,B.thighR,B.shinR],[-1,B.thighL,B.shinL]]){
    const x = -0.093*s, g = k.leg, b = (y)=>clamp((0.56-y)/0.12,0,1);
    f.loft([[1.00,0.070,0.080,0],[0.96,0.090,0.105,-0.004],[0.90,0.0955,0.108,-0.004],[0.82,0.0885,0.098,0],[0.72,0.0790,0.086,0.003],[0.62,0.0705,0.0765,0.004],[0.55,0.0665,0.0735,0.007],[0.51,0.0655,0.0745,0.009],[0.47,0.0640,0.0700,0.004],[0.40,0.0645,0.0720,-0.008],[0.32,0.0620,0.0680,-0.010],[0.25,0.0600,0.0640,-0.008]].map(([y,rx,rz,z])=>ring(x*(y>0.9 ? 0.92 : 1),y,z,rx*g,rz*g,y>0.9 ? [B.hips,T,clamp((1.0-y)/0.1,0,1)] : [T,S,b(y)])), 12, { c:C.legs, weave:1, ends:[1,1], bump:folds(3,0.014) });
    // boots: shaft and foot
    const F = s>0 ? B.footR : B.footL;
    f.loft([[0.30,0.0665,0.071,-0.008],[0.285,0.069,0.0745,-0.008],[0.20,0.0560,0.062,-0.006],[0.13,0.0480,0.055,-0.004],[0.07,0.0465,0.058,0]].map(([y,rx,rz,z],i)=>ring(x,y,z,rx,rz,[S,F,i<2 ? 0 : i===2 ? 0.1 : i===3 ? 0.6 : 1])), 12, { c:C.boots, weave:0.3, ends:[1,0], bump:folds(3,0.012), paint:(p,t,j)=>[j<2 ? C.leather : C.boots, 1] });
    f.loft([[-0.078,0.030,0.028,0.034],[-0.068,0.038,0.040,0.043],[-0.030,0.0430,0.052,0.0515],[0.025,0.0440,0.049,0.049],[0.075,0.0480,0.040,0.0395],[0.125,0.0490,0.034,0.0335],[0.165,0.0420,0.030,0.0295],[0.190,0.0240,0.022,0.0225]].map(([z,rx,ry,cy])=>({ o:[x-0.004*s*(z>0.1?1:0),cy,z], a:[rx,0,0], b:[0,ry,0], e:2.7, w:[S,F,1] })), 14, { c:C.boots, weave:0.2, move:p=>{ p[1] = Math.max(p[1],0.004); }, paint:(p,t)=>[p[1]<0.021 ? C.sole : C.boots, 1] });
    f.loft([ring(x,0.0,0.055,0.050,0.137,[S,F,1],3),ring(x,0.020,0.055,0.0515,0.139,[S,F,1],3)], 16, { c:C.sole });
  }
  // hips and trunk
  const Wt = y=>y<0.99 ? [B.hips,B.spine,0] : y<1.12 ? [B.hips,B.spine,(y-0.99)/0.13] : y<1.29 ? [B.spine,B.chest,(y-1.12)/0.17] : [B.spine,B.chest,1];
  f.loft([[0.865,0.085,0.080,-0.006],[0.90,0.160*k.hip,0.112,-0.008],[0.96,0.172*k.hip,0.116,-0.006],[1.03,0.152*k.waist,0.104,0]].map(([y,rx,rz,z])=>ring(0,y,z,rx,rz,Wt(y),2.4)), 18, { c:C.legs, weave:1, ends:[1,0] });
  const bust = woman ? 0.016 : 0.006, bulk = vest ? 0.012 : hood ? 0.006 : 0;
  const trunk = [[0.905,0.1815*k.hip,0.128,-0.006],[0.93,0.1835*k.hip,0.130,-0.006],[0.985,0.1760*lerp(k.hip,k.waist,0.5),0.124,-0.003],[1.04,0.1640*k.waist,0.117,0.001],[1.10,0.1610*k.waist,0.117,0.004],[1.17,0.1680*lerp(k.waist,k.chest,0.6),0.122,0.006],[1.25,0.1800*k.chest,0.1300+bust*0.5,0.006+bust*0.4],[1.32,0.1885*k.sh,0.1310+bust,0.003+bust*0.6],[1.375,0.1880*k.sh,0.1240+bust*0.4,-0.004],[1.415,0.1780*k.sh,0.1080,-0.011],[1.445,0.1480*k.sh,0.0900,-0.016],[1.468,0.1120,0.0800,-0.018],[1.485,0.0860,0.0720,-0.018]];
  f.loft(trunk.map(([y,rx,rz,z])=>ring(0,y,z,rx+bulk,rz+bulk,Wt(y),2.5)), 22, { c:col, weave:1, ends:[0,1], bump:(t,j)=>1+(j<7 ? 0.009 : 0.003)*Math.sin(t*3+j*2.3)+(j<6 ? 0.008 : 0.002)*Math.sin(t*7-j*1.9)+(vest ? 0.016*(j%2) : 0), paint:(p,t,j)=>[vest || j>0 ? col : C.trim, vest && j%2===0 ? 0.82 : 1] });
  const front = y=>{ let i = 1; while(i<trunk.length-1 && trunk[i][0]<y) i++; const a = trunk[i-1], b = trunk[i], t = clamp((y-a[0])/(b[0]-a[0]),0,1); return lerp(a[2]+a[3],b[2]+b[3],t)+bulk; };
  const wideAt = y=>{ let i = 1; while(i<trunk.length-1 && trunk[i][0]<y) i++; const a = trunk[i-1], b = trunk[i]; return lerp(a[1],b[1],clamp((y-a[0])/(b[0]-a[0]),0,1))+bulk; };
  const surface = (x,y)=>front(y)*Math.pow(1-Math.pow(Math.min(0.985,Math.abs(x)/wideAt(y)),2.5),1/2.5); // how far the chest stands out at this place
  const strip = (x,y0,y1,w,d,c)=>f.loft(Array.from({ length:8 }, (_,i)=>{ const y = lerp(y0,y1,i/7); return { o:[x,y,surface(x,y)], a:[w,0,(surface(x+w,y)-surface(x-w,y))/2], b:[0,0,d], e:4, w:Wt(y) }; }), 6, { c, weave:1 });
  if(!hood) strip(0,0.91,1.45,0.010,0.0065,C.trim);
  if(wear==='jacket'){ for(const s of [-1,1]){ strip(0.085*s,1.24,1.345,0.043,0.006,col); strip(0.085*s,1.325,1.350,0.046,0.009,C.trim); strip(0.105*s,0.95,1.05,0.046,0.007,col); } }
  if(hood){ f.loft([0.97,0.985,1.07,1.09].map((y,i)=>({ o:[0,y,front(y)+0.004], a:[i<2 ? 0.115 : 0.080,0,0], b:[0,0,0.012], e:3.5, w:Wt(y) })), 12, { c:col, weave:1, shade:0.94 }); for(const s of [-1,1]) f.tube([[0.028*s,1.462,0.058,0.0028],[0.030*s,1.40,0.121,0.0028],[0.032*s,1.33,0.142+bust,0.0028]], 5, { c:C.white, w:[B.spine,B.chest,1] }); }
  // collar or hood on the back
  if(hood) f.loft([[1.440,0.115,0.100,-0.030],[1.475,0.112,0.108,-0.048],[1.515,0.100,0.098,-0.060],[1.540,0.083,0.070,-0.050]].map(([y,rx,rz,z],i)=>ring(0,y,z,rx,rz,[B.chest,B.neck,i*0.12])), 16, { c:col, weave:1, ends:[1,1], move:(p,t)=>{ const s = Math.sin(t); if(s>0){ p[1] -= 0.055*s*s; p[2] *= 1-0.1*s; } } });
  else f.loft([[1.440,0.112,0.095,-0.016],[1.480,0.088,0.083,-0.016],[1.522,0.081,0.080,-0.018],[1.526,0.074,0.073,-0.018],[1.485,0.070,0.066,-0.016]].map(([y,rx,rz,z],i)=>ring(0,y,z,rx,rz,[B.chest,B.neck,i>1&&i<4 ? 0.35 : 0.1])), 16, { c:vest ? col : C.trim, weave:1, ends:[0,0], move:(p,t)=>{ const s = Math.sin(t); if(s>0.75) p[1] -= (s-0.75)*0.13; } });
  f.loft([ring(0,1.44,-0.012,0.090,0.080,[B.chest,B.neck,0]),ring(0,1.492,-0.014,0.063,0.064,[B.chest,B.neck,0.4]),ring(0,1.500,-0.014,0.058,0.058,[B.chest,B.neck,0.5])], 14, { c:C.shirt, weave:1, ends:[0,0] });
  armsForm(f, woman, wear);
  // belt with pouches, a backpack with straps
  f.loft([[0.962,0.176,0.123],[0.965,0.181,0.128],[0.998,0.177,0.126],[1.001,0.172,0.121]].map(([y,rx,rz])=>ring(0,y,-0.004,rx*lerp(k.hip,k.waist,0.4)+bulk+0.004,rz+bulk+0.004,[B.hips,B.spine,0.25],2.5)), 22, { c:C.leather, ends:[0,0] });
  f.box(0,0.981,front(0.98)+0.010,0.022,0.017,0.005,{ c:C.metal, w:[B.hips,B.spine,0.25] });
  for(const [x,z] of [[-0.135,0.095],[0.150,0.075]]) f.box(x,0.955,z+0.006,0.036,0.045,0.024,{ c:C.leather, w:[B.hips,B.spine,0.2], shade:0.9, bevel:0.008 });
  const P = [B.spine,B.chest,1];
  f.box(0,1.235,-0.205,0.132,0.185,0.072,{ c:C.pack, weave:1, w:P, e:4, bevel:0.035, sides:12, taper:-0.08 });
  f.box(0,1.155,-0.285,0.090,0.075,0.022,{ c:C.pack, weave:1, w:P, e:4, bevel:0.014, shade:0.92 });
  f.box(0,1.375,-0.205,0.137,0.040,0.078,{ c:C.pack, weave:1, w:P, e:4, bevel:0.022, sides:12, shade:0.88 });
  f.loft([-0.17,-0.165,0.165,0.17].map((x,i)=>({ o:[x,1.448,-0.200], a:[0,i%3 ? 0.052 : 0.040,0], b:[0,0,i%3 ? 0.052 : 0.040], w:P })), 12, { c:C.trim, weave:1, shade:1.05 }); // a rolled blanket
  for(const s of [-1,1]){ // the straps lie on the chest
    const path = [[0.085*s,1.07,-0.14,0.006,3.2],[wideAt(1.10)*0.97*s,1.10,-0.03,0.006,3.2]];
    for(let i=0;i<8;i++){ const y = lerp(1.13,1.435,i/7), x = lerp(wideAt(1.13)*0.86,0.098*k.sh,smooth(i/7)); path.push([x*s,y,surface(x,y)+0.003,0.006,3.4]); }
    path.push([0.097*s*k.sh,1.474,0.012,0.006,3.4],[0.096*s*k.sh,1.474,-0.050,0.006,3.4],[0.090*s,1.42,-0.130,0.006,3.2]);
    f.tube(path, 6, { c:C.leather, w:P, up:[1,0,0], weave:0.6 });
  }
  return f;
}

/* ---- putting a person together ---- */
const formCache = {};
function figureGeometry(woman, wear, style, detail){ // bodies and heads are built once and then combined
  const part = (key,make)=>formCache[key] || (formCache[key] = make().geometry()), a = part(`${woman}${wear}${detail}`,()=>bodyForm(woman,wear,detail)), b = part(`${woman}${style}${detail}`,()=>headForm(woman,style,detail)), g = new THREE.BufferGeometry(), n = a.attributes.position.count;
  for(const [name,s] of [['position',3],['normal',3],['uv',2]]){ const p = a.attributes[name].array, q = b.attributes[name].array, r = new Float32Array(p.length+q.length); r.set(p); r.set(q,p.length); g.setAttribute(name,new THREE.BufferAttribute(r,s)); }
  const i0 = a.index.array, i1 = b.index.array, idx = new Uint16Array(i0.length+i1.length); idx.set(i0); for(let i=0;i<i1.length;i++) idx[i0.length+i] = i1[i]+n; g.setIndex(new THREE.BufferAttribute(idx,1));
  const u = {}; for(const key of ['slot','shade','weave','bone','weight']) u[key] = a.userData[key].concat(b.userData[key]);
  g.userData = u;
  return g;
}
const peopleMaterial = clothed(new THREE.MeshLambertMaterial({ map:clothMap, vertexColors:true })), ghostMaterial = new THREE.MeshBasicMaterial({ colorWrite:false, depthWrite:false }); // ghost: only its shadow is seen
const SKINS = [0xe8b896,0xdba582,0xc98f6b,0xa87350,0x7d5138,0x5a3826], HAIRS = [0x1d1613,0x2e2019,0x4d3322,0x6e4a2c,0x9a7443,0xc2a065,0x7d3a20,0x8c8a86], EYES = [0x4a2f1c,0x3b5a72,0x4f6b47,0x5a4a34];
const LEGS = [0x4d4a40,0x3d4452,0x5b5140,0x2f3336,0x6b6350,0x454c3a], PACKS = [0x5a5138,0x4b3f33,0x3f4a44,0x6e5a3c,0x474a55];
function makeBones(){
  const list = BONES.map(([name,p,x,y,z])=>{ const b = new THREE.Bone(); b.name = name; b.position.set(x,y,z); return b; });
  BONES.forEach(([,p],i)=>{ if(p>=0) list[p].add(list[i]); });
  list[0].updateMatrixWorld(true);
  return list;
}
const restInverse = makeBones().map(b=>b.matrixWorld.clone().invert());
function skinned(geo, palette, skeleton, material){
  const u = geo.userData;
  geo.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(u.bone,4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(u.weight,4)); geo.setAttribute('color', coloured(geo, palette)); geo.userData = {};
  const m = new THREE.SkinnedMesh(geo, material); m.bind(skeleton, new THREE.Matrix4()); m.boundingSphere = new THREE.Sphere(V3(0,1,0),1.9);
  return m;
}
function makePlainPerson(color, look){ // look: chosen in the locker; without one it is anybody
  const woman = look ? look.woman : Math.random()<0.42, wear = look ? look.wear : pick(['jacket','jacket','hoodie','vest']), style = look ? look.style : pick(woman ? ['long','tail','bun','tail','beanie','cap','band','helmet'] : ['short','crop','quiff','beard','beanie','cap','band','helmet','short']);
  const c = hex=>paintOf(hex), mix2 = (a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)), skin = c(pick(SKINS)), top = mix2(c(color),[0.085,0.080,0.070],0.42), hair = c(pick(HAIRS)), leather = c(pick([0x3c2a1d,0x4e3726,0x2a2522]));
  const palette = [skin, mix2(skin,[0.45,0.10,0.09],0.42), hair, top, top.map(v=>v*0.55), c(pick([0x9a958a,0x3a3d42,0x6b6f72,0x8b8270])), c(pick(LEGS)), c(pick([0x3a2c22,0x4a3626,0x26231f])), [0.018,0.017,0.016], leather, c(pick(PACKS)), [0.42,0.40,0.36], [0.78,0.76,0.72], c(pick(EYES)), [0.004,0.004,0.004], leather.map(v=>v*1.25), mix2(c(pick([0x3c4238,0x2f3138,0x5d4a36,0x4a3030])),top,0.25)];
  if(look){ for(const k in look.paint) palette[C[k]] = c(look.paint[k]); palette[C.lip] = mix2(palette[C.skin],[0.45,0.10,0.09],0.42); palette[C.glove] = palette[C.leather].map(v=>v*1.25); palette[C.iris] = c(EYES[0]); }
  const g = new THREE.Group(), list = makeBones(), skeleton = new THREE.Skeleton(list, restInverse.map(m=>m.clone())), [near,far] = [1,0.5].map(detail=>skinned(figureGeometry(woman,wear,style,detail), palette, skeleton, peopleMaterial));
  near.castShadow = near.receiveShadow = far.castShadow = far.receiveShadow = true; far.visible = false;
  g.add(list[0], near, far);
  return { g, body:[near,far], height:1, bones:Object.fromEntries(BONES.map(([n],i)=>[n,list[i]])), palette, woman, wear };
}
