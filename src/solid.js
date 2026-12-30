/* =======================================================================
   BUILDINGS, part 4: what is solid. Floors to stand on, walls to bump into, and lines they block
======================================================================= */
const STEP = 0.55;               // how high anybody steps up without jumping
const TALL = 1.75, CROUCH = 1.2; // standing, and ducking under something low
const GIRTH = 0.38, FOOT = 0.25; // half the width of a body, and of its feet
const under = { floor:0, ceil:Infinity, house:null }, pa = {}, pb = {}; // `under` holds the last answer of feel()
// What is under the feet and over the head of somebody at height y: the highest floor they can step on, the lowest ceiling
function feel(x, z, y){
  under.floor = footY(x,z); under.ceil = Infinity; under.house = null;
  for(const h of housesNear(x,z)){
    const { box, solids } = h.plan, p = into(h,x,z,pa), ly = y-h.y;
    if(p.x<box.x0-FOOT || p.x>box.x1+FOOT || p.z<box.z0-FOOT || p.z>box.z1+FOOT) continue;
    for(const q of solids){
      if(p.x<=q.x0-FOOT || p.x>=q.x1+FOOT || p.z<=q.z0-FOOT || p.z>=q.z1+FOOT) continue;
      const px = clamp(p.x,q.x0,q.x1), pz = clamp(p.z,q.z0,q.z1), top = q.t0+q.tx*px+q.tz*pz;
      if(top<=ly+STEP){ if(h.y+top>under.floor){ under.floor = h.y+top; under.house = h; } }
      else { const low = q.b0+q.bx*px+q.bz*pz; if(low>=ly+0.6 && h.y+low<under.ceil) under.ceil = h.y+low; }
    }
  }
  return under;
}
// The floor below a point that may be high up in the air
function floorBelow(x, z, y){ return feel(x, z, y-STEP).floor; }
// Pushes a body out of the walls it is in; p needs x and z, y is where its feet are. True if it touched one
function pushOut(p, y, tall=CROUCH, r=GIRTH){
  let touched = false;
  for(const h of housesNear(p.x,p.z)){
    const { box, solids } = h.plan, q0 = into(h,p.x,p.z,pa), lo = y-h.y+STEP, hi = y-h.y+tall-0.07; // a head that touches the ceiling is not inside it
    if(q0.x<box.x0-r || q0.x>box.x1+r || q0.z<box.z0-r || q0.z>box.z1+r || lo>box.y1) continue;
    let moved = false;
    for(let pass=0;pass<4;pass++){ // the deepest contact first: that slides cleanly along walls made of several pieces
      let deep = 0.0005, nx = 0, nz = 0;
      for(const q of solids){
        if(q.y1<=lo || q.y0>=hi || q0.x<=q.x0-r || q0.x>=q.x1+r || q0.z<=q.z0-r || q0.z>=q.z1+r) continue;
        const px = clamp(q0.x,q.x0,q.x1), pz = clamp(q0.z,q.z0,q.z1);
        if(q.t0+q.tx*px+q.tz*pz<=lo || q.b0+q.bx*px+q.bz*pz>=hi) continue;
        const dx = q0.x-px, dz = q0.z-pz, d = Math.hypot(dx,dz);
        if(d>1e-6){ if(r-d>deep){ deep = r-d; nx = dx/d; nz = dz/d; } }
        else if(q.b0+q.bx*px+q.bz*pz>lo+0.1){ // something over the head: back to where it is higher
          const k = Math.hypot(q.bx,q.bz), need = k>0.05 ? (hi-q.b0-q.bx*px-q.bz*pz)/k : 0;
          if(need>deep){ deep = need; nx = q.bx/k; nz = q.bz/k; }
        } else { // its middle is inside: out through the nearest side
          const a = q0.x-q.x0, b = q.x1-q0.x, c = q0.z-q.z0, e = q.z1-q0.z, m = Math.min(a,b,c,e);
          if(m+r>deep){ deep = m+r; nx = m===a ? -1 : m===b ? 1 : 0; nz = nx ? 0 : m===c ? -1 : 1; }
        }
      }
      if(!nx && !nz) break;
      q0.x += nx*deep; q0.z += nz*deep; moved = true;
    }
    if(moved){ outOf(h,q0.x,q0.z,pb); p.x = pb.x; p.z = pb.z; touched = true; }
  }
  return touched;
}
// How far along the line from a to b (0..1) the first wall, floor or closed door is; 2 if nothing is in the way
const struck = { house:null, nx:0, ny:1, nz:0 };
function wallHit(ax, ay, az, bx, by, bz){
  let best = 2, face = 0, hit = null, block = null;
  const dx = bx-ax, dz = bz-az, len2 = dx*dx+dz*dz || 1e-9, low = Math.min(ay,by), high = Math.max(ay,by), dy = by-ay;
  for(const h of houses){
    const { box, solids, reach } = h.plan, t = clamp(((h.x-ax)*dx+(h.z-az)*dz)/len2,0,1), ex = ax+dx*t-h.x, ez = az+dz*t-h.z;
    if(ex*ex+ez*ez>reach*reach || low>h.y+box.y1) continue;
    const a = into(h,ax,az,pa), b = into(h,bx,bz,pb), y = ay-h.y, ux = b.x-a.x, uz = b.z-a.z;
    const x0 = Math.min(a.x,b.x), x1 = Math.max(a.x,b.x), z0 = Math.min(a.z,b.z), z1 = Math.max(a.z,b.z), y0 = low-h.y, y1 = high-h.y;
    const test = q=>{
      if(x1<q.x0 || x0>q.x1 || z1<q.z0 || z0>q.z1 || y0>q.y1 || y1<q.y0) return;
      let t0 = 0, t1 = Math.min(1,best), side = 0;
      for(let k=0;k<6;k++){ // cut the line with the six sides of the block
        let f, d;
        if(k===0){ f = q.x0-a.x; d = -ux; } else if(k===1){ f = a.x-q.x1; d = ux; } else if(k===2){ f = q.z0-a.z; d = -uz; } else if(k===3){ f = a.z-q.z1; d = uz; }
        else if(k===4){ f = y-q.t0-q.tx*a.x-q.tz*a.z; d = dy-q.tx*ux-q.tz*uz; } else { f = q.b0+q.bx*a.x+q.bz*a.z-y; d = q.bx*ux+q.bz*uz-dy; }
        if(d===0){ if(f>0) return; }
        else if(d<0){ const c = -f/d; if(c>t0){ t0 = c; side = k; } }
        else { const c = -f/d; if(c<t1) t1 = c; }
        if(t0>t1) return;
      }
      if(t0<best){ best = t0; face = side; hit = h; block = q; }
    };
    for(const q of solids) if(!q.thin) test(q);
    h.plan.doors.forEach((d,i)=>{ if(h.doors[i]<0.5) test(d.block); });
  }
  struck.house = hit;
  if(hit){ // which way the surface looks
    const nx = [-1,1,0,0,-block.tx,block.bx][face]*hit.m, nz = [0,0,-1,1,-block.tz,block.bz][face], ny = [0,0,0,0,1,-1][face], l = Math.hypot(nx,ny,nz);
    struck.nx = (nx*hit.c+nz*hit.s)/l; struck.ny = ny/l; struck.nz = (-nx*hit.s+nz*hit.c)/l;
  }
  return best;
}
// Can somebody standing at f reach something lying at x, y, z?
function withinReach(f, x, y, z){ const p = f.position; return y-p.y<2 && p.y-y<1.4 && wallHit(p.x, p.y+1, p.z, x, y+0.45, z)>1; }
// Feet, gravity, floors and ceilings for everybody on foot. Returns how fast they hit the ground, 0 if they did not
function settle(f, dt){
  const p = f.position, { floor, ceil } = feel(p.x, p.z, p.y);
  let landed = 0;
  if(f.grounded){
    if(p.y-floor<0.6){ p.y = floor; f.vy = 0; } // up a step, down a slope
    else { f.grounded = false; f.vy = 0; }      // over an edge
  }
  if(!f.grounded){
    f.vy += GRAVITY*dt;
    let y = p.y+f.vy*dt;
    if(f.vy>0 && y+CROUCH>ceil){ y = Math.max(p.y, ceil-CROUCH); f.vy = 0; }
    if(y<=floor && (f.vy<=0 || floor>p.y+0.02)){ landed = Math.max(0.01,-f.vy); y = floor; f.vy = 0; f.grounded = true; }
    p.y = y;
  }
  f.headroom = ceil-p.y;
  return landed;
}
