/* =======================================================================
   BUILDINGS, part 5: finding a way through them. Each plan gets a net of places to stand, half a metre
   apart on every floor; for any goal a table says from every place which neighbour is nearer.
======================================================================= */
const MESH = 0.5, YARD = 2; // spacing, and how much ground around the building belongs to the net
function buildNet(plan){
  const { box, solids } = plan, r = GIRTH+0.04, x0 = Math.floor((box.x0-YARD)/MESH)*MESH, z0 = Math.floor((box.z0-YARD)/MESH)*MESH;
  const nx = Math.round((Math.ceil((box.x1+YARD)/MESH)*MESH-x0)/MESH)+1, nz = Math.round((Math.ceil((box.z1+YARD)/MESH)*MESH-z0)/MESH)+1;
  const cells = Array.from({ length:nx*nz }, ()=>[]), X = [], Y = [], Zs = [], edge = [], links = [];
  const pad = plan.name==='pier' ? null : GROUND;
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){
    const x = x0+i*MESH, z = z0+j*MESH, near = solids.filter(q=>x>q.x0-r && x<q.x1+r && z>q.z0-r && z<q.z1+r), tops = pad===null ? [] : [pad];
    const at = near.map(q=>{ const px = clamp(x,q.x0,q.x1), pz = clamp(z,q.z0,q.z1), d = Math.hypot(x-px,z-pz); return { d, top:q.t0+q.tx*px+q.tz*pz, low:q.b0+q.bx*px+q.bz*pz }; }).filter(a=>a.d<r);
    for(const a of at) if(a.d<0.02 && (pad===null || a.top>pad+0.02)) tops.push(a.top);
    for(const y of new Set(tops.map(t=>Math.round(t*100)/100))){
      if(at.some(a=>a.top>y+STEP-0.05 && a.low<y+1.72 || a.d<0.02 && a.top>y+0.02 && (a.low<y+0.02 || a.top<=y+STEP))) continue; // no room to stand, inside something, or lifted onto it
      cells[j*nx+i].push(X.length); X.push(x); Y.push(y); Zs.push(z); edge.push(i===0 || j===0 || i===nx-1 || j===nz-1);
    }
  }
  const n = X.length, level = (c,y,up,down)=>{ let best = -1; for(const k of cells[c]) if(Y[k]-y<up && y-Y[k]<down && (best<0 || Y[k]>Y[best])) best = k; return best; };
  for(let k=0;k<n;k++){ // neighbours: a step up or down, or a drop over an edge
    const i = Math.round((X[k]-x0)/MESH), j = Math.round((Zs[k]-z0)/MESH), out = [];
    for(let dj=-1;dj<=1;dj++) for(let di=-1;di<=1;di++){
      if(!di && !dj || i+di<0 || i+di>=nx || j+dj<0 || j+dj>=nz) continue;
      const c = (j+dj)*nx+i+di, straight = level(c,Y[k],0.5,0.62);
      if(di && dj){ const a = level(j*nx+i+di,Y[k],0.5,0.62), b = level((j+dj)*nx+i,Y[k],0.5,0.62); if(a<0 || b<0) continue; } // no cutting corners
      if(straight>=0) out.push(straight, Math.hypot(di,dj)*MESH*(1+Math.abs(Y[straight]-Y[k])*0.4));
    }
    links.push(out);
  }
  for(let k=0;k<n;k++){ // drops: over an edge onto the floor below, not more than a storey and a half
    const i = Math.round((X[k]-x0)/MESH), j = Math.round((Zs[k]-z0)/MESH);
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]) for(const far of [1,2]){
      const a = i+di*far, b = j+dj*far; if(a<0 || a>=nx || b<0 || b>=nz) break;
      if(far===2 && level((j+dj)*nx+i+di,Y[k],0.5,0.62)>=0) break;
      const x = x0+a*MESH, z = z0+b*MESH, y = Y[k];
      // the way over the edge must be free at the height of the body
      if(solids.some(q=>q.y1>y+STEP && q.y0<y+TALL && [0,0.5,1].some(t=>{
        const px = lerp(X[k],x,t), pz = lerp(Zs[k],z,t), cx = clamp(px,q.x0,q.x1), cz = clamp(pz,q.z0,q.z1);
        return Math.hypot(px-cx,pz-cz)<0.3 && q.t0+q.tx*cx+q.tz*cz>y+STEP && q.b0+q.bx*cx+q.bz*cz<y+TALL;
      }))) break;
      const t = level(b*nx+a,y,-0.6,6.2);
      if(t<0) continue;
      const clear = !solids.some(q=>{ const cx = clamp(x,q.x0,q.x1), cz = clamp(z,q.z0,q.z1); return Math.hypot(x-cx,z-cz)<GIRTH+0.02 && q.t0+q.tx*cx+q.tz*cz>Y[t]+0.3 && q.b0+q.bx*cx+q.bz*cz<y+TALL; }); // no floor in between
      if(clear){ links[k].push(t, 5+(y-Y[t])*2); break; }
    }
  }
  const back = links.map(()=>[]); links.forEach((l,k)=>{ for(let q=0;q<l.length;q+=2) back[l[q]].push(k,l[q+1]); });
  return { x0, z0, nx, nz, cells, X, Y, Z:Zs, edge, links, back, n, fields:new Map(), floor:X.map((x,k)=>Y[k]>-0.02 && x>box.x0 && x<box.x1 && Zs[k]>box.z0 && Zs[k]<box.z1) };
}
const netOf = h=>h.plan.net || (h.plan.net = buildNet(h.plan));
// The place of the net nearest to a spot in the building's own frame; -1 if there is none within reach
function netNode(net, x, y, z, reach=2){
  const ci = Math.round((x-net.x0)/MESH), cj = Math.round((z-net.z0)/MESH); let best = -1, score = Infinity;
  for(let dj=-reach;dj<=reach;dj++) for(let di=-reach;di<=reach;di++){
    const i = ci+di, j = cj+dj; if(i<0 || j<0 || i>=net.nx || j>=net.nz) continue;
    for(const k of net.cells[j*net.nx+i]){
      const dy = Math.abs(net.Y[k]-y), s = Math.hypot(net.X[k]-x, net.Z[k]-z)+dy*(dy>0.9 ? 6 : 0.7);
      if(s<score){ score = s; best = k; }
    }
  }
  return best;
}
// How far every place is from the goal, on foot
function netField(net, goal){
  let f = net.fields.get(goal);
  if(f){ net.fields.delete(goal); net.fields.set(goal,f); return f; }
  f = new Float32Array(net.n).fill(Infinity); f[goal] = 0;
  const buckets = [[goal]]; // distances grow in small steps: sort them into shelves of a quarter metre
  for(let b=0;b<buckets.length;b++){
    const shelf = buckets[b]; if(!shelf) continue;
    for(let s=0;s<shelf.length;s++){
      const k = shelf[s], d = f[k], l = net.back[k];
      if(Math.floor(d*4)<b) continue;
      for(let q=0;q<l.length;q+=2){ const e = d+l[q+1]; if(e<f[l[q]]-1e-4){ f[l[q]] = e; const c = Math.floor(e*4); (buckets[c] || (buckets[c] = [])).push(l[q]); } }
    }
  }
  net.fields.set(goal,f);
  if(net.fields.size>60) net.fields.delete(net.fields.keys().next().value);
  return f;
}
