/* =======================================================================
   HOW PEOPLE MOVE: feet that stay on the ground, knees and elbows that bend, hands that hold on.
   Frame of the body: +z ahead, +y up, +x to its left. p: metres from the middle of the shoulders, r: turn (order y,x,z)
======================================================================= */
const rotOf = (r)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0],r[1],r[2],'YXZ'));
const HP = Math.PI/2;
const STANCE = { // where the weapon is: ready to use, walking calmly, running, and seen through your own eyes (from the eye)
  gun:{ ready:[[-0.105,0.108,0.325],[0,0.02,0]], calm:[[-0.13,-0.30,0.24],[0.50,0.80,0]], run:[[-0.15,-0.22,0.23],[-0.55,0.95,0]], fp:[[-0.118,-0.168,0.37],[-0.012,0.052,0.02]], turn:-0.78 },
  pipe:{ ready:[[0,0.188,0.325],[0,0,0]], calm:[[-0.16,-0.33,0.22],[-0.2,0.75,0]], run:[[-0.15,-0.26,0.23],[-0.5,0.95,0]], fp:[[-0.050,-0.105,0.36],[-0.02,0.04,0]], turn:0 },
  bow:{ ready:[[0.075,0.150,0.62],[0,0,0.12]], calm:[[0.27,-0.44,0.12],[1.15,-0.10,0.12]], run:[[0.27,-0.36,0.22],[1.0,-0.15,0.15]], fp:[[0.105,-0.105,0.62],[0,-0.10,0.42]], turn:-1.0 },
  one:{ ready:[[-0.27,-0.17,0.32],[0.42,0.20,-0.22]], calm:[[-0.27,-0.50,0.06],[1.75,0.10,0]], run:[[-0.29,-0.33,0.14],[0.35,-0.25,0.35]], fp:[[-0.262,-0.262,0.46],[0.46,0.12,0.13]], turn:-0.15 },
  pair:{ ready:[[-0.27,-0.16,0.32],[0.42,0.15,-0.12]], calm:[[-0.27,-0.50,0.06],[1.65,0.10,0]], run:[[-0.29,-0.33,0.14],[0.35,-0.25,0.35]], fp:[[-0.262,-0.242,0.46],[0.44,0.12,0.10]], turn:0 },
  two:{ ready:[[-0.17,-0.33,0.22],[0.30,0.30,-0.62]], calm:[[-0.19,-0.42,0.16],[0.55,0.30,-0.75]], run:[[-0.19,-0.33,0.18],[0.05,0.30,-0.75]], fp:[[-0.200,-0.400,0.44],[0.42,0.25,-0.30]], turn:-0.25 },
  spear:{ ready:[[-0.21,-0.30,0.02],[1.42,0.18,0]], calm:[[-0.26,-0.38,0.16],[0.16,0.05,0]], run:[[-0.24,-0.42,0.06],[1.35,0.15,0]], fp:[[-0.215,-0.215,0.20],[1.46,0.10,0]], turn:-0.45 },
  throw:{ ready:[[-0.27,0.16,-0.06],[-0.55,0,0.1]], calm:[[-0.27,-0.49,0.08],[1.5,0.1,0]], run:[[-0.29,-0.33,0.14],[0.6,-0.2,0.3]], fp:[[-0.215,-0.180,0.46],[0.10,0.30,-0.14]], turn:-0.35 },
  drink:{ ready:[[-0.12,-0.20,0.32],[0,0.3,0]], calm:[[-0.16,-0.24,0.30],[0,0.3,0]], run:[[-0.16,-0.24,0.30],[0,0.3,0]], fp:[[-0.165,-0.185,0.42],[0.10,0.2,0]], turn:0 },
};
for(const k in STANCE) for(const n of ['ready','calm','run','fp']){ const [p,r] = STANCE[k][n]; STANCE[k][n] = { p:V3(...p), q:rotOf(r) }; }
const moves = list=>list.map(([t,p,r])=>({ t, p:V3(...p), q:rotOf(r) })); // null at the ends: the stance itself
const STRIKE = {
  one:moves([[0.20,[-0.30,0.18,0.02],[-1.0,0.1,0.35]],[0.42,[-0.12,0.10,0.50],[0.95,0.25,-0.35]],[0.58,[0.14,-0.20,0.50],[1.75,0.75,-0.75]],[0.74,[0.20,-0.36,0.34],[2.25,1.0,-0.9]]]),
  two:moves([[0.26,[-0.14,0.20,0.10],[-1.05,0.05,0.1]],[0.50,[-0.08,-0.02,0.46],[1.15,0.1,-0.1]],[0.66,[-0.06,-0.36,0.42],[1.95,0.1,-0.1]],[0.80,[-0.06,-0.40,0.38],[2.0,0.1,-0.1]]]),
  spear:moves([[0.18,[-0.23,-0.24,-0.16],[1.44,0.14,0]],[0.42,[-0.12,-0.06,0.46],[1.52,0.04,0]],[0.58,[-0.12,-0.06,0.46],[1.52,0.04,0]]]),
};
STRIKE.pair = STRIKE.one;
const STRIKE_FP = { // the same blows, moved so that you see them
  one:moves([[0.18,[-0.30,-0.06,0.34],[-0.7,-0.1,-0.1]],[0.42,[-0.10,-0.10,0.56],[0.95,0.35,-0.70]],[0.58,[0.16,-0.22,0.54],[1.35,0.8,-1.1]],[0.76,[0.26,-0.36,0.42],[1.5,1.0,-1.2]]]),
  two:moves([[0.25,[-0.16,0.00,0.36],[-0.8,0.05,0.05]],[0.50,[-0.08,-0.14,0.56],[0.95,0.12,-0.12]],[0.68,[-0.07,-0.34,0.50],[1.55,0.12,-0.12]],[0.82,[-0.07,-0.36,0.48],[1.55,0.12,-0.12]]]),
  spear:moves([[0.18,[-0.23,-0.20,0.06],[1.46,0.12,0]],[0.40,[-0.13,-0.15,0.62],[1.53,0.06,0]],[0.58,[-0.13,-0.15,0.60],[1.53,0.06,0]]]),
};
STRIKE_FP.pair = STRIKE_FP.one;
const THROWN = { p:V3(-0.04,0.00,0.52), q:rotOf([1.35,0.1,0]) }, THROWN_FP = { p:V3(-0.06,-0.10,0.66), q:rotOf([1.35,0.2,0]) };
function strikeAt(list, home, t, p, q){ // where the weapon is at t (0..1) of the blow
  let a = home, ta = 0, b = home, tb = 1;
  for(const k of list){ if(k.t<=t){ a = k; ta = k.t; } else { b = k; tb = k.t; break; } }
  const u = clamp((t-ta)/(tb-ta),0,1), e = b===home ? smooth(u) : a===home ? smooth(u) : u; p.lerpVectors(a.p,b.p,e); q.slerpQuaternions(a.q,b.q,e);
}

/* ---- bones ---- */
const ZERO = V3(), limT = V3(), limP = V3(), limX = V3(), limY = V3(), limZ = V3(), limM = new THREE.Matrix4();
function limb(upper, lower, l1, l2, target, pole, s){ // target: seen from the joint, in the frame of the bone above. s 1: a knee, -1: an elbow
  let d = target.length(); limT.copy(target).multiplyScalar(1/(d||1)); d = clamp(d, Math.abs(l1-l2)+0.05, l1+l2-0.003);
  const ca = clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1), sa = Math.sqrt(1-ca*ca), k = Math.PI-Math.acos(clamp((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1));
  limP.copy(pole).addScaledVector(limT,-pole.dot(limT)).normalize();
  limY.copy(limT).multiplyScalar(-ca).addScaledVector(limP,-sa); limZ.copy(limP).multiplyScalar(ca*s).addScaledVector(limT,-sa*s); limX.crossVectors(limY,limZ);
  upper.quaternion.setFromRotationMatrix(limM.makeBasis(limX,limY,limZ)); lower.rotation.set(s*k,0,0);
}
const chestM = new THREE.Matrix4(), chestI = new THREE.Matrix4(), chestQ = new THREE.Quaternion(), hipsM = new THREE.Matrix4(), armQ = new THREE.Quaternion(), wrist = V3();
const SHOULDER = { R:V3(-0.177,0.186,-0.005), L:V3(0.177,0.186,-0.005) }, GRIP = { R:V3(0.024,-0.088,0), L:V3(-0.024,-0.088,0) };
function frameOfChest(b){
  b.hips.updateMatrix(); b.spine.updateMatrix(); b.chest.updateMatrix(); hipsM.copy(b.hips.matrix); chestM.multiplyMatrices(b.hips.matrix,b.spine.matrix).multiply(b.chest.matrix);
  chestI.copy(chestM).invert(); chestQ.copy(b.hips.quaternion).multiply(b.spine.quaternion).multiply(b.chest.quaternion);
}
function hold(b, side, at, q, pole){ // puts the closed hand around the point `at`, turned like q (both seen from the body)
  wrist.copy(GRIP[side]).applyQuaternion(q).negate().add(at).applyMatrix4(chestI).sub(b['arm'+side].position);
  limb(b['arm'+side], b['fore'+side], 0.28, 0.255, wrist, pole, -1);
  armQ.copy(chestQ).multiply(b['arm'+side].quaternion).multiply(b['fore'+side].quaternion).invert(); b['hand'+side].quaternion.copy(armQ).multiply(q); closeHand(b,side,1);
}
function swingArm(b, side, x, y, z, pole, bend=0.12, fist=0.22){ // an empty hand; from the shoulder, in the frame of the chest
  limb(b['arm'+side], b['fore'+side], 0.28, 0.255, wrist.set(x,y,z).add(SHOULDER[side]).sub(b['arm'+side].position), pole, -1); b['hand'+side].rotation.set(-bend,0,0); closeHand(b,side,fist);
}
const hx = V3(), hy = V3(), hz = V3(), hm = new THREE.Matrix4();
function handAround(axis, from, at, q){ // the thumb points along the axis, the fingers go on from the forearm
  hz.copy(axis).normalize(); hy.copy(from).sub(at); hy.addScaledVector(hz,-hy.dot(hz)).normalize(); hx.crossVectors(hy,hz); q.setFromRotationMatrix(hm.makeBasis(hx,hy,hz));
}
const POLE = { gunR:V3(-0.75,-0.75,-0.1), gunL:V3(0.35,-1,0.05), toolR:V3(-0.6,-0.7,-0.45), toolL:V3(0.6,-0.7,-0.45), freeR:V3(-0.22,-0.25,-1), freeL:V3(0.22,-0.25,-1), highR:V3(-1,-0.25,-0.35), highL:V3(1,-0.25,-0.35), knee:V3(0,0,1) };
const underQ = rotOf([0,0,-1.15]), weaponP = V3(), weaponQ = new THREE.Quaternion(), tiltQ = new THREE.Quaternion(), shoulders = V3(), gp = V3(), gq = new THREE.Quaternion(), ax = V3(), el = V3(), X_AXIS = V3(1,0,0);
function gripWeapon(b, kind, key, pull){ // both hands to where the weapon is: weaponP, weaponQ
  const tool = HOLD[key], fore = tool.fore;
  const around = (side, x, y, z, along, pole)=>{ // along: the axis of the grip in the frame of the weapon
    gp.set(x,y,z).applyQuaternion(weaponQ).add(weaponP); ax.copy(along).applyQuaternion(weaponQ);
    el.copy(b['arm'+side].position); el.y -= 0.20; el.x *= 1.35; el.applyMatrix4(chestM); handAround(ax, el, gp, gq); hold(b, side, gp, gq, pole);
  };
  if(kind==='gun' || kind==='pipe'){
    around('R', 0, kind==='gun' ? -0.022 : 0, kind==='gun' ? -0.045 : -0.02, kind==='gun' ? GRIP_TILT : Z_AXIS, POLE.gunR);
    gp.set(...fore).applyQuaternion(weaponQ).add(weaponP); gq.copy(weaponQ).multiply(underQ); hold(b, 'L', gp, gq, POLE.gunL);
    return;
  }
  if(kind==='bow'){
    around('L', 0, 0, 0, upAxis, POLE.toolL);
    if(pull!==undefined) around('R', 0, -0.005, NOCK-DRAW*Math.max(0,pull)+0.012, upAxis, POLE.highR);
    return;
  }
  around('R', 0, 0, 0, upAxis, kind==='throw' ? POLE.highR : POLE.toolR);
  if(fore) around('L', ...fore, upAxis, POLE.toolL);
}
const Z_AXIS = V3(0,0,1), GRIP_TILT = V3(0,0.62,0.78);
function bowPull(f){ // 0..1 while drawing, below 0: no arrow on the string
  if(f.mind) return f.mind.draw>=0 ? f.mind.draw : f.cooldownTimer>0 ? -1 : 0;
  return f.charging ? clamp((performance.now()-f.chargeStart)/1100,0,1) : f.cooldownTimer>0 ? -1 : 0;
}
const easeTo = (s, k, v, dt, rate)=>s[k] = s[k]===undefined ? v : s[k]+(v-s[k])*(1-Math.exp(-dt*rate));
const legAt = V3(), hipsInv = new THREE.Matrix4(), hipsQ = new THREE.Quaternion(), footQ = new THREE.Quaternion();
function plantFoot(b, side, x, y, z, pitch, yaw){ // the ankle at x,y,z of the body, the sole tipped by pitch
  legAt.set(x,y,z).applyMatrix4(hipsInv).sub(b['thigh'+side].position); limb(b['thigh'+side], b['shin'+side], 0.43, 0.415, legAt, POLE.knee, 1);
  footQ.copy(hipsQ).multiply(b['thigh'+side].quaternion).multiply(b['shin'+side].quaternion).invert(); b['foot'+side].quaternion.copy(footQ).multiply(gq.copy(tiltQ.setFromAxisAngle(upAxis,yaw)).multiply(armQ.setFromAxisAngle(X_AXIS,pitch)));
  if(b.toeR) b['toe'+side].rotation.x = -clamp(pitch,0,0.85)*0.72*clamp((0.34-y)/0.14,0,1); // the toes stay on the ground
}

/* ---- on foot ---- */
function animateFighter(f, dt){
  if(f.ride){ poseRiding(f, dt); return; }
  if(f.air){ poseInAir(f, dt); return; }
  const rig = f.rig, u = rig.userData, b = u.bones, s = u.soft, m = f.mind, away = rig.position.distanceToSquared(camera.position);
  showBody(u, away);
  rig.rotation.y = f.yaw+Math.PI; rig.rotation.x *= Math.exp(-dt*10); rig.rotation.z *= Math.exp(-dt*10);
  const floor = f.grounded ? f.position.y : floorBelow(f.position.x, f.position.z, f.position.y+0.3); u.shadowBlob.position.set(f.position.x, floor+0.03, f.position.z); u.shadowBlob.scale.setScalar(clamp(1-(f.position.y-floor)/3, 0.3, 1));
  if(away>90*90 && (u.skip = !u.skip)){ u.late = (u.late||0)+dt; return; } // far away: every other picture is enough
  dt += u.late||0; u.late = 0;
  const speed = Math.hypot(f.vel.x, f.vel.z), sin = Math.sin(f.yaw), cos = Math.cos(f.yaw), n = Math.max(speed, 0.05), ahead = -(f.vel.x*sin+f.vel.z*cos)/n, left = (f.vel.z*sin-f.vel.x*cos)/n;
  const run = clamp((speed-3)/6,0,1), swim = isSwimming(f), amp = easeTo(s,'amp', f.grounded ? Math.min(1,speed/1.4) : 0, dt, 14), item = f.inventory[f.activeSlot], key = u.heldKey, w = WEAPONS[key], kind = HOLD[key].hold, st = STANCE[kind];
  const foe = m && m.foe, alert = !m || (foe && (foe.seen || matchElapsed-foe.at<4)) || matchElapsed-f.lastShotAt<1.5, use = m && m.use, cheer = m && m.plan.name==='cheer', cool = f.cooldownTimer>0 && w ? 1-f.cooldownTimer/w.cooldown : 1;
  // hips turn the way it walks, so that nobody slides sideways
  const back = ahead<-0.3, way = speed<0.6 ? 0 : clamp(back ? Math.atan2(-left,-ahead) : Math.atan2(left,Math.max(ahead,0.0)), -1.05, 1.05), turn = easeTo(s,'turn',way,dt,11), dx = left*Math.cos(turn)-ahead*Math.sin(turn), dz = left*Math.sin(turn)+ahead*Math.cos(turn);
  const A = Math.min(0.40+0.14*clamp(speed/13,0,1), speed*0.28+0.02), duty = lerp(0.60,0.30,run);
  u.walk = (u.walk+dt*speed*duty/(2*A))%1;
  f.dip *= Math.exp(-dt*7);
  const low = clamp(1.80-f.headroom,0,1), duck = easeTo(s,'duck',low,dt,12), dip = f.dip*0.20, air = easeTo(s,'air',f.grounded?0:1,dt,f.grounded?14:11);
  const step = u.walk*Math.PI*4, bob = Math.cos(step+0.6)*lerp(0.016,0.034,run)*amp, breathe = Math.sin(idleTime*1.7+u.own*9)*0.010;
  const lean = easeTo(s,'lean', run*0.17*(back?-0.45:Math.max(0,dz))+(alert && kind!=='bow' ? 0.07 : 0)+duck*0.75+(swim ? 0.55 : 0)+air*0.10, dt, 9)+dip*0.9, sway = easeTo(s,'sway',-left*run*0.09,dt,9);
  b.hips.position.set(0, 0.935-run*0.035-(alert?0.025:0)*(1-amp)-duck*0.62-dip+bob*0.8-0.02*amp, -lean*0.07);
  b.hips.rotation.set(lean*0.42, turn, sway*0.5, 'YXZ');
  // feet
  hipsQ.copy(b.hips.quaternion); b.hips.updateMatrix(); hipsInv.copy(b.hips.matrix).invert();
  const ct = Math.cos(turn), sn = Math.sin(turn);
  for(let i=0;i<2;i++){
    const side = i ? 'L' : 'R', sg = i ? 1 : -1, ph = (u.walk+i*0.5)%1; let along, up = 0, pitch = 0;
    if(ph<duty){ const v = ph/duty; along = A*(1-2*v); const off = Math.max(0,(v-0.62)/0.38); up = off*off*lerp(0.045,0.075,run); pitch = off*off*0.75-Math.max(0,0.18-v)*0.9*(1-run); }
    else { const v = (ph-duty)/(1-duty); along = -A+2*A*smooth(v); up = lerp(0.045,0.075,run)*(1-v)+Math.sin(Math.PI*Math.pow(v,lerp(0.9,0.72,run)))*lerp(0.075,0.33,run); pitch = lerp(0.75+run*0.35,-0.22*(1-run),smooth(v)); }
    const sx = sg*(alert?0.125:0.105), sz = alert ? -sg*(kind==='bow'?-0.13:-0.10) : sg*0.03, wx = sg*lerp(0.085,0.055,run)+dx*along, wz = dz*along-0.02, turned = sg*0.16*(1-amp);
    let x = lerp(sx,wx,amp), y = 0.085+up*amp, z = lerp(sz,wz,amp), tip = pitch*amp*(dz<-0.3?-0.5:1);
    if(air>0.01){ const fwd = i ? 0.24 : -0.20; x = lerp(x,sg*0.10,air); y = lerp(y,i ? 0.40 : 0.22,air); z = lerp(z,fwd,air); tip = lerp(tip,i ? 0.15 : 0.85,air); }
    if(swim){ const k = Math.sin(idleTime*5+i*Math.PI); y = 0.16+k*0.05; z = -0.28+k*0.24; x = sg*0.12; tip = 0.9; }
    plantFoot(b, side, x*ct+z*sn, y, -x*sn+z*ct, tip, turn*(1-0*air)+turned);
  }
  // back, shoulders and head
  const ready = easeTo(s,'ready', alert && !cheer && !use ? 1 : 0, dt, 9), swing = f.swingActive ? clamp(1-f.swingTimer/0.4,0,1) : -1, sweep = swing>=0 ? Math.sin(swing*Math.PI*2)*(kind==='spear'?0.35:0.55) : 0;
  const twist = easeTo(s,'twist', st.turn*ready, dt, 10)-Math.sin(u.walk*Math.PI*2)*0.16*amp*(1-ready*0.6)-sweep, bend = lean*0.29+breathe, rel = twist-turn;
  b.spine.rotation.set(bend, rel*0.45, sway*0.25, 'YXZ'); b.chest.rotation.set(bend+f.pitch*0.10*ready, rel*0.55, sway*0.25, 'YXZ');
  const look = alert || cheer ? 0 : Math.sin(idleTime*0.7+u.own*20)*0.35*(1-run), nod = easeTo(s,'nod', (use ? -0.30 : 0)+(kind==='gun' ? 0.10*ready : 0), dt, 8);
  b.neck.rotation.set((f.pitch*0.72-lean)*0.4+nod*0.5, (-twist+look)*0.45, 0, 'YXZ'); b.head.rotation.set((f.pitch*0.72-lean)*0.5+nod*0.5, (-twist+look)*0.55, kind==='gun' ? 0.15*ready : 0, 'YXZ');
  frameOfChest(b);
  // the weapon and the arms
  shoulders.set(0,0.186,0).applyMatrix4(chestM); shoulders.x *= 0.5; shoulders.z *= 0.6;
  const aim = f.pitch*ready, kick = Math.max(0,1-(matchElapsed-f.lastShotAt)*7), target = run>0.6 && !alert ? st.run : ready>0.5 || !m ? st.ready : st.calm; let rate = 11, tilt = aim;
  weaponP.copy(target.p); weaponQ.copy(target.q);
  if(kind==='drink' && use){ const t = clamp((use.until-matchElapsed)/0.9,0,1), k = key==='bandage' || key==='medkit' ? 0 : smooth(clamp((1-t)*3,0,1)); weaponP.lerp(gp.set(0.0,0.215,0.215),k); weaponQ.slerp(DRINKING,k); }
  if(swing>=0 && STRIKE[kind]){ strikeAt(STRIKE[kind], st.ready, swing, weaponP, weaponQ); rate = 60; tilt = f.pitch*0.8; }
  if(kind==='throw' && cool<1){ const t = cool*w.cooldown/Math.min(0.34,w.cooldown), k = t<0.3 ? t/0.3 : clamp(1-(t-0.3)/0.7,0,1); weaponP.lerp(THROWN.p,k); weaponQ.slerp(THROWN.q,k); rate = 45; u.heldMesh.visible = t>0.8; } else u.heldMesh.visible = true;
  if(cheer){ weaponP.set(-0.24,0.42+Math.sin(idleTime*9)*0.07,0.10); weaponQ.set(0,0,0,1); }
  const k = 1-Math.exp(-dt*rate); if(u.fresh){ u.wp.copy(weaponP); u.wq.copy(weaponQ); u.fresh = false; } u.wp.lerp(weaponP,k); u.wq.slerp(weaponQ,k);
  weaponP.copy(u.wp); weaponQ.copy(u.wq);
  if(kind==='gun' && kick>0){ weaponP.z -= 0.055*kick; weaponP.y += 0.012*kick; tilt -= 0.10*kick; }
  const swinging = Math.sin(u.walk*Math.PI*2)*amp*(1-ready); // the arms go against the legs
  if(!STANCE_TWO.has(kind)) weaponP.z += (kind==='bow' ? 1 : -1)*-swinging*lerp(0.10,0.20,run);
  weaponP.y += bob*0.5; tiltQ.setFromAxisAngle(X_AXIS,tilt); weaponP.applyQuaternion(tiltQ).add(shoulders); weaponQ.premultiply(tiltQ);
  const pull = kind==='bow' ? bowPull(f) : 0, drawing = kind==='bow' && ready>0.5 && item && item.ammo>0; u.pull = kind==='bow' ? (pull<0 || !drawing ? -1 : easeTo(s,'pull',pull,dt,25)) : 0;
  if(kind==='bow') drawString(u.heldMesh, u.pull);
  gripWeapon(b, kind, key, u.pull>=0 && drawing ? u.pull : undefined);
  const arm = (side, sg)=>{ const go = Math.sin(u.walk*Math.PI*2)*sg*amp; swingArm(b, side, sg*(0.055+air*0.14), -0.455+run*amp*0.16+air*0.12+Math.max(0,go)*0.10, 0.075+go*lerp(0.17,0.27,run)+run*amp*0.05, sg>0 ? POLE.freeL : POLE.freeR); };
  if(swim && !HOLD[key].fore){ const t = idleTime*3.4; swingArm(b, kind==='bow' ? 'R' : 'L', (kind==='bow'?-1:1)*(0.16+0.14*Math.sin(t)), -0.06, 0.30+0.14*Math.cos(t), kind==='bow' ? POLE.highR : POLE.highL); }
  else if(cheer) swingArm(b, kind==='bow' ? 'R' : 'L', (kind==='bow'?-1:1)*0.10, 0.44+Math.sin(idleTime*9+1)*0.06, 0.08, kind==='bow' ? POLE.highR : POLE.highL);
  else if(kind==='bow'){ if(!(u.pull>=0 && drawing)) arm('R',-1); }
  else if(kind==='pair'){ // the second axe mirrors the first a moment later
    gp.copy(weaponP); gp.x *= -1; gp.y -= 0.03; gq.set(weaponQ.x,-weaponQ.y,-weaponQ.z,weaponQ.w); u.wp2.lerp(gp,1-Math.exp(-dt*(swing>=0?17:30))); u.wq2.slerp(gq,1-Math.exp(-dt*(swing>=0?17:30)));
    ax.copy(upAxis).applyQuaternion(u.wq2); el.copy(SHOULDER.L); el.y -= 0.20; el.x *= 1.35; el.applyMatrix4(chestM); handAround(ax,el,u.wp2,gq); hold(b,'L',u.wp2,gq,POLE.toolL); u.second.position.copy(u.wp2); u.second.quaternion.copy(u.wq2);
  }
  else if(!HOLD[key].fore){
    if(use && (key==='bandage' || key==='medkit')){ gp.set(0.07+Math.cos(idleTime*9)*0.05,-0.20+Math.sin(idleTime*9)*0.05,0.34).add(shoulders); handAround(X_AXIS,el.set(0.3,-0.3,0).add(shoulders),gp,gq); hold(b,'L',gp,gq,POLE.toolL); }
    else if(ready>0.5 && amp<0.7) swingArm(b,'L',0.03,-0.26,0.26,POLE.toolL,0.3); else arm('L',1);
  }
  u.weaponAnchor.position.copy(weaponP); u.weaponAnchor.quaternion.copy(weaponQ);
  smallBones(b); if(away<200) liveFace(u, dt, cheer ? 1 : 0);
}
const DRINKING = rotOf([-1.85,0.12,0]), STANCE_TWO = new Set(['gun','pipe','two','spear','drink']);

/* ---- the fall of somebody who is out ---- */
function poseFallen(c, dt){ // the knees give way, the body goes over, the feet stay where they were
  const u = c.rig.userData, b = u.bones, t = c.timer, d = c.fallDir, k = smooth(clamp(t/0.34,0,1)), over = clamp((t-0.12)/0.62,0,1), o = over*over*(1.9-0.9*over), end = smooth(clamp((t-0.62)/0.35,0,1)), bounce = Math.sin(clamp((t-0.74)/0.22,0,1)*Math.PI)*0.03;
  const front = d>0, y = lerp(lerp(0.93,0.66,k),0.135,o)+bounce, z = d*lerp(0,0.60,o)-k*(1-o)*d*0.06;
  b.hips.position.set(c.bend*0.10*o, y, z); b.hips.rotation.set(d*lerp(0.12*k,1.50,o), c.bend*0.35*o, c.bend*0.10*o, 'YXZ');
  hipsQ.copy(b.hips.quaternion); b.hips.updateMatrix(); hipsInv.copy(b.hips.matrix).invert();
  const splay = 0.10+0.12*o, tuck = front ? 0.10 : 0.30;
  plantFoot(b,'R', -splay, lerp(0.085,0.09,o), -0.10*(1-o)-d*0.12*o+(front ? 0 : tuck*0.7*(c.bend>0?1:0.2))*o, lerp(0,front ? 1.15 : -0.6,o), -0.25*o);
  plantFoot(b,'L', splay, lerp(0.085,0.09,o), 0.10*(1-o)-d*0.12*o+(front ? 0.02 : tuck*0.7*(c.bend>0?0.2:1))*o, lerp(0,front ? 1.15 : -0.6,o), 0.25*o);
  b.spine.rotation.set(lerp(0.25*k,front ? -0.04 : 0.02,o), c.bend*0.12*o, c.bend*0.10*o, 'YXZ'); b.chest.rotation.set(lerp(0.22*k,front ? -0.05 : 0.0,o), c.bend*0.10*o, 0, 'YXZ');
  b.neck.rotation.set(lerp(0.3*k,front ? -0.10 : 0.10,end), c.bend*0.4*end, 0, 'YXZ'); b.head.rotation.set(lerp(-0.3*k,front ? -0.12 : 0.12,end), c.bend*0.65*end, 0, 'YXZ');
  frameOfChest(b);
  const lift = Math.sin(clamp(t/0.8,0,1)*Math.PI);
  for(const [side,sg] of [['R',-1],['L',1]]){ const up = sg*c.bend>0; swingArm(b, side, sg*lerp(0.08,up ? 0.34 : 0.26,o)+sg*lift*0.10, lerp(-0.45,up ? 0.26 : -0.34,o), lerp(0.10,d*(front ? 0.10 : 0.09),o)+lift*0.16, o>0.6 ? (sg>0 ? POLE.highL : POLE.highR) : sg>0 ? POLE.freeL : POLE.freeR); }
  smallBones(b); liveFace(u, dt, 0, smooth(clamp((t-0.3)/0.5,0,1)));
}
