// the island as a flat picture, without a browser: node tools/map.js OUT.ppm
const fs=require('fs'),S=__dirname+'/../';const g=fs.readFileSync(S+'src/game.html','utf8');
const cut=(a,b)=>g.slice(g.indexOf(a),g.indexOf(b));
const noise=cut('function hashN(','//@@seasons@@');const math=cut('function rand(a,b)','function approachVel');
const sites=fs.readFileSync(S+'src/town.js','utf8');const sitesOnly=sites.slice(sites.indexOf('const SITES'),sites.indexOf('];')+2);
const src=`const WORLD={spawnRadius:420};${math}${noise}${fs.readFileSync(S+'src/seasons.js','utf8')};const t0=Date.now();${fs.readFileSync(S+'src/terrain.js','utf8')};console.log('terrain ms',Date.now()-t0);${sitesOnly}
return {HALF,seasonAt,worldAt,sharesAt,getGroundY,coverAt,PLACES,SITES,PARKED,LAKE,WORLDS,ROADS,RUNWAYS,placeDist,heights,settled};`;
const m=new Function(src)();const N=972,b=Buffer.alloc(N*N*3);
const C=[[103,128,59],[215,224,234],[140,185,80],[170,110,50],[215,182,124]];const area=[0,0,0,0,0];let tot=0;
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=i-486+.5,z=j-486+.5,h=m.getGroundY(x,z),s=m.sharesAt(x,z),r=Math.hypot(x,z);let c=[0,0,0];for(let k=0;k<5;k++)for(let q=0;q<3;q++)c[q]+=C[k][q]*s[k];
 const sx=m.getGroundY(x+1.5,z)-m.getGroundY(x-1.5,z),sz=m.getGroundY(x,z+1.5)-m.getGroundY(x,z-1.5);let l=1-0.22*sx-0.16*sz+h*0.006;if(h<-5){c=[60,100,130];l=1}else if(Math.hypot(x-m.LAKE.x,z-m.LAKE.z)<82&&h<-1.1){c=[79,134,173];l=1}const cv=m.coverAt(x,z);if(cv===2)c=[150,120,80];if(cv===3)c=[120,110,100];if(Math.abs(r-420)<.8)c=[255,0,0];
 if(r<420){tot++;let w=0,mm=0;for(let k=0;k<5;k++)if(s[k]>mm){mm=s[k];w=k}area[w]++}
 for(let q=0;q<3;q++)b[(j*N+i)*3+q]=Math.max(0,Math.min(255,c[q]*Math.max(.3,Math.min(1.6,l))))}
const dot=(x,z,w,col)=>{for(let j=-w;j<=w;j++)for(let i=-w;i<=w;i++){const a=Math.round(x+486)+i,c=Math.round(z+486)+j;if(a>=0&&c>=0&&a<N&&c<N)for(let q=0;q<3;q++)b[(c*N+a)*3+q]=col[q]}};
for(const s of m.SITES)dot(s[1],s[2],5,[60,30,30]);for(const p of m.PARKED)dot(p[1],p[2],2,[255,255,0]);
/*
console.log('shares',area.map((a,i)=>m.WORLDS[i].season+' '+(a/tot*100).toFixed(0)+'%').join(', '));
for(const p of m.PLACES){const s=m.sharesAt(p.x,p.z);const k=s.indexOf(Math.max(...s));const edge=[0,1,2,3,4,5,6,7].map(a=>m.worldAt(p.x+Math.cos(a*.785)*p.r,p.z+Math.sin(a*.785)*p.r));console.log((p.name||'-').padEnd(16),p.x,p.z,'y',p.y.toFixed(1),m.WORLDS[k].season,s[k].toFixed(2),edge.join(''),'d',Math.hypot(p.x,p.z).toFixed(0))}
const steep=[];m.ROADS.forEach((w,n)=>{let mx=0,at;for(let i=2;i<w.length;i++){const g=Math.abs(m.getGroundY(...w[i])-m.getGroundY(...w[i-2]))/Math.max(1,Math.hypot(w[i][0]-w[i-2][0],w[i][1]-w[i-2][1]));if(g>mx){mx=g;at=w[i]}}steep.push(n+':'+mx.toFixed(2)+(mx>.4?'@'+at.map(v=>v.toFixed()):''))});console.log('road slopes',steep.join(' '));
// do the houses stand clear of roads and of each other, inside their level ground?
const boxes={shed:[-3.3,2.9,-2.4,2.6],cottage:[-5.2,5.2,-4.4,4.5],house:[-5.7,5.7,-4.9,5],inn:[-6.7,6.7,-5.4,6.8],block:[-6.9,6.8,-5.4,5.4],barn:[-6.8,6.9,-5.4,5.8],hangar:[-8.1,7.7,-5.7,5.7],depot:[-9.6,9.9,-6.4,7.3],church:[-4.6,4.6,-8.4,13],ruin:[-5,6.5,-5.3,5.2],market:[-7.8,8,-4.8,4.8],pier:[-3.2,3,-1.5,19],logs:[-1.5,1.3,-2.5,2.5]};
const H=m.SITES.map(([n,x,z,t,l,f])=>({n,x,z,a:t*Math.PI/180,m:f?-1:1,b:boxes[n]}));const into=(h,x,z)=>{const c=Math.cos(h.a),s=Math.sin(h.a),dx=x-h.x,dz=z-h.z;return[(dx*c-dz*s)*h.m,dx*s+dz*c]};const outOf=(h,lx,lz)=>{const c=Math.cos(h.a),s=Math.sin(h.a),p=lx*h.m;return[h.x+p*c+lz*s,h.z-p*s+lz*c]};
for(const h of H){if(h.n==='pier')continue;const [x0,x1,z0,z1]=h.b;let road=9;for(const w of m.ROADS)for(const p of w){const q=into(h,...p);road=Math.min(road,Math.hypot(Math.max(x0-q[0],0,q[0]-x1),Math.max(z0-q[1],0,q[1]-z1)))}
 let lo=1e9,hi=-1e9;for(let a=x0-1.5;a<=x1+1.5;a+=1.5)for(let b=z0-1.5;b<=z1+1.5;b+=1.5){const y=m.getGroundY(...outOf(h,a,b));lo=Math.min(lo,y);hi=Math.max(hi,y)}
 let near='';for(const g of H)if(g!==h){let hit=false;for(let a=g.b[0]-1.2;a<=g.b[1]+1.2;a+=.8)for(let b=g.b[2]-1.2;b<=g.b[3]+1.2;b+=.8){const q=into(h,...outOf(g,a,b));if(q[0]>x0&&q[0]<x1&&q[1]>z0&&q[1]<z1)hit=true}if(hit)near=' TOUCHES '+g.n+'@'+g.x+','+g.z}
 for(const p of m.PARKED){const q=into(h,p[1],p[2]);if(Math.hypot(Math.max(x0-q[0],0,q[0]-x1),Math.max(z0-q[1],0,q[1]-z1))<1.6)near+=' CAR'+p[1]+','+p[2]}
 if(road<2.3||hi-lo>0.25||near)console.log('CHECK',h.n,h.x,h.z,'road',road.toFixed(1),'level',(hi-lo).toFixed(2),near)}
*/
const boxes={shed:[-3.3,2.9,-2.4,2.6],cottage:[-5.2,5.2,-4.4,4.5],house:[-5.7,5.7,-4.9,5],inn:[-6.7,6.7,-5.4,6.8],block:[-6.9,6.8,-5.4,5.4],barn:[-6.8,6.9,-5.4,5.8],hangar:[-8.1,7.7,-5.7,5.7],depot:[-9,9,-7,7]};
const far=(x,z)=>{let d=99;for(const [n,hx,hz,t,l,f] of m.SITES){const b=boxes[n]||[-7,7,-6,6],a=t*Math.PI/180,c=Math.cos(a),s=Math.sin(a),dx=x-hx,dz=z-hz,u=(dx*c-dz*s)*(f?-1:1),v=dx*s+dz*c;d=Math.min(d,Math.hypot(Math.max(b[0]-u,0,u-b[1]),Math.max(b[2]-v,0,v-b[3])))}return d};
const out=[];for(const [key,tx,tz] of [['field',-60,-310],['truck',-238,-226],['field',30,-212],['truck',212,-214],['roadster',318,-142],['field',282,-152],['roadster',-316,92],['truck',-300,60],['field',-200,240],['roadster',286,193],['field',254,186],['truck',250,230],['field',124,307]]){let best=null;
 for(const w of m.ROADS)for(let i=1;i<w.length-1;i++){const [x,z]=w[i];if(Math.hypot(x-tx,z-tz)>34)continue;let dx=w[i+1][0]-w[i-1][0],dz=w[i+1][1]-w[i-1][1];const l=Math.hypot(dx,dz);dx/=l;dz/=l;for(const s of [-1,1])for(const off of [3.1,3.8]){const px=x-dz*off*s,pz=z+dx*off*s;const f=far(px,pz);let lo=1e9,hi=-1e9;for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const y=m.getGroundY(px+a,pz+b);lo=Math.min(lo,y);hi=Math.max(hi,y)}let road=9;for(const q of m.ROADS)for(const p of q)road=Math.min(road,Math.hypot(p[0]-px,p[1]-pz));if(f<3.4||hi-lo>.9||road<2.9)continue;const score=Math.hypot(px-tx,pz-tz);if(!best||score<best.score)best={score,px,pz,deg:(90+Math.atan2(dz,dx)*180/Math.PI+(s>0?0:180)+360)%360,f,d:hi-lo}}}
 if(best)out.push(`['${key}',${best.px.toFixed(1)},${best.pz.toFixed(1)},${Math.round(best.deg)}]`);else console.log('none',key,tx,tz)}
for(const [i,u,w] of [[3,-24,0],[3,-9,9],[4,-26,0]]){const r=m.RUNWAYS[i],c=Math.cos(r.turn),s=Math.sin(r.turn),x=r.x+c*u-s*w,z=r.z+s*u+c*w;out.push(`['biplane',${x.toFixed(1)},${z.toFixed(1)},${(90+r.turn*180/Math.PI).toFixed(1)}]`);console.log(i,'house',far(x,z).toFixed(1))}
for(const r of m.RUNWAYS){let mx=0,lo=1e9;const c=Math.cos(r.turn),s=Math.sin(r.turn);for(let u=-r.half;u<r.half;u+=2)for(const w of [-4,0,4]){const y=m.getGroundY(r.x+c*u-s*w,r.z+s*u+c*w),q=m.getGroundY(r.x+c*(u+2)-s*w,r.z+s*(u+2)+c*w);mx=Math.max(mx,Math.abs(q-y)/2);lo=Math.min(lo,far(r.x+c*u-s*w,r.z+s*u+c*w))}let rise=0;for(const k of [-1,1])for(let u=r.half;u<r.half+70;u+=3){const a=(m.getGroundY(r.x+c*u*k,r.z+s*u*k)-m.getGroundY(r.x+c*r.half*k,r.z+s*r.half*k)-3)/(u-r.half+8);if(k===1)rise=Math.max(rise,a)}console.log('runway',r.x,r.z,'slope',mx.toFixed(2),'house',lo.toFixed(1),'hill ahead',rise.toFixed(2))}
console.log(out.join(', '));
