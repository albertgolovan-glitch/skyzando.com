/* =======================================================================
   CARS AND PLANES, part 3: driving and flying
   Whoever sits in one has f.ride; the vehicle knows its driver. v.gas -1..1, v.turn -1..1 (to the left), v.hand: hand brake,
   v.aimYaw and v.aimPitch: where a plane should fly (pitch up is positive), v.trigger: fire the guns
======================================================================= */
const G = 9.8*1.9, SIDES = [[1,1],[-1,1],[1,-1],[-1,-1]]; // wheels: left front, right front, left back, right back
for(const key in VEHICLES){ const p = VEHICLES[key]; p.rings = p.kind==='plane' ? [[1.15,0.75],[-0.7,0.7],[-3.1,0.55]] : [[p.front0-0.82,0.80],[(p.front0+p.back0)/2,0.84],[p.back0+0.82,0.80]]; }
const da = V3(), db = V3(), dc = V3(), dq = new THREE.Quaternion(), de = new THREE.Euler(0,0,0,'YXZ');
const inLake = (x,z)=>Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+10;
function carFloor(x, z, y){ const g = getGroundY(x,z); return inLake(x,z) && g<WATER_Y ? g : floorBelow(x,z,y+0.35); }
function depthAt(x, z){ return inLake(x,z) ? Math.max(0,WATER_Y-getGroundY(x,z)) : 0; }
function setQuat(v){ v.quat.setFromEuler(de.set(-v.pitch, v.yaw+Math.PI, v.roll, 'YXZ')); v.up.set(0,1,0).applyQuaternion(v.quat); v.ahead.set(0,0,1).applyQuaternion(v.quat); v.left.set(1,0,0).applyQuaternion(v.quat); }
function spotOn(v, x, y, z, out=V3()){ return out.set(x,y,z).applyQuaternion(v.quat).add(v.pos); } // from the frame of the vehicle to the world
function spotIn(v, p, out=V3()){ return out.copy(p).sub(v.pos).applyQuaternion(dq.copy(v.quat).invert()); }
function speedOf(v){ return v.vel.length(); }
function restVehicle(v){ // stands still on its four wheels
  v.vel.set(0,0,0); for(let i=0;i<3;i++) stand(v, 1); v.high = 0; v.onGround = true;
}
function wheelFloors(v){
  const p = v.plan, sin = Math.sin(v.yaw), cos = Math.cos(v.yaw), h = v.floors || (v.floors = [0,0,0,0]);
  for(let i=0;i<4;i++){ const [l,f] = SIDES[i], along = f>0 ? p.front : p.back, side = p.kind==='plane' && f<0 ? 0 : l*p.track; h[i] = carFloor(v.pos.x-sin*along-cos*side, v.pos.z-cos*along+sin*side, v.pos.y); }
  return h;
}
function stand(v, k){ // the body follows the ground under the wheels. Returns the height the ground gives it
  const p = v.plan, h = wheelFloors(v), back = p.kind==='plane' ? h[2]-0.80 : (h[2]+h[3])/2, front = (h[0]+h[1])/2, wide = p.track*2, long = p.front-p.back;
  const pitch = Math.atan2(front-back,long), roll = Math.atan2(p.kind==='plane' ? h[0]-h[1] : (h[0]+h[2]-h[1]-h[3])/2, wide), y = lerp(front,back,p.front/long); // the origin is between the axles
  if(k>0){ v.pitch += (pitch+(v.dive||0)-v.pitch)*k; v.roll += (clamp(roll,-0.8,0.8)+(v.sway||0)-v.roll)*k; }
  if(k===1) v.pos.y = y;
  setQuat(v);
  for(let i=0;i<4;i++){ const [l,f] = SIDES[i], at = p.kind==='plane' && f<0 ? 0 : l*p.track; v.hang[i] = v.onGround && p.kind==='car' ? clamp(h[i]-(v.pos.y+v.ahead.y*(f>0?p.front:p.back)+v.left.y*at),-0.10,0.13) : p.kind==='car' ? -0.08 : 0; }
  return y;
}
/* ---- bumping into things ---- */
function shove(v, lever, dx, dz, soft=1){ // moves the vehicle out of something it hit `lever` metres ahead of its middle. Returns how fast it hit
  const l = Math.hypot(dx,dz); if(l<1e-6) return 0;
  const nx = dx/l, nz = dz/l; v.pos.x += dx; v.pos.z += dz;
  v.yaw += clamp((v.ahead.z*nx-v.ahead.x*nz)*lever*0.05*Math.min(1,l*14),-0.05,0.05);
  const vn = v.vel.x*nx+v.vel.z*nz; if(vn<0){ v.vel.x -= nx*vn*(1+0.22*soft); v.vel.z -= nz*vn*(1+0.22*soft); return -vn; }
  return 0;
}
function bumpAround(v){
  let hard = 0, x = 0, z = 0; const p = v.plan;
  for(const [lever,r] of p.rings){
    const cx = v.pos.x+v.ahead.x*lever, cz = v.pos.z+v.ahead.z*lever, y = v.pos.y+v.ahead.y*lever; da.set(cx,y,cz);
    const hit = (dx,dz)=>{ const h = shove(v,lever,dx,dz); if(h>hard){ hard = h; x = cx-dx; z = cz-dz; } };
    if(pushOut(da, y+0.05, 1.25, r)) hit(da.x-cx,da.z-cz);
    for(const o of gridQuery(cx,cz,r+3)){
      if(o.height<0.5 || y>o.y+o.height) continue;
      const dx = v.pos.x+v.ahead.x*lever-o.x, dz = v.pos.z+v.ahead.z*lever-o.z, d = Math.hypot(dx,dz)||1e-4, m = o.radius*0.92+r; if(d<m) hit(dx/d*(m-d),dz/d*(m-d));
    }
    for(const w of vehicles){
      if(w===v || w.gone || Math.abs(w.pos.y-v.pos.y)>1.6 || w.pos.distanceToSquared(v.pos)>80) continue;
      for(const [l2,r2] of w.plan.rings){
        const dx = v.pos.x+v.ahead.x*lever-w.pos.x-w.ahead.x*l2, dz = v.pos.z+v.ahead.z*lever-w.pos.z-w.ahead.z*l2, d = Math.hypot(dx,dz)||1e-4, m = r+r2; if(d>=m) continue;
        const nx = dx/d, nz = dz/d, push = m-d, vn = (v.vel.x-w.vel.x)*nx+(v.vel.z-w.vel.z)*nz, mv = v.plan.hp, mw = w.plan.hp*(w.wreck ? 1.6 : 1), share = mw/(mv+mw);
        v.pos.x += nx*push*share; v.pos.z += nz*push*share; w.pos.x -= nx*push*(1-share); w.pos.z -= nz*push*(1-share); w.awake = 2;
        if(vn<0){ const j = -vn*1.25; v.vel.x += nx*j*share; v.vel.z += nz*j*share; w.vel.x -= nx*j*(1-share); w.vel.z -= nz*j*(1-share); w.yaw += clamp((w.ahead.x*nz-w.ahead.z*nx)*l2*vn*-0.004,-0.12,0.12);
          if(-vn>5){ if(-vn>hard){ hard = -vn; x = da.x; z = da.z; } if(!w.wreck) damageVehicle(w,(-vn-4)*7*share*1.4,v.driver); } }
      }
    }
  }
  if(hard>2.5 && matchElapsed-(v.bangAt||-9)>0.22){
    v.bangAt = matchElapsed; const vol = v.driver===player ? 1 : spatialVolume(v.pos); da.set(x,v.pos.y+0.6,z);
    if(vol>0.03) playCrash(vol*clamp(hard/16,0.15,1)); if(hard>5) for(let i=0;i<Math.min(9,hard*0.6);i++) spawnChip(da, i%3 ? 0x8a8a8a : 0xffd27a, rand(-2,2)-v.vel.x*0.1, rand(1,4), rand(-2,2)-v.vel.z*0.1, rand(0.3,0.7), 0.6);
    if(v.driver===player) camShake = Math.max(camShake, clamp(hard/22,0.05,0.8));
    if(hard>7 && !v.wreck){ const who = v.driver; damageVehicle(v,(hard-6)*(v.kind==='plane' ? 16 : 8),null); if(who && who.ride===v && hard>13) applyDamage(who,(hard-12)*1.7,null,'crashed'); }
  }
  return hard;
}
function hitPeople(v){ // whoever stands in the way is pushed aside, or run over
  const speed = Math.hypot(v.vel.x,v.vel.z); if(speed<0.4) return;
  for(const f of allFighters()){
    if(!f.alive || f.ride || (f.air && f.air!=='chute') || Math.abs(f.position.x-v.pos.x)>5 || Math.abs(f.position.z-v.pos.z)>5) continue;
    spotIn(v,da.copy(f.position).setY(f.position.y+0.6),db); const w = v.plan.half[0]+0.42, a = v.plan.front0+0.36, b = v.plan.back0-0.36;
    if(Math.abs(db.x)>w || db.z>a || db.z<b || db.y<-0.9 || db.y>1.5) continue;
    const rel = (v.vel.x-f.vel.x)*v.ahead.x+(v.vel.z-f.vel.z)*v.ahead.z, last = v.hits.get(f)||-9; if(rel*db.z<0 && Math.abs(db.z)>1) continue; // it is driving away from them
    const side = db.x>=0 ? 1 : -1, blow = Math.abs(rel);
    if(blow>5.5 && matchElapsed-last>0.9){
      v.hits.set(f,matchElapsed); const free = inTruce(f) || (v.driver && inTruce(v.driver) && v.driver.air);
      f.vel.x = v.vel.x*0.85+v.left.x*side*3; f.vel.z = v.vel.z*0.85+v.left.z*side*3; f.vy = clamp(3+blow*0.22,3,8); f.grounded = false; f.noFallDamage = true;
      const vol = v.driver===player || f.isPlayer ? 1 : spatialVolume(v.pos); if(vol>0.03) playThud(vol); spawnBurst(f.position.clone().setY(f.position.y+0.8),0xb9a77a,6,0.7); v.vel.multiplyScalar(0.93);
      if(!free && v.driver!==f){ if(v.driver) v.driver.landedAt = -99; applyDamage(f,clamp((blow-4)*4.6,6,98),v.driver,v.kind==='plane' ? 'plane' : 'car'); }
    } else { const push = (w-Math.abs(db.x))*side; f.position.x += v.left.x*push*0.5; f.position.z += v.left.z*push*0.5; pushOut(f.position,f.position.y); if(blow>1){ f.vel.x += v.left.x*side*2; f.vel.z += v.left.z*side*2; } }
  }
}
/* ---- on wheels ---- */
function driveCar(v, dt){
  const p = v.plan, wasY = v.pos.y; setQuat(v);
  let sin = Math.sin(v.yaw), cos = Math.cos(v.yaw), f = -v.vel.x*sin-v.vel.z*cos, s = -v.vel.x*cos+v.vel.z*sin; const f0 = f;
  const road = coverAt(v.pos.x,v.pos.z)>=2, grip = road ? 1 : lerp(0.62,1,p.rough), deep = depthAt(v.pos.x,v.pos.z), dead = v.wreck || v.flooded || !v.driver, gas = dead ? 0 : v.gas, hand = v.hand && !dead || v.wreck;
  const top = p.top*(road ? 1 : lerp(0.66,1,p.rough))*(deep>0.25 ? 0.45 : 1);
  v.steer += (clamp(v.turn,-1,1)*lerp(0.60,0.105,smooth(clamp(Math.abs(f)/24,0,1)))*(dead && !v.driver ? 0 : 1)-v.steer)*(1-Math.exp(-dt*(Math.abs(v.turn)>0.05 ? 7 : 11)));
  if(v.onGround){
    if(gas>0) f += f<-0.5 ? 20*gas*dt : p.power*gas*Math.max(0,1-Math.pow(Math.max(0,f)/top,2))*dt;
    else if(gas<0) f += f>0.6 ? 19*gas*dt : f>-7.5 ? 6.5*gas*dt : 0;
    f -= Math.sign(f)*Math.min(Math.abs(f),((gas ? 0.2 : v.driver ? 2.2 : 5)+(hand ? 9 : 0)+(deep>0.2 ? 5 : 0))*dt); if(f>top) f -= (f-top)*0.8*dt;
    f -= G*v.ahead.y*dt*(Math.abs(f)<0.4 && !gas ? 0 : 0.62); // hills
    const hold = (hand ? 8 : 21)*grip, k = 1-Math.exp(-dt*(hand ? 2.2 : 10)); s -= clamp(s*k,-hold*dt,hold*dt);
    const wheelbase = p.front-p.back, most = (hand ? 25 : 17)*grip/Math.max(4,Math.abs(f)); v.yaw += clamp(f*Math.tan(v.steer)/wheelbase*(hand && Math.abs(f)>5 ? 1.5 : 1),-most,most)*dt;
    v.slip = clamp(Math.max(Math.abs(s)/6-0.25, hand && Math.abs(f)>3 ? 0.7 : 0, gas<0 && f>7 ? 0.6 : 0, gas>0.8 && f<4 && f>0.2 ? 0.35 : 0),0,1);
    v.sway = lerp(v.sway||0, clamp(f*Math.tan(v.steer)/wheelbase*f*0.0042,-0.075,0.075), 1-Math.exp(-dt*7)); v.dive = lerp(v.dive||0, clamp((f-f0)/dt*0.0042,-0.05,0.05), 1-Math.exp(-dt*7));
    v.vel.x = -sin*f-cos*s; v.vel.z = -cos*f+sin*s;
  } else { v.slip = 0; v.yaw += v.steer*0.7*dt; }
  v.spin += f/p.r*dt;
  v.pos.x += v.vel.x*dt; v.pos.z += v.vel.z*dt;
  const d = Math.hypot(v.pos.x,v.pos.z); if(d>ARENA_LIMIT-4){ v.pos.x *= (ARENA_LIMIT-4)/d; v.pos.z *= (ARENA_LIMIT-4)/d; v.vel.multiplyScalar(0.9); }
  bumpAround(v);
  // up and down: it leaves the ground where the ground falls away too fast
  const y = stand(v,0), follow = (y-wasY)/dt, vy = v.vel.y-G*1.25*dt;
  if(v.onGround ? follow-v.vel.y>-52*dt || y-wasY>-0.02 : wasY+vy*dt<=y){
    const land = v.onGround ? 0 : follow-vy; if(!v.onGround){ v.onGround = true; if(land>4){ const vol = v.driver===player ? 1 : spatialVolume(v.pos); if(vol>0.03) playThud(vol*clamp(land/14,0.2,1)); for(let i=0;i<4;i++) spawnPuff(spotOn(v,SIDES[i][0]*p.track,0.1,i<2?p.front:p.back,da),0xb9a77a,rand(0.4,0.7),0.8,rand(-1,1),0.6,rand(-1,1),0.35,2.4); if(v.driver===player) camShake = Math.max(camShake,clamp(land/30,0,0.6)); if(land>15) damageVehicle(v,(land-15)*7,null); } }
    v.pos.y = y; v.vel.y = clamp(follow,-24,13); if(land>4) v.vel.y = Math.min(v.vel.y,1); stand(v, 1-Math.exp(-dt*16)); v.high = 0;
  } else { v.onGround = false; v.vel.y = vy; v.pos.y += vy*dt; v.high = v.pos.y-y; v.pitch += (clamp(vy*0.02,-0.4,0.3)-v.pitch)*dt*0.9; v.roll *= 1-dt*0.6; setQuat(v); }
  if(deep>0.95 && v.pos.y<WATER_Y-0.7 && !v.flooded && !v.wreck){ v.flooded = true; spawnBurst(v.pos.clone().setY(WATER_Y),0xbfe6ff,20,1); if(v.driver===player) note('The engine is flooded'); }
  if(deep>0.3 && Math.abs(f)>4 && Math.random()<0.5) spawnPuff(da.set(v.pos.x+v.ahead.x*1.4,WATER_Y+0.2,v.pos.z+v.ahead.z*1.4),0xd8ecf6,rand(0.5,1),0.6,rand(-2,2),rand(1,3),rand(-2,2),0.5,2);
  for(const pad of launchPads) if(Math.hypot(pad.x-v.pos.x,pad.z-v.pos.z)<(pad.radius||3.2) && Math.abs(v.pos.y-pad.y)<2 && !(pad.cooldown>0) && v.driver){ pad.cooldown = 1.4; v.vel.y = 21; v.vel.x *= 1.15; v.vel.z *= 1.15; v.onGround = false; v.pos.y += 0.4; spawnBurst(v.pos.clone(),0x9be8ff,16,1.3); if(v.driver===player){ playSwoosh(1); track('pad'); } }
  v.far = f;
  if(v.onGround && !road && Math.abs(f)>7 && Math.random()<Math.abs(f)*0.018*(p.r*2.6)) dustFrom(v, Math.random()<0.5 ? 2 : 3, 0.24);
  if(v.slip>0.4 && v.onGround && Math.random()<v.slip*0.8) dustFrom(v, 2+(Math.random()*2|0), 0.36);
}
const DUST = [0xb7a37c,0xe9f0f6,0xb7a37c,0xa88a5e,0xdcb878];
function dustFrom(v, i, o){ const p = v.plan; spawnPuff(spotOn(v,SIDES[i][0]*p.track,0.12,(i<2?p.front:p.back)-0.2,da), coverAt(v.pos.x,v.pos.z)===3 ? 0xcfcac0 : DUST[worldAt(v.pos.x,v.pos.z)], rand(0.35,0.75), rand(0.6,1.3), v.vel.x*0.12+rand(-0.5,0.5), rand(0.3,1), v.vel.z*0.12+rand(-0.5,0.5), o, 3); }

/* ---- in the air ---- */
const LIFTOFF = 16.5, CEILING = 150;
function skyline(x, z){ // the top of whatever stands there: ground, water, trees and roofs
  let y = getGroundY(x,z); if(inLake(x,z)) y = Math.max(y,WATER_Y);
  for(const o of gridQuery(x,z,5)) if(Math.hypot(o.x-x,o.z-z)<o.radius+4.5) y = Math.max(y,o.y+o.height-3.5);
  for(const h of houses){ const r = h.plan.reach+3; if(Math.abs(h.x-x)<r && Math.abs(h.z-z)<r) y = Math.max(y,h.y+h.plan.box.y1-3.5); }
  return y;
}
function flyPlane(v, dt){
  const p = v.plan, dead = v.wreck || v.flooded, crewed = !!v.driver && !dead, gas = crewed ? v.gas : 0, old = dc.copy(v.pos); setQuat(v);
  const ground = getGroundY(v.pos.x,v.pos.z), floor = inLake(v.pos.x,v.pos.z) ? Math.max(ground,WATER_Y) : ground;
  if(v.onGround){ // on its wheels
    let sin = Math.sin(v.yaw), cos = Math.cos(v.yaw), f = -v.vel.x*sin-v.vel.z*cos, s = -v.vel.x*cos+v.vel.z*sin;
    if(gas>0) f += 8.6*gas*Math.max(0,1-f/46)*dt; else if(gas<0) f += f>0.3 ? 11*gas*dt : f>-2.5 ? 3*gas*dt : 0;
    f -= Math.sign(f)*Math.min(Math.abs(f),(crewed ? (gas ? 0.3 : 1.6) : 5)*dt); f -= G*v.ahead.y*dt*(Math.abs(f)<0.4 && !gas ? 0 : 0.35); s *= Math.exp(-dt*7);
    const err = crewed ? clamp(turnTo(v.yaw,v.aimYaw)*2.4,-1,1) : 0; v.yaw += clamp(err,-1,1)*clamp(f/5,-0.4,1)*lerp(1.25,0.7,clamp(f/20,0,1))*dt; v.steer += (err*0.4-v.steer)*(1-Math.exp(-dt*8));
    v.vel.set(-sin*f-cos*s,v.vel.y,-cos*f+sin*s); v.spin += f/p.r*dt; v.pos.x += v.vel.x*dt; v.pos.z += v.vel.z*dt; v.sway = v.dive = 0;
    const hard = bumpAround(v); if(hard>9 && crewed) return crashPlane(v,hard);
    const y = stand(v,0), fall = v.pos.y-y; if(fall>0.5 && f<LIFTOFF){ v.vel.y -= G*dt; v.pos.y += v.vel.y*dt; if(v.pos.y<y) v.pos.y = y; } else { v.pos.y = y; v.vel.y = 0; }
    const tail = smooth(clamp((f-6)/7,0,1))*0.20; v.dive = -tail; stand(v,1-Math.exp(-dt*9)); v.high = 0; v.far = f; // the tail comes up
    if(crewed && f>LIFTOFF && gas>=0 && (gas>0 || v.aimPitch>0.05 || fall>0.4)){ v.onGround = false; v.pitch = Math.max(v.pitch,0.06); v.pos.y += 0.06; v.speed = f; v.climb = 1.6; if(v.driver===player) track('fly'); }
    if(crewed && depthAt(v.pos.x,v.pos.z)>1) v.flooded = true;
    if(Math.abs(f)>6 && Math.random()<0.25) dustFrom(v,0,0.2);
    v.revs += ((dead ? 0 : crewed ? 0.45+Math.max(0,gas)*0.55 : 0)-v.revs)*(1-Math.exp(-dt*1.6));
    return;
  }
  // flying: it goes where its pilot looks
  const high = v.pos.y-floor, out = Math.hypot(v.pos.x,v.pos.z), stall = clamp((15-v.speed)/5,0,1); v.high = high; v.climb = Math.max(0,(v.climb||0)-dt);
  let want = crewed ? v.aimYaw : v.yaw, up = crewed ? clamp(v.aimPitch,-1.05,0.95) : -0.22;
  if(out>WORLD.spawnRadius+4 && crewed && v.vel.x*v.pos.x+v.vel.z*v.pos.z>0){ want = Math.atan2(v.pos.x,v.pos.z); v.turned = matchElapsed; } // the mountains are the end of the world: turn back
  if(crewed){
    const land = gas<0 && v.speed<27; up = Math.min(up,(CEILING-v.pos.y)*0.05);
    if(up>-0.16 && !land){ // do not fly into a hill by accident
      let need = -1; for(const t of [0.35,0.7,1.1,1.6,2.2]) need = Math.max(need,Math.atan2(skyline(v.pos.x+v.vel.x*t,v.pos.z+v.vel.z*t)+7-v.pos.y,v.speed*t+4));
      up = Math.max(up,Math.min(0.75,need));
    }
    if(v.climb>0) up = Math.max(up,0.17);
  }
  up = lerp(up,-0.5,stall);
  const agile = clamp(v.speed/30,0.45,1), rate = clamp(turnTo(v.yaw,want)*2.3,-1.25,1.25)*agile; v.rate = lerp(v.rate||0,rate,1-Math.exp(-dt*5));
  v.yaw += v.rate*dt; v.pitch += clamp((up-v.pitch)*2.6,-1.15,1.15)*agile*dt; v.roll += ((crewed ? clamp(-v.rate*0.95,-1.1,1.1) : clamp(v.roll*1.5,-1,1)||0.1)-v.roll)*(1-Math.exp(-dt*(crewed ? 4.5 : 0.35)));
  const cruise = crewed ? (gas>0 ? lerp(31,43,gas) : lerp(31,17,-gas)) : 20; v.speed += (cruise-v.speed)*(1-Math.exp(-dt*(gas ? 0.75 : 0.45)))-Math.sin(v.pitch)*7*dt; v.speed = clamp(v.speed,9,58);
  setQuat(v); v.vel.copy(v.ahead).multiplyScalar(v.speed); v.vel.y -= stall*7; v.far = v.speed; v.steer = 0;
  v.pos.addScaledVector(v.vel,dt); v.revs += ((dead ? 0 : crewed ? clamp(v.speed/44,0.55,1) : 0.1)-v.revs)*(1-Math.exp(-dt*2));
  // what is in the way?
  const nose = spotOn(v,0,1.1,1.6,da); let hit = null;
  if(high<34){
    if(wallHit(old.x,old.y+1.1,old.z,nose.x,nose.y,nose.z)<=1) hit = 'wall';
    else if(v.pos.y-ground<17) for(const o of gridQuery(v.pos.x,v.pos.z,5)){ const dx = o.x-v.pos.x, dz = o.z-v.pos.z; if(o.height>0.9 && Math.hypot(dx,dz)<o.radius+1.5 && v.pos.y+0.5<o.y+o.height*0.92) hit = 'tree'; }
    for(const w of vehicles) if(w!==v && !w.gone && w.pos.distanceToSquared(v.pos)<9){ hit = 'vehicle'; if(!w.wreck) damageVehicle(w,170,v.driver); }
  }
  if(hit) return crashPlane(v,v.speed);
  const now = getGroundY(v.pos.x,v.pos.z);
  if(inLake(v.pos.x,v.pos.z) && v.pos.y<WATER_Y+0.2 && now<WATER_Y){ spawnBurst(v.pos.clone().setY(WATER_Y),0xbfe6ff,40,1.6); return crashPlane(v,v.speed); }
  if(v.climb>0.7 && v.pos.y<now+0.15){ v.pos.y = now+0.15; v.pitch = Math.min(0.5,v.pitch+0.8*dt); } // still leaving the runway
  else if(v.pos.y<=now+0.02){
    const e = 1.5, gx = (getGroundY(v.pos.x+e,v.pos.z)-getGroundY(v.pos.x-e,v.pos.z))/(2*e), gz = (getGroundY(v.pos.x,v.pos.z+e)-getGroundY(v.pos.x,v.pos.z-e))/(2*e), l = Math.hypot(gx,1,gz), sink = -(v.vel.x*-gx+v.vel.y-v.vel.z*gz)/l;
    if(sink>10.5 || v.pitch<-0.55 || Math.abs(v.roll)>0.95 || !crewed) return crashPlane(v,Math.max(12,sink*1.4));
    v.onGround = true; v.pos.y = now; v.vel.y = 0; v.high = 0; const vol = v.driver===player ? 1 : spatialVolume(v.pos); if(vol>0.03) playThud(vol*0.6); if(v.driver===player) camShake = Math.max(camShake,clamp(sink/20,0.05,0.5)); for(let i=0;i<6;i++) dustFrom(v,i%2,0.4);
  }
}
function crashPlane(v, hard){
  const who = v.driver; v.vel.multiplyScalar(0.25); v.vel.y = Math.min(0,v.vel.y); const g = getGroundY(v.pos.x,v.pos.z); v.pos.y = Math.max(v.pos.y,g);
  const by = v.lastBy && matchElapsed-v.lastBy.t<9 ? v.lastBy.f : null;
  if(who){ leaveVehicle(who,true); if(who.alive) applyDamage(who,clamp(hard*2.1,22,58),by && by!==who ? by : null,'crashed'); }
  v.hp = 0; explodeVehicle(v, by, who);
}
function fallDown(v, dt){ // a wreck in the air
  v.vel.y -= G*dt; v.vel.x *= 1-0.25*dt; v.vel.z *= 1-0.25*dt; v.pos.addScaledVector(v.vel,dt); v.pitch = Math.max(-1.1,v.pitch-0.5*dt); v.roll += (v.roll>=0 ? 1 : -1)*0.8*dt; setQuat(v);
  if(Math.random()<0.7) spawnPuff(da.copy(v.pos),Math.random()<0.4 ? 0xff9a3a : 0x2a2624,rand(0.8,1.5),rand(0.8,1.6),rand(-1,1),rand(0.5,2),rand(-1,1),0.6,2.2);
  const g = getGroundY(v.pos.x,v.pos.z); v.high = v.pos.y-g; if(v.pos.y<=g){ v.onGround = true; v.pos.y = g; v.vel.set(0,0,0); v.pitch = clamp(v.pitch,-0.3,0.2); v.roll = clamp(v.roll,-0.5,0.5); stand(v,0.7); blast(v.pos,3.5,20,null,v); }
}

/* ---- damage ---- */
function damageVehicle(v, amount, source, at){
  if(v.wreck || v.gone || amount<=0) return;
  v.hp -= amount; v.awake = 3; if(source && source!==v.driver){ v.lastBy = { f:source, t:matchElapsed }; if(source.isPlayer && amount>=1){ showHitmarker(); spawnDamageNumber(at || spotOn(v,0,1.2,0), amount, true); } if(v.driver && v.driver.mind) botHurt(v.driver,source); if(v.driver) v.driver.landedAt = -99; }
  if(v.hp<=0){ v.hp = 0; explodeVehicle(v, source || (v.lastBy && matchElapsed-v.lastBy.t<8 ? v.lastBy.f : null)); }
}
function blast(pos, reach, damage, source, from, spare){
  const at = pos.clone(); at.y += 0.8; const vol = clamp(1-pos.distanceTo(player.position)/230,0,1); if(vol>0.02) playBlast(vol*(damage>40 ? 1 : 0.6));
  const n = damage>40 ? 1 : 0.6;
  for(let i=0;i<24*n;i++) spawnPuff(at, pick([0xffe6a8,0xffc04a,0xff9a3a,0xff6a1e]), rand(1.5,3.2)*n, rand(0.3,0.75), rand(-6,6)*n, rand(0,8)*n, rand(-6,6)*n, 0.95, 1.6);
  for(let i=0;i<16*n;i++) spawnPuff(at, pick([0x2a2624,0x3a3431,0x1c1a19,0x55504b]), rand(1.6,3.2)*n, rand(1.4,3.2), rand(-2.6,2.6), rand(1.5,6), rand(-2.6,2.6), 0.7, 2.4);
  for(let i=0;i<22*n;i++) spawnChip(at, pick([0x2b2b2d,0x5a4a3a,0xffb14a,0x8a8a8a]), rand(-9,9), rand(3,13), rand(-9,9), rand(0.5,1.6), rand(0.7,1.5));
  const near = pos.distanceTo(player.position); if(near<40) camShake = Math.max(camShake,(1-near/40)*0.8);
  for(const f of allFighters()){
    if(!f.alive || f===spare || f.ride===from) continue; const d = f.position.distanceTo(pos); if(d>=reach || wallHit(at.x,at.y,at.z,f.position.x,f.position.y+1.1,f.position.z)<=1) continue;
    if(inTruce(f)) continue; const k = 1-d/reach, dx = f.position.x-pos.x, dz = f.position.z-pos.z, l = Math.hypot(dx,dz)||1; if(!f.ride && !f.air){ f.vel.x += dx/l*k*11; f.vel.z += dz/l*k*11; f.vy = Math.max(f.vy,k*7); f.grounded = false; f.noFallDamage = true; }
    applyDamage(f, damage*(0.25+0.75*k), source && source!==f ? source : null, 'blast');
  }
  for(const w of vehicles) if(w!==from && !w.wreck && !w.gone){ const d = w.pos.distanceTo(pos); if(d<reach+1.5) damageVehicle(w, damage*1.8*(1-d/(reach+1.5)), source); }
}
function explodeVehicle(v, source, spare){
  if(v.wreck) return; v.wreck = true; v.hp = 0; v.burnt = 1; v.smoke = 26; v.trigger = false; v.awake = 30;
  const who = v.driver;
  if(who){ leaveVehicle(who,true); if(who.alive && !spare){ who.noFallDamage = true; applyDamage(who, who.air ? 12 : 42, source && source!==who ? source : null, 'blast'); } }
  blast(v.pos, 6.5, 66, source, v, spare || who);
  if(!v.onGround && v.kind==='plane') v.falling = true; else if(v.onGround) v.vel.y = 0;
}

/* ---- getting in and out ---- */
function hullGap(v, x, y, z){ // how far a point is from the body of a vehicle, looking from above; Infinity on another level
  spotIn(v,da.set(x,y,z),db); if(db.y<-1.8 || db.y>2.3) return Infinity;
  const w = v.plan.half[0], a = v.kind==='plane' ? 0.9 : v.plan.front0, b = v.kind==='plane' ? -1.9 : v.plan.back0; return Math.hypot(Math.max(0,Math.abs(db.x)-w),Math.max(0,db.z-a,b-db.z));
}
function vehicleFor(f, reach=1.9){ // the free one next to them
  let best = null, bd = reach; if(f.air || f.ride) return null;
  for(const v of vehicles){ if(v.gone || v.wreck || v.flooded || v.driver || Math.abs(v.pos.x-f.position.x)>7 || Math.abs(v.pos.z-f.position.z)>7 || speedOf(v)>7) continue; const d = hullGap(v,f.position.x,f.position.y+0.4,f.position.z); if(d<bd){ bd = d; best = v; } }
  return best;
}
function enterVehicle(f, v){
  if(v.driver || v.wreck || v.gone || f.ride || f.air || !f.alive) return false;
  f.ride = v; v.driver = f; v.awake = 5; v.gas = v.turn = 0; v.hand = v.trigger = false; v.aimYaw = v.yaw; v.aimPitch = 0; v.heat = 0; v.since = matchElapsed;
  f.charging = false; f.swingActive = false; f.moving = f.sprinting = false; f.hidden = false; f.inBush = null; f.stepLag = 0; armed(f.rig,false); f.rig.userData.shadowBlob.visible = false; f.rig.userData.soft.sit = undefined;
  const vol = f.isPlayer ? 1 : spatialVolume(v.pos); if(vol>0.03){ playDoor(vol); playStarter(vol); }
  if(f.isPlayer){ zoomed = false; f.yaw = v.yaw; f.pitch = v.kind==='plane' ? 0.04 : 0.14; lookedAt = -9; document.body.classList.add('riding'); document.body.classList.toggle('flying',v.kind==='plane'); releaseTouches(); hintUntil = matchElapsed+9; }
  seatRider(f,v); return true;
}
function leaveVehicle(f, thrown=false){
  const v = f.ride; if(!v) return; const p = v.plan, high = v.pos.y-getGroundY(v.pos.x,v.pos.z), y = v.pos.y;
  f.ride = null; v.driver = null; v.gas = v.turn = 0; v.hand = v.trigger = false; v.awake = 6; f.headroom = 9;
  const flying = !v.onGround && high>9, seat = spotOn(v,p.seat.x,p.seat.y,p.seat.z), out = [[p.half[0]+0.6,p.seat.z],[-p.half[0]-0.6,p.seat.z],[p.half[0]+0.6,p.back0+0.4],[-p.half[0]-0.6,p.back0+0.4],[0,p.back0-0.7],[0,p.front0+0.7]];
  let at = null;
  if(!flying) for(const [x,z] of out){ const q = spotOn(v,x,0.3,z), g = floorBelow(q.x,q.z,q.y+0.8); if(Math.abs(g-q.y)>1.6 || wallHit(seat.x,seat.y+0.5,seat.z,q.x,Math.max(q.y,g)+0.7,q.z)<=1) continue; const c = da.set(q.x,g,q.z).clone(); if(pushOut(c,g) && c.distanceTo(q)>1) continue; if(gridQuery(c.x,c.z,2).some(o=>Math.hypot(o.x-c.x,o.z-c.z)<o.radius+0.35)) continue; at = c.setY(v.onGround ? g : Math.max(g,q.y)); break; }
  if(!at){ at = spotOn(v,flying ? p.half[0]+1.2 : 0,flying ? 0.4 : p.half[2]+0.4,flying ? -1.4 : p.seat.z); at.y = Math.max(at.y,floorBelow(at.x,at.z,at.y+0.4)); }
  f.position.copy(at); f.vel.x = v.vel.x*0.8; f.vel.z = v.vel.z*0.8; f.vy = v.onGround ? 0 : Math.max(v.vel.y,-6)+(thrown ? 4 : 2); f.grounded = false; f.noFallDamage = true; f.yaw = f.isPlayer ? f.yaw : v.yaw;
  const r = f.rig; r.rotation.set(0,f.yaw+Math.PI,0); r.position.copy(f.position); r.userData.shadowBlob.visible = true; r.userData.soft.sit = undefined; armed(r,true); r.userData.fresh = true;
  if(flying){ f.air = 'fall'; f.again = true; f.openAt = rand(26,42); f.spot = f.spot || { x:f.position.x, z:f.position.z }; }
  if(f.isPlayer){ document.body.classList.remove('riding','flying'); document.body.classList.toggle('dropping',flying); f.pitch = clamp(f.pitch,-0.3,0.5); releaseTouches(); if(flying) playSwoosh(0.8); else playDoor(0.8); refreshPlayerVisual(); }
  else if(f.mind){ f.mind.nextThink = matchElapsed; f.mind.trip = null; f.mind.way.plan = null; }
}
function seatRider(f, v){ // the person goes where the seat goes
  const s = v.plan.seat; spotOn(v,s.x,s.y-0.5,s.z,f.position); f.vel.x = v.vel.x; f.vel.z = v.vel.z; f.vy = 0; f.grounded = true; f.headroom = 1.4; f.moving = f.sprinting = false;
  spotOn(v,s.x,0,s.z,f.rig.position); f.rig.quaternion.copy(v.quat);
}
/* ---- a person at the wheel ---- */
const helmQ = new THREE.Quaternion(), helmP = V3();
function poseRiding(f, dt){
  const v = f.ride, p = v.plan, s = p.seat, u = f.rig.userData, b = u.bones, soft = u.soft, away = f.rig.position.distanceToSquared(camera.position); showBody(u, away);
  spotOn(v,s.x,0,s.z,f.rig.position); f.rig.quaternion.copy(v.quat); if(away>110*110 && soft.sit) return; soft.sit = true;
  const look = easeTo(soft,'look',clamp(turnTo(v.yaw,f.yaw),-1.2,1.2)*(f.isPlayer && v.kind==='car' ? 0.8 : 1),dt,6), nod = easeTo(soft,'nods',f.isPlayer ? clamp(f.pitch*0.5,-0.4,0.3) : 0,dt,6), shake = Math.sin(idleTime*31+u.own*9)*0.004*clamp(Math.abs(v.far||0)/8,0,1), side = easeTo(soft,'g',clamp((v.sway||0)*2.2,-0.16,0.16),dt,5);
  b.hips.position.set(0,s.y+0.085+shake,-0.03); b.hips.rotation.set(-s.lean,0,side*0.3,'YXZ'); b.spine.rotation.set(0.05,look*0.08,side*0.4,'YXZ'); b.chest.rotation.set(0.06,look*0.12,side*0.3,'YXZ'); b.neck.rotation.set(s.lean*0.4+nod*0.4,look*0.36,-side*0.5,'YXZ'); b.head.rotation.set(s.lean*0.3+nod*0.5-0.03,look*0.42,-side*0.5,'YXZ');
  hipsQ.copy(b.hips.quaternion); b.hips.updateMatrix(); hipsInv.copy(b.hips.matrix).invert(); const press = easeTo(soft,'press',Math.max(0,v.gas),dt,9), [ahead,foot] = s.feet;
  plantFoot(b,'R',-0.115,foot,ahead,-0.55+press*0.3,-0.10); plantFoot(b,'L',0.135,foot,ahead-0.05,-0.5,0.12); frameOfChest(b);
  if(p.helm.stick){ // stick in the right hand, throttle in the left
    gp.set(-0.02+clamp((v.rate||0)*-0.05,-0.05,0.05),p.helm.p[1],p.helm.p[2]-s.z-0.02); el.set(-0.30,s.y+0.1,0); handAround(upAxis,el,gp,gq); hold(b,'R',gp,gq,POLE.toolR); gp.set(0.24,p.helm.p[1]+0.02,p.helm.p[2]-s.z+0.04); el.set(0.34,s.y+0.1,0); handAround(upAxis,el,gp,gq); hold(b,'L',gp,gq,POLE.toolL);
  } else {
    helmQ.setFromEuler(de.set(-p.helm.tilt,Math.PI,0,'YXZ')); helmP.set(...p.helm.p); helmP.x -= s.x; helmP.z -= s.z; const turn = clamp(v.steer*3.2,-1.1,1.1);
    for(const [side,sg] of [['R',-1],['L',1]]){ const a = (sg>0 ? Math.PI-0.25 : 0.25)+turn*0.85; gp.set(Math.cos(a)*p.helm.r,Math.sin(a)*p.helm.r,0).applyQuaternion(helmQ).add(helmP); ax.set(-Math.sin(a)*-sg,Math.cos(a)*-sg,0).applyQuaternion(helmQ); el.set(sg*0.30,s.y+0.22,0.06); handAround(ax,el,gp,gq); hold(b,side,gp,gq,sg>0 ? POLE.toolL : POLE.toolR); }
  }
  smallBones(b); if(away<200) liveFace(u,dt);
}
/* ---- vehicles in the way: of people, of shots and of sight ---- */
function besideVehicles(f){ // nobody walks through a car; one can stand on top of it
  const p = f.position;
  for(const v of vehicles){
    if(v.gone || Math.abs(v.pos.x-p.x)>5.5 || Math.abs(v.pos.z-p.z)>5.5 || Math.abs(v.pos.y-p.y)>4) continue;
    const inv = dq.copy(v.quat).invert();
    for(const [hw,y0,y1,z0,z1] of v.plan.hull){
      if(v.kind==='plane' && hw<0.1) continue; db.copy(p).sub(v.pos).applyQuaternion(inv); const m = 0.33; if(Math.abs(db.x)>=hw+m || db.z<=z0-m || db.z>=z1+m || db.y>y1+0.03 || db.y+1.5<y0) continue;
      if(db.y>y1-0.42 && f.vy<=0.1){ db.y = y1; dc.copy(db).applyQuaternion(v.quat).add(v.pos); if(dc.y>=p.y-0.02){ p.y = dc.y; f.vy = 0; f.grounded = true; f.headroom = 9; } continue; } // on top
      if(db.y+1.2<y0) continue;
      const l = hw+m-db.x, r = db.x+hw+m, a = z1+m-db.z, b = db.z-z0+m, k = Math.min(l,r,a,b); da.set(k===l ? l : k===r ? -r : 0,0,k===a ? a : k===b ? -b : 0).applyQuaternion(v.quat); da.y = 0;
      p.x += da.x; p.z += da.z; const n = da.length()||1, vn = (f.vel.x*da.x+f.vel.z*da.z)/n; if(vn<0){ f.vel.x -= da.x/n*vn; f.vel.z -= da.z/n*vn; }
    }
  }
}
function vehicleHit(v, a, b){ // how far along a..b (0..1) the line meets this vehicle, 2 if it misses
  const mx = (a.x+b.x)/2-v.pos.x, my = (a.y+b.y)/2-v.pos.y, mz = (a.z+b.z)/2-v.pos.z, h = Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/2+v.plan.reach; if(mx*mx+my*my+mz*mz>h*h) return 2;
  spotIn(v,a,da); spotIn(v,b,db); let best = 2;
  for(const [hw,y0,y1,z0,z1] of v.plan.hull){
    let t0 = 0, t1 = 1; for(const [o,d,lo,hi] of [[da.x,db.x-da.x,-hw,hw],[da.y,db.y-da.y,y0,y1],[da.z,db.z-da.z,z0,z1]]){ if(Math.abs(d)<1e-9){ if(o<lo || o>hi){ t1 = -1; break; } } else { let p = (lo-o)/d, q = (hi-o)/d; if(p>q)[p,q] = [q,p]; t0 = Math.max(t0,p); t1 = Math.min(t1,q); if(t0>t1) break; } }
    if(t0<=t1 && t0<best) best = t0;
  }
  return best;
}
const sightA = V3(), sightB = V3();
function vehicleBetween(ax, ay, az, bx, by, bz){ // a parked car hides whoever crouches behind it
  sightA.set(ax,ay,az); sightB.set(bx,by,bz); return vehicles.some(v=>!v.gone && !v.driver && v.kind==='car' && vehicleHit(v,sightA,sightB)<=1);
}
/* ---- guns ---- */
function fireGuns(v, dt){
  v.heat = Math.max(0,(v.heat||0)-dt*0.34); if(v.hot && v.heat<0.35) v.hot = false; v.next = Math.max(0,(v.next||0)-dt);
  const f = v.driver; if(!f || !v.trigger || v.hot || v.next>0 || v.wreck) return;
  v.next = 0.075; v.heat += 0.036; if(v.heat>=1) v.hot = true; v.side = -(v.side||1);
  const from = spotOn(v,0.135*v.side,1.70,0.75), to = f.isPlayer ? aimDirOf(f).multiplyScalar(chase.dist+130).add(camera.position) : v.aimAt ? v.aimAt.clone() : from.clone().addScaledVector(v.ahead,120), dir = to.sub(from).normalize();
  if(dir.dot(v.ahead)<0.94) dir.lerp(v.ahead,1-(dir.dot(v.ahead)<0.6 ? 0 : 0.75)).normalize(); // the guns only turn a little
  spawnProjectile('rifle', f.id, from, jitterDir(dir,0.012).multiplyScalar(190).addScaledVector(v.vel,0.4), 7, 3); spawnPuff(from.addScaledVector(v.ahead,0.7),0xffd27a,0.35,0.07,v.vel.x,v.vel.y,v.vel.z,0.9,1.2);
  const vol = f.isPlayer ? 0.5 : spatialVolume(v.pos)*0.55; if(vol>0.03) playRattle(vol); f.lastShotAt = matchElapsed; f.noise = 125; f.landedAt = -99;
}
/* ---- every step ---- */
let driven = 0, camShake = 0, lookedAt = -9, hintUntil = -9;
function helmInput(v){ // the player's hands
  let turn = (keys['KeyA']||keys['ArrowLeft'] ? 1 : 0)-(keys['KeyD']||keys['ArrowRight'] ? 1 : 0), gas = (keys['KeyW']||keys['ArrowUp'] ? 1 : 0)-(keys['KeyS']||keys['ArrowDown'] ? 1 : 0);
  if(Math.hypot(stick.x,stick.y)>0.15){ turn = -clamp(stick.x*1.25,-1,1); gas = Math.abs(stick.y)<0.2 ? 0 : clamp(-stick.y*1.5,-1,1); if(v.kind==='car' && gas===0 && Math.abs(stick.x)>0.5) gas = 0.35; }
  v.turn = turn; v.gas = gas; v.hand = !!keys['Space'] && v.kind==='car'; v.trigger = v.kind==='plane' && (player.trigger || !!keys['Space']);
}
function ridePlayer(dt){
  const v = player.ride; helmInput(v); player.charging = false;
  if(v.kind==='plane'){
    if(v.turn) player.yaw += v.turn*(v.onGround ? 1.1 : 1.0)*dt;
    const far = turnTo(v.yaw,player.yaw); if(Math.abs(far)>1.9) player.yaw = v.yaw+Math.sign(far)*1.9; // one cannot look out over the tail for ever
    if(v.turned && matchElapsed-v.turned<0.1) player.yaw += clamp(turnTo(player.yaw,Math.atan2(v.pos.x,v.pos.z)),-1.3*dt,1.3*dt);
    v.aimYaw = player.yaw; v.aimPitch = -player.pitch;
  } else if(matchElapsed-lookedAt>1.1 && Math.abs(v.far||0)>2.5){ // the view swings back behind the car
    const k = 1-Math.exp(-dt*2.6*clamp(Math.abs(v.far)/9,0.3,1)); player.yaw += turnTo(player.yaw,v.yaw)*k; player.pitch += (0.13-player.pitch)*k;
  }
  if(v.kind==='car'){ driven += Math.abs(v.far||0)*dt; if(driven>=5){ driven -= 5; track('drive',5); } }
}
function updateVehicles(dt){
  if(NAV.row<NAV.n) rowOfRoads();
  for(const v of vehicles){
    if(v.gone) continue;
    if(v.driver && !v.driver.alive){ v.driver = null; }
    if(v.driver || speedOf(v)>0.25 || !v.onGround || v.falling) v.awake = Math.max(v.awake||0,1); v.awake = (v.awake||0)-dt;
    if(v.awake>0){
      if(v.falling){ fallDown(v,dt); if(v.onGround) v.falling = false; }
      else if(v.kind==='car') driveCar(v,dt); else flyPlane(v,dt);
      if(v.kind==='car') v.revs += ((v.driver && !v.flooded ? 0.22+0.78*clamp(Math.abs(v.far||0)/v.plan.top,0,1)+(v.gas>0 ? 0.10 : 0) : 0)-v.revs)*(1-Math.exp(-dt*6));
      hitPeople(v); if(v.kind==='plane' && !v.wreck) fireGuns(v,dt);
      if(!v.driver && speedOf(v)<0.3 && v.onGround && !v.wreck) v.vel.multiplyScalar(0.8);
    }
    const part = v.hp/v.plan.hp; v.puffed = (v.puffed||0)-dt;
    if(v.flooded && !v.wreck){ if(v.puffed<0){ v.puffed = 0.4; spawnPuff(spotOn(v,0,1,v.plan.front0-0.4,da),0xdfe8ea,0.5,1.2,0,1.2,0,0.4,2); } }
    else if(!v.wreck && part<0.4 && v.puffed<0){
      v.puffed = part<0.15 ? 0.07 : 0.16; const hot = part<0.15; spotOn(v,rand(-0.25,0.25),v.kind==='plane' ? 1.5 : 1.0,v.plan.front0-(v.kind==='plane' ? 0.2 : 0.7),da); spawnPuff(da, hot && Math.random()<0.55 ? pick([0xff8a2a,0xffc04a]) : hot ? 0x24211f : 0x8d8a86, rand(0.35,0.7), rand(0.7,1.5), rand(-0.3,0.3)+v.vel.x*0.3, rand(1.2,2.4), rand(-0.3,0.3)+v.vel.z*0.3, hot ? 0.75 : 0.42, 2.2);
      if(hot){ v.hp -= v.plan.hp*0.0016; if(v.hp<=0) damageVehicle(v,1,null); }
    } else if(v.wreck && v.smoke>0){ v.smoke -= dt; if(v.puffed<0){ v.puffed = 0.13; spawnPuff(spotOn(v,rand(-0.4,0.4),0.9,rand(v.plan.back0*0.5,v.plan.front0*0.7),da), v.smoke>12 && Math.random()<0.4 ? 0xff8a2a : 0x2a2725, rand(0.5,1), rand(1.2,2.4), rand(-0.3,0.3), rand(1.2,2.6), rand(-0.3,0.3), 0.55, 2.6); } }
    if(v.driver && v.flooded && v.pos.y<WATER_Y-1.3) leaveVehicle(v.driver,true); // it goes under
    if(v.driver) seatRider(v.driver,v);
  }
}
/* ---- what one hears ---- */
function hum(kind){ // an engine: two saw teeth through a filter, with the beat of the cylinders or the propeller
  const low = actx.createBiquadFilter(), beat = actx.createGain(), out = actx.createGain(), lfo = actx.createOscillator(), depth = actx.createGain(); low.type = 'lowpass'; low.frequency.value = 500; out.gain.value = 0; lfo.type = 'square'; depth.gain.value = 0.3; lfo.connect(depth).connect(beat.gain); low.connect(beat).connect(out).connect(speakers());
  const a = actx.createOscillator(), b = actx.createOscillator(); a.type = 'sawtooth'; b.type = 'square'; const bg = actx.createGain(); bg.gain.value = 0.4; a.connect(low); b.connect(bg).connect(low); a.start(); b.start(); lfo.start(); return { a:a.frequency, b:b.frequency, lfo:lfo.frequency, low:low.frequency, gain:out.gain };
}
let motors = null;
function updateMotors(dt){
  if(!actx) return; if(!motors){ const src = actx.createBufferSource(), band = actx.createBiquadFilter(), g = actx.createGain(); src.buffer = noiseBuffer(2); src.loop = true; band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = 1.6; g.gain.value = 0; src.connect(band).connect(g).connect(speakers()); src.start(); motors = { own:hum(), other:hum(), skid:g.gain }; }
  const k = 1-Math.exp(-dt*9), go = (p,v)=>{ p.value += (v-p.value)*k; }, mine = player.alive && player.ride, still = !playing(); let near = null, nd = 150;
  for(const v of vehicles) if(v!==mine && !v.gone && v.revs>0.08){ const d = v.pos.distanceTo(player.position)*(v.kind==='plane' ? 0.7 : 1); if(d<nd){ nd = d; near = v; } }
  for(const [m,v,vol] of [[motors.own,mine,0.055],[motors.other,near,near ? 0.075*Math.pow(1-nd/150,2) : 0]]){
    if(!v || still || !vol){ go(m.gain,0); continue; }
    const r = v.revs, plane = v.kind==='plane', hz = plane ? 58+r*46 : 34+r*78*(v.plan.key==='truck' ? 0.8 : v.plan.key==='roadster' ? 1.2 : 1); go(m.a,hz); go(m.b,hz*0.5); go(m.lfo,plane ? 14+r*16 : 9+r*20); go(m.low,(plane ? 380 : 300)+r*620+(v.gas>0 ? 260 : 0)); go(m.gain,vol*(0.45+0.55*r));
  }
  go(motors.skid,mine && mine.kind==='car' && !still ? (mine.slip||0)*0.06*(coverAt(mine.pos.x,mine.pos.z)>=2 ? 1 : 0.45) : 0);
}
function noiseHit(vol, dur, type, from, to, q=0.7){ const t0 = actx.currentTime, src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = envGain(t0,0.003,dur,vol); src.buffer = noiseBuffer(dur+0.05); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from,t0); f.frequency.exponentialRampToValueAtTime(to,t0+dur); src.connect(f).connect(g).connect(speakers()); src.start(t0); }
function beep(vol, type, from, to, dur, late=0){ const t0 = actx.currentTime+late, o = actx.createOscillator(), g = envGain(t0,0.01,dur,vol); o.type = type; o.frequency.setValueAtTime(from,t0); o.frequency.exponentialRampToValueAtTime(to,t0+dur); o.connect(g).connect(speakers()); o.start(t0); o.stop(t0+dur+0.05); }
function playBlast(vol){ if(!actx) return; noiseHit(0.9*vol,1.3,'lowpass',1500,50); noiseHit(0.35*vol,0.25,'highpass',900,2200); beep(0.6*vol,'sine',95,28,0.7); }
function playCrash(vol){ if(!actx) return; noiseHit(0.55*vol,0.28,'lowpass',2600,220); noiseHit(0.25*vol,0.35,'bandpass',3300,1400,3); beep(0.10*vol,'triangle',rand(500,800),180,0.22); }
function playClang(vol){ if(!actx) return; beep(0.10*vol,'triangle',rand(900,1500),rand(500,700),0.12); noiseHit(0.16*vol,0.05,'bandpass',3600,2400,2); }
function playThud(vol){ if(!actx) return; noiseHit(0.45*vol,0.16,'lowpass',700,90); beep(0.25*vol,'sine',120,45,0.16); }
function playRattle(vol){ if(!actx) return; noiseHit(0.42*vol,0.07,'lowpass',2600,500); }
function playStarter(vol){ if(!actx) return; for(let i=0;i<4;i++) beep(0.06*vol,'sawtooth',70+i*7,58+i*9,0.09,0.12+i*0.11); noiseHit(0.10*vol,0.5,'lowpass',500,160); }
function playHorn(v, vol){ if(!actx) return; const k = v.plan.key==='truck' ? 0.72 : v.plan.key==='roadster' ? 1.25 : 1; beep(0.10*vol,'square',330*k,335*k,0.34); beep(0.08*vol,'square',415*k,420*k,0.34); }
/* ---- a word from the dashboard ---- */
const rideEl = document.getElementById('rideWrap'), rideName = document.getElementById('rideName'), rideFill = document.getElementById('rideFill'), rideSpeed = document.getElementById('rideSpeed'), rideHint = document.getElementById('rideHint');
let noteText = '', noteUntil = -9; function note(text, secs=3){ noteText = text; noteUntil = matchElapsed+secs; }
function updateRideHUD(){
  const v = player.alive && player.ride; rideEl.classList.toggle('show',!!v); if(!v) return;
  const plane = v.kind==='plane', part = clamp(v.hp/v.plan.hp,0,1); rideName.textContent = v.plan.name; rideFill.style.width = part*100+'%'; rideEl.classList.toggle('hurt',part<0.4); rideEl.classList.toggle('worse',part<0.15);
  rideSpeed.textContent = Math.round(Math.abs(v.far||0)*3.6)+' km/h'+(plane && !v.onGround ? ' · '+Math.max(0,Math.round(v.high))+' m up' : '');
  const keysText = plane ? (v.onGround ? 'W faster · mouse or A D to steer · it lifts off by itself' : 'Mouse or A D: where to fly · W faster · S slower · click: guns · E jump out') : 'W gas · S brake and reverse · A D steer · Space hand brake · click: horn · E get out';
  const thumbs = plane ? (v.onGround ? 'Stick up: faster. It lifts off by itself' : 'Drag: where to fly · stick: faster, slower, turn') : 'Stick: gas, brake and steer · drag: look';
  const text = matchElapsed<noteUntil ? noteText : part<0.15 && !v.wreck ? 'It is on fire: get out!' : v.hot ? 'The guns are too hot' : plane && v.turned && matchElapsed-v.turned<1 ? 'Turning back to the island' : matchElapsed<hintUntil ? (touchMode ? thumbs : keysText) : ''; if(rideHint.textContent!==text) rideHint.textContent = text; rideHint.classList.toggle('show',!!text);
}
/* ---- where they stand when a match begins ---- */
for(const [key,x,z,deg] of PARKED) newVehicle(key, x, z, -deg*Math.PI/180);
