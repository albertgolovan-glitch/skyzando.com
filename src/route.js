const outside = (h,x,z)=>{ const { box } = h.plan, p = into(h,x,z,pa); return Math.max(box.x0-p.x, p.x-box.x1, box.z0-p.z, p.z-box.z1); }; // metres outside its outline; negative inside
// The building whose net a spot belongs to, if any
function netAround(x, z){
  let best = null, near = Infinity;
  for(const h of housesNear(x,z)){
    if(h.plan.name==='pier') continue;
    const out = outside(h,x,z);
    if(out<YARD+0.4 && out<near){ near = out; best = h; }
  }
  return best;
}
const indoors = f=>{ const h = netAround(f.position.x,f.position.z); return h && outside(h,f.position.x,f.position.z)<0 ? h : null; };
function crosses(h, ax, az, bx, bz, m){ // does the way from a to b touch the building's outline, m metres wider than it is?
  const a = into(h,ax,az,pa), b = into(h,bx,bz,pb), { box } = h.plan, dx = b.x-a.x, dz = b.z-a.z; let t0 = 0, t1 = 1;
  for(const [f,d] of [[box.x0-m-a.x,-dx],[a.x-box.x1-m,dx],[box.z0-m-a.z,-dz],[a.z-box.z1-m,dz]]){
    if(Math.abs(d)<1e-9){ if(f>0) return -1; } else if(d<0) t0 = Math.max(t0,-f/d); else t1 = Math.min(t1,-f/d);
    if(t0>t1) return -1;
  }
  return t0;
}
// Open country: round the next building in the way
function around(px, pz, tx, tz, skip, out){
  out.x = tx; out.z = tz;
  const dist = Math.hypot(tx-px,tz-pz); let first = 1, house = null;
  for(const h of houses){
    if(h===skip || h.plan.name==='pier' || Math.hypot(h.x-px,h.z-pz)>h.plan.reach+45) continue;
    const t = crosses(h,px,pz,tx,tz,0.5);
    if(t>=0 && t*dist<45 && t<first){ first = t; house = h; }
  }
  if(!house) return out;
  const { box } = house.plan, m = 1.2; let best = Infinity;
  const q = {};
  for(const [cx,cz] of [[box.x0-m,box.z0-m],[box.x1+m,box.z0-m],[box.x1+m,box.z1+m],[box.x0-m,box.z1+m]]){
    outOf(house,cx,cz,q);
    const near = Math.hypot(q.x-px,q.z-pz), blocked = crosses(house,px,pz,q.x,q.z,0.45)>=0, len = near+Math.hypot(tx-q.x,tz-q.z)+(blocked ? 60 : 0);
    if(near>0.8 && len<best){ best = len; out.x = q.x; out.z = q.z; }
  }
  return out;
}
// Is the straight way between two places of the net free?
function netLine(net, x, y, z, k){
  const dx = net.X[k]-x, dz = net.Z[k]-z, n = Math.ceil(Math.hypot(dx,dz)/0.2); let h = y;
  for(let i=1;i<=n;i++){
    const ci = Math.round((x+dx*i/n-net.x0)/MESH), cj = Math.round((z+dz*i/n-net.z0)/MESH); let ok = false;
    if(ci>=0 && cj>=0 && ci<net.nx && cj<net.nz) for(const m of net.cells[cj*net.nx+ci]) if(Math.abs(net.Y[m]-h)<0.6){ h = net.Y[m]; ok = true; break; }
    if(!ok) return false;
  }
  return Math.abs(h-net.Y[k])<0.3;
}
// Where to walk next, in a straight line, to get from p to a goal at tx, ty, tz. out.tight: narrow in there, so slow down; out.left: metres still to go
function nextPoint(p, tx, ty, tz, out={}){
  const there = netAround(tx,tz), inThere = there && outside(there,tx,tz)<0.3, here = inThere && outside(there,p.x,p.z)<YARD+0.6 ? there : netAround(p.x,p.z);
  out.tight = false; out.left = Math.hypot(tx-p.x,tz-p.z); out.drop = false;
  if(here && (here===there || crosses(here,p.x,p.z,tx,tz,0.45)>=0)){ // through or out of this building
    const net = netOf(here), a = into(here,p.x,p.z,{}), k = netNode(net,a.x,p.y-here.y,a.z);
    let goal = -1;
    if(here===there && inThere){ const b = into(here,tx,tz,{}); goal = netNode(net,b.x,ty-here.y,b.z,4); }
    else { // the way out that is best for the goal
      const b = into(here,tx,tz,{}); let best = Infinity;
      const gx = clamp(b.x,net.x0,net.x0+(net.nx-1)*MESH), gz = clamp(b.z,net.z0,net.z0+(net.nz-1)*MESH);
      goal = netNode(net,gx,GROUND,gz,6);
    }
    if(k>=0 && goal>=0){
      const field = netField(net,goal);
      if(field[k]<Infinity){
        out.left = field[k];
        if(k!==goal && field[k]>0.4){
          let far = -1, m = k;
          for(let s=0;s<16 && m!==goal;s++){ // look ahead along the way: the farthest place in a clear line
            let next = -1, least = Infinity; const l = net.links[m];
            for(let q=0;q<l.length;q+=2){ const v = field[l[q]]+l[q+1]; if(v<least){ least = v; next = l[q]; } }
            if(next<0) break;
            if(net.Y[m]-net.Y[next]>0.65){ if(m===k){ far = next; out.drop = true; } break; } // over the edge
            m = next;
            if(netLine(net,a.x,p.y-here.y,a.z,m)) far = m; else if(s>2) break;
          }
          if(far<0) far = k; // squeezed in somewhere: first back to a proper place
          outOf(here,net.X[far],net.Z[far],out);
          out.tight = net.floor[k] || net.floor[far];
          return out;
        }
        if(here===there && inThere){ out.x = tx; out.z = tz; out.tight = true; return out; }
      }
    }
  }
  if(there && there!==here && inThere){ // the best place to enter that building's ground
    const net = netOf(there), b = into(there,tx,tz,{}), goal = netNode(net,b.x,ty-there.y,b.z,4);
    if(goal>=0){
      const field = netField(net,goal), a = into(there,p.x,p.z,{}); let best = Infinity, e = -1;
      for(let k=0;k<net.n;k++) if(net.edge[k]){ const d = Math.hypot(net.X[k]-a.x,net.Z[k]-a.z)+field[k]; if(d<best){ best = d; e = k; } }
      if(e>=0){ const q = outOf(there,net.X[e],net.Z[e],{}); out.left = best; return around(p.x,p.z,q.x,q.z,there,out); }
    }
  }
  return around(p.x,p.z,tx,tz,null,out);
}
