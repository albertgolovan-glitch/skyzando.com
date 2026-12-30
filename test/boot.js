// how long loading takes, and errors: node boot.js file
const {open}=require('./h.js');
(async()=>{const t0=Date.now(),{b,p,errs}=await open(process.argv[2],{rafOff:true});
 console.log('loaded in',Date.now()-t0,'ms; errors',errs.slice(0,6));
 console.log(await p.evaluate(()=>{const t=__t;let n=0,g=0;t.scene.traverse(o=>{if(o.isMesh){n++;g+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});return n+' meshes '+Math.round(g/1000)+'k triangles, '+(t.houses?t.houses.length:0)+' houses, obstacles '+t.obstacles.length+' bushes '+t.bushes.length}));
 await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
