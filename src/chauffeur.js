/* =======================================================================
   BOTS AT THE WHEEL: they take a car for a long way, sometimes run somebody down, and a few of them fly.
   The way is found on a coarse map of the island (one square is 5 m), roads first
======================================================================= */
const NAV = { size:5, n:Math.ceil(ARENA_LIMIT*2/5), row:0, cost:null, x:null, z:null }, MOST_DRIVERS = 7, MOST_PILOTS = 3;
NAV.cost = new Uint8Array(NAV.n*NAV.n); NAV.x = new Float32Array(NAV.n*NAV.n); NAV.z = new Float32Array(NAV.n*NAV.n);
function rowOfRoads(){ // a strip of the map per step, so that nobody notices
  const n = NAV.n, j = NAV.row++;
  for(let i=0;i<n;i++){
    const k = j*n+i, cx = (i+0.5)*5-ARENA_LIMIT, cz = (j+0.5)*5-ARENA_LIMIT; let best = 0, bx = cx, bz = cz;
    if(Math.hypot(cx,cz)<WORLD.spawnRadius+4) for(const [ox,oz] of [[0,0],[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]]){
      const x = cx+ox, z = cz+oz; if(depthAt(x,z)>0.25 || !clearOfHouses(x,z,1.7)) continue; const steep = groundSlope(x,z), cover = coverAt(x,z); if(steep>0.75) continue;
      if(gridQuery(x,z,4).some(o=>o.height>0.5 && Math.hypot(o.x-x,o.z-z)<o.radius+1.5)) continue;
      const c = (cover===2 || cover===3 ? 2 : 5)+Math.round(steep*8)+(gridQuery(x,z,5).length ? 1 : 0); if(!best || c<best){ best = c; bx = x; bz = z; } if(best===2) break;
    }
    NAV.cost[k] = best; NAV.x[k] = bx; NAV.z[k] = bz;
  }
}
const navAt = (x,z)=>clamp(Math.floor((z+ARENA_LIMIT)/5),0,NAV.n-1)*NAV.n+clamp(Math.floor((x+ARENA_LIMIT)/5),0,NAV.n-1);
function navNear(x, z){ // the nearest square one can drive on
  const n = NAV.n, k = navAt(x,z); if(NAV.cost[k]) return k; const ci = k%n, cj = (k/n)|0; let best = -1, bd = Infinity;
  for(let r=1;r<=5 && best<0;r++) for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++){ if(Math.max(Math.abs(i),Math.abs(j))!==r || ci+i<0 || ci+i>=n || cj+j<0 || cj+j>=n) continue; const q = (cj+j)*n+ci+i, d = Math.hypot(NAV.x[q]-x,NAV.z[q]-z); if(NAV.cost[q] && d<bd){ bd = d; best = q; } }
  return best;
}
const navDist = new Float32Array(NAV.n*NAV.n), navFrom = new Int32Array(NAV.n*NAV.n);
function driveWay(x0, z0, x1, z1){ // Dijkstra with buckets: a list of points, or null
  const n = NAV.n, a = navNear(x0,z0), b = navNear(x1,z1); if(a<0 || b<0 || a===b) return null;
  navDist.fill(Infinity); navDist[a] = 0; navFrom[a] = -1; const rings = [[a]];
  for(let d=0;d<rings.length;d++){ const list = rings[d]; if(!list) continue;
    for(const k of list){
      if((navDist[k]|0)!==d) continue; if(k===b){ const out = []; for(let q=b;q>=0;q=navFrom[q]) out.push({ x:NAV.x[q], z:NAV.z[q] }); out.reverse(); return smoothWay(out); }
      const i = k%n, j = (k/n)|0;
      for(let dj=-1;dj<=1;dj++) for(let di=-1;di<=1;di++){
        if((!di && !dj) || i+di<0 || i+di>=n || j+dj<0 || j+dj>=n) continue; const q = k+dj*n+di, c = NAV.cost[q]; if(!c) continue;
        if(di && dj && (!NAV.cost[k+di] || !NAV.cost[k+dj*n])) continue; const s = navDist[k]+c*(di && dj ? 1.42 : 1); if(s<navDist[q]-1e-3){ navDist[q] = s; navFrom[q] = k; (rings[s|0] = rings[s|0]||[]).push(q); }
      }
    }
  }
  return null;
}
function smoothWay(p){ for(let t=0;t<3;t++) for(let i=1;i<p.length-1;i++){ const x = (p[i-1].x+p[i].x*2+p[i+1].x)/4, z = (p[i-1].z+p[i].z*2+p[i+1].z)/4; if(NAV.cost[navAt(x,z)] && clearOfHouses(x,z,1.5)){ p[i].x = x; p[i].z = z; } } return p; }

/* ---- shall I take the car? ---- */
const drivers = kind=>bots.filter(b=>b.alive && ((b.ride && b.ride.kind===kind) || (b.mind.trip && b.mind.trip.v.kind===kind))).length;
function considerTrip(bot, m, now){
  m.nextTrip = now+rand(1.2,2.4); const p = m.plan, me = bot.position; if(NAV.row<NAV.n || (m.foe && m.foe.seen) || m.use || bot.air || now<bot.landedAt+6 || inTruce(bot)) return;
  if(m.flies && now<270 && insideBy(mistAt(now+45),me.x,me.z)>-40 && drivers('plane')<MOST_PILOTS && !houseAt(me.x,me.z)){
    const v = nearestFree(bot,'plane',m.flies*46); if(v && v.onGround && runwayClear(v)){ m.trip = { v, since:now }; return; }
  }
  if(!m.drives || !['run','roam','loot','scout','hunt'].includes(p.name) || drivers('car')>=MOST_DRIVERS) return;
  const far = flatDist(me,p.x,p.z); if(far<55) return; const v = nearestFree(bot,'car',Math.min(46,far*0.45)); if(v && driveWay(v.pos.x,v.pos.z,p.x,p.z)) m.trip = { v, since:now };
}
function nearestFree(bot, kind, reach){
  let best = null, bd = reach; for(const v of vehicles) if(v.kind===kind && !v.driver && !v.wreck && !v.gone && !v.flooded && v.hp>v.plan.hp*0.45){ const d = flatDist(bot.position,v.pos.x,v.pos.z); if(d<bd && insideBy(mistAt(matchElapsed+8),v.pos.x,v.pos.z)>0 && !bots.some(b=>b!==bot && b.alive && b.mind.trip && b.mind.trip.v===v)){ bd = d; best = v; } }
  return best;
}
function runwayClear(v){ const x = v.pos.x, z = v.pos.z, y = v.pos.y+1.2, a = v.ahead; if(wallHit(x,y,z,x+a.x*42,getGroundY(x+a.x*42,z+a.z*42)+1.6,z+a.z*42)<=1) return false; for(let t=5;t<44;t+=5) if(gridQuery(x+a.x*t,z+a.z*t,5).some(o=>o.height>0.6 && Math.hypot(o.x-x-a.x*t,o.z-z-a.z*t)<o.radius+3)) return false; return !vehicles.some(w=>w!==v && !w.gone && Math.abs((w.pos.x-x)*a.z-(w.pos.z-z)*a.x)<5 && (w.pos.x-x)*a.x+(w.pos.z-z)*a.z>2 && (w.pos.x-x)*a.x+(w.pos.z-z)*a.z<45); }
function walkToCar(bot, m, now){ // true while on the way to it
  const t = m.trip, v = t.v; if(v.driver || v.wreck || v.gone || now-t.since>14 || (m.foe && m.foe.seen && flatDist(bot.position,m.foe.x,m.foe.z)<30)){ m.trip = null; m.nextTrip = now+rand(12,25); return false; }
  if(flatDist(v.pos,m.plan.x??v.pos.x,m.plan.z??v.pos.z)<38 && v.kind==='car'){ m.trip = null; m.nextTrip = now+5; return false; } // not worth it any more
  if(hullGap(v,bot.position.x,bot.position.y+0.4,bot.position.z)<1.5){ m.speed = 0; if(!t.at) t.at = now+rand(0.15,0.4); else if(now>=t.at){ t.x = m.plan.x; t.z = m.plan.z; t.on = now; if(enterVehicle(bot,v)) setOut(bot,m,now); else m.trip = null; } return true; }
  const side = Math.sign((bot.position.x-v.pos.x)*v.left.x+(bot.position.z-v.pos.z)*v.left.z)||1, q = spotOn(v,side*(v.plan.half[0]+0.75),0,v.plan.seat.z); travel(bot,m,q.x,q.y,q.z,RUN_SPEED,now); return true;
}
function newWay(t, v){ // from where the car stands; the first points may lie behind it
  const w = driveWay(v.pos.x,v.pos.z,t.x,t.z); t.i = 0; if(w){ while(t.i<w.length-2 && flatDist(v.pos,w[t.i].x,w[t.i].z)<7) t.i++; } return w;
}
function setOut(bot, m, now){ const t = m.trip, v = t.v; if(v.kind==='plane'){ Object.assign(t,{ until:now+rand(38,75), course:rand(0,6), high:rand(30,44), next:now+rand(6,10), turn:Math.random()<0.5 ? 1 : -1 }); return; } t.way = newWay(t,v); t.tries = 0; if(!t.way) t.done = true; }

/* ---- driving ---- */
function driveBot(bot, m, now, dt){
  const v = bot.ride, t = m.trip || (m.trip = { v, x:0, z:0, done:true }), f = v.far||0, me = v.pos; bot.yaw += turnTo(bot.yaw,v.yaw+m.glance*0.5)*Math.min(1,dt*4); bot.pitch *= 0.9; if(now>m.nextGlance){ m.glance = m.glance ? 0 : rand(-1.2,1.2); m.nextGlance = now+rand(0.5,2.5); }
  v.hand = false; const foe = m.foe && m.foe.seen ? m.foe.f : null;
  if(now>(t.check||0) && !t.done){ // is that still a good place to go to?
    t.check = now+1.6; if(insideBy(mistAt(now+12),t.x,t.z)<6){ const next = mistAt(now+m.early+10), a = rand(0,6.3), r = Math.max(0,next.r*0.5-4)*Math.random(); t.x = next.x+Math.cos(a)*r; t.z = next.z+Math.sin(a)*r; t.way = newWay(t,v); if(!t.way) t.done = true; }
    if(foe && !foe.ride && !foe.air && !t.ram && m.nerve>0.45 && Math.random()<0.55){ const d = flatDist(me,foe.position.x,foe.position.z); if(d>9 && d<46 && !houseAt(foe.position.x,foe.position.z) && Math.abs(foe.position.y-me.y)<5 && Math.abs(turnTo(v.yaw,yawTowards(foe.position.x-me.x,foe.position.z-me.z)))<1.1) t.ram = { f:foe, until:now+rand(2.2,4.5) }; }
  }
  if(v.hp<v.plan.hp*0.24 || v.flooded || v.wreck || (bot.hp<34 && now-m.hurtAt<1)) t.done = true;
  if(t.done){ v.turn = 0; v.gas = f>1.5 ? -1 : f<-1.5 ? 1 : 0; if(Math.abs(f)<(v.hp<v.plan.hp*0.12 ? 12 : 3.5) || now-(t.stop||(t.stop=now))>2.5){ leaveVehicle(bot); m.trip = null; m.nextTrip = now+rand(14,30); } return; }
  if(t.fresh && !(t.back>now)){ t.fresh = false; if(!t.ram) t.way = newWay(t,v) || t.way; }
  let tx, tz, top = v.plan.top;
  if(t.ram){ const r = t.ram.f, d = flatDist(me,r.position.x,r.position.z); tx = r.position.x+r.vel.x*d/Math.max(8,f)*0.8; tz = r.position.z+r.vel.z*d/Math.max(8,f)*0.8;
    if(!r.alive || r.ride || now>t.ram.until || Math.abs(turnTo(v.yaw,yawTowards(tx-me.x,tz-me.z)))>1.2 || houseAt(r.position.x,r.position.z) || wallHit(me.x,me.y+0.8,me.z,r.position.x,r.position.y+0.8,r.position.z)<=1){ t.ram = null; t.check = now+rand(3,7); t.way = newWay(t,v); if(!t.way) t.done = true; return; } }
  else {
    const way = t.way; while(t.i<way.length-1 && (flatDist(me,way[t.i].x,way[t.i].z)<4.5+Math.abs(f)*0.42 || flatDist(me,way[t.i+1].x,way[t.i+1].z)<flatDist(me,way[t.i].x,way[t.i].z))) t.i++;
    const q = way[t.i]; tx = q.x; tz = q.z; if(t.i>=way.length-1 && flatDist(me,tx,tz)<9){ t.done = true; return; }
    let bend = 0, yaw = v.yaw; for(let i=t.i;i<Math.min(way.length-1,t.i+7);i++){ const y = yawTowards(way[i+1].x-way[i].x,way[i+1].z-way[i].z); bend += Math.abs(turnTo(yaw,y))/(1+(i-t.i)*0.25); yaw = y; }
    top = clamp(v.plan.top*(0.93+m.skill*0.1)/(1+bend*1.15),6.5,99); if(way.length-t.i<5) top = Math.min(top,9);
  }
  let turn = turnTo(v.yaw,yawTowards(tx-me.x,tz-me.z));
  // look out for whatever is in the way: trees off the road, people one does not want to hurt, other cars
  const look = 5+Math.abs(f)*0.75, sin = -Math.sin(v.yaw), cos = -Math.cos(v.yaw); let near = look;
  const avoid = (x,z,r)=>{ const ox = x-me.x, oz = z-me.z, along = ox*sin+oz*cos, side = ox*cos-oz*sin; if(along<1 || along>near || Math.abs(side)>r+1.25) return; near = along; turn += (side>0 ? 1 : -1)*0.55*(1-along/look*0.6); top = Math.min(top,Math.max(7,along*1.1)); };
  for(const o of gridQuery(me.x+sin*look*0.5,me.z+cos*look*0.5,look*0.6+2)) if(o.height>0.5) avoid(o.x,o.z,o.radius);
  for(const w of vehicles) if(w!==v && !w.gone && Math.abs(w.pos.x-me.x)<30 && Math.abs(w.pos.z-me.z)<30) avoid(w.pos.x,w.pos.z,2);
  v.turn = clamp(turn*2.1,-1,1); if(f<-0.5) v.turn = -v.turn; if(Math.abs(turn)>0.9) top = Math.min(top,8);
  v.gas = f<top-1 ? 1 : f>top+2.5 ? -0.8 : 0.25;
  if(t.back>now){ v.gas = -1; v.turn = -t.side*(f<0 ? 1 : 0); return; } // out of a corner backwards
  if(now-(t.at||0)>1.1){ if(flatDist(me,t.px??1e9,t.pz??0)<1.3 && now-t.on>2){ t.back = now+rand(1.1,1.9); t.tries++; t.side = t.tries%2 ? Math.sign(turn||1) : -Math.sign(turn||1); if(t.tries>4) t.done = true; t.fresh = true; } t.at = Math.max(now,t.back||0); t.px = me.x; t.pz = me.z; }
}
/* ---- flying ---- */
function flyBot(bot, m, now, dt){
  const v = bot.ride, t = m.trip, me = v.pos, ring = mistAt(now+16); v.trigger = false; v.turn = 0;
  if(v.onGround){ if(!t || t.up || now-t.on>13 || v.hp<v.plan.hp*0.3){ v.gas = -1; v.aimYaw = v.yaw; if(Math.abs(v.far)<4){ leaveVehicle(bot); m.trip = null; m.flies = 0; } return; } v.gas = 1; v.aimYaw = v.yaw; v.aimPitch = 0.12; bot.yaw = v.yaw; return; }
  t.up = true; const ground = Math.max(getGroundY(me.x,me.z),WATER_Y), high = me.y-ground; v.gas = 0.25; bot.yaw = v.yaw; bot.pitch = -v.pitch;
  const leave = now>t.until || v.hp<v.plan.hp*0.34 || ring.r<34;
  if(leave){ // over a good place, high enough: jump
    const far = flatDist(me,ring.x,ring.z), want = yawTowards(ring.x-me.x,ring.z-me.z); v.aimYaw = want; v.aimPitch = high<34 ? 0.3 : 0; v.gas = high<34 ? 1 : 0;
    if((high>26 && far<Math.max(28,ring.r*0.55)) || v.hp<v.plan.hp*0.12 || now>t.until+22){ const q = roamSpot(bot,m,ring); m.trip = null; m.flies = 0; bot.spot = { x:q.x, z:q.z }; leaveVehicle(bot); bot.openAt = rand(18,30); m.nextTrip = now+40; }
    return;
  }
  if(t.f){ // a pass over somebody
    const f = t.f, dx = f.position.x-me.x, dz = f.position.z-me.z, d = Math.hypot(dx,dz), lead = d/190, y = f.position.y+0.9-me.y-1.6;
    t.ex += (-t.ex*0.9+rand(-7,7)*lerp(1.3,0.8,Math.min(1,m.skill)))*dt*3; t.ez += (-t.ez*0.9+rand(-7,7)*lerp(1.3,0.8,Math.min(1,m.skill)))*dt*3;
    const err = turnTo(v.yaw,yawTowards(dx,dz)); if(!f.alive || f.hidden || inTruce(f) || d<34 || high<13 || now>t.next || (d<80 && Math.abs(err)>0.7) || houseAt(f.position.x,f.position.z)){ t.f = null; t.next = now+rand(6,12); t.climb = now+3; }
    else { v.aimYaw = yawTowards(dx+f.vel.x*lead,dz+f.vel.z*lead); v.aimPitch = Math.atan2(y,d); if(d<125 && Math.abs(err)<0.12 && (d<60 || clearShot(me,f))){ v.trigger = true; v.aimAt = (v.aimAt||V3()).set(f.position.x+f.vel.x*lead+t.ex,f.position.y+0.8+t.ez*0.3,f.position.z+f.vel.z*lead+t.ez); } return; }
  }
  // otherwise in wide circles over the island
  const r = clamp(ring.r*0.8,55,165), a = Math.atan2(me.z-ring.z,me.x-ring.x)+t.turn*0.55; v.aimYaw = yawTowards(ring.x+Math.cos(a)*r-me.x,ring.z+Math.sin(a)*r-me.z); v.aimPitch = clamp((t.high-high)*0.022,-0.18,now<(t.climb||0) ? 0.45 : 0.32);
  if(now>t.next && high>20 && now-t.on>7){
    t.next = now+1.2; const seen = allFighters().filter(f=>f!==bot && f.alive && !f.air && !f.hidden && !inTruce(f) && !(f.ride && !f.ride.onGround) && !houseAt(f.position.x,f.position.z)).map(f=>({ f, d:flatDist(me,f.position.x,f.position.z), e:Math.abs(turnTo(v.yaw,yawTowards(f.position.x-me.x,f.position.z-me.z))) })).filter(o=>o.d>70 && o.d<150 && o.e<0.9 && o.f!==t.last && clearShot(me,o.f));
    if(seen.length){ const o = pick(seen); t.f = t.last = o.f; t.ex = rand(-5,5); t.ez = rand(-5,5); t.next = now+7; }
  }
}
function clearShot(from, f){ return wallHit(from.x,from.y,from.z,f.position.x,f.position.y+1.2,f.position.z)>1 && !segHitsObstacle(from.x,from.z,from.y,f.position.x,f.position.z,f.position.y+1.2); }
function rideBot(bot, m, now, dt){ // instead of feet and hands
  if(bot.ride.kind==='car') driveBot(bot,m,now,dt); else flyBot(bot,m,now,dt);
}
// Somebody comes at me in a car: jump aside, if I am quick enough
function dodgeCars(bot, m, now){
  for(const v of vehicles){ const s = v.driver && v.driver!==bot && Math.abs(v.far||0); if(!s || s<7 || v.high>3) continue; const dx = bot.position.x-v.pos.x, dz = bot.position.z-v.pos.z, d = Math.hypot(dx,dz); if(d>s*0.95+3 || d<0.5) continue; const vx = v.vel.x/s, vz = v.vel.z/s, along = dx*vx+dz*vz, side = dx*vz-dz*vx; if(along<0 || Math.abs(side)>2.6) continue;
    if(m.dodge && m.dodge.v===v && now-m.dodge.t<2.5){ if(now<m.dodge.go || m.dodge.miss) return false; } else m.dodge = { v, t:now, go:now+rand(0.12,0.5)*(1.4-Math.min(1,m.skill)), miss:Math.random()>0.45+0.5*m.skill, s:side>=0 ? 1 : -1 };
    if(now<m.dodge.go || m.dodge.miss) return false; m.wishX = vz*m.dodge.s; m.wishZ = -vx*m.dodge.s; m.speed = RUN_SPEED; if(Math.random()<0.2) hop(bot); return true; }
  return false;
}
