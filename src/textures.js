/* =======================================================================
   SURFACES: plaster, brick, wood, tiles, stone... painted once at start-up (no image files).
   Every surface has a colour picture and a height picture; the heights become a normal map,
   so the sun picks out every brick, board and roof tile.
======================================================================= */
function newCanvas(w, h=w){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
// Draws something that may stick out over the edge of a tile again on the other side
function wrapped(size, x, y, reach, draw){
  for(const ox of [0,-size,size]) for(const oy of [0,-size,size])
    if(x+ox>-reach && x+ox<size+reach && y+oy>-reach && y+oy<size+reach) draw(x+ox, y+oy);
}
function blotches(ctx, size, n, r0, r1, colors, alpha){ // soft irregular stains
  for(let i=0;i<n;i++){
    const r = rand(r0,r1), col = pick(colors), sq = rand(0.5,1);
    wrapped(size, Math.random()*size, Math.random()*size, r, (x,y)=>{
      const g = ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0, `rgba(${col},${alpha})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.save(); ctx.translate(x,y); ctx.scale(1,sq); ctx.translate(-x,-y);
      ctx.fillRect(x-r,y-r,r*2,r*2); ctx.restore();
    });
  }
}
function grains(ctx, size, n, r0, r1, colors, alpha){ // hard little specks
  for(let i=0;i<n;i++){
    const r = rand(r0,r1);
    ctx.fillStyle = `rgba(${pick(colors)},${alpha*rand(0.4,1)})`;
    wrapped(size, Math.random()*size, Math.random()*size, r, (x,y)=>{ ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill(); });
  }
}
function fill(ctx, size, color){ ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.fillRect(0,0,size,size); }
function tone(rgb, k){ return rgb.map(v=>Math.round(clamp(v*k,0,255))).join(','); }
function normalsFrom(canvasH, strength){
  const size = canvasH.width, src = canvasH.getContext('2d').getImageData(0,0,size,size).data, out = newCanvas(size), ctx = out.getContext('2d'), img = ctx.createImageData(size,size), d = img.data;
  for(let y=0, i=0;y<size;y++){
    const up = ((y+size-1)%size)*size, down = ((y+1)%size)*size, row = y*size;
    for(let x=0;x<size;x++, i+=4){
      const nx = (src[(row+(x+size-1)%size)*4]-src[(row+(x+1)%size)*4])*strength/255, ny = (src[(down+x)*4]-src[(up+x)*4])*strength/255, k = 127/Math.sqrt(nx*nx+ny*ny+1);
      d[i] = nx*k+128; d[i+1] = ny*k+128; d[i+2] = k+128; d[i+3] = 255;
    }
  }
  ctx.putImageData(img,0,0);
  return out;
}
function asTexture(canvas, metres, color){
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1/metres, 1/metres);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}
// paint(c, h, size): c is the colour picture, h the heights (grey, 0 = deep)
function makeSurface(size, metres, strength, paint){
  const c = newCanvas(size), h = newCanvas(size), cx = c.getContext('2d'), hx = h.getContext('2d', { willReadFrequently:true });
  fill(cx, size, '#888'); fill(hx, size, '#808080');
  paint(cx, hx, size);
  return { map:asTexture(c, metres, true), normalMap:asTexture(normalsFrom(h, strength), metres, false) };
}
function boardsAcross(c, h, size, rows, base, { gap=2, ends=1, nails=false, lap=false, streaks=26 }={}){ // boards lying along x
  const bh = size/rows;
  for(let r=0;r<rows;r++){
    const y = r*bh, cuts = Array.from({ length:ends }, (_,i)=>((r*0.37+i/ends+rand(-0.08,0.08))%1)*size), k = rand(0.84,1.1);
    c.fillStyle = `rgb(${tone(base,k)})`; c.fillRect(0,y,size,bh);
    h.fillStyle = lap ? '#a0a0a0' : `rgb(${tone([165,165,165],rand(0.93,1.05))})`; h.fillRect(0,y,size,bh);
    if(lap){ const g = h.createLinearGradient(0,y,0,y+bh); g.addColorStop(0,'#606060'); g.addColorStop(1,'#e0e0e0'); h.fillStyle = g; h.fillRect(0,y,size,bh); }
    c.save(); c.beginPath(); c.rect(0,y,size,bh); c.clip(); h.save(); h.beginPath(); h.rect(0,y,size,bh); h.clip();
    for(let i=0;i<streaks;i++){ // the grain of the wood
      const gy = y+Math.random()*bh, x0 = Math.random()*size, l = rand(size*0.15,size*0.8), a = rand(0.05,0.2), w = rand(0.5,1.8), bend = rand(-2,2), dark = Math.random()<0.7;
      for(const o of [0,-size]) for(const [ctx,s] of [[c, dark ? `rgba(${tone(base,0.45)},${a})` : `rgba(${tone(base,1.35)},${a})`],[h, `rgba(${dark?'60,60,60':'220,220,220'},${a})`]]){
        ctx.strokeStyle = s; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0+o,gy); ctx.quadraticCurveTo(x0+o+l/2,gy+bend,x0+o+l,gy); ctx.stroke();
      }
    }
    c.restore(); h.restore();
    c.fillStyle = `rgba(${tone(base,0.22)},0.9)`; h.fillStyle = '#202020';
    if(gap){ c.fillRect(0,y+bh-gap,size,gap); h.fillRect(0,y+bh-gap,size,gap); }
    for(const x of cuts){
      c.fillRect(x,y,1.6,bh); h.fillRect(x,y,1.6,bh);
      if(nails) for(const nx of [x-6,x+7]) for(const ny of [y+bh*0.25,y+bh*0.72]){ c.fillStyle='rgba(30,26,22,0.75)'; c.beginPath(); c.arc((nx+size)%size,ny,1.3,0,7); c.fill(); c.fillStyle = `rgba(${tone(base,0.22)},0.9)`; }
    }
  }
}
const TEX = 512;
const SURFACES = {
  plaster:makeSurface(TEX, 3, 1.1, (c,h,s)=>{
    fill(c,s,'#efeae0');
    blotches(c,s,50,30,120,['170,150,120','200,190,170','255,255,255'],0.14);
    grains(c,s,2600,0.5,1.6,['140,125,100','255,255,255'],0.13);
    blotches(h,s,70,14,60,['60,60,60','200,200,200'],0.16);
    grains(h,s,5200,0.6,2.4,['70,70,70','190,190,190'],0.3);
    for(let i=0;i<5;i++){ // hairline cracks
      let x = Math.random()*s, y = Math.random()*s, a = rand(0,6);
      for(let k=0;k<26;k++){ const nx = x+Math.cos(a)*7, ny = y+Math.sin(a)*7; for(const [ctx,st] of [[c,'rgba(110,95,75,0.28)'],[h,'rgba(40,40,40,0.6)']]){ ctx.strokeStyle = st; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(nx,ny); ctx.stroke(); } x = nx; y = ny; a += rand(-0.7,0.7); }
    }
  }),
  brick:makeSurface(TEX, 1.92, 2.6, (c,h,s)=>{
    fill(c,s,'#b3a999'); fill(h,s,'#505050');
    grains(c,s,2500,0.5,1.5,['120,110,98','215,206,190'],0.4);
    const rows = 24, cols = 8, bw = s/cols, bh = s/rows;
    for(let r=0;r<rows;r++) for(let i=0;i<cols;i++){
      const x = (i+(r%2)/2)*bw+1.6, y = r*bh+1.6, w = bw-3.2, hh = bh-3.2, k = rand(0.72,1.12), v = Math.random()<0.1 ? 0.62 : 1, col = tone([172,92,68].map((q,j)=>q+rand(-9,9)+(j?0:rand(0,14))), k*v), up = (rand(165,225))|0;
      for(const o of [0,-s]){
        c.fillStyle = `rgb(${col})`; c.beginPath(); c.roundRect(x+o,y,w,hh,1.6); c.fill();
        h.fillStyle = `rgb(${up},${up},${up})`; h.beginPath(); h.roundRect(x+o,y,w,hh,2.2); h.fill();
      }
    }
    grains(c,s,5200,0.4,1.4,['70,34,24','215,150,120'],0.26);
    grains(h,s,3800,0.5,1.7,['90,90,90','235,235,235'],0.3);
    blotches(c,s,26,30,90,['40,28,22','230,215,195'],0.12);
  }),
  siding:makeSurface(TEX, 1.6, 2.4, (c,h,s)=>{ boardsAcross(c,h,s,8,[222,214,200],{ gap:2.4, ends:1, lap:true, streaks:20 }); blotches(c,s,24,20,80,['90,75,60'],0.12); }),
  boards:makeSurface(TEX, 1.6, 1.4, (c,h,s)=>{ boardsAcross(c,h,s,9,[150,108,70],{ gap:1.6, ends:2, nails:true, streaks:34 }); blotches(c,s,20,20,90,['50,30,15','220,180,130'],0.1); }),
  planks:makeSurface(TEX, 1.6, 2.2, (c,h,s)=>{ // upright boards: the same, turned by a quarter
    for(const x of [c,h]){ x.save(); x.translate(s,0); x.rotate(Math.PI/2); }
    boardsAcross(c,h,s,8,[176,150,122],{ gap:3, ends:1, nails:true, streaks:40 });
    c.restore(); h.restore(); blotches(c,s,26,20,90,['60,45,32','220,205,185'],0.12);
  }),
  tiles:makeSurface(TEX, 1.68, 3.2, (c,h,s)=>{ // roof tiles in rows, the lower edge of each row on top of the next
    fill(c,s,'#5a4038'); fill(h,s,'#303030');
    const rows = 7, cols = 8, th = s/rows, tw = s/cols, hh = th*1.22, ks = Array.from({ length:rows*cols }, ()=>rand(0.74,1.14));
    for(const [r,oy] of [[6,0],[5,0],[4,0],[3,0],[2,0],[1,0],[0,0],[6,-s]]) for(let i=0;i<cols;i++){
      const x = (i+(r%2)/2)*tw, y = r*th+oy, k = ks[r*cols+i];
      for(const o of [0,-s]){
        const g = h.createLinearGradient(0,y,0,y+hh); g.addColorStop(0,'#404040'); g.addColorStop(1,'#f0f0f0');
        const gc = c.createLinearGradient(0,y,0,y+hh); gc.addColorStop(0,`rgb(${tone([190,120,92],k*0.6)})`); gc.addColorStop(0.45,`rgb(${tone([190,120,92],k*0.95)})`); gc.addColorStop(1,`rgb(${tone([190,120,92],k*1.06)})`);
        c.fillStyle = gc; h.fillStyle = g;
        for(const ctx of [c,h]){ ctx.beginPath(); ctx.roundRect(x+o+1,y,tw-2,hh,[0,0,tw*0.36,tw*0.36]); ctx.fill(); }
        c.strokeStyle = 'rgba(40,20,14,0.55)'; c.lineWidth = 1.6; c.stroke();
      }
    }
    grains(c,s,2600,0.5,2,['60,36,28','220,170,140','96,110,70'],0.25);
    blotches(c,s,16,20,70,['70,84,50','40,26,20'],0.16);
  }),
  stone:makeSurface(TEX, 2.4, 2.8, (c,h,s)=>{ // rough blocks in uneven rows
    fill(c,s,'#8b857a'); fill(h,s,'#383838');
    const rows = [0.13,0.17,0.12,0.15,0.18,0.11,0.14]; let y = 0;
    for(const rh of rows){
      const hh = rh*s; let x = rand(0,60); const end = x+s;
      while(x<end-1){
        let w = rand(0.14,0.3)*s; if(end-x-w < 0.12*s) w = end-x;
        const k = rand(0.78,1.12), g = (rand(150,225))|0, warm = rand(-8,10);
        for(const o of [0,-s]){
          c.fillStyle = `rgb(${tone([168+warm,160,147-warm],k)})`; h.fillStyle = `rgb(${g},${g},${g})`;
          for(const ctx of [c,h]){ ctx.beginPath(); ctx.roundRect(x+o+2.5,y+2.5,w-5,hh-5,7); ctx.fill(); }
        }
        x += w;
      }
      y += hh;
    }
    grains(c,s,5000,0.5,2.2,['80,74,64','225,218,204'],0.25);
    grains(h,s,4200,0.8,4,['90,90,90','240,240,240'],0.28);
    blotches(c,s,26,16,70,['88,98,62','60,54,46'],0.16);
  }),
  metal:makeSurface(TEX, 1.6, 2.2, (c,h,s)=>{ // corrugated sheets with some rust
    for(let x=0;x<s;x++){ const w = Math.sin(x/s*Math.PI*2*10)*0.5+0.5; c.fillStyle = `rgb(${tone([196,202,206],0.72+w*0.3)})`; c.fillRect(x,0,1,s); const g = (40+w*190)|0; h.fillStyle = `rgb(${g},${g},${g})`; h.fillRect(x,0,1,s); }
    c.fillStyle = 'rgba(40,40,44,0.5)'; h.fillStyle = 'rgba(0,0,0,0.5)'; for(const ctx of [c,h]) ctx.fillRect(0,s*0.5,s,2.5);
    for(let i=0;i<34;i++){ const x = Math.random()*s, y = Math.random()*s, l = rand(10,120); const g = c.createLinearGradient(0,y,0,y+l); g.addColorStop(0,'rgba(140,72,36,0.5)'); g.addColorStop(1,'rgba(140,72,36,0)'); c.fillStyle = g; for(const o of [0,-s]) c.fillRect(x,y+o,rand(1,5),l); }
    blotches(c,s,26,14,60,['130,70,38','70,74,78'],0.16);
  }),
  straw:makeSurface(256, 1.2, 2.4, (c,h,s)=>{
    fill(c,s,'#a88a4a'); fill(h,s,'#404040');
    for(let i=0;i<2600;i++){ // blades lying roughly the same way
      const a = rand(-0.35,0.35)+(Math.random()<0.2 ? rand(-1,1) : 0), l = rand(12,46), k = rand(0.7,1.25), g = (rand(110,250))|0;
      wrapped(s, Math.random()*s, Math.random()*s, 48, (x,y)=>{
        for(const [ctx,st] of [[c,`rgb(${tone([206,172,98],k)})`],[h,`rgb(${g},${g},${g})`]]){ ctx.strokeStyle = st; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+Math.sin(a)*l,y+Math.cos(a)*l); ctx.stroke(); }
      });
    }
  }),
  cobble:makeSurface(TEX, 2.6, 2.6, (c,h,s)=>{ // paving stones for the streets
    fill(c,s,'#7a7164'); fill(h,s,'#2a2a2a');
    grains(c,s,3000,0.5,2,['60,54,44','150,142,126'],0.4);
    const n = 12, q = s/n;
    for(let r=0;r<n;r++) for(let i=0;i<n;i++){
      const x = (i+(r%2)/2+rand(-0.05,0.05))*q+q/2, y = (r+rand(-0.05,0.05))*q+q/2, k = rand(0.74,1.12), w = q*rand(0.8,0.92)/2, hh = q*rand(0.78,0.9)/2, a = rand(-0.12,0.12);
      wrapped(s,x,y,q,(px,py)=>{
        const g = h.createRadialGradient(px,py,0,px,py,w*1.25); g.addColorStop(0,'#f0f0f0'); g.addColorStop(0.7,'#c8c8c8'); g.addColorStop(1,'#505050');
        c.fillStyle = `rgb(${tone([172,164,150],k)})`; h.fillStyle = g;
        for(const ctx of [c,h]){ ctx.save(); ctx.translate(px,py); ctx.rotate(a); ctx.beginPath(); ctx.roundRect(-w,-hh,w*2,hh*2,w*0.55); ctx.fill(); ctx.restore(); }
      });
    }
    grains(c,s,3600,0.4,1.5,['70,64,54','226,220,206'],0.25);
    blotches(c,s,24,20,90,['70,60,44','96,104,72'],0.16);
  }),
};
