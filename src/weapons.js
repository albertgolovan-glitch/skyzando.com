/* =======================================================================
   WHAT PEOPLE HOLD. Weapon frame: the right hand is at 0,0,0; barrels point to +z, blades and shafts up to +y.
   hold: how it is carried; fore: where the left hand goes
======================================================================= */
const T = { oak:0, walnut:1, steel:2, dark:3, leather:4, bone:5, string:6, brass:7, red:8, blue:9, green:10, white:11, gold:12, glass:13, stone:14, edge:15, violet:16 };
const TOOL_COLOURS = [0x8a6238,0x5a3a22,0x9a9ea3,0x2d2f33,0x4a3020,0xd9cbaa,0xcfc4ae,0xa07a3a,0x9c2f28,0x3f78b8,0x4a5638,0xdedad0,0xd6a53a,0x9fd0d8,0x77736b,0xc9cdd2,0x7a4fae].map(paintOf);
const glossy = new Set([T.steel,T.dark,T.brass,T.edge,T.gold,T.glass]);
const toolMaterial = clothed(new THREE.MeshLambertMaterial({ map:clothMap, vertexColors:true }));
const metalMaterial = clothed(new THREE.MeshStandardMaterial({ map:clothMap, vertexColors:true, roughness:0.38, metalness:0.55 }));
const HOLD = {
  rifle:{ hold:'gun', fore:[0,-0.010,0.275] }, sniper:{ hold:'gun', fore:[0,-0.010,0.275] }, shotgun:{ hold:'gun', fore:[0,-0.018,0.265] }, crossbow:{ hold:'gun', fore:[0,-0.020,0.235] }, blowgun:{ hold:'pipe', fore:[0,0,0.20] },
  bow:{ hold:'bow' }, sword:{ hold:'one' }, club:{ hold:'one' }, twinaxe:{ hold:'pair' }, hammer:{ hold:'two', fore:[0,0.30,0] }, spear:{ hold:'spear', fore:[0,0.46,0] },
  knives:{ hold:'throw' }, axe:{ hold:'throw' }, boomerang:{ hold:'throw' }, sling:{ hold:'throw' }, flask:{ hold:'drink' }, bandage:{ hold:'drink' }, medkit:{ hold:'drink' }, miniShield:{ hold:'drink' }, shieldPotion:{ hold:'drink' }, elixir:{ hold:'drink' },
};
const zRing = (x,y,z,rx,ry,e=2.6)=>({ o:[x,y,z], a:[rx,0,0], b:[0,ry,0], e });
const alongZ = (f,list,sides,o)=>f.loft(list.map(r=>zRing(...r)), sides, o);             // [x,y,z, half width, half height, roundness]
const alongY = (f,list,sides,o)=>f.loft(list.map(([y,rx,rz,x=0,z=0,e=2])=>({ o:[x,y,z], a:[rx,0,0], b:[0,0,rz], e })), sides, o);
const pipe = (f,z0,z1,r,c,y=0,x=0,sides=10,r2=r)=>alongZ(f,[[x,y,z0,r,r,2],[x,y,z1,r2,r2,2]],sides,{ c });
const binding = (f,y0,y1,r,c=T.leather)=>{ const n = Math.max(2,Math.round((y1-y0)/0.014)); alongY(f,Array.from({ length:n*2+1 }, (_,i)=>[lerp(y0,y1,i/(n*2)),r+(i%2 ? 0.0022 : 0),r+(i%2 ? 0.0022 : 0)]),8,{ c }); };
const MODELS = {
  gunStock(f, forend=0.44, c=T.walnut){ // butt, small of the stock and fore-end in one piece of wood
    alongZ(f,[[0,-0.062,-0.330,0.0185,0.060,3],[0,-0.060,-0.322,0.0215,0.064,3],[0,-0.045,-0.20,0.0210,0.052,2.8],[0,-0.024,-0.09,0.0195,0.036,2.6],[0,-0.004,-0.015,0.0185,0.0245,2.5],[0,0.010,0.05,0.0215,0.0250,3],[0,0.012,0.16,0.0225,0.0235,3],[0,0.013,forend-0.03,0.0195,0.0190,2.6],[0,0.016,forend,0.0120,0.0120,2.4]],10,{ c });
    alongZ(f,[[0,-0.062,-0.345,0.018,0.060,3],[0,-0.062,-0.330,0.0205,0.0625,3]],10,{ c:T.dark });
    f.tube([[0,-0.012,0.095,0.0032],[0,-0.042,0.085,0.0032],[0,-0.046,0.050,0.0032],[0,-0.026,0.022,0.0032]],5,{ c:T.dark, up:[1,0,0] }); f.tube([[0,-0.012,0.060,0.003],[0,-0.034,0.056,0.0024]],5,{ c:T.steel, up:[1,0,0] });
  },
  rifle(f){
    this.gunStock(f); alongZ(f,[[0,0.036,-0.035,0.012,0.012,2.4],[0,0.037,0.0,0.0165,0.0165,3],[0,0.037,0.15,0.0165,0.0165,3],[0,0.037,0.17,0.0130,0.0130,2]],10,{ c:T.dark });
    pipe(f,0.16,0.70,0.0098,T.dark,0.037,0,9,0.0078); f.tube([[-0.012,0.040,0.015,0.0045],[-0.040,0.034,0.008,0.0045]],6,{ c:T.steel }); f.ball(-0.048,0.031,0.006,0.0085,0.0085,0.0085,7,5,{ c:T.steel });
    f.box(0,0.054,0.672,0.0018,0.0085,0.006,{ c:T.dark, sides:8 }); f.box(0,0.057,0.13,0.010,0.005,0.006,{ c:T.dark, sides:8 }); alongZ(f,[[0,0.022,0.40,0.0225,0.0215,2.6],[0,0.022,0.415,0.0225,0.0215,2.6]],10,{ c:T.dark });
  },
  sniper(f){
    this.gunStock(f,0.46,T.green); pipe(f,0.16,0.88,0.0125,T.dark,0.037,0,10,0.0095); alongZ(f,[[0,0.037,0.86,0.014,0.014,2],[0,0.037,0.93,0.014,0.014,2]],10,{ c:T.dark });
    alongZ(f,[[0,0.036,-0.045,0.012,0.012,2.4],[0,0.037,0.0,0.0180,0.0180,3],[0,0.037,0.17,0.0180,0.0180,3],[0,0.037,0.19,0.0140,0.0140,2]],10,{ c:T.dark });
    alongZ(f,[[0,0.092,-0.070,0.0205,0.0205,2],[0,0.092,-0.020,0.0205,0.0205,2],[0,0.092,0.0,0.0135,0.0135,2],[0,0.092,0.14,0.0135,0.0135,2],[0,0.092,0.175,0.0240,0.0240,2],[0,0.092,0.250,0.0245,0.0245,2]],12,{ c:T.dark }); alongZ(f,[[0,0.092,0.2505,0.0215,0.0215,2],[0,0.092,0.2515,0.0215,0.0215,2]],12,{ c:T.glass });
    for(const z of [0.018,0.115]) f.box(0,0.066,z,0.010,0.016,0.009,{ c:T.dark, sides:8 }); f.box(0,0.110,0.07,0.007,0.009,0.007,{ c:T.dark, sides:8 });
    f.tube([[-0.012,0.040,0.0,0.005],[-0.046,0.026,-0.008,0.005]],6,{ c:T.steel }); f.ball(-0.054,0.022,-0.010,0.0105,0.0105,0.0105,7,5,{ c:T.dark }); f.box(0,-0.035,0.115,0.012,0.030,0.028,{ c:T.dark, sides:8 });
    for(const s of [-1,1]) f.tube([[0.012*s,0.018,0.44,0.0045],[0.018*s,0.000,0.30,0.0042]],5,{ c:T.steel }); // folded bipod
  },
  shotgun(f){
    alongZ(f,[[0,-0.062,-0.330,0.0195,0.060,3],[0,-0.045,-0.20,0.0215,0.051,2.8],[0,-0.024,-0.09,0.0195,0.036,2.6],[0,-0.003,-0.015,0.0190,0.0250,2.5],[0,0.006,0.012,0.0230,0.0270,3]],10,{ c:T.oak }); alongZ(f,[[0,-0.062,-0.342,0.0185,0.059,3],[0,-0.062,-0.330,0.0200,0.0610,3]],10,{ c:T.dark });
    alongZ(f,[[0,0.012,0.005,0.0245,0.0300,3.5],[0,0.014,0.085,0.0260,0.0290,3.5],[0,0.016,0.100,0.0240,0.0240,3]],10,{ c:T.steel }); alongZ(f,[[0,0.004,0.100,0.0235,0.0170,3],[0,0.002,0.25,0.0255,0.0200,3],[0,0.008,0.40,0.0180,0.0130,2.6]],10,{ c:T.oak });
    for(const s of [-1,1]){ pipe(f,0.085,0.69,0.0140,T.dark,0.034,0.0142*s,10,0.0128); alongZ(f,[[0.0142*s,0.034,0.6905,0.0100,0.0100,2],[0.0142*s,0.034,0.6912,0.0100,0.0100,2]],10,{ c:T.dark, shade:0.2 }); } f.ball(0,0.050,0.676,0.003,0.003,0.003,6,4,{ c:T.brass });
    f.tube([[0,-0.014,0.100,0.0034],[0,-0.044,0.088,0.0034],[0,-0.047,0.045,0.0034],[0,-0.026,0.015,0.0034]],5,{ c:T.dark, up:[1,0,0] }); f.tube([[0,0.040,0.0,0.004],[0,0.050,-0.018,0.0035]],5,{ c:T.steel, up:[1,0,0] });
  },
  crossbow(f){
    alongZ(f,[[0,-0.048,-0.300,0.0170,0.052,3],[0,-0.040,-0.18,0.0190,0.042,2.8],[0,-0.018,-0.06,0.0180,0.030,2.6],[0,0.002,0.02,0.0190,0.0260,3],[0,0.004,0.36,0.0205,0.0240,3.5],[0,0.006,0.42,0.0175,0.0190,3]],10,{ c:T.oak });
    alongZ(f,[[0,0.029,0.02,0.0085,0.0035,4],[0,0.029,0.43,0.0085,0.0035,4]],8,{ c:T.bone });
    const limb = Array.from({ length:11 }, (_,i)=>{ const u = i/5-1; return [u*0.335,0.016,0.415-0.150*u*u,lerp(0.0115,0.0055,Math.abs(u)),1.6]; }); f.tube(limb,8,{ c:T.steel, up:[0,1,0] });
    for(const s of [-1,1]) f.tube([[0.333*s,0.020,0.266,0.0018],[0.004*s,0.034,0.055,0.0018]],4,{ c:T.string }); f.box(0,0.033,0.050,0.009,0.009,0.010,{ c:T.steel, sides:8 });
    f.tube([[0,0.038,0.06,0.0042],[0,0.038,0.42,0.0042]],6,{ c:T.walnut, up:[0,1,0] }); alongZ(f,[[0,0.038,0.42,0.008,0.003,2],[0,0.038,0.455,0.001,0.001,2]],6,{ c:T.edge });
    f.tube([[0,-0.018,0.10,0.0034],[0,-0.046,0.085,0.0034],[0,-0.046,0.045,0.0034],[0,-0.026,0.018,0.0034]],5,{ c:T.dark, up:[1,0,0] }); f.tube([[-0.026,0.004,0.44,0.0035],[-0.024,-0.004,0.49,0.0035],[0.024,-0.004,0.49,0.0035],[0.026,0.004,0.44,0.0035]],5,{ c:T.dark });
  },
  blowgun(f){ pipe(f,-0.18,1.02,0.0125,T.oak,0,0,9,0.0105); alongZ(f,[[0,0,-0.215,0.019,0.019,2],[0,0,-0.17,0.0135,0.0135,2]],9,{ c:T.bone }); for(const z of [-0.06,0.14,0.42,0.72,0.99]) alongZ(f,Array.from({ length:7 }, (_,i)=>[0,0,z-0.02+i*0.0066,i%2 ? 0.0155 : 0.0138,i%2 ? 0.0155 : 0.0138,2]),9,{ c:z===0.42?T.red:T.leather }); },
  bow(f){ // held in the left hand; the string is moved by the archer
    const limb = s=>Array.from({ length:9 }, (_,i)=>{ const u = i/8; return [0,s*(0.055+u*0.62),0.012-0.150*u*u+0.085*Math.pow(Math.max(0,u-0.72)/0.28,2),lerp(0.0125,0.0062,u),1.5]; });
    for(const s of [1,-1]) f.tube(limb(s),8,{ c:T.oak, up:[0,0,1] }); alongY(f,[[-0.075,0.0125,0.0165,0,0.006],[-0.055,0.0145,0.0185,0,0.004],[0,0.0135,0.0170,0,0],[0.055,0.0145,0.0185,0,0.004],[0.075,0.0125,0.0165,0,0.006]],10,{ c:T.leather });
    for(const s of [1,-1]) for(const y of [0.30,0.48]) alongY(f,[0,1,2,3,4].map(i=>[s*(y+i*0.006),0.0118-(y-0.3)*0.012,0.0095,0,0.012-0.150*Math.pow((y-0.055)/0.62,2)]),8,{ c:T.red });
  },
  blade(f, y0, y1, w, d, c, tip=0.12){ alongY(f,[[y0,w,d],[lerp(y0,y1,0.5),w*0.92,d],[y1-tip,w*0.82,d*0.9],[y1-tip*0.4,w*0.48,d*0.7],[y1,0.001,0.001]],4,{ c }); },
  sword(f){ // carved from bone, with a steel guard
    alongY(f,[[-0.115,0.013,0.017],[0.055,0.0115,0.015]],8,{ c:T.walnut }); binding(f,-0.10,0.045,0.0142); f.ball(0,-0.130,0,0.021,0.021,0.021,10,7,{ c:T.steel });
    f.loft([-0.098,-0.088,-0.03,0.03,0.088,0.098].map((z,i)=>({ o:[0,0.066+0.012*Math.pow(z/0.098,2),z], a:[i%5 ? 0.0105 : 0.006,0,0], b:[0,i%5 ? 0.010 : 0.006,0], e:2.6 })),8,{ c:T.steel });
    f.loft([[0.070,0.031,0.0068],[0.20,0.0290,0.0066],[0.45,0.0265,0.0060],[0.66,0.0235,0.0052],[0.76,0.0165,0.0042],[0.815,0.001,0.001]].map(([y,w,d])=>({ o:[0,y,0], a:[0,0,w], b:[d,0,0] })),4,{ c:T.bone }); f.loft([[0.08,0.007,0.0074],[0.56,0.004,0.0062]].map(([y,w,d])=>({ o:[0,y,0], a:[0,0,w], b:[d,0,0], e:3 })),6,{ c:T.bone, shade:0.72 });
  },
  knives(f){ alongY(f,[[-0.055,0.0085,0.0130],[0.045,0.0080,0.0115]],8,{ c:T.dark }); binding(f,-0.045,0.035,0.0110); f.loft([[0.045,0.0160,0.0030],[0.12,0.0170,0.0030],[0.175,0.0110,0.0024],[0.215,0.0006,0.0006]].map(([y,w,d])=>({ o:[0,y,0], a:[0,0,w], b:[d,0,0] })),4,{ c:T.edge }); f.ball(0,-0.062,0,0.010,0.010,0.013,8,5,{ c:T.steel }); },
  hatchet(f, y, s=1){ // steel head on a shaft, edge to +z
    f.loft([[-0.030,0.0135,0.020],[0.012,0.0145,0.023],[0.045,0.0080,0.034],[0.092,0.0030,0.062],[0.100,0.0006,0.066]].map(([z,w,h])=>({ o:[0,y-0.006*(z>0.04?1:0),z*s], a:[w,0,0], b:[0,h,0], e:3.2 })),8,{ c:T.steel, paint:(p)=>[Math.abs(p[2])>0.085 ? T.edge : T.steel,1] });
  },
  shaft(f, y0, y1, r, c=T.oak, bend=0){ alongY(f,[0,0.25,0.5,0.75,1].map(u=>[lerp(y0,y1,u),r*(u<0.1 ? 1.15 : 1),r*1.25*(u<0.1 ? 1.15 : 1),0,Math.sin(u*Math.PI)*bend]),8,{ c }); },
  axe(f){ this.shaft(f,-0.13,0.30,0.0115,T.oak,0.012); this.hatchet(f,0.275); binding(f,-0.10,0.05,0.0150); }, twinaxe(f){ this.shaft(f,-0.13,0.34,0.0118,T.walnut,0.010); this.hatchet(f,0.315,1.15); this.hatchet(f,0.315,-0.7); binding(f,-0.10,0.05,0.0152,T.red); },
  boomerang(f){ f.tube(Array.from({ length:13 }, (_,i)=>{ const u = i/6-1; return [0,-0.02+0.20*Math.abs(u)*0+u*0.24+0.10,0.135*(1-Math.sqrt(u*u+0.05))+0.02,0.0065,3.8-0.8*u*u]; }),8,{ c:T.oak, up:[1,0,0] }); for(const y of [-0.10,0.27]) f.tube([[0,y,0.135*(1-Math.sqrt(((y-0.08)/0.24)**2+0.05))+0.02,0.0074,3.05],[0,y+(y>0?0.035:-0.035),0.135*(1-Math.sqrt(((y+(y>0?0.035:-0.035)-0.08)/0.24)**2+0.05))+0.02,0.0074,2.95]],8,{ c:T.red, up:[1,0,0] }); },
  spear(f){ this.shaft(f,-0.62,1.02,0.0125,T.oak); f.loft([[1.00,0.0150,0.0150],[1.04,0.0135,0.0110],[1.075,0.0330,0.0060],[1.13,0.0300,0.0056],[1.20,0.0170,0.0040],[1.265,0.0006,0.0006]].map(([y,w,d])=>({ o:[0,y,0], a:[0,0,w], b:[d,0,0], e:1.7 })),6,{ c:T.edge }); binding(f,0.94,1.03,0.0150); binding(f,-0.06,0.06,0.0140); binding(f,0.40,0.52,0.0140); for(const s of [-1,1]) f.tube([[0.012*s,0.95,0.006,0.007,1.6],[0.026*s,0.88,0.014,0.006,1.8],[0.022*s,0.81,0.010,0.002,1.6]],5,{ c:T.red }); },
  hammer(f){ this.shaft(f,-0.16,0.62,0.0155,T.walnut); binding(f,-0.12,0.10,0.0190); binding(f,0.24,0.36,0.0185); f.loft([[-0.135,0.046,0.046],[-0.125,0.053,0.053],[-0.075,0.053,0.053],[-0.065,0.043,0.043],[0.065,0.043,0.043],[0.075,0.053,0.053],[0.125,0.053,0.053],[0.135,0.046,0.046]].map(([z,w,h])=>({ o:[0,0.60,z], a:[w,0,0], b:[0,h,0], e:6 })),12,{ c:T.steel }); alongY(f,[[0.545,0.026,0.026],[0.655,0.026,0.026],[0.672,0.017,0.017]],8,{ c:T.dark }); },
  club(f){ alongY(f,[[-0.13,0.0165,0.0165],[-0.115,0.0195,0.0195],[0.0,0.0150,0.0150],[0.16,0.0195,0.0195],[0.34,0.0340,0.0340],[0.50,0.0460,0.0460],[0.565,0.0420,0.0420],[0.590,0.0260,0.0260]],10,{ c:T.oak }); binding(f,-0.10,0.06,0.0178); for(let i=0;i<11;i++){ const a = i*2.4, y = 0.36+i*0.019, r = lerp(0.034,0.046,i/10); f.tube([[Math.cos(a)*r*0.8,y,Math.sin(a)*r*0.8,0.0085],[Math.cos(a)*(r+0.030),y+0.008,Math.sin(a)*(r+0.030),0.0006]],5,{ c:T.bone }); } for(const y of [0.335,0.565]) alongY(f,[[y,0.036+(y>0.5?0.009:0),0.036+(y>0.5?0.009:0)],[y+0.014,0.037+(y>0.5?0.007:0),0.037+(y>0.5?0.007:0)]],10,{ c:T.dark }); },
  sling(f){ f.ball(0,0.0,0.0,0.017,0.012,0.030,8,6,{ c:T.leather }); for(const s of [-1,1]) f.tube([[0.004*s,0,0.02,0.0032],[0.010*s,-0.14,0.045,0.0030],[0.020*s,-0.28,0.030,0.0030],[0.022*s,-0.36,0.010,0.0030]],5,{ c:T.leather }); f.box(0,-0.375,0.010,0.034,0.010,0.022,{ c:T.leather, sides:10, e:2.5 }); f.ball(0,-0.352,0.010,0.023,0.021,0.022,9,6,{ c:T.stone }); },
  bottle(f, c, big=1){ const g = big; alongY(f,[[-0.062*g,0.024*g,0.024*g],[-0.055*g,0.031*g,0.031*g],[0.018*g,0.032*g,0.032*g],[0.040*g,0.020*g,0.020*g],[0.052*g,0.0125*g,0.0125*g],[0.075*g,0.0125*g,0.0125*g],[0.080*g,0.0155*g,0.0155*g],[0.086*g,0.0155*g,0.0155*g]],12,{ c }); alongY(f,[[-0.025*g,0.0326*g,0.0326*g],[0.008*g,0.0328*g,0.0328*g]],12,{ c:T.white }); alongY(f,[[0.080*g,0.0100*g,0.0100*g],[0.103*g,0.0115*g,0.0115*g]],8,{ c:T.oak }); },
  miniShield(f){ this.bottle(f,T.blue,0.8); }, shieldPotion(f){ this.bottle(f,T.blue,1.25); }, elixir(f){ this.bottle(f,T.gold,1.25); alongY(f,[[-0.082,0.041,0.041],[-0.068,0.041,0.041]],12,{ c:T.brass }); }, flask(f){ this.bottle(f,T.blue,1.1); },
  bandage(f){ alongY(f,[[-0.045,0.033,0.033],[-0.041,0.036,0.036],[0.041,0.036,0.036],[0.045,0.033,0.033]],14,{ c:T.white, weave:1 }); f.box(0.030,0,0.030,0.012,0.041,0.004,{ c:T.white, weave:1, sides:8, shade:0.9 }); },
  medkit(f){ f.box(0,-0.02,0.09,0.120,0.080,0.048,{ c:T.red, weave:0.5, e:6, bevel:0.012 }); for(const [w,h] of [[0.042,0.014],[0.014,0.042]]) f.box(0,-0.02,0.139,w,h,0.0025,{ c:T.white, sides:8 }); f.tube([[-0.045,0.055,0.09,0.0065],[-0.040,0.085,0.09,0.0065],[0.040,0.085,0.09,0.0065],[0.045,0.055,0.09,0.0065]],6,{ c:T.dark }); },
};
const toolGeometry = {};
function toolGeometries(key){ // one mesh for wood, leather and bone, another for shining metal
  if(toolGeometry[key]) return toolGeometry[key];
  const f = new Form(); MODELS[MODELS[key] ? key : 'flask'](f);
  if(HOLD[key] && HOLD[key].hold==='gun') for(let i=2;i<f.pos.length;i+=3) if(f.pos[i]<-0.09) f.pos[i] = -0.09+(f.pos[i]+0.09)*0.74; // a short stock: it has to fit between the shoulder and the hand
  const parts = [false,true].map(shine=>{ const p = new Form(); Object.assign(p, f, { tri:f.tri.filter((_,i)=>glossy.has(f.slot[f.tri[i-i%3]])===shine) }); if(!p.tri.length) return null; const g = p.geometry(0.75); g.setAttribute('color', coloured(g, TOOL_COLOURS)); g.userData = {}; SHARED.add(g); return g; });
  return toolGeometry[key] = parts;
}
function buildWeaponVisual(key){
  const g = new THREE.Group();
  toolGeometries(key).forEach((geo,i)=>{ if(!geo) return; const m = new THREE.Mesh(geo, i ? metalMaterial : toolMaterial); m.castShadow = m.receiveShadow = true; g.add(m); });
  if(key==='bow'){ // two halves of the string and the arrow follow the drawing hand
    g.userData.string = [1,-1].map(s=>{ const m = new THREE.Mesh(stringGeo, bowstringMaterial); m.position.set(0,s*0.672,-0.053); g.add(m); return m; });
    const a = new THREE.Group(); toolGeometries('arrow').forEach((geo,i)=>{ if(geo) a.add(new THREE.Mesh(geo, i ? metalMaterial : toolMaterial)); }); g.add(a); g.userData.arrow = a;
    drawString(g, 0);
  }
  return g;
}
const bowstringMaterial = new THREE.MeshLambertMaterial({ color:0xcfc4ae }), stringGeo = new THREE.CylinderGeometry(0.0016,0.0016,1,4).translate(0,0.5,0);
for(const m of [toolMaterial, metalMaterial, bowstringMaterial, stringGeo]) SHARED.add(m);
MODELS.arrow = function(f){ f.tube([[0,0,0,0.0042],[0,0,0.72,0.0042]],6,{ c:T.oak, up:[0,1,0] }); alongZ(f,[[0,0,0.715,0.009,0.004,2],[0,0,0.735,0.011,0.004,2],[0,0,0.785,0.0006,0.0006,2]],6,{ c:T.edge }); for(let i=0;i<3;i++){ const a = i*2.094+0.5; f.loft([[0.030,0.004],[0.045,0.015],[0.105,0.013],[0.135,0.004]].map(([z,h])=>({ o:[Math.cos(a)*(0.004+h/2),Math.sin(a)*(0.004+h/2),z], a:[Math.cos(a)*h/2,Math.sin(a)*h/2,0], b:[-Math.sin(a)*0.0009,Math.cos(a)*0.0009,0] })),4,{ c:i ? T.white : T.red }); } };
const NOCK = -0.150, DRAW = 0.42; // where the string rests behind the grip, and how far it is pulled
const upAxis = V3(0,1,0), stringDir = V3();
function drawString(bow, pull){ // pull 0..1; below 0 there is no arrow on the string
  const z = NOCK+0.0-DRAW*Math.max(0,pull);
  bow.userData.string.forEach((m,i)=>{ const s = i ? -1 : 1; stringDir.set(0,-s*0.672,z+0.053); m.scale.y = stringDir.length(); m.quaternion.setFromUnitVectors(upAxis, stringDir.normalize()); });
  bow.userData.arrow.visible = pull>=0; bow.userData.arrow.position.set(0.012,0.012,z);
}
