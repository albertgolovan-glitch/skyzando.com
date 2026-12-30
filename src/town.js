/* =======================================================================
   BUILDINGS, part 3: where they stand
======================================================================= */
// plan, x, z, which way the front looks in degrees (0 south, 90 east, 180 north, -90 west), colours, mirrored
const SITES = [
  // Marrowgate: the main street, the market square, the lane to the north
  ['block',60,17.25,0,'brick'], ['inn',77.5,17.25,0,'cream'], ['house',98,17.75,0,'white'], ['cottage',113,18.25,0,'yellow'], ['shed',126,12,0,'log'],
  ['house',58.5,38.25,180,'rose',1], ['market',79,44,0,'cream'], ['block',101,38.75,180,'dark'], ['cottage',118,37.75,180,'blue'], ['house',79,60.5,180,'cream'],
  ['cottage',97.5,0,-90,'rose'], ['house',79.5,-2,90,'brick'],
  // Ribwater, on the lake
  ['cottage',-44,-3,0,'blue'], ['house',-61,-4,0,'yellow'], ['cottage',-42,17.25,180,'white',1], ['house',-59,18,180,'blue',1], ['shed',-72.5,15.5,180,'log'], ['pier',-81.6,-23.6,-143.9,'log'],
  // Oldfield Farm
  ['barn',-60,168,90,'barn'], ['house',-46,152,0,'cream'], ['shed',-40,181,180,'oldbarn'],
  // High Chapel
  ['church',4,-128,0,'chapel'], ['cottage',25,-120,-90,'cream'],
  // Sawtooth Mill
  ['depot',118,-129,0,'metal'], ['shed',134,-112,-90,'log'], ['cottage',107,-108,90,'log'], ['logs',128,-102,20,'log'], ['logs',135,-102,20,'log'],
  // Mosshollow
  ['cottage',-134,97,0,'log'], ['cottage',-114,96,0,'yellow',1], ['house',-124,121,180,'white'], ['shed',-109,116,-90,'log'],
  // Coldstore Depot
  ['depot',150,92,0,'metal',1], ['shed',164.5,106,-90,'oldbarn'],
  // Skylark Field: the hangar and the hut
  ['hangar',22,114.5,180,'metal'], ['shed',52,112,180,'oldbarn'],
  // standing alone
  ['house',205,-28,-90,'blue'], ['inn',76,162.5,180,'rose'], ['shed',90,164,180,'log'], ['cottage',-208.5,32,90,'log'], ['cottage',0,-196.5,0,'white'], ['barn',114,188,180,'oldbarn'],
  ['house',-6,46,180,'brick'], ['ruin',-196,-176,30,'ruin'], ['cottage',34.5,-52,-90,'log'],
  // WINTER. Frosthollow
  ['inn',-72,-330.5,0,'spruce'], ['cottage',-54,-327.5,0,'log'], ['cottage',-90,-328,0,'spruce'], ['house',-60,-306.5,180,'spruce',1], ['cottage',-80,-307,180,'log'], ['shed',-96,-309.5,90,'log'],
  // Glacier Station
  ['depot',-251,-243.5,0,'metal'], ['hangar',-268,-228,90,'metal'], ['shed',-229,-222,-90,'oldbarn'], ['cottage',-240,-210,180,'spruce'],
  // the hut on the frozen lake, and a cabin in the woods
  ['shed',91,-238,-140,'log'], ['cottage',-172,-341,30,'spruce'],
  // SPRING. Petalbrook
  ['market',304,-154.5,0,'white'], ['house',274,-147,90,'pink'], ['house',322,-153,0,'white'], ['cottage',288,-131,180,'yellow'], ['inn',309,-127.5,180,'pink',1], ['cottage',338.5,-146,-90,'blue'], ['shed',318,-116,180,'white'],
  // Tulip Farm, and three houses on their own
  ['barn',222,-231,-90,'barn'], ['house',206,-233.5,0,'white'], ['shed',193,-210,90,'log'],
  ['house',356,-34,-90,'pink'], ['cottage',150,-322,200,'white'],
  // AUTUMN. Emberford
  ['house',-327,62,90,'brick'], ['inn',-301,75,180,'ember'], ['house',-301.5,49.5,0,'ember'], ['cottage',-326.5,43,90,'yellow'], ['cottage',-326.5,81,90,'ember'], ['shed',-303,36,-90,'oldbarn'],
  // Pumpkin Acres
  ['barn',-231,252,90,'barn'], ['house',-213,228,0,'ember'], ['shed',-198,229,0,'oldbarn'], ['logs',-204,251,20,'log'],
  ['cottage',-354,-66,90,'ember'], ['house',-120,316,180,'brick'],
  // DESERT. Dusty Gulch
  ['block',274,181.5,0,'adobe'], ['block',292,208.5,180,'mud'], ['inn',243,196,90,'mud'], ['house',238,215,90,'adobe'], ['market',274,212,180,'adobe'], ['cottage',290.5,181,0,'mud'], ['shed',303,199,-90,'adobe'],
  // The Great Ribs and Palm Oasis
  ['ruin',112,322,200,'mud'], ['shed',82,331,180,'adobe'], ['cottage',226,297,-90,'adobe'], ['ruin',182,312,60,'mud'],
];

// Everything that does not depend on the colours is worked out once per plan
const planData = {};
for(const name in PLANS){
  const k = new Kit(LOOKS.cream, { face(){} }, { face(){} });
  PLANS[name](k);
  for(const d of k.doors){ const [p0,p1,c0,c1] = [d.at-d.w/2,d.at+d.w/2,d.c-0.04,d.c+0.04], x = d.axis==='x'; d.block = { x0:x?p0:c0, x1:x?p1:c1, z0:x?c0:p0, z1:x?c1:p1, t0:d.y+d.h, tx:0, tz:0, b0:d.y, bx:0, bz:0, y0:d.y, y1:d.y+d.h }; }
  const box = { x0:Infinity, x1:-Infinity, z0:Infinity, z1:-Infinity, y1:-Infinity };
  for(const q of k.solids){
    q.y1 = q.t0+Math.max(q.tx*q.x0,q.tx*q.x1)+Math.max(q.tz*q.z0,q.tz*q.z1); q.y0 = q.b0+Math.min(q.bx*q.x0,q.bx*q.x1)+Math.min(q.bz*q.z0,q.bz*q.z1); // highest and lowest point
    box.x0 = Math.min(box.x0,q.x0); box.x1 = Math.max(box.x1,q.x1); box.z0 = Math.min(box.z0,q.z0); box.z1 = Math.max(box.z1,q.z1); box.y1 = Math.max(box.y1,q.y1);
  }
  planData[name] = { name, solids:k.solids, doors:k.doors, panes:k.panes, chests:k.chests, posts:k.posts, smokes:k.smokes, box, reach:Math.hypot(Math.max(-box.x0,box.x1), Math.max(-box.z0,box.z1)) };
}

const houses = SITES.map(([name,x,z,turn,look,flip])=>{
  const a = turn*Math.PI/180;
  return { plan:planData[name], look:LOOKS[look], x, z, y:name==='pier' ? WATER_Y+0.55 : getGroundY(x,z)-GROUND, turn:a, c:Math.cos(a), s:Math.sin(a), m:flip?-1:1, doors:planData[name].doors.map(()=>0), panes:planData[name].panes.map(()=>true) }; // doors: how far open; panes: whole or broken
});
// From a building's own frame to the world and back
function outOf(h, lx, lz, out={}){ const px = lx*h.m; out.x = h.x+px*h.c+lz*h.s; out.z = h.z-px*h.s+lz*h.c; return out; }
function into(h, x, z, out={}){ const dx = x-h.x, dz = z-h.z; out.x = (dx*h.c-dz*h.s)*h.m; out.z = dx*h.s+dz*h.c; return out; }

// A coarse grid finds the buildings around a point
const PLOT = 12, PLOTS = Math.ceil(HALF*2/PLOT)+1, plots = Array.from({ length:PLOTS*PLOTS }, ()=>[]), NO_HOUSES = [];
function housesNear(x, z){ const i = Math.floor((x+HALF)/PLOT), j = Math.floor((z+HALF)/PLOT); return i<0 || j<0 || i>=PLOTS || j>=PLOTS ? NO_HOUSES : plots[j*PLOTS+i]; }
for(const h of houses){
  const { box } = h.plan, m = 2.5, corners = [[box.x0-m,box.z0-m],[box.x1+m,box.z0-m],[box.x1+m,box.z1+m],[box.x0-m,box.z1+m]].map(([a,b])=>outOf(h,a,b)), xs = corners.map(p=>p.x), zs = corners.map(p=>p.z), p = {};
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  for(let j=Math.floor((z0+HALF)/PLOT);j<=Math.floor((z1+HALF)/PLOT);j++) for(let i=Math.floor((x0+HALF)/PLOT);i<=Math.floor((x1+HALF)/PLOT);i++) plots[j*PLOTS+i].push(h);
  const within = r=>(wx,wz)=>{ into(h,wx,wz,p); return p.x>box.x0-r && p.x<box.x1+r && p.z>box.z0-r && p.z<box.z1+r; };
  markCover(x0,x1,z0,z1,1,within(1.6)); markCover(x0,x1,z0,z1,4,within(0.3));
}
function clearOfHouses(x, z, margin){ // is there no building within so many metres?
  const p = {};
  return !houses.some(h=>{ const { box } = h.plan; into(h,x,z,p); return p.x>box.x0-margin && p.x<box.x1+margin && p.z>box.z0-margin && p.z<box.z1+margin; });
}
function placeAt(x, z){ return PLACES.find(p=>p.name && placeDist(p,x,z)<p.r+6) || null; }

