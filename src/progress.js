/* =======================================================================
   PROGRESS: level, quests, statistics and what you wear.
   Kept in this browser, and in your own private record next to the game when the page offers one.
======================================================================= */
const MODES = {
  casual:{ name:'Casual', bots:0.55, xp:0.8, note:'Slower bots that miss a lot' },
  normal:{ name:'Normal', bots:1,    xp:1,   note:'29 bots, some of them very good' },
  expert:{ name:'Expert', bots:1.35, xp:1.4, note:'Sharp bots that hardly miss' },
};
const xpFor = level=>250+45*(level-1); // from this level to the next
function levelOf(xp){ let level = 1, need = xpFor(1); while(xp>=need){ xp -= need; need = xpFor(++level); } return { level, into:xp, need }; }
const QUESTS = [ // one of each group every day
  [['elim','Eliminate # fighters',4,220], ['bow','Eliminate # fighter with the Bone Bow',1,180], ['blade','Eliminate # fighter up close with a blade, axe or spear',1,200], ['damage','Deal # damage',500,200]],
  [['chest','Open # chests',8,160], ['places','Walk through # named places',4,160], ['pad','Ride a wind fan # times',3,140], ['heal','Use # bandages, kits or potions',5,150], ['crate','Open # supply drop',1,220], ['drive','Drive # metres in a car',800,180], ['fly','Take off in a plane # time',1,200]],
  [['top10','Finish in the top 10 # times',2,220], ['top5','Finish in the top 5 # time',1,240], ['minutes','Survive # minutes in all',8,180], ['match','Play # matches',3,150]],
].map(g=>g.map(([id,text,goal,xp])=>({ id, text, goal, xp, label:text.replace('#',goal) })));
function today(){ const d = new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function questsOf(day){ let h = 7; for(const c of day) h = (h*31+c.charCodeAt(0))%100003; return QUESTS.map((g,i)=>g[Math.floor(h/(i*13+1))%g.length]); }

function newProfile(){
  const body = Math.random()<0.5 ? 1 : 0;
  return { v:1, at:1, xp:0, mode:'normal', sound:0.8, speed:1, look:{ outfit:'drifter', body, skin:Math.floor(Math.random()*SKINS.length), style:STYLES_FOR[body][Math.floor(Math.random()*3)], hair:Math.floor(Math.random()*HAIRS.length), chute:'issue', emote:'wave' },
    stats:{ matches:0, wins:0, top10:0, elims:0, best:0, most:0, seconds:0, chests:0, damage:0 }, last:[], seen:[], day:'', quests:{} };
}
function cleaned(raw){ // whatever was stored: keep what makes sense, fill in the rest
  const p = newProfile(); if(!raw || typeof raw!=='object') return p;
  const num = (v,d,lo=0,hi=1e9)=>typeof v==='number' && isFinite(v) ? clamp(v,lo,hi) : d, whole = (v,d,lo,hi)=>Math.round(num(v,d,lo,hi));
  p.at = num(raw.at,1,1,1e15); p.xp = whole(raw.xp,0); p.sound = num(raw.sound,p.sound,0,1); p.speed = num(raw.speed,1,0.3,2.5); if(MODES[raw.mode]) p.mode = raw.mode;
  const level = levelOf(p.xp).level, l = raw.look||{}, may = (kind,id)=>{ const o = itemOf(kind,id); return o && o.level<=level; };
  p.look.body = l.body===1 ? 1 : l.body===0 ? 0 : p.look.body; p.look.skin = whole(l.skin,p.look.skin,0,SKINS.length-1); p.look.hair = whole(l.hair,p.look.hair,0,HAIRS.length-1);
  p.look.style = STYLES_FOR[p.look.body].includes(l.style) ? l.style : STYLES_FOR[p.look.body][0];
  if(l.face>=0 && l.face<FACE_FOR.length) p.look.face = Math.floor(l.face);
  for(const kind of ['outfit','chute','emote']) if(may(kind,l[kind])) p.look[kind] = l[kind];
  for(const k in p.stats) p.stats[k] = whole((raw.stats||{})[k],0);
  if(Array.isArray(raw.last)) p.last = raw.last.slice(0,8).filter(m=>m && typeof m==='object').map(m=>({ place:whole(m.place,21,1,21), elims:whole(m.elims,0,0,20), xp:whole(m.xp,0), mode:MODES[m.mode] ? m.mode : 'normal' }));
  if(Array.isArray(raw.seen)) p.seen = raw.seen.filter(id=>typeof id==='string').slice(0,80);
  if(typeof raw.day==='string' && raw.quests && typeof raw.quests==='object'){ p.day = raw.day; for(const k in raw.quests) if(QUESTS.some(g=>g.some(q=>q.id===k))) p.quests[k] = num(raw.quests[k],0); }
  return p;
}
function merged(a, b){ // two copies of the same person: more experience wins, and the latest wishes
  const more = b.xp>a.xp || (b.xp===a.xp && b.at>a.at) ? b : a, later = b.at>a.at ? b : a, p = JSON.parse(JSON.stringify(more));
  for(const k of ['mode','sound','speed','look','at']) p[k] = JSON.parse(JSON.stringify(later[k]));
  p.seen = [...new Set([...a.seen,...b.seen])]; return p;
}
const STORE = 'bonebound-profile';
let profile = (()=>{ let raw = null; try { raw = JSON.parse(localStorage.getItem(STORE)); } catch(err){} return cleaned(raw); })();
const cloud = { doc:null, ready:false, failed:false, busy:null, sent:'' }, profileWatchers = [];
function keepHere(){ try { localStorage.setItem(STORE, JSON.stringify(profile)); return true; } catch(err){ return false; } }
function keepThere(){ // one write at a time, and only when something is different
  if(!cloud.ready || cloud.busy) return cloud.busy || Promise.resolve();
  return cloud.busy = (async ()=>{
    for(let tries=0; tries<6; ){
      const now = JSON.stringify(profile); if(now===cloud.sent) break;
      try { await cloud.doc.set(JSON.parse(now)); cloud.sent = now; cloud.failed = false; }
      catch(err){ cloud.failed = true; if(!err || err.code!=='unavailable') break; tries += 3; await new Promise(r=>setTimeout(r,600+Math.random()*900)); }
    }
    cloud.busy = null; profileWatchers.forEach(f=>f());
  })();
}
let keepSoon = 0;
function saveProfile(wish){ // wish: something was chosen, not earned
  if(wish) profile.at = Date.now();
  keepHere(); clearTimeout(keepSoon); keepSoon = setTimeout(keepThere, 700);
}
keepHere(); // whoever you are on the first visit, you are the same person on the next one
(async ()=>{
  try {
    if(!window.claude || !window.claude.use) return;
    const [db,user] = await Promise.all([window.claude.use('db'),window.claude.use('user')]), id = db && user ? await user.id() : null;
    if(!id) return;
    cloud.doc = db.doc('data/users/'+id+'/profile');
    cloud.doc.onSnapshot(snap=>{
      if(snap.metadata.hasPendingWrites) return;
      const before = JSON.stringify(profile);
      if(snap.exists){ const there = cleaned(snap.data()); if(!snap.metadata.fromCache) cloud.sent = JSON.stringify(snap.data()); profile = merged(profile, there); }
      if(!snap.metadata.fromCache) cloud.ready = true; // only now is it known what is stored, so only now may it be replaced
      if(JSON.stringify(profile)!==before) keepHere();
      profileWatchers.forEach(f=>f());
      const there = snap.exists ? cleaned(snap.data()) : null, news = there ? there.xp<profile.xp || there.at<profile.at : profile.xp>0 || profile.at>1;
      if(cloud.ready && news && !snap.metadata.fromCache){ clearTimeout(keepSoon); keepSoon = setTimeout(keepThere, 700); }
    }, ()=>{ cloud.ready = false; cloud.doc = null; profileWatchers.forEach(f=>f()); });
  } catch(err){}
})();
function startDay(){ const d = today(); if(profile.day!==d){ profile.day = d; profile.quests = {}; } return questsOf(d); }
const unlocked = item=>item.level<=levelOf(profile.xp).level;

/* ---- what you do in one match ---- */
const run = { counts:{}, places:new Set(), told:new Set(), result:null };
function track(what, n=1){
  if(!matchStarted || gameOver) return;
  run.counts[what] = (run.counts[what]||0)+n;
  const quest = startDay().find(q=>q.id===what), done = quest ? profile.quests[what]||0 : 0;
  if(quest && done<quest.goal && done+run.counts[what]>=quest.goal && !run.told.has(what)){ run.told.add(what); pushKillfeed('Quest complete: '+quest.label, 'quest'); playChime(); }
}
function finishRun(won, left){ // counts the match once and says what it was worth
  if(run.result) return run.result;
  const place = won ? 1 : left ? Math.max(2,aliveCount) : aliveCount+1, seconds = Math.max(0,Math.round(matchElapsed)), n = k=>run.counts[k]||0, mode = MODES[profile.mode], quests = startDay(), before = levelOf(profile.xp), rows = [];
  const add = (label,xp)=>{ xp = Math.round(xp); if(xp>0) rows.push({ label, xp }); };
  add(won ? 'Last one standing' : `Finished #${place}`, won ? 420 : (2+NUM_BOTS-place)*9);
  add(n('elim')===1 ? '1 elimination' : n('elim')+' eliminations', n('elim')*45);
  add(`Survived ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`, seconds/4);
  add(n('chest')===1 ? '1 chest opened' : n('chest')+' chests opened', n('chest')*8);
  const plain = rows.reduce((s,r)=>s+r.xp,0); if(mode.xp>1) add(`${mode.name} bonus`, plain*(mode.xp-1)); else if(mode.xp<1 && plain) rows.push({ label:`${mode.name} match`, xp:-Math.round(plain*(1-mode.xp)) });
  // quests
  const counts = { ...run.counts, places:run.places.size, minutes:seconds/60, match:1, top10:place<=10 ? 1 : 0, top5:place<=5 ? 1 : 0 };
  for(const q of quests){
    const had = profile.quests[q.id]||0, now = Math.min(q.goal, had+(counts[q.id]||0)); profile.quests[q.id] = Math.round(now*100)/100;
    if(had<q.goal && now>=q.goal) rows.push({ label:'Quest: '+q.label, xp:q.xp });
  }
  const gained = Math.max(0,rows.reduce((s,r)=>s+r.xp,0)), s = profile.stats;
  profile.xp += gained; s.matches++; if(won) s.wins++; if(place<=10) s.top10++; s.elims += n('elim'); s.best = s.best ? Math.min(s.best,place) : place; s.most = Math.max(s.most,n('elim')); s.seconds += seconds; s.chests += n('chest'); s.damage += Math.round(n('damage'));
  profile.last.unshift({ place, elims:n('elim'), xp:gained, mode:profile.mode }); profile.last.length = Math.min(8,profile.last.length);
  const after = levelOf(profile.xp);
  saveProfile(); clearTimeout(keepSoon); keepThere(); forgetMatch();
  return run.result = { won, place, seconds, elims:n('elim'), rows, gained, before, after, gifts:ALL_ITEMS.filter(o=>o.level>before.level && o.level<=after.level) };
}
