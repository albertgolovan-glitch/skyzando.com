// how bots behave with houses: node inhouse.js file seconds. Player is out of the match.
const {open}=require('./h.js');
(async()=>{const [,,file,secs]=process.argv;const {b,p,errs}=await open(file,{rafOff:true});const t0=Date.now(),all=[];
 while(Date.now()-t0<+secs*1000){if(all.length){await p.goto('http://game.test/');await p.waitForFunction(()=>window.__t)}
  all.push(await p.evaluate(()=>{const t=__t;t.startMatch();t.skipDrop();t.bots.forEach(b=>b.landedAt=0);t.player.position.y=-400;t.player.alive=false;
   const o={through:0,stuck:0,inT:0,upT:0,roofT:0,T:0,chIn:0,chOut:0,first:[],plans:{},skips:0,hits:0,storm:0,fell:0,sec:0,stuckEx:[],thEx:[],glass:0,doors:0,hopIn:0,wallShots:0};
   const inn=t.chestObjs.filter(c=>c.house).length,mem=t.bots.map(b=>({x:b.position.x,z:b.position.z,t:0,first:0,hp:100,skips:0}));let n=0;const opened=new Set();
   while(n<60*260&&t.bots.filter(b=>b.alive).length>1){n++;const was=t.bots.map(b=>b.position.clone());const alive=t.bots.map(b=>b.alive);t.updateMist(n/60,t.elapsed);t.fixedUpdate(1/60);t.updateHouses(1/60);
    if(n%30===0){for(const q of t.particles)t.scene.remove(q.mesh);t.particles.length=0;for(const d of t.dmgNumbers)d.el.remove();t.dmgNumbers.length=0}
    t.bots.forEach((b,i)=>{if(!b.alive){if(alive[i]){if(b.lastDamageBy);else o.storm++}return}const m=b.mind,w=b.position,v=was[i];o.T++;const h=t.houseAt(w.x,w.z);if(h&&w.y>h.y-.1&&b.headroom<8){o.inT++;if(w.y-h.y>1.8)o.upT++}else if(h&&w.y-h.y>2)o.roofT++;
     o.plans[m.plan.name]=(o.plans[m.plan.name]||0)+1;
     if([.62,.85,1.1].every(e=>t.wallHit(v.x,v.y+e,v.z,w.x,w.y+e,w.z)<=1)){o.through++;if(o.thEx.length<4&&h){const a=t.into(h,v.x,v.z,{}),c=t.into(h,w.x,w.z,{});o.thEx.push([h.plan.name,a.x.toFixed(2),a.z.toFixed(2),(v.y-h.y).toFixed(2),'>',c.x.toFixed(2),c.z.toFixed(2),(w.y-h.y).toFixed(2)].join(' '))}}
     const q=mem[i];q.t++;if(q.t>=120){if(m.speed>1.5&&Math.abs(w.y-(q.y??-99))<.6&&Math.hypot(w.x-q.x,w.z-q.z)<.5&&!['fight','heal','cheer'].includes(m.plan.name)){o.stuck++;if(o.stuckEx.length<6){const p=m.plan,a=h?t.into(h,w.x,w.z,{}):w,g=h&&p.x!==undefined?t.into(h,p.x,p.z,{}):{x:p.x||0,z:p.z||0};o.stuckEx.push([p.name,h?h.plan.name:'open',a.x.toFixed(1),a.z.toFixed(1),(w.y-(h?h.y:0)).toFixed(1),'to',g.x.toFixed(1),g.z.toFixed(1),((p.y??0)-(h?h.y:0)).toFixed(1),p.thing?p.thing.kind:'',m.way.tight].join(' '))}}q.t=0;q.x=w.x;q.y=w.y;q.z=w.z}
    });
    for(const c of t.chestObjs)if(c.opened&&!opened.has(c)){opened.add(c);if(c.house)o.chIn++;else o.chOut++}}
   o.sec=Math.round(n/60);o.skips=t.bots.reduce((a,b)=>a+b.mind.skip.size,0);o.first=inn;o.glass=t.houses.reduce((a,h)=>a+h.panes.filter(p=>!p).length,0);o.doors=t.houses.reduce((a,h)=>a+h.doors.filter(d=>d>0).length,0);return o}))}
 const sum={},ex=[],th=[];for(const o of all){for(const k in o)if(typeof o[k]==='number')sum[k]=(sum[k]||0)+o[k];for(const k in o.plans){sum.plans=sum.plans||{};sum.plans[k]=(sum.plans[k]||0)+o.plans[k]}ex.push(...o.stuckEx);th.push(...o.thEx)}
 const N=all.length,P=sum.plans,tp=Object.values(P).reduce((a,b)=>a+b);for(const k in P)P[k]=(P[k]/tp*100).toFixed(1)+'%';
 console.log('matches',N,'sec',(sum.sec/N).toFixed(0),'inside',(sum.inT/sum.T*100).toFixed(1)+'%','upstairs',(sum.upT/sum.T*100).toFixed(1)+'%','roof',(sum.roofT/sum.T*100).toFixed(1)+'%','chests in/out per match',(sum.chIn/N).toFixed(1),(sum.chOut/N).toFixed(1),'given up',(sum.skips/N).toFixed(1),'storm',sum.storm/N,'broken panes',(sum.glass/N).toFixed(1),'doors',(sum.doors/N).toFixed(1),'| stuck',sum.stuck,'through',sum.through,'per',(sum.T/60).toFixed(0),'bot seconds');console.log(JSON.stringify(P));console.log(ex.slice(0,12).join('\n'));console.log('TH',th.slice(0,8).join(' | '),errs);await b.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
