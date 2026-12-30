// lighter versions of every part for people further away; writes the file of the game
import { MeshoptSimplifier as Z } from 'meshoptimizer'; import fs from 'fs';
await Z.ready; const D=JSON.parse(fs.readFileSync('raw.json')); const buf=(s,T)=>{const b=Buffer.from(s,'base64');return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'); let tot=[0,0,0];
const GROUPS=[/^(arm|del)/,/^(fore|tw)/,/^(hand|f\d)/,/^thigh/,/^shin/,/^(foot|toe)/,/R$/], GROUP=D.bones.map(([b])=>GROUPS.findIndex(g=>g.test(b)));
for(const [n,p] of Object.entries(D.parts)){
  const map=buf(p.map,Uint16Array), P=buf(p.pos.M||p.pos.F,Int16Array), uv=buf(p.uv,Uint16Array), bone=buf(p.bone,Uint8Array), weight=buf(p.weight,Uint8Array), tri=Uint32Array.from(buf(p.tri,Uint16Array)), N=map.length, A=2+GROUPS.length, pos=new Float32Array(N*3), at=new Float32Array(N*A);
  for(let i=0;i<N;i++){for(let k=0;k<3;k++)pos[i*3+k]=P[map[i]*3+k]/16000;at[i*A]=uv[i*2]/65535;at[i*A+1]=uv[i*2+1]/65535;for(let j=0;j<4;j++){const g=GROUP[bone[map[i]*4+j]];if(g>=0)at[i*A+2+g]+=weight[map[i]*4+j]/255}}
  const hair=p.kind===2, size=Math.max(...[0,1,2].map(k=>{let a=9,b=-9;for(let i=0;i<N;i++){a=Math.min(a,pos[i*3+k]);b=Math.max(b,pos[i*3+k])}return b-a})), body=/^suit|^skin|^vest|^straps|^hands/.test(n), keep={head:[.30,.09],hands:[.22,.05],eyes:[.12,.04],beard0:[.6,.4],beard1:[.6,0],beard2:[0,0],pack:[.5,.24],hat_cap:[.5,.3],hat_beanie:[.5,.25],hood:[.6,.3],shoes:[.34,.12]}[n]||(hair?[.45,.20]:/^suit/.test(n)?[.42,.22]:[.45,.22]);
  const lods=[tri,...keep.map((r,j)=>{let [ix]=Z.simplifyWithAttributes(tri,pos,3,at,A,[.35,.35,...GROUPS.map(()=>body?.10:0)],null,Math.max(24,Math.floor(tri.length/3*r)*3),(hair?[.03,.08]:[.006,.018])[j]/size*1.0,hair?[]:['LockBorder']);if(j&&/lashes|brow/.test(n)||!r)ix=new Uint32Array(0);return ix})];
  p.lod=lods.map(l=>b64(Uint16Array.from(l)));delete p.tri;lods.forEach((l,i)=>tot[i]+=l.length/3);console.log(n.padEnd(18),lods.map(l=>l.length/3).join(' '));
}
fs.writeFileSync('../../people/people.json',JSON.stringify(D));console.log('KB',fs.statSync('../../people/people.json').size>>10);
