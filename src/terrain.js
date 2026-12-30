/* =======================================================================
   THE LAY OF THE LAND: natural hills, level building ground and graded roads.
   Worked out once on a 3 m grid; the picture and the physics use the same triangles.
======================================================================= */
const LAKE = { x:-130, z:-90, r:72 }, RIM = WORLD.spawnRadius-30; // from here on the land rises towards the cliffs
const MESAS = [[335,262,27,21],[186,206,14,13],[44,362,25,19],[300,306,19,15],[352,150,15,12],[158,372,16,15]]; // x, z, radius, height
function wildHeight(x, z){
  let h = (fbm(x,z,5,150,0.5)-0.5)*28;
  const bend = (valueNoise(x*0.011+20,z*0.011+3)-0.5)*70, ridgeN = fbm(x*0.79-z*0.61+900+bend, x*0.61+z*0.79+900-bend, 4, 75, 0.5); // at an angle and bent, so that no ridge runs straight
  const ridge = Math.pow(1-Math.abs(ridgeN*2-1), 3) * 20;
  const winter = seasonAt(x,z,WINTER), spring = seasonAt(x,z,SPRING), desert = seasonAt(x,z,DESERT);
  h += ridge*(1+winter*0.55-spring*0.5);
  if(desert>0){ // dunes: long waves, steep on the side away from the wind, and a few table mountains
    const a = x*0.82+z*0.57, b = z*0.82-x*0.57, w = a*0.021+valueNoise(b*0.012+5,a*0.006)*3.2, t = w-Math.floor(w), crest = t<0.7 ? smooth(t/0.7) : 1-smooth((t-0.7)/0.3);
    h = lerp(h, (fbm(x+300,z-200,3,170,0.5)-0.5)*20+1.5+crest*5.5*(0.35+0.65*valueNoise(b*0.02+40,a*0.014+3)), desert);
    for(const [mx,mz,r,tall] of MESAS){ const d = Math.hypot(x-mx,z-mz)+(valueNoise(x*0.09+mx,z*0.09)-0.5)*13; if(d<r+9) h += (tall+(valueNoise(x*0.05,z*0.05+mx)-0.5)*3)*smooth(clamp((r+7-d)/7,0,1))*desert; }
  }

  const ld = Math.hypot(x-LAKE.x, z-LAKE.z);
  if(ld < LAKE.r+30) h = lerp(h, h*0.16-2.4, smooth(clamp((LAKE.r+30-ld)/34,0,1))); // no ridge runs through the lake
  if(ld < LAKE.r){
    const t = 1 - ld/LAKE.r;
    h -= smooth(t) * 22;
  }
  const rim = ld-LAKE.r-10; // the water ends here: a low bank keeps it from hanging over lower ground
  if(Math.abs(rim) < 9) h = Math.max(h, -0.5 - 0.06*rim*rim);

  const d = Math.hypot(x,z);
  if(d > RIM){
    const t = clamp((d-RIM)/55, 0, 1);
    h += t*t*(42+winter*16);
  }
  if(d > RIM+65) h = lerp(h, -16, smooth(clamp((d-RIM-65)/28, 0, 1))); // behind the rim the cliffs drop into the sea
  return h;
}
// Where people settled: level ground within r, blending into the hills over the next `fade` metres
const PLACES = [
  { name:'Marrowgate', x:90, z:28, r:50, fade:28 }, { name:'Ribwater', x:-60, z:6, r:30, fade:20 }, { name:'Oldfield Farm', x:-46, z:168, r:27, fade:20 },
  { name:'High Chapel', x:12, z:-124, r:23, fade:20 }, { name:'Sawtooth Mill', x:122, z:-118, r:25, fade:18 }, { name:'Mosshollow', x:-124, z:108, r:25, fade:18 },
  { name:'Coldstore Depot', x:150, z:98, r:21, fade:16 },
  { x:205, z:-28, r:15, fade:12 }, { x:76, z:162, r:19, fade:14 }, { x:-208, z:32, r:13, fade:12 }, { x:0, z:-196, r:13, fade:12 }, { x:114, z:188, r:14, fade:12 },
  { x:-6, z:46, r:13, fade:11 }, { x:-196, z:-176, r:12, fade:10 }, { x:31, z:-52, r:13, fade:11 },
  { name:'Skylark Field', x:17, z:101, r:21, fade:20, long:46, turn:0 }, // the airfield, and two grass strips far away from it
  { x:28, z:-156, r:8, fade:13, long:27, turn:1.178 }, { x:-132, z:148, r:8, fade:13, long:27, turn:2.749 },
  // winter
  { name:'Frosthollow', x:-72, z:-318, r:33, fade:20 }, { name:'Glacier Station', x:-250, z:-232, r:32, fade:20 }, { name:'Mirrormere', x:62, z:-266, r:47, fade:22, ice:35 }, { x:-172, z:-340, r:13, fade:12 }, { x:150, z:-322, r:13, fade:12 },
  // spring
  { name:'Petalbrook', x:304, z:-142, r:41, fade:22 }, { name:'Tulip Farm', x:208, z:-222, r:30, fade:20 }, { x:352, z:-34, r:14, fade:12 }, { x:262, z:-44, r:8, fade:13, long:27, turn:0.35 },
  // autumn
  { name:'Emberford', x:-314, z:62, r:34, fade:20 }, { name:'Pumpkin Acres', x:-214, z:238, r:33, fade:20 }, { x:-352, z:-66, r:13, fade:12 }, { x:-120, z:316, r:13, fade:12 },
  // desert
  { name:'Dusty Gulch', x:274, z:196, r:45, fade:22 }, { name:'The Great Ribs', x:92, z:312, r:32, fade:20 }, { name:'Palm Oasis', x:206, z:304, r:33, fade:18, pond:13 }, { x:324, z:112, r:8, fade:13, long:30, turn:1.95 },
];
// How far a point is from the middle of a place; a long place is measured from its middle line
function placeDist(p, x, z){
  if(!p.long) return Math.hypot(x-p.x, z-p.z);
  const c = Math.cos(p.turn), s = Math.sin(p.turn), u = clamp((x-p.x)*c+(z-p.z)*s,-p.long,p.long);
  return Math.hypot(x-p.x-c*u, z-p.z-s*u);
}
// Where planes take off: the middle, which way it runs, half its length and half its width
const RUNWAYS = [{ x:17, z:91, turn:0, half:54, wide:6.5 }, { x:28, z:-156, turn:1.178, half:30, wide:5, grass:true }, { x:-132, z:148, turn:2.749, half:30, wide:5, grass:true }, { x:262, z:-44, turn:0.35, half:30, wide:5, grass:true }, { x:324, z:112, turn:1.95, half:33, wide:5, grass:true }];
for(const p of PLACES){
  let sum = 0, n = 0;
  const c = Math.cos(p.turn||0), s = Math.sin(p.turn||0), l = p.long||0;
  for(let u=-l;u<=l;u+=6) for(let a=-7;a<=7;a++) for(let b=-7;b<=7;b++) if(a*a+b*b<=49){ sum += wildHeight(p.x+c*u+a*p.r/7, p.z+s*u+b*p.r/7); n++; }
  p.y = sum/n;
}
for(let round=0;round<40;round++) PLACES.forEach((p,i)=>{ for(const q of PLACES.slice(i+1)){ // neighbours lie at a like height, so that the way between them is no cliff
  if(Math.hypot(p.x-q.x,p.z-q.z)>170) continue;
  let gap = Infinity; const c = Math.cos(p.turn||0), s = Math.sin(p.turn||0), l = p.long||0; for(const u of [-l,-l/2,0,l/2,l]) gap = Math.min(gap, placeDist(q,p.x+c*u,p.z+s*u)-p.r-q.r);
  const over = Math.abs(p.y-q.y)-0.3-Math.max(0,gap)*0.2; if(over>0){ const m = Math.sign(q.y-p.y)*over/2; p.y += m; q.y -= m; }
} });
// Country roads, corner by corner, and what is paved in Marrowgate: [x0, x1, z0, z1]
const ROADS = [
  [[45,28],[36,30],[0,12],[-34,7],[-70,7],[-79,-6],[-82,-24]],                                             // Marrowgate - Ribwater - pier
  [[-50.5,7],[-50.5,24],[-62,38],[-90,90],[-104,106],[-124,108],[-138,108],[-156,102],[-180,84],[-196,48],[-201,32]], // on to Mosshollow and the cottage in the west
  [[-84,80],[-84,108],[-54,126],[-35,144],[-34,166],[-14,172],[12,180],[48,160],[62,153],[76,152.5],[92,152],[120,126],[134,108],[150,103]], // the southern road: farm, inn, depot
  [[146,105],[137,102],[133,86],[143,64],[143,42],[134,28]],                                                 // depot - Marrowgate
  [[88.5,-15],[90,-24],[120,-78],[120,-92],[114,-104],[118,-117],[102,-117.5],[72,-108],[34,-109],[8,-108]], // the northern road: mill, chapel
  [[8,-112],[12,-104],[12,-90],[24,-68],[25,-50],[32,-36],[44,-26],[56,-19],[88.5,-17]],                    // chapel - Marrowgate
  [[104,-49],[134,-50],[160,-60],[182,-42],[198,-29]],                                                      // house in the east
  [[2,-190],[12,-168],[16,-142],[15.5,-122],[8,-109]],                                                      // house in the north
  [[-6,39.5],[0,28],[12,19]],
  [[90,56],[88,66],[80,81],[66,95],[52,102],[14,103],[-20,103],[-38,110],[-55,126]],                          // Marrowgate - airfield - southern road
  // winter: along the frozen lake to Frosthollow, on to Glacier Station; and east into spring
  [[2,-190],[-8,-212],[-2,-250],[-16,-292],[-50,-314],[-72,-318],[-94,-318]],
  [[-94,-318],[-130,-318],[-176,-300],[-214,-262],[-236,-236],[-250,-228]],
  [[2,-190],[18,-204],[54,-212],[98,-222],[140,-236],[176,-230],[204,-221]],
  // spring: mill - Tulip Farm - Petalbrook - round the east to the desert
  [[118,-117],[130,-118.7],[146,-120],[166,-136],[184,-172],[200,-202],[204,-221]],
  [[204,-221],[222,-214],[246,-196],[272,-164],[290,-148],[304,-142],[320,-138]],
  [[320,-138],[338,-116],[348,-84],[343,-50],[340,-24],[338,10],[346,40],[350,72]],
  [[198,-29],[197,-14],[212,-6],[232,-24],[250,-33]],
  [[285,-24],[306,-14],[338,-10]],
  // autumn: Glacier Station - Emberford - Pumpkin Acres - Oldfield Farm
  [[-250,-228],[-262,-200],[-284,-160],[-312,-112],[-342,-76],[-344,-54],[-326,-10],[-318,30],[-314,48],[-314,78]],
  [[-300,62],[-268,58],[-236,48],[-201,32]],
  [[-314,78],[-314,112],[-292,162],[-258,206],[-232,232],[-214,240],[-196,240]],
  [[-196,240],[-160,250],[-120,254],[-84,238],[-46,214],[-26,196],[-23,171]],
  [[-126,254],[-128,280],[-120,306]],
  // desert: depot - Dusty Gulch - oasis - ribs - barn, and the strip in the east
  [[150,103],[172,112],[206,134],[238,170],[258,192],[274,196],[292,196]],
  [[292,196],[306,186],[320,172],[327,154]],
  [[262,196],[250,226],[242,262],[226,284],[212,288]],
  [[190,290],[166,300],[136,304],[116,306]],
  [[70,306],[66,276],[76,238],[90,206],[98,182],[98,164],[92,152]],
].map(way=>{
  for(let k=0;k<3;k++){ // cut the corners round
    const next = [way[0]];
    for(let i=0;i<way.length-1;i++){ const [a,b] = [way[i],way[i+1]]; next.push([lerp(a[0],b[0],0.25),lerp(a[1],b[1],0.25)],[lerp(a[0],b[0],0.75),lerp(a[1],b[1],0.75)]); }
    way = [...next, way[way.length-1]];
  }
  const out = [way[0]]; // a point every 2 m
  for(let i=1, rest=2;i<way.length;i++){
    let [ax,az] = way[i-1]; const [bx,bz] = way[i];
    for(let l; (l=Math.hypot(bx-ax,bz-az))>=rest; rest=2){ ax += (bx-ax)*rest/l; az += (bz-az)*rest/l; out.push([ax,az]); }
    rest -= Math.hypot(bx-ax,bz-az);
  }
  return [...out, way[way.length-1]];
});
const ROAD_W = 2.1; // half the width of a country road
const YARDS = [[-44,166,8],[118,-116,8],[-124,108,7],[149,104,8],[76,152,6],[8,-110,5],[-72,-316,9],[-250,-230,9],[304,-142,10],[206,-220,8],[-314,62,9],[-212,238,9],[274,196,12],[92,308,8],[206,290,6]]; // trodden earth between the houses
const STREETS = [[45,135.5,24,32],[86,91,-17,24],[67,91,32,56]];

const CELL = 3, NODES = HALF*2/CELL+1;
const heights = new Float32Array(NODES*NODES);
const settled = (x,z)=>{ // the hills with the building ground levelled
  let h = wildHeight(x,z), most = 0, sum = 0, all = 0, hole = 0;
  for(const p of PLACES){ // where two places meet, the nearer one counts for more
    if(Math.abs(x-p.x)>p.r+p.fade+(p.long||0) || Math.abs(z-p.z)>p.r+p.fade+(p.long||0)) continue;
    const d = placeDist(p,x,z); if(d>=p.r+p.fade) continue;
    const w = smooth(clamp((p.r+p.fade-d)/p.fade,0,1)), v = w/(1.0001-w), dip = p.ice||p.pond; most = Math.max(most,w); sum += v*p.y; all += v;
    if(dip && d<dip+5) hole = p.ice ? 0.7*smooth(clamp((dip+5-d)/8,0,1)) : 1.7*smooth(clamp((dip+5-d)/13,0,1)); // the frozen lake and the pond lie a little lower
  }
  if(all) h = lerp(h, sum/all, most)-hole;
  return h;
};
for(let j=0;j<NODES;j++) for(let i=0;i<NODES;i++) heights[j*NODES+i] = settled(i*CELL-HALF, j*CELL-HALF);
{ // Roads: an even grade, dug into slopes and banked over dips
  const sum = new Float32Array(NODES*NODES), weight = new Float32Array(NODES*NODES), pull = new Float32Array(NODES*NODES);
  for(const [w,way] of ROADS.entries()){
    const deep = w<10 ? 5.5 : 7.5, natural = way.map(([x,z])=>settled(x,z)), last = way.length-1, level = way.map(([x,z])=>PLACES.some(p=>placeDist(p,x,z)<p.r+3));
    let y = natural;
    for(let k=0;k<80;k++){
      y = y.map((v,i)=>i && i<last && !level[i] ? (y[Math.max(0,i-3)]+y[i-1]+v+y[i+1]+y[Math.min(last,i+3)])/5 : v);
      if(k<66) y = y.map((v,i)=>clamp(v, natural[i]-deep, natural[i]+deep)); // no cutting deeper than that
    }
    way.forEach(([x,z],n)=>{
      for(let j=Math.ceil((z-14+HALF)/CELL), je=j+9;j<=je;j++) for(let i=Math.ceil((x-14+HALF)/CELL), ie=i+9;i<=ie;i++){
        const d2 = (i*CELL-HALF-x)**2 + (j*CELL-HALF-z)**2, k = j*NODES+i, g = 1/(d2+2)**3;
        if(d2>196) continue;
        sum[k] += y[n]*g; weight[k] += g; pull[k] = Math.max(pull[k], smooth(clamp((14-Math.sqrt(d2))/9,0,1)));
      }
    });
  }
  for(let k=0;k<pull.length;k++) if(pull[k]>0){
    const x = k%NODES*CELL-HALF, z = Math.floor(k/NODES)*CELL-HALF;
    if(!PLACES.some(p=>placeDist(p,x,z)<p.r)) heights[k] = lerp(heights[k], sum[k]/weight[k], pull[k]);
  }
}
function getGroundY(x, z){
  const u = clamp((x+HALF)/CELL, 0, NODES-1.001), v = clamp((z+HALF)/CELL, 0, NODES-1.001), i = u|0, j = v|0, k = j*NODES+i, fu = u-i, fv = v-j;
  const a = heights[k], d = heights[k+1], b = heights[k+NODES], c = heights[k+NODES+1];
  return fu+fv<=1 ? a+(d-a)*fu+(b-a)*fv : c+(b-c)*(1-fu)+(d-c)*(1-fv);
}
// What covers the ground, metre by metre: 0 = nature, 1 = beside a road or house (kept clear), 2 = dirt road, 3 = paving, 4 = a building
const COVER_N = HALF*2, cover = new Uint8Array(COVER_N*COVER_N);
function coverAt(x, z){ const i = Math.floor(x+HALF), j = Math.floor(z+HALF); return i<0 || j<0 || i>=COVER_N || j>=COVER_N ? 0 : cover[j*COVER_N+i]; }
function markCover(x0, x1, z0, z1, kind, inside){ // every square metre whose middle passes inside(x,z), unless something more important is there
  for(let j=Math.max(0,Math.floor(z0+HALF)), je=Math.min(COVER_N-1,Math.ceil(z1+HALF));j<=je;j++) for(let i=Math.max(0,Math.floor(x0+HALF)), ie=Math.min(COVER_N-1,Math.ceil(x1+HALF));i<=ie;i++)
    if(cover[j*COVER_N+i]<kind && (!inside || inside(i+0.5-HALF, j+0.5-HALF))) cover[j*COVER_N+i] = kind;
}
for(const way of ROADS) for(const [x,z] of way) for(const [r,kind] of [[ROAD_W+1.6,1],[ROAD_W+0.2,2]]) markCover(x-r,x+r,z-r,z+r,kind,(px,pz)=>(px-x)**2+(pz-z)**2<r*r);
for(const [x,z,r] of YARDS) markCover(x-r,x+r,z-r,z+r,2,(px,pz)=>(px-x)**2+(pz-z)**2<r*r);
// Cars and planes, and where they wait: x, z and the way they look (0 north, 90 east)
const PARKED = [
  ['truck',111,25.4,90], ['roadster',62,30.6,270], ['field',69.4,51,0], ['truck',-50.5,3.3,90], ['truck',-40.5,170,0], ['field',-117.5,105,270], ['truck',143,108,45], ['roadster',17.5,-112.8,270], ['truck',124.5,-112.5,205],
  ['roadster',68,155.8,90], ['field',196,-33.5,300], ['field',-200,37,110], ['roadster',-11,37.6,60], ['field',7,-188,170], ['field',59,107.5,300], ['truck',106,180,330],
  ['biplane',-29,91,90], ['biplane',5,110.5,0], ['biplane',39.5,110.5,0], ['biplane',18.8,-178.2,157.5], ['biplane',-154.2,157.2,67.5],
  ['field',-57.2,-318.3,285], ['truck',-239.4,-229.8,57], ['field',32.2,-210.3,256], ['truck',211.9,-213.9,112], ['roadster',317.1,-141.9,284], ['field',283.5,-149.8,128], ['roadster',-317.1,92,180], ['truck',-298.4,58.7,263],
  ['field',-199.2,236.9,270], ['roadster',286.4,192.9,270], ['field',255,183.7,312], ['truck',252.6,230.6,16], ['field',124.5,308.3,84], ['biplane',239.5,-52.2,110.1], ['biplane',333.6,87.8,201.7],
];
for(const [key,x,z] of PARKED){ const r = key==='biplane' ? 6.5 : 3.6; markCover(x-r,x+r,z-r,z+r,1,(a,b)=>Math.hypot(a-x,b-z)<r); }
for(const p of PLACES) if(p.long){ const l = p.long+p.r; markCover(p.x-l,p.x+l,p.z-l,p.z+l,1,(x,z)=>placeDist(p,x,z)<p.r-1); } // no trees on an airfield,
for(const r of RUNWAYS){ // nor where the planes climb away
  const c = Math.cos(r.turn), s = Math.sin(r.turn), l = r.half+26;
  markCover(r.x-l-10,r.x+l+10,r.z-l-10,r.z+l+10,1,(x,z)=>{ const u = Math.abs((x-r.x)*c+(z-r.z)*s), w = Math.abs((z-r.z)*c-(x-r.x)*s); return u<l && w<r.wide+3+Math.max(0,u-r.half)*0.16; });
}
for(const [x0,x1,z0,z1] of STREETS){ markCover(x0-1,x1,z0-1,z1,1); markCover(x0,x1-1,z0,z1-1,3); }
