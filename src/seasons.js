/* =======================================================================
   FIVE WORLDS ON ONE ISLAND: summer in the middle, winter in the north, spring in the east,
   desert in the south and autumn in the west. Everything asks here where which season is
======================================================================= */
const HALF = 486; // half the width of the land that gets drawn; the shore lies inside it
const [SUMMER,WINTER,SPRING,AUTUMN,DESERT] = [0,1,2,3,4];
const WORLDS = [ // each has a heart; the nearest heart wins, `more` moves the border outwards
  { name:'Sunny Downs',    season:'Summer', x:14,   z:14,   more:0,  ink:'#5d8a38' },
  { name:'Whitemarrow',    season:'Winter', x:-52,  z:-226, more:22, ink:'#dfe9f4' },
  { name:'Blossom Vale',   season:'Spring', x:262,  z:-122, more:14, ink:'#e79ab8' },
  { name:'Emberwood',      season:'Autumn', x:-236, z:138,  more:22, ink:'#d07a2c' },
  { name:'Drybone Desert', season:'Desert', x:172,  z:226,  more:14, ink:'#dcb878' },
];
const BLEND = 30, SHARES = new Float32Array(5);
// How much of each season there is at a point: five shares that add up to 1
function sharesAt(x, z, out=SHARES){
  const wx = (valueNoise(x*0.021+31,z*0.021+7)-0.5)*46+(valueNoise(x*0.07+3,z*0.07+90)-0.5)*16, wz = (valueNoise(x*0.021+77,z*0.021+58)-0.5)*46+(valueNoise(x*0.07+51,z*0.07+13)-0.5)*16;
  let least = Infinity, sum = 0;
  for(let i=0;i<5;i++){ const w = WORLDS[i]; out[i] = Math.hypot(x+wx-w.x,z+wz-w.z)-w.more; if(out[i]<least) least = out[i]; }
  for(let i=0;i<5;i++) sum += out[i] = smooth(clamp(1-(out[i]-least)/BLEND,0,1));
  for(let i=0;i<5;i++) out[i] /= sum;
  return out;
}
// The same on a 4 m grid, for quick answers and for the graphics card: red winter, green spring, blue autumn, alpha desert
const SEA_N = HALF/2+1, seasonGrid = new Uint8Array(SEA_N*SEA_N*4);
for(let j=0, k=0;j<SEA_N;j++) for(let i=0;i<SEA_N;i++, k+=4){ const s = sharesAt(i*4-HALF,j*4-HALF); for(let q=0;q<4;q++) seasonGrid[k+q] = Math.round(s[q+1]*255); }
function seasonAt(x, z, which){ // 0..1: how much it is winter (or spring, ...) there
  const u = clamp((x+HALF)/4,0,SEA_N-1.001), v = clamp((z+HALF)/4,0,SEA_N-1.001), i = u|0, j = v|0, fu = u-i, fv = v-j, k = (j*SEA_N+i)*4, r = SEA_N*4;
  const get = q=>lerp(lerp(seasonGrid[k+q],seasonGrid[k+4+q],fu),lerp(seasonGrid[k+r+q],seasonGrid[k+r+4+q],fu),fv)/255;
  return which ? get(which-1) : Math.max(0,1-get(0)-get(1)-get(2)-get(3));
}
function worldAt(x, z){ let best = 0, most = 0; for(let i=0;i<5;i++){ const s = seasonAt(x,z,i); if(s>most){ most = s; best = i; } } return best; }
