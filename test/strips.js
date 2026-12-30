// where could a plane take off? level, dry strips without roads or houses
const {open}=require('./h.js');
(async()=>{const {b,p,errs}=await open(process.argv[2],{w:300,h:200,rafOff:true});
 const r=await p.evaluate(()=>{const E=__t.ev,g=E('getGroundY'),cover=E('coverAt'),out=[];
  for(let x=-220;x<=220;x+=8)for(let z=-220;z<=220;z+=8)for(let a=0;a<180;a+=22.5){const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);let lo=1e9,hi=-1e9,ok=true,sum=0,n=0,lat=0;
   for(let u=-32;u<=32&&ok;u+=4)for(const w of[-6,0,6]){const X=x+c*u-s*w,Z=z+s*u+c*w;if(Math.hypot(X,Z)>232||cover(X,Z)||Math.hypot(X+130,Z+90)<86){ok=false;break}const h=g(X,Z);lo=Math.min(lo,h);hi=Math.max(hi,h);sum+=h;n++}
   if(ok)out.push([+(hi-lo).toFixed(1),x,z,a,+(sum/n).toFixed(1)])}
  out.sort((a,b)=>a[0]-b[0]);const keep=[];for(const o of out){if(keep.every(k=>Math.hypot(k[1]-o[1],k[2]-o[2])>45))keep.push(o);if(keep.length>16)break}return keep});
 console.log(r.map(v=>v.join(' ')).join('\n'));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(1)});
