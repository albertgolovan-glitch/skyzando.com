/* =======================================================================
   LOCKER: what you can wear, the parachutes, and what a fighter does while standing around
======================================================================= */
const OUTFITS = [ // top trim shirt legs boots leather pack hat
  ['drifter','Drifter','common',1,'jacket',0x3f62a8,0x24365c,0xb9ad98,0x4d4a40,0x3a2c22,0x4e3726,0x5a5138,0x2c3a55],
  ['farmhand','Oldfield Hand','common',1,'overalls',0xb98a35,0x6e4d18,0xd8cdb8,0x3d4452,0x4a3626,0x4e3726,0x4b3f33,0x5d4a36],
  ['lakehand','Lakehand','common',3,'vest',0x2f8a86,0x174846,0xd9d2c0,0x3b4a55,0x3a2c22,0x3c2a1d,0x3f4a44,0x1f5f5c],
  ['moss','Mosswalker','rare',5,'jacket',0x4f7a34,0x2a431b,0x8b8270,0x5b4a30,0x33261b,0x5a3e26,0x3d4a26,0x39551f],
  ['foxglove','Foxglove','rare',7,'hoodie',0xb0487f,0x5f2148,0xf0dfe6,0x3a3346,0x2a2230,0x3b2a3a,0x574064,0x7c2f59],
  ['millhand','Mill Hand','rare',9,'shirt',0xa33a2a,0x561a12,0xc9b48a,0x3c3f46,0x33261b,0x4e3726,0x6e5a3c,0x7a2a1e],
  ['watch','Night Watch','rare',10,'jacket',0x23293a,0xd99a2f,0x59606e,0x1d2028,0x14130f,0x2a2522,0x2a2f3c,0x171a24],
  ['ember','Ember','epic',13,'jacket',0xd2571e,0x2a1510,0x2f2623,0x261f1e,0x171210,0x2a1a14,0x4a2015,0x2a1510],
  ['chapel','High Chapel','epic',15,'jacket',0xdedbd0,0xc79a3c,0x8f2f2f,0x6b5a45,0x4a3222,0x7a5530,0xb08a45,0xc79a3c],
  ['storm','Stormcaller','epic',17,'hoodie',0x5b3fb0,0x35c3d0,0x1f2140,0x24223c,0x15141f,0x2a2440,0x2f7f96,0x2f2466],
  ['bone','Bonewhite','legendary',20,'vest',0xe9e2d0,0x1b1916,0x171615,0x171615,0xd9d0ba,0x2a2522,0xcfc6b0,0xe9e2d0],
  ['gold','Golden Rib','legendary',25,'jacket',0xd9a21f,0x3a2408,0x241a10,0x2b1d10,0x1a120a,0x7a4a12,0xf0cf6a,0xd9a21f],
].map(([id,name,rarity,level,wear,...c])=>({ kind:'outfit', id, name, rarity, level, wear, paint:Object.fromEntries(['top','trim','shirt','legs','boots','leather','pack','hat'].map((k,i)=>[k,c[i]])) }));
const CHUTES = [
  ['issue','Regular Issue','common',1,'panels',[0x3a6bd8,0xf6ecd6]], ['stripes','Sunday Stripes','common',2,'rings',[0xc8402f,0xf6ecd6]], ['checks','Picnic','rare',6,'checks',[0x3f8f4a,0xf6ecd6]],
  ['sunrise','Sunrise','rare',11,'fade',[0xffd35a,0xf0803a,0xc83f5a,0x6b3a8a]], ['night','Clear Night','epic',14,'rings',[0x1b2350,0x2b3a80,0x1b2350,0xffcf6b]], ['swirl','Peppermint','epic',16,'swirl',[0xd8344a,0xffffff,0x2fa39a]],
  ['ribs','Rib Cage','legendary',18,'ribs',[0x14120f,0xefe6d0]], ['crown','Crowned','legendary',22,'panels',[0xe0a92a,0x5a2a86]],
].map(([id,name,rarity,level,pattern,paint])=>({ kind:'chute', id, name, rarity, level, pattern, paint }));
function chutePanel(design, i, ring){ // the colour of one patch: i 0..11 around, ring 0..3 from the top down
  const c = design.paint, n = c.length;
  return c[design.pattern==='rings' ? ring%n : design.pattern==='checks' ? (i+ring)%n : design.pattern==='fade' ? Math.min(ring,n-1) : design.pattern==='swirl' ? (i+ring)%n : design.pattern==='ribs' ? (ring===0 || (i%2===0 && ring<3) ? 1 : 0) : i%n];
}
const STYLE_NAMES = { short:'Short', crop:'Cropped', quiff:'Quiff', beard:'Beard', long:'Long', tail:'Ponytail', bun:'Bun', bob:'Bob', braid:'Braids', afro:'Curls', beanie:'Beanie', cap:'Cap', helmet:'Helmet', band:'Headband' };
const STYLES_FOR = [['short','crop','quiff','beard','afro','beanie','cap','band','helmet'], ['long','tail','bun','bob','braid','afro','short','beanie','cap','band','helmet']];
const worn = paint=>Object.fromEntries(Object.entries(paint).map(([k,hex])=>[k, new THREE.Color(hex).lerp(new THREE.Color(0x6a655c),0.16).getHex()])); // cloth that has seen some weather
function lookOf(l){ // what makePerson() needs, from what is saved
  const o = OUTFITS.find(o=>o.id===l.outfit) || OUTFITS[0];
  return { woman:l.body===1, wear:o.wear, style:l.style, face:l.face, paint:{ ...worn(o.paint), skin:SKINS[l.skin], hair:HAIRS[l.hair] } };
}

/* ---- standing around ----
   A pose is a list of numbers, so that any pose can melt into any other. The names say where each part starts. */
const AT = { hips:0, hipsTurn:3, spine:6, chest:9, neck:12, head:15, R:18, poleR:22, L:25, poleL:29, footR:32, footL:37, body:42, fist:45 }; // hand: x y z from the shoulder and bend. foot: x y z tip turn. body: jump, somersault, spin. fist: 0 open hands .. 1 closed
const POSE_LENGTH = 46;
function posed(parts, base){ const p = base ? base.slice() : new Array(POSE_LENGTH).fill(0); for(const k in parts) for(let i=0;i<parts[k].length;i++) p[AT[k]+i] = parts[k][i]; return p; }
function standing(t, own){ // at ease: the weight goes from one leg to the other, the eyes wander
  const breath = Math.sin(t*1.7+own*9)*0.011, side = Math.sin(t*0.45+own*17), s = Math.sign(side)*smooth(Math.min(1,Math.abs(side)*2.2))*0.030, look = Math.sin(t*0.37+own*30)*Math.sin(t*0.23+own*5)*0.55, way = own<0.4 ? 0 : own<0.7 ? 1 : 2;
  const p = { hips:[s,0.930-Math.abs(s)*0.1,0], hipsTurn:[0,0,-s*1.7], spine:[0.015+breath,0,s*1.2], chest:[-0.02+breath,0,s*0.9], neck:[0.02,look*0.45,0], head:[0.02,look*0.55,-s*0.8],
    R:[-0.075,-0.495,0.045,0.25], poleR:[-0.35,-0.2,-1], L:[0.075,-0.495,0.045,0.25], poleL:[0.35,-0.2,-1], footR:[-0.125,0.085,0.03,0,-0.24], footL:[0.130,0.085,-0.03,0,0.24], body:[0,0,0], fist:[0.24] };
  if(way===1){ p.R = [-0.035,-0.375,0.075,0.5]; p.poleR = [-1,-0.1,-0.35]; } // a hand on the hip
  if(way===2){ p.R = [0.205,-0.205,0.205,0]; p.poleR = [-0.7,-0.8,0.1]; p.L = [-0.195,-0.235,0.235,0]; p.poleL = [0.7,-0.8,0.1]; } // arms crossed
  return posed(p);
}
const both = (x,y,z,bend,px,py,pz)=>({ R:[-x,y,z,bend], poleR:[-px,py,pz], L:[x,y,z,bend], poleL:[px,py,pz] });
const EMOTES = [
  ['wave','Hello There','common',1,2.6,1.1, t=>{ const w = Math.sin(t*10); return { fist:[0], R:[-0.20+w*0.10,0.41,0.09,0], poleR:[-1,-0.35,-0.15], head:[-0.03,0.10,0.10], chest:[-0.03,0,-0.05], hipsTurn:[0,0,0.05] }; }],
  ['cheer','Got Them','common',1,2.8,0.16, t=>{ const j = Math.abs(Math.sin(t*5.2)), k = 1-j; return { fist:[1], ...both(0.15+k*0.05,0.42+j*0.08,0.05+k*0.10,0,1,-0.3,-0.2), body:[j*0.30,0,0], hips:[0,0.93-k*0.10,-k*0.03], hipsTurn:[k*0.12,0,0], spine:[-0.05+k*0.08,0,0], head:[-0.16,0,0], footR:[-0.12,0.085+j*0.10,-j*0.10,j*0.6,-0.2], footL:[0.12,0.085+j*0.04,j*0.04,j*0.6,0.2] }; }],
  ['salute','At Attention','common',4,2.6,1.2, t=>{ const k = smooth(clamp(t*4,0,1))*(1-smooth(clamp((t-2.1)*4,0,1))); return { fist:[0.02], hips:[0,0.940,0], hipsTurn:[0,0,0], spine:[-0.03,0,0], chest:[-0.05,0,0], neck:[-0.02,0,0], head:[0,0,0], R:[lerp(-0.05,-0.010,k),lerp(-0.51,0.235,k),lerp(0.02,0.150,k),0], poleR:k>0.1 ? [-1,-0.05,-0.05] : [-0.35,-0.2,-1], L:[0.04,-0.515,0.01,0], poleL:[0.35,-0.2,-1], footR:[-0.075,0.085,0,0,-0.30], footL:[0.075,0.085,0,0,0.30] }; }],
  ['jig','Barn Jig','rare',6,6.4,0.31, t=>{ const b = t*2.5, i = Math.floor(b)%2, u = b%1, k = Math.sin(u*Math.PI), kick = s=>i===s ? k : 0, foot = (s,x)=>[x,0.085+kick(s)*0.27,kick(s)*0.40,-kick(s)*0.5,x*1.6]; return { ...both(0.03,-0.37,0.08,0.5,1,-0.1,-0.35), body:[Math.abs(Math.sin(b*Math.PI))*0.07,0,0], hips:[i?-0.05:0.05,0.905,0], hipsTurn:[0,0,(i?1:-1)*0.07*k], chest:[-0.03,(i?1:-1)*0.20*k,0], head:[0,(i?-1:1)*0.10,(i?1:-1)*0.10*k], footR:foot(0,-0.115), footL:foot(1,0.115) }; }],
  ['clap','Slow Clap','rare',8,4.2,0.62, t=>{ const p = Math.pow(Math.abs(Math.sin(t*2.6)),0.7), nod = Math.sin(t*2.6)*0.05; return { fist:[0.05], R:[0.158-0.17*p,-0.10,0.33,0], poleR:[-0.7,-0.8,0], L:[-0.158+0.17*p,-0.12,0.33,0], poleL:[0.7,-0.8,0], head:[0.08+nod,0,0.08], hips:[0.02,0.925,0] }; }],
  ['shuffle','Bone Shuffle','epic',12,7.2,0.55, t=>{ const w = t*2*Math.PI*1.9, side = Math.sin(w/2), dip = 0.5-0.5*Math.cos(w), roll = w*1.0; return { fist:[0.8], hips:[side*0.075,0.900-dip*0.055,0], hipsTurn:[0.10,side*0.30,-side*0.10], spine:[0.05,-side*0.22,side*0.10], chest:[0.03,-side*0.25,side*0.05], neck:[-0.05,side*0.10,0], head:[0.02+dip*0.10,side*0.10,-side*0.12],
      R:[0.09,-0.13+0.095*Math.sin(roll),0.30+0.07*Math.cos(roll),0.2], poleR:[-0.9,-0.6,0], L:[-0.09,-0.13-0.095*Math.sin(roll),0.30-0.07*Math.cos(roll),0.2], poleL:[0.9,-0.6,0], footR:[-0.16,0.085+Math.max(0,side)*0.06,0.02,Math.max(0,side)*0.55,-0.3+Math.max(0,side)*0.7], footL:[0.16,0.085+Math.max(0,-side)*0.06,0.02,Math.max(0,-side)*0.55,0.3-Math.max(0,-side)*0.7] }; }],
  ['mill','Windmill','epic',10,5.0,0.40, t=>{ const a = t*8.5, dip = 0.5-0.5*Math.cos(a), arm = a=>[0.49*Math.sin(a),0.49*Math.cos(a)]; const [ry,rz] = arm(a), [ly,lz] = arm(a+Math.PI); return { hips:[0,0.895-dip*0.04,0], hipsTurn:[0.06,Math.sin(a)*0.12,0], chest:[0,-Math.sin(a)*0.22,0], head:[-0.04,0,0], R:[-0.13,ry,rz,0], poleR:[-1,0,0], L:[0.13,ly,lz,0], poleL:[1,0,0], footR:[-0.17,0.085,0.04,0,-0.3], footL:[0.17,0.085,-0.04,0,0.3] }; }],
  ['flex','Iron Arms','epic',15,4.6,1.0, t=>{ const second = smooth(clamp((t-2.1)*3,0,1)), p = Math.max(0,Math.sin(t*7))*0.025; return second<0.5 ? { fist:[1], ...both(0.27-p,0.245-p,0.02,-0.5,0.8,-0.75,-0.1), chest:[-0.08,Math.sin(t*1.6)*0.18,0], head:[-0.02,Math.sin(t*1.6)*0.5,0], footR:[-0.18,0.085,0.02,0,-0.35], footL:[0.18,0.085,-0.02,0,0.35], hips:[0,0.905,0] }
      : { fist:[1], R:[0.06,-0.23,0.31,0], poleR:[-1,-0.1,0], L:[-0.06,-0.23+p,0.31,0], poleL:[1,-0.1,0], spine:[0.10,0.12,0], chest:[0.14,0.10,0], head:[-0.16,-0.2,0.05], hips:[0,0.885,-0.03], hipsTurn:[0.10,0.12,0], footR:[-0.18,0.085,0.10,0,-0.3], footL:[0.18,0.085,-0.08,0,0.4] }; }],
  ['flip','Somersault','legendary',19,3.0,0.66, t=>{ const wind = smooth(clamp(t/0.32,0,1))*(1-clamp((t-0.32)/0.08,0,1)), u = clamp((t-0.36)/0.72,0,1), air = u>0 && u<1, land = u>=1 ? Math.max(0,1-(t-1.08)/0.28) : 0, end = smooth(clamp((t-1.25)*4,0,1)), low = Math.max(wind,land), tuck = air ? Math.sin(u*Math.PI) : 0;
      return { hips:[0,0.93-low*0.24,-low*0.08], hipsTurn:[low*0.45+tuck*0.3,0,0], spine:[low*0.22+tuck*0.3,0,0], chest:[low*0.1+tuck*0.2-end*0.06,0,0], head:[-0.05-end*0.10,0,0], body:[4*0.72*u*(1-u),-Math.PI*2*(air ? lerp(u,smooth(u),0.55) : 0),0],
        ...(air ? both(0.04,-0.34+0.7*(1-tuck)*0.5,0.24,0,0.8,-0.5,-0.4) : wind>0 && u===0 ? both(0.12,-0.36,-0.26*wind,0,0.3,-0.2,-1) : both(0.20*end+0.10,lerp(-0.40,0.44,end),0.10,0,1,-0.3,-0.2)),
        footR:[-0.13,0.085+tuck*0.46,tuck*0.20,tuck*0.4,-0.2], footL:[0.13,0.085+tuck*0.46,tuck*0.20,tuck*0.4,0.2] }; }],
].map(([id,name,rarity,level,time,peak,move])=>({ kind:'emote', id, name, rarity, level, time, peak, move }));
const HANGING = t=>({ fist:[0.9], ...both(0.10,0.46,0.09,0,1,-0.25,-0.35), hips:[0,0.95,0], hipsTurn:[0.03,0,0], footR:[-0.10,0.13,-0.06+Math.sin(t*1.9)*0.05,0.6,-0.1], footL:[0.10,0.15,0.03+Math.sin(t*1.9+1)*0.05,0.6,0.1], body:[0.35+Math.sin(t*1.3)*0.05,Math.sin(t*0.9)*0.05,0] });
const itemOf = (kind, id)=>(kind==='outfit' ? OUTFITS : kind==='chute' ? CHUTES : EMOTES).find(o=>o.id===id);
const ALL_ITEMS = [...OUTFITS, ...CHUTES, ...EMOTES].sort((a,b)=>a.level-b.level);
function putPose(b, p){
  const turn = (bone,i)=>bone.rotation.set(p[i],p[i+1],p[i+2],'YXZ'), foot = (side,i)=>plantFoot(b,side,p[i],p[i+1],p[i+2],p[i+3],p[i+4]), arm = (side,i,j)=>swingArm(b,side,p[i],p[i+1],p[i+2],gp.set(p[j],p[j+1],p[j+2]),p[i+3],p[AT.fist]);
  b.hips.position.set(p[0],p[1],p[2]); turn(b.hips,3); hipsQ.copy(b.hips.quaternion); b.hips.updateMatrix(); hipsInv.copy(b.hips.matrix).invert();
  foot('R',AT.footR); foot('L',AT.footL); turn(b.spine,6); turn(b.chest,9); turn(b.neck,12); turn(b.head,15); arm('R',AT.R,AT.poleR); arm('L',AT.L,AT.poleL); smallBones(b);
}
// f.stage = { yaw, own, emote, since, pose }: somebody who is not playing: in the lobby, or the winner after the match
function playEmote(f, emote){ if(f.stage){ f.stage.emote = emote; f.stage.since = 0; } }
function animateStage(f, dt){
  const s = f.stage, rig = f.rig, u = rig.userData, t = idleTime;
  s.since += dt; if(s.emote && s.since>=s.emote.time) s.emote = null;
  const base = standing(t, s.own), want = s.hang ? posed(HANGING(t),base) : s.emote ? posed(s.emote.move(s.since),base) : base, k = s.pose ? 1-Math.exp(-dt*(s.emote ? 17 : 8)) : 1;
  if(!s.pose) s.pose = want; else for(let i=0;i<POSE_LENGTH;i++) s.pose[i] = i>=AT.body && !s.hang ? want[i] : lerp(s.pose[i],want[i],k);
  putPose(u.bones, s.pose);
  const [jump, over, spin] = s.pose.slice(AT.body), c = 1.0, back = c*Math.sin(over), y = rig.rotation.y = s.yaw+Math.PI+spin;
  rig.rotation.x = over; rig.rotation.z = 0; rig.position.set(f.position.x-Math.sin(y)*back, f.position.y+jump+c*(1-Math.cos(over)), f.position.z-Math.cos(y)*back);
  const away = rig.position.distanceToSquared(camera.position); showBody(u, f.isPlayer ? away*0.25 : away); liveFace(u, dt, s.emote ? 1 : 0.4);
  u.shadowBlob.position.set(f.position.x, f.position.y+0.03, f.position.z); u.shadowBlob.scale.setScalar(clamp(1-jump*0.5,0.4,1));
}
