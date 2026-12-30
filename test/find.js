// where trees stand: prints the first obstacles by height
const {open}=require('./h.js');(async()=>{const {b,p}=await open(process.argv[2],{rafOff:true});console.log(await p.evaluate(()=>JSON.stringify(__t.obstacles.slice(0,3000).filter((o,i)=>i%40===0).map(o=>[o.x|0,o.z|0,+o.radius.toFixed(2),+o.height.toFixed(1)]))));await b.close()})();
