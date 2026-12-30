/* =======================================================================
   THE LAND: ground, roads, water, sea and sky
======================================================================= */
const windTime = { value:0 }; // seconds, shared by everything that moves in the wind
// Small pictures of what the ground is made of. Red and green say which way the surface leans, blue how bright it is: the colours come from the island map
function packDetail(canvas, strength){
  const S = canvas.width, x = canvas.getContext('2d'), im = x.getImageData(0,0,S,S), d = im.data, lum = new Float32Array(S*S);
  for(let i=0;i<lum.length;i++) lum[i] = (d[i*4]*0.3+d[i*4+1]*0.6+d[i*4+2]*0.1)/255;
  for(let j=0, k=0;j<S;j++) for(let i=0;i<S;i++, k++){
    const nx = (lum[j*S+(i+S-1)%S]-lum[j*S+(i+1)%S])*strength, ny = (lum[(j+S-1)%S*S+i]-lum[(j+1)%S*S+i])*strength;
    d[k*4] = clamp(nx*127+128,0,255); d[k*4+1] = clamp(ny*127+128,0,255); d[k*4+2] = lum[k]*255;
  }
  x.putImageData(im,0,0);
  const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
  return t;
}
function groundDetail(strength, paint){ const c = newCanvas(512), x = c.getContext('2d', { willReadFrequently:true }); fill(x, 512, '#808080'); paint(x, 512); return packDetail(c, strength); }
// Noise that repeats without a seam: u and v run from 0 to 1, fu and fv say how many bumps there are each way
function loopNoise(u, v, fu, fv=fu){
  u *= fu; v *= fv; const x0 = Math.floor(u), z0 = Math.floor(v), sx = smooth(u-x0), sz = smooth(v-z0), a = ((x0%fu)+fu)%fu, b = ((z0%fv)+fv)%fv, a1 = (a+1)%fu, b1 = (b+1)%fv, o = fu*31, q = fv*17;
  return lerp(lerp(hashN(a+o,b+q),hashN(a1+o,b+q),sx),lerp(hashN(a+o,b1+q),hashN(a1+o,b1+q),sx),sz);
}
const grassDetail = groundDetail(1.6, (c,s)=>{
  blotches(c, s, 60, 40, 130, ['150,150,120','90,100,85','120,125,95'], 0.35);
  for(let i=0;i<9000;i++){
    const a = rand(-0.9,0.9), l = rand(5,17), v = rand(60,205), w = rand(-14,14), warm = rand(0,22);
    c.strokeStyle = `rgba(${(v+warm)|0},${(v+8)|0},${(v-warm)|0},${rand(0.35,0.85)})`; c.lineWidth = rand(0.8,1.8);
    wrapped(s, Math.random()*s, Math.random()*s, 18, (x,y)=>{ c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+Math.sin(a)*l*0.4,y-l*0.6,x+Math.sin(a)*l+w*0.2,y-l*Math.cos(a)); c.stroke(); });
  }
});
const earthDetail = groundDetail(2.2, (c,s)=>{
  blotches(c, s, 90, 20, 110, ['160,150,135','95,92,88','130,122,110'], 0.4);
  grains(c, s, 5200, 0.6, 2.2, ['190,182,170','70,66,60','150,142,130'], 0.6);
  for(let i=0;i<420;i++){ const r = rand(2,7), v = rand(105,190)|0, sq = rand(0.6,1), a = rand(0,3); wrapped(s, Math.random()*s, Math.random()*s, 12, (x,y)=>{
    c.fillStyle = 'rgba(45,42,38,0.55)'; c.beginPath(); c.ellipse(x+1.5,y+2,r,r*sq,a,0,7); c.fill(); c.fillStyle = `rgb(${v},${v-5},${v-12})`; c.beginPath(); c.ellipse(x,y,r,r*sq,a,0,7); c.fill(); }); }
});
const rockDetail = groundDetail(3.2, (c,S)=>{ // broken faces with cracks between them, layers and grain
  const im = c.createImageData(S,S), d = im.data, NU = 5, NV = 8, cells = Array.from({ length:NU*NV }, ()=>[Math.random(),Math.random(),rand(-1,1),rand(-1,1),rand(-1,1)]);
  for(let j=0, k=0;j<S;j++) for(let i=0;i<S;i++, k+=4){
    const u0 = i/S, v0 = j/S, wu = loopNoise(u0,v0,6)-0.5, wv = loopNoise(u0+0.37,v0+0.11,7)-0.5, u = u0+wu*0.09, v = v0+wv*0.07, cu = Math.floor(u*NU), cv = Math.floor(v*NV);
    let near = 9, next = 9, face = 0;
    for(let b=cv-1;b<=cv+1;b++) for(let a=cu-1;a<=cu+1;a++){
      const q = cells[((b+NV)%NV)*NU+(a+NU)%NU], x = a+q[0]-u*NU, y = b+q[1]-v*NV, r = x*x+y*y;
      if(r<near){ next = near; near = r; face = q[2]*0.5+q[3]*x*0.55+q[4]*y*0.55; } else if(r<next) next = r;
    }
    const edge = Math.sqrt(next)-Math.sqrt(near), open = loopNoise(u0,v0,3)*0.6+loopNoise(u0,v0,11)*0.4, crack = Math.max(0,1-edge*17)*smooth(clamp(open*4.2-2.1,0,1));
    const layers = loopNoise(u,v,3,23)*0.6+loopNoise(u,v,7,53)*0.4, lump = loopNoise(u,v,9)*0.6+loopNoise(u,v,21)*0.4, grain = loopNoise(u0,v0,58)*0.55+loopNoise(u0,v0,131)*0.45;
    d[k] = d[k+1] = d[k+2] = clamp(0.5+face*0.16+(layers-0.5)*0.3+(lump-0.5)*0.36+(grain-0.5)*0.32-crack*0.09,0.03,1)*255; d[k+3] = 255;
  }
  c.putImageData(im,0,0);
});

const driftDetail = groundDetail(2.6, (c,S)=>{ // what the wind leaves behind: ripples in sand, waves in snow
  const im = c.createImageData(S,S), d = im.data;
  for(let j=0, k=0;j<S;j++) for(let i=0;i<S;i++, k+=4){ const u = i/S, v = j/S, w = v*11+loopNoise(u,v,3)*2.6+loopNoise(u+0.3,v,7)*0.9, t = w-Math.floor(w), r = t<0.68 ? smooth(t/0.68) : 1-smooth((t-0.68)/0.32); d[k] = d[k+1] = d[k+2] = clamp(0.24+r*0.42*(0.45+loopNoise(u,v,5)*0.9)+(loopNoise(u,v,64)-0.5)*0.14+(loopNoise(u,v,150)-0.5)*0.1,0,1)*255; d[k+3] = 255; }
  c.putImageData(im,0,0);
});
const litterMap = (()=>{ // fallen leaves; petals use the same picture, smaller and pink
  const c = newCanvas(512), x = c.getContext('2d'); x.clearRect(0,0,512,512);
  for(let i=0;i<620;i++){ const col = pick([[196,92,28],[214,138,36],[158,52,26],[120,72,36],[226,172,62],[176,74,24]]), k = rand(0.7,1.1), l = rand(9,17), w = l*rand(0.32,0.5), r = rand(0,6.3);
    wrapped(512, Math.random()*512, Math.random()*512, 20, (px,py)=>{ x.save(); x.translate(px,py); x.rotate(r); x.fillStyle = `rgb(${tone(col,k)})`; x.beginPath(); x.moveTo(-l,0); x.quadraticCurveTo(0,-w*1.6,l,0); x.quadraticCurveTo(0,w*1.6,-l,0); x.fill(); x.strokeStyle = 'rgba(60,30,12,0.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-l,0); x.lineTo(l,0); x.stroke(); x.restore(); }); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
})();

// Fields with something growing in rows: middle, half length and half width, turn, what
const FIELDS = [
  [170,-196,17,11,0.5,'tulip'], [247,-251,19,12,-0.35,'tulip'], [180,-254,15,10,0.2,'tulip'], [336,-170,14,9,0.7,'tulip'],
  [-78,196,20,13,0.25,'wheat'], [-12,188,13,8,-0.1,'wheat'], [-240,212,16,10,0.4,'pumpkin'], [-196,262,15,9,0.05,'pumpkin'],
].map(([x,z,l,w,turn,kind])=>({ x, z, l, w, c:Math.cos(turn), s:Math.sin(turn), turn, kind }));
const TULIPS = [0xd8322f,0xf2c21e,0xe86aa0,0xf4efe6,0x8a4fb0,0xf07a28];

// The island from above. `colour` is what one sees; `matter` says what it is: red = bare earth, green = rock, blue = nothing grows there
const ISLE = HALF*2, isle = (()=>{
  const N = touchDevice ? 620 : 760, B = touchDevice ? 2560 : 3072, M = 2048, small = [newCanvas(N),newCanvas(N)], big = [newCanvas(B),newCanvas(M)], [cx,mx] = small.map(c=>c.getContext('2d')), ci = cx.createImageData(N,N), mi = mx.createImageData(N,N);
  const col = h=>[h>>16&255, h>>8&255, h&255], HUES = [ // season by season: meadow, lush, dry, floor of the woods, shore, rock, high ground, mud, stains on the rock
    [0x67803b,0x557a35,0x9a9552,0x4a4527,0xc3b186,0x8a8379,0xa09a8c,0x7c6f50,0x6b6a62], [0xc3ced9,0xb4c2d0,0xd2dae2,0xa9b2b6,0xaab6bf,0x6f757c,0xd6dee6,0x8d9799,0x565c64],
    [0x6f9440,0x57863a,0x94aa50,0x638244,0xcdbd94,0x8f8f86,0xa9a99c,0x7c6f50,0x6f7468], [0x977836,0x836b31,0xb8853a,0x7f5a34,0xb39a70,0x857a6e,0x978b7c,0x6f5a3e,0x665c52],
    [0xcda468,0xc4965a,0xd8b680,0xc4965a,0xdcc396,0xa8643c,0xbb7a4c,0xb8925f,0x8a4e30] ].map(l=>l.map(col)), hue = Array.from({ length:9 }, ()=>[0,0,0]), [meadow,lush,dry,needles,sand,rock,top,mud,stain] = hue, share = [0,0,0,0,0];
  const mix = (a,b,t)=>{ a[0] += (b[0]-a[0])*t; a[1] += (b[1]-a[1])*t; a[2] += (b[2]-a[2])*t; };
  for(let j=0, k=0;j<N;j++) for(let i=0;i<N;i++, k+=4){
    const x = (i+0.5)/N*ISLE-HALF, z = (j+0.5)/N*ISLE-HALF, h = getGroundY(x,z), r = Math.hypot(x,z), slope = groundSlope(x,z), n = valueNoise(x*0.03+7,z*0.03), m = valueNoise(x*0.11,z*0.11+40), f = valueNoise(x*0.45,z*0.45+9), ax = x+(m-0.5)*13+(f-0.5)*7, az = z+(n-0.5)*9+(f-0.5)*7;
    for(let q=0;q<5;q++) share[q] = seasonAt(ax,az,q); for(let h=0;h<9;h++) for(let e=0;e<3;e++){ let v = 0; for(let q=0;q<5;q++) if(share[q]) v += HUES[q][h][e]*share[q]; hue[h][e] = v; }
    const c = [...meadow], snow = share[WINTER], sandy = share[DESERT];
    mix(c, lush, clamp((n-0.35)*1.8,0,1)); mix(c, dry, clamp((m*0.6+f*0.4-0.52)*2.4,0,0.75));
    const wood = forestWeight(x,z), lake = Math.hypot(x-LAKE.x,z-LAKE.z)-LAKE.r, shore = lake<26 ? clamp((1.1-h)/1.3,0,1)*clamp((26-lake)/10,0,1) : r>RIM+61 ? 1 : 0;
    const floor = clamp(wood*1.5-0.25+(f-0.5)*0.5,0,1); mix(c, needles, floor*0.8);
    const steep = clamp((slope+(f-0.5)*(0.25+snow*0.5)-0.62-snow*0.12+sandy*0.05)*3.6,0,1), high = clamp((h-21+(m-0.5)*10)/9,0,1)*(1-snow)*(1-sandy*0.6);
    if(share[SPRING]>0.3){ // flowers by the thousand, in drifts of one colour
      const p = valueNoise(x*0.055+200,z*0.055+11), q = valueNoise(x*1.7+5,z*1.7+60); if(p>0.56 && q>0.56) mix(c, col(TULIPS[(valueNoise(x*0.02+9,z*0.02+300)*17|0)%6]), clamp((p-0.56)*7,0,1)*0.42*share[SPRING]*(1-steep));
    }
    mix(c, sand, shore); if(h<-3) mix(c, mud, clamp((-3-h)/6,0,0.8)*(1-snow*0.8)*(1-sandy));
    mix(c, rock, Math.max(steep,high*0.8)); mix(c, stain, Math.max(steep,high)*clamp((valueNoise(x*0.02+90,z*0.02+h*0.05)-0.45)*2.2,0,0.7)); mix(c, top, high*0.5);
    const hollow = (getGroundY(x-8,z)+getGroundY(x+8,z)+getGroundY(x,z-8)+getGroundY(x,z+8))/4-h, v = (0.9+f*0.2)*clamp(1-hollow*0.075,0.68,1.14); for(let q=0;q<3;q++) ci.data[k+q] = clamp(c[q]*v,0,255); ci.data[k+3] = mi.data[k+3] = 255;
    mi.data[k] = Math.max(floor*150*(1-snow*0.8)*(1-sandy), shore*200*(1-snow*0.7)); mi.data[k+1] = Math.max(steep,high*0.85)*255;
    mi.data[k+2] = Math.max(shore*255, floor*110, steep*255, high*200, (snow*0.96+sandy*0.98)*(150+70*clamp((0.62-n*0.5-f*0.5)*5,-0.6,1)));
  }
  cx.putImageData(ci,0,0); mx.putImageData(mi,0,0);
  const [land,m] = big.map((b,i)=>{ const x = b.getContext('2d'); const S = b.width; x.imageSmoothingQuality = 'high'; x.drawImage(small[i],0,0,S,S); x.scale(S/ISLE,S/ISLE); x.translate(HALF,HALF); x.lineCap = x.lineJoin = 'round'; return x; });
  // what people made lies on a sheet of its own first, because snow and sand settle on it too
  const sheet = newCanvas(B), c = sheet.getContext('2d'); c.scale(B/ISLE,B/ISLE); c.translate(HALF,HALF); c.lineCap = c.lineJoin = 'round';
  for(const f of FIELDS) for(const x of [c,m]){ // ploughed earth in rows, and the colour of what grows on them
    x.save(); x.translate(f.x,f.z); x.rotate(f.turn);
    if(x===m){ x.fillStyle = f.kind==='pumpkin' ? 'rgb(150,0,110)' : 'rgb(120,0,255)'; x.fillRect(-f.l,-f.w,f.l*2,f.w*2); }
    else { x.fillStyle = f.kind==='wheat' ? 'rgb(176,142,70)' : 'rgb(112,86,58)'; x.fillRect(-f.l-0.8,-f.w-0.8,f.l*2+1.6,f.w*2+1.6); let n = 0;
      if(f.kind!=='pumpkin') for(let q=-f.w+0.5;q<f.w;q+=1, n++){ x.fillStyle = f.kind==='wheat' ? `rgba(206,168,84,${rand(0.5,0.9)})` : '#'+TULIPS[(n/3|0)%6].toString(16).padStart(6,'0')+'cc'; x.fillRect(-f.l+0.3,q-0.3,f.l*2-0.6,0.6); }
      else for(let q=-f.w+1;q<f.w;q+=2){ x.fillStyle = 'rgba(92,104,48,0.75)'; x.fillRect(-f.l+0.5,q-0.5,f.l*2-1,1); } }
    x.restore();
  }
  const line = (x,way,w,st,shift=0)=>{ // a brush stroke along a road, moved sideways by shift
    x.strokeStyle = st; x.lineWidth = w; x.beginPath();
    way.forEach(([px,pz],i)=>{ const a = way[Math.max(0,i-1)], b = way[Math.min(way.length-1,i+1)], l = Math.hypot(b[0]-a[0],b[1]-a[1])||1, qx = px-(b[1]-a[1])/l*shift, qz = pz+(b[0]-a[0])/l*shift; i ? x.lineTo(qx,qz) : x.moveTo(qx,qz); });
    x.stroke();
  };
  const spots = (n,draw)=>{ for(const way of ROADS) for(const p of way) for(let k=0;k<n;k++) draw(p[0]+rand(-2.6,2.6),p[1]+rand(-2.6,2.6)); };
  // roads and yards: trodden earth, two ruts, some grass left in the middle
  for(const way of ROADS){ line(c,way,6.4,'rgba(134,120,78,0.35)'); line(c,way,5,'rgba(146,124,86,0.6)'); line(c,way,4,'rgb(155,131,95)'); }
  for(const [x,z,r] of YARDS) for(const [q,a] of [[1.25,0.3],[1.08,0.5],[0.92,0.9]]){ c.fillStyle = `rgba(152,129,92,${a})`; c.beginPath(); for(let i=0;i<=24;i++){ const t = i/24*6.2832, d = r*q*(0.9+0.2*valueNoise(Math.cos(t)*2+x,Math.sin(t)*2+z)); c.lineTo(x+Math.cos(t)*d,z+Math.sin(t)*d); } c.fill(); }
  spots(2,(x,z)=>{ c.fillStyle = pick(['rgba(176,153,115,0.35)','rgba(120,99,70,0.3)','rgba(165,142,104,0.4)']); c.beginPath(); c.ellipse(x,z,rand(0.3,1.1),rand(0.2,0.7),rand(0,3),0,7); c.fill(); });
  for(const way of ROADS){ for(const s of [-0.85,0.85]) line(c,way,0.55,'rgba(108,89,62,0.55)',s); line(c,way,0.7,'rgba(128,128,72,0.4)'); }
  m.globalCompositeOperation = 'lighter';
  for(const way of ROADS){ line(m,way,6,'rgb(70,0,70)'); line(m,way,4.8,'rgb(90,0,90)'); line(m,way,3.6,'rgb(120,0,120)'); }
  for(const [x,z,r] of YARDS) for(const [q,v] of [[1.15,60],[1,90],[0.85,120]]){ m.fillStyle = `rgb(${v},0,${v})`; m.beginPath(); m.arc(x,z,r*q,0,7); m.fill(); }
  for(const [x0,x1,z0,z1] of STREETS){ m.fillStyle = 'rgb(160,0,255)'; m.fillRect(x0-0.4,z0-0.4,x1-x0+0.8,z1-z0+0.8); c.fillStyle = 'rgb(122,113,99)'; c.fillRect(x0-0.4,z0-0.4,x1-x0+0.8,z1-z0+0.8); }
  // runways: mown short, worn along the middle, with white marks
  for(const r of RUNWAYS) for(const x of [c,m]){
    x.save(); x.globalCompositeOperation = 'source-over'; x.translate(r.x,r.z); x.rotate(r.turn); const l = r.half, w = r.wide;
    if(x===c){
      x.fillStyle = 'rgba(150,152,84,0.42)'; x.fillRect(-l,-w,l*2,w*2); for(let i=0;i<8;i+=2){ x.fillStyle = 'rgba(176,176,104,0.22)'; x.fillRect(-l,-w+i*w/4,l*2,w/4); }
      for(const [q,a] of [[2.6,0.3],[1.7,0.4]]){ x.fillStyle = `rgba(150,128,90,${a})`; x.beginPath(); for(let i=0;i<=48;i++){ const t = i/48*6.2832; x.lineTo(Math.cos(t)*l*0.86,Math.sin(t)*q*(0.8+0.4*valueNoise(i*0.9,q*3))); } x.fill(); } for(const s of [-0.86,0.86]){ x.fillStyle = 'rgba(112,94,66,0.4)'; x.fillRect(-l*0.8,s-0.2,l*1.6,0.4); }
      if(!r.grass){ x.fillStyle = 'rgba(238,235,220,0.88)'; for(const e of [-1,1]) for(let i=0;i<6;i++) x.fillRect(e*(l-3)-2.6,-w+1.2+i*(w*2-3.4)/5,5.2,1); for(let i=-3;i<=3;i++) x.fillRect(i*10.5-2,-0.3,4,0.6); }
      x.fillStyle = 'rgba(238,235,220,0.85)'; for(let u=-l;u<=l;u+=r.grass ? 7.5 : 9) for(const s of [-1,1]) x.fillRect(u-0.6,s*w-0.25,1.2,0.5);
    } else { x.fillStyle = 'rgba(20,0,112,1)'; x.fillRect(-l,-w,l*2,w*2); x.fillStyle = 'rgba(70,0,150,1)'; x.fillRect(-l*0.86,-1.7,l*1.72,3.4); }
    x.restore();
  }
  m.globalCompositeOperation = 'lighter';
  // worn, darker ground along the walls
  for(const h of houses){
    if(h.plan.name==='pier') continue;
    const { box } = h.plan;
    for(const x of [c,m]){ x.save(); x.translate(h.x,h.z); x.rotate(-h.turn); x.scale(h.m,1);
      for(const [w,a] of [[1.1,0.25],[0.55,0.4]]){ x.fillStyle = x===c ? `rgba(96,84,60,${a})` : w>1 ? 'rgb(60,0,90)' : 'rgb(70,0,255)'; x.fillRect(box.x0-w,box.z0-w,box.x1-box.x0+2*w,box.z1-box.z0+2*w); }
      x.restore(); }
  }
  { // snow and sand cover part of the roads
    const tint = newCanvas(SEA_N), x = tint.getContext('2d'), im = x.createImageData(SEA_N,SEA_N), d = im.data;
    for(let k=0;k<d.length;k+=4){ const w = seasonGrid[k]/255, a = seasonGrid[k+2]/255, s = seasonGrid[k+3]/255, all = w*0.66+a*0.22+s*0.6; if(all<=0) continue; [[186,196,206],[104,78,48],[196,156,102]].forEach((q,i)=>{ const v = [w*0.66,a*0.22,s*0.6][i]/all; for(let e=0;e<3;e++) d[k+e] += q[e]*v; }); d[k+3] = all*255; }
    x.putImageData(im,0,0); c.setTransform(1,0,0,1,0,0); c.globalCompositeOperation = 'source-atop'; c.drawImage(tint,-B/SEA_N/2,-B/SEA_N/2,B+B/SEA_N,B+B/SEA_N);
    land.setTransform(1,0,0,1,0,0); land.drawImage(sheet,0,0); sheet.width = sheet.height = 0;
  }
  const [colour,matter] = big.map((b,i)=>{ const t = new THREE.CanvasTexture(b); t.flipY = false; t.colorSpace = i ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
  return { colour, matter, canvas:big[0] };
})();
// The heights as a picture, for grass and water
const heightMap = new THREE.DataTexture(Uint16Array.from(heights, v=>THREE.DataUtils.toHalfFloat(v)), NODES, NODES, THREE.RedFormat, THREE.HalfFloatType);
heightMap.magFilter = heightMap.minFilter = THREE.LinearFilter; heightMap.needsUpdate = true;
const seasonMap = new THREE.DataTexture(seasonGrid, SEA_N, SEA_N, THREE.RGBAFormat); seasonMap.magFilter = seasonMap.minFilter = THREE.LinearFilter; seasonMap.needsUpdate = true;
const isleUniforms = { uSeason:{ value:seasonMap }, uColour:{ value:isle.colour }, uMatter:{ value:isle.matter }, uHeights:{ value:heightMap }, uWind:windTime };
const ISLE_GLSL = `uniform sampler2D uColour, uMatter, uHeights, uSeason; uniform float uWind;
vec4 seasonOf(vec2 p){ return texture2D(uSeason, (p+${HALF}.)/${(4*SEA_N).toFixed(1)}+${(0.5/SEA_N).toFixed(6)}); } // x winter, y spring, z autumn, w desert
vec2 isleAt(vec2 p){ return (p+${HALF}.)/${ISLE}.; }
float heightAt(vec2 p){ return texture2D(uHeights, (p+${HALF}.)/${CELL}./${NODES}.+${(0.5/NODES).toFixed(6)}).r; }`;

{ // the ground itself, in tiles so that only what is in view gets drawn
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = sh=>{
    Object.assign(sh.uniforms, isleUniforms, { uGrass:{ value:grassDetail }, uDrift:{ value:driftDetail }, uLitter:{ value:litterMap }, uEarth:{ value:earthDetail }, uRock:{ value:rockDetail } });
    sh.vertexShader = 'varying vec3 vLand, vUp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLand = position; vUp = normal;');
    sh.fragmentShader = ISLE_GLSL+'\nuniform sampler2D uGrass, uEarth, uRock, uDrift, uLitter; varying vec3 vLand, vUp; vec3 lean;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
      vec2 at = isleAt(vLand.xz), p = vLand.xz; vec3 matter = texture2D(uMatter, at).rgb, up = normalize(vUp), w = pow(abs(up), vec3(5.)); w /= w.x+w.y+w.z;
      float far = smoothstep(8., 70., length(vViewPosition));
      vec3 g1 = texture2D(uGrass, p*0.42).rgb, g2 = texture2D(uGrass, p.yx*0.083).rgb, e1 = texture2D(uEarth, p*0.38).rgb, e2 = texture2D(uEarth, p.yx*0.09).rgb;
      vec3 rx = vec3(0.5), ry = rx, rz = rx;
      if(matter.g>0.02){ rx = mix(texture2D(uRock, vLand.zy*0.21).rgb, texture2D(uRock, vLand.zy*0.028).rgb, 0.35+far*0.45); ry = mix(texture2D(uRock, p*0.21).rgb, texture2D(uRock, p*0.028).rgb, 0.35+far*0.45); rz = mix(texture2D(uRock, vLand.xy*0.21).rgb, texture2D(uRock, vLand.xy*0.028).rgb, 0.35+far*0.45); }
      float g = mix(g1.b, g2.b, 0.35+far*0.45), e = mix(e1.b, e2.b, 0.25+far*0.45), r = rx.b*w.x+ry.b*w.y+rz.b*w.z;
      vec4 season = seasonOf(p); float soft = smoothstep(0.35, 0.65, season.x+season.w+(g-0.5)*0.3), dune = season.w/(season.x+season.w+0.001); vec3 d1 = vec3(0.5), d2 = d1;
      if(soft>0.){ d1 = texture2D(uDrift, vec2(p.x*0.82-p.y*0.57, p.x*0.57+p.y*0.82)*mix(0.10, 0.24, dune)).rgb; d2 = texture2D(uDrift, vec2(p.x*0.9+p.y*0.43, p.y*0.9-p.x*0.43)*0.021).rgb; }
      float drift = mix(d1.b, d2.b, 0.3+far*0.5);
      float bare = smoothstep(0.3, 0.62, matter.r+(e-0.5)*0.45), stony = smoothstep(0.30, 0.56, matter.g+(r-0.5)*0.55);
      vec2 flat_ = mix(mix(mix(g1.rg, g2.rg, 0.4), mix(vec2(0.5), mix(d1.rg, d2.rg, 0.35), mix(0.7, 1., dune)), soft), mix(e1.rg, e2.rg, 0.3), bare*(1.-soft*0.45))*2.-1.;
      lean = mix(vec3(flat_.x, 0., flat_.y), vec3(0., rx.g*2.-1., rx.r*2.-1.)*w.x+vec3(ry.r*2.-1., 0., ry.g*2.-1.)*w.y+vec3(rz.r*2.-1., rz.g*2.-1., 0.)*w.z, stony)*(1.-far*0.5);
      diffuseColor.rgb = texture2D(uColour, at).rgb*mix(mix(mix(0.30+g*1.45, mix(0.86+drift*0.30, 0.66+drift*0.66, dune), soft), 0.25+e*1.5, bare*(1.-soft*0.55)), 0.22+r*1.62, stony);
      float fall = season.z*(1.-stony)*(1.-bare*0.5);
      if(fall+season.y>0.01){ // leaves on the ground in autumn, petals in spring
        vec4 leaf = texture2D(uLitter, p*0.27), petal = texture2D(uLitter, p.yx*0.83+0.4); float heap = smoothstep(0.42, 0.66, g2.b);
        diffuseColor.rgb = mix(diffuseColor.rgb, leaf.rgb*1.15, leaf.a*smoothstep(0.2, 0.8, fall)*(0.30+0.6*heap));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.56, 0.68), petal.a*smoothstep(0.3, 0.9, season.y)*heap*(1.-stony)*(1.-bare*0.6)*0.5);
      }`)
    .replace('#include <normal_fragment_maps>','normal = normalize((viewMatrix*vec4(up+lean, 0.)).xyz);');
  };
  const T = 6, S = (NODES-1)/T;
  // normals from the whole grid, so that the tiles fit together
  const n = new Float32Array(NODES*NODES*3), hAt = (i,j)=>heights[clamp(j,0,NODES-1)*NODES+clamp(i,0,NODES-1)];
  for(let j=0;j<NODES;j++) for(let i=0;i<NODES;i++){ const x = hAt(i-1,j)-hAt(i+1,j), z = hAt(i,j-1)-hAt(i,j+1), l = Math.hypot(x,CELL*2,z), k = (j*NODES+i)*3; n[k] = x/l; n[k+1] = CELL*2/l; n[k+2] = z/l; }
  const index = [];
  for(let j=0;j<S;j++) for(let i=0;i<S;i++){ const a = j*(S+1)+i, b = a+S+1, d = a+1, c = b+1; index.push(a,b,d,b,c,d); }
  for(let tj=0;tj<T;tj++) for(let ti=0;ti<T;ti++){
    const pos = [], nor = [];
    for(let j=0;j<=S;j++) for(let i=0;i<=S;i++){ const gi = ti*S+i, gj = tj*S+j, k = gj*NODES+gi; pos.push(gi*CELL-HALF, heights[k], gj*CELL-HALF); nor.push(n[k*3],n[k*3+1],n[k*3+2]); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor,3)); geo.setIndex(index);
    const tile = new THREE.Mesh(geo, mat); tile.receiveShadow = true; tile.matrixAutoUpdate = false;
    worldGroup.add(tile);
  }
}

// --- Sky: blue overhead, bright haze at the horizon, a sun and drifting clouds ---
const HAZE = new THREE.Color(0xc9dcea), ZENITH = new THREE.Color(0x3a74c4);
scene.fog = new THREE.FogExp2(HAZE.getHex(), 0.0023);
const fogDense = { value:scene.fog.density };
const cloudMap = (()=>{ // soft noise that repeats without a seam
  const N = 256, c = newCanvas(N), x = c.getContext('2d'), im = x.createImageData(N,N);
  for(let j=0, k=0;j<N;j++) for(let i=0;i<N;i++, k+=4){ let s = 0, a = 0.5; for(let f=4;f<=128;f*=2){ s += loopNoise(i/N,j/N,f)*a; a *= 0.5; } im.data[k] = im.data[k+1] = im.data[k+2] = clamp(s,0,1)*255; im.data[k+3] = 255; }
  x.putImageData(im,0,0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
})();
const SKY_GLSL = `uniform vec3 uHaze, uZenith, uSun; uniform float uGloom;
vec3 skyColour(vec3 d){
  float up = max(d.y, 0.), s = max(dot(d, uSun), 0.);
  vec3 c = mix(uHaze, uZenith, 1.-pow(1.-min(up*1.15, 1.), 2.4));
  return c+vec3(1., 0.82, 0.55)*(pow(s, 6.)*0.10+pow(s, 60.)*0.22)*(1.-uGloom);
}`;
const skyUniforms = { uHaze:{ value:HAZE }, uZenith:{ value:ZENITH }, uSun:{ value:SUN_DIR }, uGloom:{ value:0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), new THREE.ShaderMaterial({
  uniforms:{ ...skyUniforms, uClouds:{ value:cloudMap }, uWind:windTime }, side:THREE.BackSide, depthWrite:false, fog:false,
  vertexShader:'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*position, 1.); gl_Position.z = gl_Position.w*0.99999; }',
  fragmentShader:SKY_GLSL+`uniform sampler2D uClouds; uniform float uWind; varying vec3 vDir;
  void main(){
    vec3 d = normalize(vDir), c = skyColour(d); float s = max(dot(d, uSun), 0.);
    c += vec3(1., 0.95, 0.85)*(smoothstep(0.9994, 0.9998, s)*6.+pow(s, 900.)*1.2)*(1.-uGloom);
    if(d.y>0.012){
      vec2 p = d.xz/(d.y+0.09)*0.11+uWind*vec2(0.0011, 0.0005);
      float a = texture2D(uClouds, p).r*0.65+texture2D(uClouds, p*2.7+0.3).r*0.35, thick = smoothstep(0.47, 0.72, a), b = texture2D(uClouds, p+uSun.xz*0.02).r;
      vec3 cloud = mix(vec3(1.02, 1.0, 0.97), vec3(0.70, 0.76, 0.84), clamp((b-0.42)*2.2, 0., 1.)*thick)+vec3(1., 0.8, 0.5)*pow(s, 8.)*0.25;
      cloud = mix(cloud, cloud*uHaze*1.1, uGloom); c = mix(c, cloud, thick*0.88*smoothstep(0.012, 0.2, d.y));
    }
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }));
sky.frustumCulled = false; sky.renderOrder = -10;
scene.add(sky);

// --- Water: mirrors the sky, clear at the shore, deep blue further out ---
const waterMat = new THREE.ShaderMaterial({
  uniforms:{ ...skyUniforms, ...isleUniforms, uClouds:{ value:cloudMap }, uFog:{ value:HAZE }, uDense:fogDense, uSea:{ value:0 } },
  transparent:true, depthWrite:false,
  vertexShader:'varying vec3 vAt; void main(){ vAt = (modelMatrix*vec4(position, 1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vAt, 1.); }',
  fragmentShader:SKY_GLSL+ISLE_GLSL+`uniform sampler2D uClouds; uniform vec3 uFog; uniform float uDense, uSea; varying vec3 vAt;
  float swell(vec2 p){ return texture2D(uClouds, p*0.045+uWind*vec2(0.009, 0.005)).r*0.9+texture2D(uClouds, p.yx*vec2(0.10, 0.16)-uWind*vec2(0.013, 0.008)).r*0.7+texture2D(uClouds, p*0.31-uWind*vec2(0.03, 0.019)).r*0.3; }
  void main(){
    vec3 v = cameraPosition-vAt; float dist = length(v); v /= dist;
    float e = 0.35+dist*0.004, h = swell(vAt.xz), k = 0.34/(1.+dist*0.016);
    vec3 n = normalize(vec3((h-swell(vAt.xz+vec2(e, 0.)))*k/e, 1., (h-swell(vAt.xz+vec2(0., e)))*k/e));
    float depth = mix(vAt.y-heightAt(vAt.xz), 8., uSea), f = 0.03+0.97*pow(1.-max(dot(n, v), 0.), 5.);
    vec3 r = reflect(-v, n); r.y = abs(r.y);
    vec3 deep = mix(vec3(0.10, 0.27, 0.27), vec3(0.015, 0.075, 0.12), smoothstep(0.3, 6., depth));
    vec3 c = mix(deep, skyColour(r), f*0.9)+vec3(1., 0.9, 0.7)*pow(max(dot(r, uSun), 0.), 420.)*3.;
    float foam = smoothstep(0.32, 0.02, depth+(h-1.5)*0.22)*(1.-uSea);
    c = mix(c, vec3(0.86, 0.9, 0.9), foam*0.5);
    float a = mix(clamp(0.18+depth*0.5, 0., 0.94), 1., max(f, foam*0.7))*smoothstep(0., 0.05, depth);
    float fog = 1.-exp(-uDense*uDense*dist*dist);
    gl_FragColor = vec4(mix(c, uFog, fog), mix(a, 1., uSea));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
const seaMat = waterMat.clone(); // same look, but bottomless
Object.assign(seaMat.uniforms, skyUniforms, isleUniforms, { uClouds:{ value:cloudMap }, uFog:{ value:HAZE }, uSea:{ value:1 } });
{
  for(const p of PLACES) if(p.pond){ const m = new THREE.Mesh(new THREE.CircleGeometry(p.pond+6, 40), waterMat); m.rotation.x = -Math.PI/2; m.position.set(p.x, p.y-0.32, p.z); worldGroup.add(m); }
  for(const p of PLACES) if(p.ice){ // a sheet of ice: dark and clear, cracked, with snow blown over it
    const mat = new THREE.ShaderMaterial({ uniforms:{ ...skyUniforms, uClouds:{ value:cloudMap }, uFog:{ value:HAZE }, uDense:fogDense, uRock:{ value:rockDetail }, uMid:{ value:new THREE.Vector3(p.x,p.z,p.ice) } }, transparent:true, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4,
      vertexShader:'varying vec3 vAt; void main(){ vAt = (modelMatrix*vec4(position, 1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vAt, 1.); }',
      fragmentShader:SKY_GLSL+`uniform sampler2D uClouds, uRock; uniform vec3 uFog, uMid; uniform float uDense; varying vec3 vAt;
      void main(){
        vec3 v = cameraPosition-vAt; float d = length(v); v /= d; vec2 p = vAt.xz;
        float a = texture2D(uClouds, p*0.021).r, b = texture2D(uClouds, p*0.083+0.4).r, c = texture2D(uClouds, p.yx*0.31).r, wob = (b-0.5)*2.4, edge = length(p-uMid.xy)-uMid.z+5.+wob*3.;
        float l1 = abs(fract(p.x*0.071+p.y*0.043+wob*0.35)-0.5), l2 = abs(fract(p.y*0.063-p.x*0.052+wob*0.42+0.3)-0.5), l3 = abs(fract(p.x*0.21-p.y*0.17+b*1.6)-0.5), wide = 0.006+d*0.00018;
        float crack = max(smoothstep(wide*1.6, 0., l1), max(smoothstep(wide*1.3, 0., l2), smoothstep(wide*2.4, 0., l3)*0.55)), snow = max(smoothstep(0.50, 0.66, a*0.55+b*0.30+c*0.15), smoothstep(-1.5, 2.5, edge));
        vec3 n = normalize(vec3((texture2D(uRock, p*0.05).rg-0.5)*0.05, 1.)).xzy, r = reflect(-v, n); r.y = abs(r.y); float f = 0.05+0.95*pow(1.-max(dot(n, v), 0.), 4.);
        vec3 ice = mix(vec3(0.085, 0.22, 0.29), vec3(0.20, 0.40, 0.47), b)+crack*vec3(0.34, 0.42, 0.46); ice = mix(ice, skyColour(r), f*0.85)+vec3(1., 0.95, 0.85)*pow(max(dot(r, uSun), 0.), 500.)*2.;
        ice = mix(ice, vec3(0.74, 0.80, 0.87)*(0.92+c*0.16), snow*0.92); gl_FragColor = vec4(mix(ice, uFog, 1.-exp(-uDense*uDense*d*d)), smoothstep(1.4, -1.2, edge-wob*2.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    markCover(p.x-p.ice,p.x+p.ice,p.z-p.ice,p.z+p.ice,1,(x,z)=>Math.hypot(x-p.x,z-p.z)<p.ice); const m = new THREE.Mesh(new THREE.CircleGeometry(p.ice+3, 56), mat); m.renderOrder = -4; m.rotation.x = -Math.PI/2; m.position.set(p.x, p.y-0.68, p.z); worldGroup.add(m);
  }
  const lake = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r+10, 64), waterMat);
  lake.rotation.x = -Math.PI/2; lake.position.set(LAKE.x, WATER_Y, LAKE.z);
  worldGroup.add(lake);
  const sea = new THREE.Mesh(new THREE.RingGeometry(RIM+61, 1390, 96, 7), seaMat);
  sea.rotation.x = -Math.PI/2; sea.position.y = -5; sea.renderOrder = -5; // before the storm wall and the lake
  worldGroup.add(sea);
}
