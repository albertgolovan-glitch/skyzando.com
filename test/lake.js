// is there a step where the water disc ends? and what does splashing down do
const {open}=require('./h.js');(async()=>{const {b,p,errs}=await open(process.argv[2],{rafOff:true});console.log(JSON.stringify(await p.evaluate(()=>{const t=__t,L=t.LAKE;let low=99,n=0,cut=0;for(let a=0;a<6.283;a+=.01){n++;const y=t.getGroundY(L.x+Math.cos(a)*(L.r+10),L.z+Math.sin(a)*(L.r+10));low=Math.min(low,y);if(y<-2.3)cut++}
 return {lowestGroundAtWaterEdge:+low.toFixed(1),shareOfEdgeBelowSwimLevel:+(cut/n).toFixed(3)}})),errs);await b.close()})();
