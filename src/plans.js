/* =======================================================================
   BUILDINGS, part 2: the plans. W and D are half the width and depth of the inside.
   Doors sit on half metres, passages are at least 1.3 m wide, so everybody fits through.
======================================================================= */
const RED = paintOf(0x7d3b35), BLUE = paintOf(0x3d5a73), GREEN = paintOf(0x55684a), OCHRE = paintOf(0xb08a4a), SLATE = [0.44,0.62,0.86], CLAY = [1,1,1], MOSS = [0.62,0.78,0.6], INSIDE_WOOD = { inner:'planks', innerTint:[0.78,0.66,0.54] };
// The colours of a house: walls, roof, wooden parts
const LOOKS = {
  cream:  { wall:'plaster', wallTint:paintOf(0xf1e6cf), roofTint:CLAY,  trim:paintOf(0x6a4a33), door:paintOf(0x4d6b52), shutters:paintOf(0x5f7f62), corner:'stone', cornerTint:[1.05,1,0.92] },
  white:  { wall:'plaster', wallTint:paintOf(0xf6f3ec), roofTint:SLATE, trim:paintOf(0x4a5560), door:paintOf(0x355067), shutters:paintOf(0x4f6f8c) },
  rose:   { wall:'plaster', wallTint:paintOf(0xe2b9a0), roofTint:CLAY,  trim:paintOf(0xefe6d6), door:paintOf(0x7a3a2c), shutters:paintOf(0x8a4636), corner:'stone', cornerTint:[1.1,1.05,1] },
  brick:  { wall:'brick', wallTint:[0.95,0.92,0.9], roofTint:SLATE, trim:paintOf(0xe9e2d2), door:paintOf(0x2f4a3c), corner:'stone', cornerTint:[1.15,1.12,1.05] },
  dark:   { wall:'brick', wallTint:[0.68,0.6,0.58], roofTint:[0.36,0.46,0.6], trim:paintOf(0xd8d0c0), door:paintOf(0x6b2f28) },
  yellow: { wall:'siding', wallTint:paintOf(0xe6c983), roofTint:SLATE, trim:paintOf(0xf2ece0), door:paintOf(0x3f5b52), shutters:paintOf(0x3f5b52), corner:'plain', cornerTint:paintOf(0xf2ece0) },
  blue:   { wall:'siding', wallTint:paintOf(0x9db7c4), roofTint:[0.42,0.5,0.6], trim:paintOf(0xf4f1ea), door:paintOf(0x9a4636), corner:'plain', cornerTint:paintOf(0xf4f1ea) },
  log:    { wall:'siding', wallTint:[0.5,0.36,0.25], roofTint:MOSS, trim:paintOf(0x4a3525), door:paintOf(0x3c2a1d), inner:'planks', innerTint:[0.8,0.66,0.52] },
  barn:   { wall:'planks', wallTint:[0.95,0.3,0.22], roofTint:[0.4,0.48,0.56], trim:paintOf(0xeee7da), door:[0.8,0.24,0.18], ...INSIDE_WOOD },
  oldbarn:{ wall:'planks', wallTint:[0.72,0.62,0.52], roofTint:[0.6,0.56,0.54], trim:paintOf(0x57473a), door:[0.5,0.42,0.35], ...INSIDE_WOOD },
  metal:  { wall:'metal', wallTint:[0.62,0.78,0.8], roof:'metal', roofTint:[0.85,0.6,0.5], trim:paintOf(0x4c5a60), door:paintOf(0xa35a35), inner:'metal', innerTint:[0.6,0.62,0.62] },
  chapel: { wall:'stone', wallTint:[1.12,1.08,1], roofTint:SLATE, trim:paintOf(0xd8cfbc), door:paintOf(0x4a2f22), corner:'stone', cornerTint:[1.35,1.3,1.2] },
  spruce: { wall:'siding', wallTint:[0.42,0.26,0.17], roofTint:[0.5,0.42,0.42], trim:paintOf(0xe8e2d6), door:paintOf(0x8a2f28), shutters:paintOf(0x8a2f28), inner:'planks', innerTint:[0.8,0.66,0.52] },
  pink:   { wall:'plaster', wallTint:paintOf(0xf0c3cd), roofTint:[0.62,0.5,0.62], trim:paintOf(0xfaf5ee), door:paintOf(0x5d8a78), shutters:paintOf(0x79a893), corner:'plain', cornerTint:paintOf(0xfaf5ee) },
  ember:  { wall:'brick', wallTint:[1.02,0.8,0.62], roofTint:[0.86,0.62,0.5], trim:paintOf(0xefe3c8), door:paintOf(0x4a3a22), shutters:paintOf(0x5b6a3a), corner:'stone', cornerTint:[1.1,1,0.86] },
  adobe:  { wall:'plaster', wallTint:paintOf(0xe0b27e), roofTint:[1.0,0.72,0.55], trim:paintOf(0x7a4f30), door:paintOf(0x2f7f86), shutters:paintOf(0x2f7f86), corner:'plaster', cornerTint:paintOf(0xd3a370) },
  mud:    { wall:'plaster', wallTint:paintOf(0xc98a5c), roofTint:[0.95,0.66,0.48], trim:paintOf(0x5d3b26), door:paintOf(0x8a3f24), corner:'plaster', cornerTint:paintOf(0xb87a4e), inner:'plaster', innerTint:paintOf(0xe8cda6) },
  ruin:   { wall:'stone', wallTint:[0.86,0.88,0.8], roofTint:MOSS, trim:paintOf(0x6a5b4a), door:paintOf(0x4a3a2c), inner:'stone', innerTint:[0.8,0.8,0.74] },
};

const PLANS = {
  shed(k){
    const W = 2, D = 1.75, H = 2.45;
    k.base(W,D,'boards',[0.8,0.75,0.7]); k.step(0,D+WALL);
    k.walls(W,D,0,H,{ f:[door(0)], l:[win(0,0.9,1.1,2)], r:[win(0,0.9,1.1,2)] }, INSIDE_WOOD);
    k.gable('x',W,D,H,0.62,{ over:0.35, attic:false, open:true });
    k.indoors(); k.cabinet(-1.95,0.3,-1.72,-1.2,0.95,0,[0.7,0.54,0.4]); k.shelf(0.6,1.95,-1.72,-1.35,1.9);
    k.barrel(1.6,1.3); k.chest(-1.2,1.15); k.indoors(false);
    k.barrel(2.65,1.2,GROUND); k.crate(-2.85,-0.8,0.9,GROUND);
  },

  cottage(k){
    const W = 4.5, D = 3.5, H = 2.8;
    k.base(W,D); k.step(-1.5,D+WALL); k.step(3,-D-WALL,1.9,'b');
    k.walls(W,D,0,H,{ f:[door(-1.5),win(-3.45,1.1),win(2.6)], b:[win(-2.6),door(3)], l:[win(0.9)], r:[win(-0.6)] });
    k.indoors(); k.slab(-W,W,-D,D,H+0.12,0.12,[],{ top:null }); k.solid(-W,W,H,H+0.12,-D,D);
    k.wall('z',-D,D,0.5,0.64,0,H,[gap(1.5)]);
    k.hearth(-W,-3.75,-2.7,-1.3,'r'); k.table(-1.4,-2.3,1.6,0.9); k.chair(-1.8,-1.6,'f'); k.chair(-0.9,-1.6,'f'); k.rug(-3.2,-0.9,-0.5,1.3,RED);
    k.shelf(0.08,0.48,-3.4,-1.6); k.bed(0.72,2.12,-3.42,-1.35,'b',BLUE); k.cabinet(3.95,4.48,1.7,3.3); k.rug(1.5,3.3,-0.6,1,OCHRE); k.picture('l',1,W,1.65,0.6,0.45);
    k.lamp(-1.6,0.2,H); k.lamp(2.6,0.4,H); k.picture('l',-0.6,0.5,1.7,0.8,0.5);
    k.chest(-3.75,2.8); k.chest(1.5,2.8); k.post(2.6,2.7,'f'); k.post(-2.6,-2.7,'b'); k.indoors(false);
    const top = k.gable('x',W,D,H,0.86); k.chimney(-W+0.05,-3.85,-2.4,-1.6,H,top+0.55);
    k.barrel(4.3,D+WALL+0.45,GROUND);
  },

  house(k){
    const W = 5, D = 4, H = 2.95, F = 3.15, H2 = F+2.75;
    k.base(W,D); k.step(0,D+WALL,2.2); k.step(3,-D-WALL,1.9,'b');
    k.walls(W,D,0,F,{ f:[door(0),win(-2.4,1.3),win(3,1.5)], b:[win(-1.6),door(3)], r:[win(-2),win(1.8)] });
    k.walls(W,D,F,H2,{ f:[win(-3),win(0,1),win(3)], b:[win(-3),win(1.7)], l:[win(-2.8)], r:[win(-2),win(2)] });
    k.trim(-W-WALL-0.04,W+WALL+0.04,F-0.16,F+0.02,D+WALL-0.02,D+WALL+0.05); k.trim(-W-WALL-0.04,W+WALL+0.04,F-0.16,F+0.02,-D-WALL-0.05,-D-WALL+0.02); k.trim(W+WALL-0.02,W+WALL+0.05,F-0.16,F+0.02,-D-WALL,D+WALL); k.trim(-W-WALL-0.05,-W-WALL+0.02,F-0.16,F+0.02,-D-WALL,D+WALL);
    k.indoors();
    k.stairs(-W,-3.5,-1.6,2.6,0,F,'z-',{ rail:'r' });
    k.slab(-W,W,-D,D,F,0.2,[[-W,-3.5,-1.6,1.4]]); k.slab(-W,W,-D,D,H2+0.12,0.12,[],{ top:null });
    // downstairs: living room and kitchen
    k.wall('z',-D,D,1.2,1.34,0,H,[gap(0)]);
    k.sofa(-1.5,0.4,-3.95,-3.15,'b',0,GREEN); k.shelf(0.78,1.18,-2.6,-1,2.1); k.rug(-2.4,0.3,-2.7,-0.6,RED); k.table(-0.8,-1.7,1,0.6,0,0.42);
    k.counter(4.35,W,-3.95,-0.9); k.stove(4.35,W,-0.85,0.05); k.table(3,2.5,1.7,0.9); k.chair(2.5,1.75,'b'); k.chair(3.4,1.75,'b'); k.cabinet(1.36,1.85,2,3.7);
    k.lamp(-1.4,0.6,H); k.lamp(3.1,-0.6,H);
    k.chest(-4.2,-3.35); k.chest(1.95,-3.4); k.post(-2.4,3.2,'f'); k.post(3.4,-3.2,'b');
    // upstairs: landing and two bedrooms
    k.wall('z',-D,D,-1.8,-1.66,F,H2,[gap(-2.5),gap(2.5)]); k.wall('x',-1.66,W,0,0.14,F,H2);
    k.railing('z',-1.6,1.4,-3.47,F); k.railing('x',-W,-3.47,1.43,F);
    k.bed(3.4,4.9,1.4,3.6,'f',BLUE,F); k.cabinet(-1.6,-1.08,0.2,1.5,2,F); k.table(0.6,3.55,1.3,0.7,F); k.chair(0.6,3,'b',F); k.rug(0.6,3,0.7,2.5,OCHRE,F);
    k.bed(3.4,4.9,-3.6,-1.4,'b',RED,F); k.shelf(-0.6,1,-0.42,-0.02,2,F); k.cabinet(0.1,1,-3.95,-3.4,1.1,F); k.rug(0.3,2.8,-2.9,-1.1,GREEN,F);
    k.lamp(1.8,1.8,H2); k.lamp(1.8,-1.9,H2); k.lamp(-2.8,-2.6,H2);
    k.chest(-0.9,3.45,0,F); k.chest(-0.85,-3.4,0,F); k.post(-3,3.2,'f',F); k.post(2.4,3.2,'f',F); k.post(1.7,-3.2,'b',F);
    k.indoors(false);
    const top = k.gable('x',W,D,H2,0.74); k.chimney(1.0,1.75,-1.5,-0.7,H2,top+0.5);
    k.barrel(-4.6,D+WALL+0.45,GROUND); k.barrel(-3.9,D+WALL+0.4,GROUND);
  },

  inn(k){
    const W = 6, D = 4.5, H = 3.1, F = 3.3, H2 = F+2.75;
    k.base(W,D,'boards',[0.88,0.8,0.74]); k.step(0,D+WALL,2.4); k.step(4.5,-D-WALL,1.9,'b');
    k.walls(W,D,0,F,{ f:[door(0,1.6,2.3),win(-4,1.8),win(-2.1,1.1),win(3.8,2)], b:[door(4.5)], l:[win(-2.6),win(2.6)] });
    k.walls(W,D,F,H2,{ f:[win(-4),win(0,1.6),win(4)], b:[win(-4.4),win(3.2)], l:[win(-2.2,1.1),win(2)], r:[win(-2.2,1.1),win(2)] });
    k.indoors();
    k.stairs(-2.8,1.6,-D,-3,0,F,'x-',{ rail:'f' });
    k.slab(-W,W,-D,D,F,0.2,[[-2.8,0.5,-D,-3]]); k.slab(-W,W,-D,D,H2+0.12,0.12,[],{ top:null });
    k.counter(3.3,3.9,-2.4,2.2); k.shelf(5.55,W,-2.4,2.2,2.3); k.barrel(5.6,3.2); k.barrel(5.55,4);
    for(const [x,z] of [[-3.6,2.4],[-0.4,0.6],[-3.4,-1]]){ k.table(x,z,1.3,1.1); k.chair(x-0.95,z,'l'); k.chair(x+0.95,z,'r'); }
    k.hearth(-W,-5.2,-0.6,0.8,'r'); k.rug(-1.6,1.2,2.2,3.9,RED); k.lamp(-3.5,0.7,H); k.lamp(-0.4,0.7,H); k.lamp(2.6,0,H);
    k.chest(-5.2,3.8); k.chest(2.7,-2.2,Math.PI/2); k.chest(-5.2,-3.7); k.post(-4,3.7,'f'); k.post(3.6,3.6,'f');
    // upstairs: a corridor and three rooms
    k.railing('x',-2.8,0.5,-2.97,F); k.railing('z',-D,-2.97,0.53,F);
    k.wall('x',-W,W,-1.3,-1.16,F,H2,[gap(-4),gap(0),gap(4)]); k.wall('z',-1.16,D,-2,-1.86,F,H2); k.wall('z',-1.16,D,1.86,2,F,H2);
    for(const [x0,t] of [[-W+0.05,BLUE],[-1.8,RED],[4.55,GREEN]]) k.bed(x0,x0+1.4,2.2,4.3,'f',t,F);
    k.cabinet(-2.55,-2.03,1,2.4,2,F); k.cabinet(1.32,1.84,1,2.4,2,F); k.cabinet(2.05,2.57,1,2.4,2,F); k.rug(-4.3,-2.7,0,2,OCHRE,F); k.rug(-0.3,1.1,0,2,BLUE,F); k.rug(2.7,4.3,0,2,RED,F);
    k.shelf(3,5.4,-4.45,-4.05,1.9,F); k.lamp(-4,1,H2); k.lamp(0,1,H2); k.lamp(4,1,H2); k.lamp(-1,-2.2,H2);
    k.chest(-2.8,3.7,0,F); k.chest(0.9,3.75,0,F); k.chest(2.85,3.7,0,F); k.post(-4,1.7,'f',F); k.post(0.1,3.4,'f',F); k.post(4,1.7,'f',F); k.post(-4.4,-3.6,'b',F);
    k.indoors(false);
    const top = k.gable('x',W,D,H2,0.7); k.chimney(-W+0.05,-5.25,-0.3,0.5,H2-1,top+0.5);
    k.porch(-5.4,5.4,D+WALL,D+WALL+2,2.55,3.05,[-5.2,-1.8,1.8,5.2]);
    k.trim(2.2,4.2,3.35,3.95,D+WALL+0.02,D+WALL+0.09,DARKWOOD); k.trim(2.3,4.1,3.43,3.87,D+WALL+0.08,D+WALL+0.1,OCHRE);
    k.barrel(-5.6,D+WALL+0.5,GROUND);
  },

  block(k){ // three storeys and a flat roof you can walk on
    const W = 6.5, D = 4.5, S = 3.2, n = 3, top = S*n;
    k.base(W,D,'boards',[0.85,0.82,0.8]); k.step(1,D+WALL,2.6); k.step(4.5,-D-WALL,1.9,'b');
    k.walls(W,D,0,S,{ f:[door(1,1.8,2.4),win(-3.4,2.6,0.6,2.5),win(4.4,2.6,0.6,2.5)], b:[door(4.5),win(0.5)], r:[win(-1.5),win(1.8)] });
    for(let i=1;i<n;i++) k.walls(W,D,i*S,i*S+S,{ f:[win(-4.9,1.2),win(-1.9),win(1),win(4.2)], b:[win(-1.4),win(1.6),win(4.8)], l:[win(2)], r:[win(-2.2),win(2.2)] });
    for(let i=0;i<=n;i++){ const y = i*S, o = i===n ? 0.16 : 0.06; for(const r of [[-W-WALL-o,W+WALL+o,D+WALL-0.02,D+WALL+o],[-W-WALL-o,W+WALL+o,-D-WALL-o,-D-WALL+0.02]]) if(i) k.trim(r[0],r[1],y-0.2,y+0.02,r[2],r[3]); for(const r of [[W+WALL-0.02,W+WALL+o],[-W-WALL-o,-W-WALL+0.02]]) if(i) k.trim(r[0],r[1],y-0.2,y+0.02,-D-WALL,D+WALL); }
    k.trim(-5.6,5.9,2.62,2.95,D+WALL+0.01,D+WALL+0.1,k.look.door); // shop sign
    k.indoors();
    for(let i=0;i<n;i++){ // two short flights with a landing between, floor after floor
      const y = i*S, m = y+S/2;
      k.stairs(-W,-5,-3,-0.4,y,m,'z-',{ closed:i===0 }); k.slab(-W,-3.3,-D,-3,m,0.25,[],{ topTint:[0.8,0.75,0.7] }); k.stairs(-4.8,-3.3,-3,-0.4,m,y+S,'z+',{ closed:false });
      k.wall('z',-3,-0.4,-5,-4.8,y,y+S); k.wall('z',-D,-0.4,-3.3,-3.16,y,y+S);
      k.slab(-W,W,-D,D,y+S,0.22,[[-W,-3.3,-D,-0.4]], i===n-1 ? { top:'plaster', topTint:[0.42,0.4,0.38] } : {});
      k.lamp(-4.6,1.8,y+S-0.22); k.lamp(1.4,2.2,y+S-0.22); k.lamp(2,-2.4,y+S-0.22);
    }
    // a shop at street level
    k.counter(3,5.2,1.6,2.2); k.shelf(-2.9,-1.1,-4.45,-4.05,2.1); k.shelf(1.6,3.4,-4.45,-4.05,2.1); k.shelf(-1.6,-1.2,-2.4,-0.2,1.9); k.shelf(1.2,1.6,-2.4,-0.2,1.9); k.crate(5.9,-0.6,1); k.crate(5.9,0.5,1);
    k.chest(5.8,3.8,Math.PI/2); k.chest(0,-3.7); k.chest(-5.7,3.8); k.post(-3.4,3.7,'f'); k.post(4.4,3.6,'f');
    for(let i=1;i<n;i++){ // flats
      const y = i*S, h = y+S-0.22, c = i===1 ? [GREEN,RED,BLUE] : [BLUE,OCHRE,RED];
      k.wall('z',-0.4,D,-3.3,-3.16,y,h,[gap(2)]); k.wall('x',-3.16,W,-0.1,0.04,y,h,[gap(1.5)]);
      k.sofa(-1.6,0.4,0.1,0.9,'b',y,c[0]); k.table(-0.5,2.1,1.1,0.6,y,0.42); k.rug(-1.9,1,1.2,3,c[1],y); k.table(4.8,2.6,1.1,1.1,y); k.chair(4,2.6,'l',y); k.chair(4.8,3.45,'f',y); k.counter(3.2,W-0.02,0.08,0.7,y,0.95);
      k.bed(4.95,6.4,-4.4,-2.3,'b',c[2],y); k.cabinet(-3.1,-2.5,-2.4,-0.7,2,y); k.shelf(3.2,4.6,-0.52,-0.12,2,y); k.rug(1.8,4.4,-3.4,-1.6,c[1],y);
      k.chest(-2.3,3.8,0,y); k.chest(-2.3,-3.8,0,y); k.post(-1.9,3.7,'f',y); k.post(1,3.7,'f',y); k.post(1.6,-3.7,'b',y); k.post(3.2,-3.6,'b',y); k.post(-4.9,3.7,'f',y);
    }
    k.indoors(false);
    // the roof: a parapet all round and a little hut over the stairs
    const lw = k.look, P = 0.92;
    for(const [a,b,c,d] of [[-W-WALL,W+WALL,D,D+WALL],[-W-WALL,W+WALL,-D-WALL,-D],[-W-WALL,-W,-D,D],[W,W+WALL,-D,D]]){ k.block(lw.wall,a,b,top,top+P,c,d,{ tint:lw.wallTint }); k.trim(a-0.05,b+0.05,top+P,top+P+0.09,c-0.05,d+0.05); }
    k.wall('z',-D,-0.4,-3.3,-3.16,top,top+2.5,[],1,{ inner:'plaster' }); k.wall('x',-W,-3.16,-0.4,-0.26,top,top+2.5,[gap(-4,1.4,2.15)],1); k.wall('x',-W,-3.16,-D-WALL,-D,top,top+2.5,[],-1); k.wall('z',-D-WALL,-0.26,-W-WALL,-W,top,top+2.5,[],-1);
    k.block('plaster',-W-0.4,-2.95,top+2.5,top+2.66,-D-0.4,0.05,{ faces:'lrfbud', tint:[0.5,0.48,0.46] });
    k.crate(3.6,-2.6,1.1,top); k.crate(4.75,-2.6,1.1,top); k.crate(4.2,-2.6,0.95,top+1.1); k.block('metal',1,2.4,top,top+1.1,1.4,2.5,{ tint:[0.8,0.85,0.88] }); k.chest(5.4,3.4,0,top); k.post(5.6,-3.7,'b',top); k.post(0,3.9,'f',top);
  },

  barn(k){
    const W = 6, D = 4.5, H = 4.2, F = 2.75;
    k.base(W,D,'boards',[0.72,0.64,0.56]);
    k.walls(W,D,0,H,{ f:[gate(1.5)], b:[door(-4.5),win(3.4,1,1.9,2.7)], l:[{ kind:'gap', at:0, w:1.8, y0:F, y1:H-0.02 }], r:[gate(0)] });
    k.step(1.5,D+WALL,3.2); k.step(W+WALL,0,3.2,'r'); k.step(-4.5,-D-WALL,1.9,'b');
    k.indoors(); k.slab(-W,-1.5,-D,D,F,0.18,[],{ bot:'planks', botTint:[0.6,0.5,0.42] });
    k.stairs(-1.5,2.3,-D,-3.1,0,F,'x-',{ closed:false, rail:'f' }); k.railing('z',-3.1,D,-1.53,F,0.95,WOOD);
    for(const z of [-1.4,1.4]) k.block('planks',-1.75,-1.5,0,F-0.18,z-0.12,z+0.12,{ faces:'lrfb', tint:WALNUT });
    for(const [x,z,t,y] of [[-5.3,3.8,0,0],[-4,3.9,0,0],[-5.3,2.9,0,0],[-4.7,3.6,1,0.8],[5.3,3.9,0,0],[5.4,3,0,0],[5.35,3.5,1,0.8],[5.25,-3.95,0,0],[-5.4,-3.8,0,F],[-5.4,-2.9,0,F],[-5.35,-3.4,1,F+0.8],[-5.4,3.8,0,F],[-4.1,3.9,0,F],[-2.4,3.9,0,F]]) k.bale(x,z,t,y);
    k.crate(-3.4,1.2,1.1); k.barrel(-5.5,-1.2); k.barrel(-5.5,-0.4); k.lamp(2,0,H+1.4,1.2);
    k.chest(-5.1,1.3); k.chest(4,-3.9); k.chest(-3.2,-2.4,0,F); k.post(-5.3,0,'l',F); k.post(4.8,1.9,'r'); k.indoors(false);
    k.gable('x',W,D,H,0.72,{ open:true, over:0.55, attic:false });
    k.bale(-4.8,D+WALL+0.6,0,GROUND); k.bale(-3.5,D+WALL+0.6,0,GROUND); k.bale(-4.2,D+WALL+0.6,0,GROUND+0.8); k.barrel(4.6,D+WALL+0.5,GROUND);
  },

  hangar(k){ // open to the airfield, big enough for a plane
    const W = 6.4, D = 4.8, H = 4.1;
    k.base(W,D,'plaster',[0.5,0.49,0.47]);
    k.walls(W,D,0,H,{ f:[gap(0,11.2,3.55)], b:[door(-4.6),win(-1,1.6,1.6,2.9),win(2,1.6,1.6,2.9)], l:[win(0,1.8,1.6,2.9)], r:[win(0,1.8,1.6,2.9)] });
    k.step(0,D+WALL,11.4); k.step(-4.6,-D-WALL,1.9,'b');
    k.indoors(); k.table(3.6,-4.2,2.6,0.8); k.shelf(-1.6,0.6,-4.75,-4.3,2); k.cabinet(5.9,6.35,-2.9,-1.6,1.9,0,[0.45,0.55,0.62]); k.crate(-5.6,2.6,1.2); k.crate(-5.6,1.3,1.1); k.crate(-5.6,2,1,1.2); k.barrel(5.9,3.9); k.barrel(5.9,3.2); k.barrel(5.3,4.1); k.barrel(-6,-1.4);
    for(const x of [-3,3]) k.lamp(x,0,H+1,1.2); k.picture('b',-4.8,-3.2,2,0.9,0.6);
    k.chest(5.2,-0.2); k.chest(-2.6,-4.2); k.post(5.6,1.6,'r'); k.post(-5.4,-2.6,'l'); k.indoors(false);
    k.gable('x',W,D,H,0.42,{ open:true, over:0.35, attic:false });
    k.barrel(W+0.9,2.2,GROUND); k.barrel(W+0.9,1.5,GROUND); k.barrel(W+0.95,1.85,GROUND+0.95); k.crate(-W-1.1,1.6,1.1,GROUND);
  },

  depot(k){ // a warehouse
    const W = 9, D = 5.5, H = 4.8, F = 2.8;
    k.base(W,D,'plaster',[0.5,0.49,0.47]);
    k.walls(W,D,0,H,{ f:[gate(-3,4,3.8),win(3,2.4,2.9,4),win(6.5,2.4,2.9,4)], b:[door(6),win(-6,2.4,3.6,4.5),win(-2,2.4,3.6,4.5),win(2.5,2.4,2.9,4)], l:[win(2,2,2.9,4)], r:[gate(0,3.6,3.6)] });
    k.step(-3,D+WALL,4.2); k.step(W+WALL,0,3.8,'r'); k.step(6,-D-WALL,1.9,'b');
    k.indoors(); k.slab(-W,-1,-D,-2.3,F,0.18,[],{ bot:'planks', botTint:[0.5,0.44,0.4] }); k.stairs(-1,3,-D,-4.1,0,F,'x-',{ closed:false, rail:'f' });
    k.railing('x',-W,-1,-2.33,F,0.95,OCHRE); k.railing('z',-4.1,-2.3,-1.03,F,0.95,OCHRE);
    for(const x of [-6.2,-3.6,-1.15]) k.block('plain',x-0.09,x+0.09,0,F-0.18,-2.5,-2.32,{ faces:'lrfb', tint:IRON });
    for(const [x,z,s,y] of [[1.2,1.2,1.2,0],[2.45,1.2,1.2,0],[1.85,1.2,1.1,1.2],[1.2,2.45,1.2,0],[5,3.9,1.3,0],[6.35,3.9,1.3,0],[7.8,3.9,1.3,0],[5.7,3.9,1.2,1.3],[7.2,3.9,1.2,1.3],[-7.9,4.4,1.2,0],[-6.6,4.4,1.1,0],[-7.9,3.1,1.2,0],[-7.5,4,1.1,1.2]]) k.crate(x,z,s,y);
    k.shelf(-8.95,-8.45,-2,1.6,2.4); k.shelf(4.4,8,-1.9,-1.4,2.4); k.barrel(8.5,-4.9); k.barrel(8.5,-4.2); k.barrel(7.8,-5); k.barrel(-5.4,-4.9); k.barrel(-4.7,-4.9);
    k.table(-7.6,-4.8,1.8,0.8,F); k.chair(-7.6,-4.1,'f',F); k.cabinet(-4.4,-3.2,-5.45,-4.95,1.2,F); for(const x of [-5,1.5,6]) k.lamp(x,0.4,H+1,1.3);
    k.chest(-7,-3.6); k.chest(4.3,-4.8); k.chest(0.2,4.6); k.chest(-2.2,-5,0,F); k.post(-6.5,-3,'f',F); k.post(6.6,1.2,'r'); k.indoors(false);
    k.gable('x',W,D,H,0.3,{ open:true, over:0.35, attic:false });
    k.crate(2,D+WALL+0.9,1.2,GROUND); k.crate(3.3,D+WALL+0.9,1.2,GROUND); k.crate(2.7,D+WALL+0.9,1,GROUND+1.2); for(const x of [6.2,6.95,7.7]) k.barrel(x,D+WALL+0.5,GROUND);
  },

  church(k){ // a nave with a gallery, and a tower you can climb up to the bell
    const W = 4, D = 7.5, H = 5, F = 2.9, T0 = 7.75, T = 2.2, T1 = T0+T*2, tw = [ -T-WALL, T+WALL ];
    k.base(W,D,'stone',[0.85,0.82,0.78]); k.step(3,-D-WALL,1.9,'b');
    const st = { inner:'plaster' };
    k.wall('x',-W-WALL,W+WALL,-D-WALL,-D,0,H,[door(3),{ kind:'window', at:0, w:1.4, y0:2, y1:4.4 }],-1,st);
    for(const [c0,c1,s] of [[-W-WALL,-W,-1],[W,W+WALL,1]]) k.wall('z',-D,D,c0,c1,0,H,[-5.4,-2.7,0,2.7].map(z=>({ kind:'window', at:z, w:1, y0:1.5, y1:4 })),s,st);
    k.wall('x',-W-WALL,W+WALL,D,D+WALL,0,F,[gap(0,1.6,2.4)],1,{ ...st }); k.wall('x',-W-WALL,W+WALL,D,D+WALL,F,H,[gap(0,1.4,2.05)],1,st); k.corners(W,D,0,H);
    for(const x of [-W-WALL,W+WALL]) for(const z of [-6.8,-4.05,-1.35,1.35,4.4]) k.block('stone',x<0?x-0.35:x,x<0?x:x+0.35,GROUND-1,3.4,z-0.25,z+0.25,{ tint:[1.1,1.06,1] }); // buttresses
    k.indoors(); k.stairs(-W,-2.6,1,5,0,F,'z+',{ rail:'r' }); k.slab(-W,W,5,D,F,0.2,[],{}); k.railing('x',-2.6,W,5.03,F);
    for(const z of [-3.6,-2.2,-0.8,0.6,2]) for(const s of [-1,1]){ const x0 = s<0?-2.4:0.9, x1 = s<0?-0.9:3.2; k.solid(x0,x1,0,0.46,z-0.2,z+0.2); k.draw('planks',x0,x1,0.38,0.46,z-0.2,z+0.2,{ tint:WALNUT, faces:'lrfbud' }); k.solid(x0,x1,0,0.92,z+0.2,z+0.27); k.draw('planks',x0,x1,0,0.92,z+0.2,z+0.27,{ tint:WALNUT }); }
    k.block('stone',-1.1,1.1,0,0.16,-6.9,-4.9,{ tint:[1.1,1.06,1] }); k.block('stone',-0.9,0.9,0.16,1.12,-6.5,-5.8,{ tint:[1.25,1.2,1.15] }); k.trim(-0.95,0.95,1.12,1.16,-6.55,-5.75,paintOf(0xf2ede2)); k.rug(-0.6,0.6,-4.8,4.6,RED);
    k.trim(-0.05,0.05,1.16,2.1,-6.2,-6.12,OCHRE); k.trim(-0.28,0.28,1.72,1.82,-6.2,-6.12,OCHRE); for(const x of [-0.7,0.7]) k.trim(x-0.04,x+0.04,1.16,1.5,-6.2,-6.12,paintOf(0xf2ede2));
    k.chest(-3.2,-6.7); k.chest(2.8,6.6,0,F); k.chest(3.2,6.4); k.post(3.2,-2.7,'r'); k.post(1,5.8,'b',F);
    k.indoors(false);
    k.gable('z',W,D,H,1.1,{ open:true, over:0.3, attic:false });
    // the tower
    const low = 7.5, high = 10.6;
    k.solid(-T-0.3,T+0.3,GROUND-1.6,0,D,T1+0.3); k.draw('stone',-T-0.31,T+0.31,GROUND-1.6,0,D,T1+0.31,{ tint:[1,0.96,0.9], shade:[0.6,0.9] }); k.step(0,T1+WALL,2.4);
    k.wall('x',tw[0],tw[1],T1,T1+WALL,0,low,[door(0,1.6,2.4),{ kind:'window', at:0, w:0.9, y0:4.1, y1:5.9 }],1,st);
    for(const [c0,c1,s] of [[-T-WALL,-T,-1],[T,T+WALL,1]]) k.wall('z',T0,T1,c0,c1,0,low,[{ kind:'window', at:T0+T, w:0.8, y0:s<0?5.6:3.4, y1:s<0?7:4.8 }],s,st);
    k.wall('x',tw[0],tw[1],T0-0.01,T0+WALL-0.02,H,low,[],-1,st);
    for(const x of [tw[0],tw[1]]) for(const z of [T1+WALL]) k.draw('stone',x<0?x-0.05:x-0.4,x<0?x+0.4:x+0.05,0,low,z-0.4,z+0.05,{ faces:'lrf', tint:[1.3,1.25,1.15], shade:[0.8,1] });
    k.indoors(); k.draw('stone',-T,T,0,0.004,D,T1,{ faces:'u', tint:[0.85,0.82,0.78], shade:[0.8,0.8] });
    k.slab(-T,T,T0,T1,F,0.2); // first floor, reached from the gallery
    const a = T0+1.4, b = T1-1.4, r = (low-F)/4, l = [-T,-0.8], q = [0.8,T];
    k.stairs(l[0],l[1],a,b,F,F+r,'z+'); k.slab(l[0],l[1],b,T1,F+r,0.25); k.stairs(-0.8,0.8,b,T1,F+r,F+2*r,'x+',{ closed:false }); k.slab(q[0],q[1],b,T1,F+2*r,0.25);
    k.stairs(q[0],q[1],a,b,F+2*r,F+3*r,'z-',{ closed:false }); k.slab(q[0],q[1],T0,a,F+3*r,0.25); k.stairs(-0.8,0.8,T0,a,F+3*r,low,'x-',{ closed:false });
    k.block('planks',-0.74,0.74,F,low-0.2,a+0.06,b-0.06,{ faces:'lrfb', tint:[0.62,0.5,0.4] }); // the shaft for the bell ropes
    k.slab(-T,T,T0,T1,low,0.2,[[0.8,T,T0,b],[-0.8,T,T0,a]]); k.indoors(false);
    k.railing('z',a,b,0.77,low); k.railing('x',0.77,T,b+0.03,low); k.railing('x',-0.75,0.77,a+0.03,low);
    for(const [p0,p1,s0,s1] of [[-T-WALL,T+WALL,T1,T1+WALL],[-T-WALL,T+WALL,T0-WALL,T0],[-T-WALL,-T,T0,T1],[T,T+WALL,T0,T1]]){ k.block('stone',p0,p1,low,low+0.95,s0,s1,{ tint:[1.12,1.08,1] }); k.trim(p0-0.04,p1+0.04,low+0.95,low+1.03,s0-0.04,s1+0.04); k.block('stone',p0,p1,high-0.5,high,s0,s1,{ faces:'lrfbud', tint:[1.12,1.08,1] }); k.trim(p0-0.12,p1+0.12,high,high+0.12,s0-0.12,s1+0.12); }
    for(const x of [-T-WALL,T-0.3]) for(const z of [T0-WALL,T1-0.3]) k.block('stone',x,x+0.55,low+0.95,high-0.5,z,z+0.55,{ faces:'lrfb', tint:[1.12,1.08,1] });
    const cz = T0+T, e = T+WALL+0.3, sp = high+4.6; // spire
    for(const [nx,nz] of [[0,1],[0,-1],[1,0],[-1,0]]){ const u = [nz,0,-nx], c = s=>[nx*e+u[0]*s*e, high+0.1, cz+nz*e+u[2]*s*e], h = sp-high, n = Math.hypot(h,e); k.paint.face('tiles',[c(-1),c(1),[0,sp,cz]],[nx*h/n,e/n,nz*h/n],u,[-nx*e/n,h/n,-nz*e/n],k.look.roofTint); }
    k.solid(-e*0.8,e*0.8,high,high+1.4,cz-e*0.8,cz+e*0.8); k.solid(-e*0.45,e*0.45,high+1.4,high+3,cz-e*0.45,cz+e*0.45); k.draw('planks',-T,T,high-0.02,high,T0,T1,{ faces:'d', tint:[0.5,0.42,0.36] });
    k.trim(-0.05,0.05,sp-0.1,sp+1.1,cz-0.05,cz+0.05,OCHRE); k.trim(-0.32,0.32,sp+0.6,sp+0.7,cz-0.05,cz+0.05,OCHRE);
    k.round('plain',0,cz,high-1.75,high-1.1,0.52,0.3,12,paintOf(0xb08d3c),false); k.round('plain',0,cz,high-1.1,high-0.85,0.3,0.12,12,paintOf(0xb08d3c)); k.trim(-T,T,high-0.62,high-0.48,cz-0.07,cz+0.07,DARKWOOD); k.trim(-0.03,0.03,high-0.9,high-0.6,cz-0.03,cz+0.03,IRON);
    k.chest(-1.45,T1-0.6,0,low); k.post(-1.4,T1-0.5,'f',low); k.post(-1.7,cz,'l',low);
  },

  ruin(k){ // what is left of an old stone house
    const W = 4.5, D = 3.5, t = 0.5, lw = k.look, h = (x0,x1,z0,z1,y)=>{ k.block('stone',x0,x1,GROUND-0.6,y,z0,z1,{ tint:lw.wallTint, shade:[0.62,1] }); };
    k.solid(-W-t,W+t,GROUND-1.6,GROUND+0.12,-D-t,D+t); k.draw('stone',-W-t,W+t,GROUND-1.6,GROUND+0.12,-D-t,D+t,{ tint:[0.7,0.72,0.62], shade:[0.7,0.9] });
    for(const [a,b,y] of [[-5,-3.9,2.7],[-3.9,-3,2.1],[-3,-1.9,0.6],[-0.4,0.5,1.1],[0.5,1.7,0.55],[1.7,2.8,1.5],[2.8,5,2.9]]) h(a,b,D,D+t,y);
    for(const [a,b,y] of [[-5,-3.6,3.1],[-3.6,-2.4,2.5],[-2.4,-1.2,0.55],[-1.2,0.4,1.7],[0.4,1.2,0.7],[3,3.9,1.3],[3.9,5,2.2]]) h(a,b,-D-t,-D,y);
    for(const [a,b,y] of [[-D,-2.2,2.9],[-2.2,-1,2.3],[-1,0.6,0.6],[0.6,2,1.4],[2,D,2.5]]) h(-W-t,-W,a,b,y);
    for(const [a,b,y] of [[-D,-2,1.8],[-2,-0.6,0.5],[-0.6,1,0.45],[1,2.2,1.9],[2.2,D,2.7]]) h(W,W+t,a,b,y);
    h(0.6,1.1,-D,-1.6,1.9); h(0.6,1.1,-1.6,-0.6,0.9);
    for(const [x,z,s,y] of [[-2.6,-2.4,0.9,0.35],[2.9,1.9,1,0.45],[-1.9,1.6,0.7,0.2],[3.4,-1.9,0.8,0.25],[6,0.4,0.9,0.3],[-2.3,4.9,0.8,0.25],[1,-4.9,0.9,0.2]]) k.block('stone',x-s/2,x+s/2,GROUND-0.4,GROUND+y+0.1,z-s*0.4,z+s*0.4,{ tint:[0.85,0.86,0.78] });
    k.trim(-3.9,-0.2,0.05,0.24,0.2,0.42,DARKWOOD); k.trim(2.2,2.42,0.02,0.2,-2.9,0.4,DARKWOOD);
    k.chest(-3.6,2.6,0.4,GROUND+0.12); k.chest(2.4,-2.7,-0.3,GROUND+0.12); k.post(-1.2,2.8,'f',GROUND+0.12);
  },

  market(k){ // stalls and a well on the square
    for(const [x,z,s,c] of [[-6,-3.4,1,RED],[-6,3.4,-1,GREEN],[6.2,3.2,-1,OCHRE]]){
      k.counter(x-1.5,x+1.5,z+s*0.5-0.35,z+s*0.5+0.35,GROUND,1);
      for(const px of [-1.6,1.6]) for(const pz of [-0.9,1.1]){ k.solid(x+px-0.05,x+px+0.05,GROUND,2.1,z+s*pz-0.05,z+s*pz+0.05); k.trim(x+px-0.05,x+px+0.05,GROUND,2.2,z+s*pz-0.05,z+s*pz+0.05,WOOD); }
      const k0 = -0.28*s, y = 2.2-k0*(z+s*0.1); for(let i=0;i<8;i++) k.draw('plain',x-1.8+i*0.45,x-1.35+i*0.45,0,0,z-1.35,z+1.35,{ top:[y+0.05,0,k0], bot:[y,0,k0], faces:'lrfbud', tint:i%2?paintOf(0xece4d2):c });
      k.solid(x-1.8,x+1.8,0,0,z-1.35,z+1.35,{ top:[y+0.05,0,k0], bot:[y,0,k0] });
      k.crate(x-1.1,z-s*0.6,0.7,GROUND); k.barrel(x+1.2,z-s*0.55,GROUND);
      for(let i=0;i<9;i++) k.round('plain',x-1.2+(i%5)*0.5+(i>4?0.2:0),z+s*(i>4?0.6:0.38),GROUND+1,GROUND+1.13,0.09,0.05,6,[c,paintOf(0xc8722c),paintOf(0x7c9a3a)][i%3]);
    }
    k.solid(-1,1,GROUND-0.4,0.6,-1,1); k.round('stone',0,0,GROUND-0.4,0.6,1.02,1,12,[1.05,1,0.95],false); k.round('stone',0,0,0.6,0.601,1,0.72,12,[1.05,1,0.95],false); k.round('plain',0,0,0.2,0.21,0.76,0.76,12,paintOf(0x14242e));
    k.round('stone',0,0,0.601,0.602,1.04,0.7,12,[1.15,1.1,1.02]); k.round('plain',0,0,0.602,0.603,0.7,0.7,12,paintOf(0x10202a));
    for(const x of [-0.95,0.95]){ k.solid(x-0.07,x+0.07,0.5,2.4,-0.07,0.07); k.trim(x-0.07,x+0.07,0.5,2.4,-0.07,0.07,WOOD); }
    k.trim(-0.95,0.95,1.75,1.87,-0.06,0.06,WOOD); k.trim(-0.02,0.02,1.1,1.75,-0.02,0.02,DARKWOOD); k.round('planks',0,0,0.85,1.12,0.12,0.15,8,WOOD);
    for(const s of [-1,1]) k.block('tiles',-1.35,1.35,0,0,s<0?-0.95:0,s<0?0:0.95,{ top:[2.95,0,-0.62*s], bot:[2.87,0,-0.62*s], faces:'lrfbud', tint:SLATE });
    k.chest(6.2,1.6,0,GROUND); k.chest(-6,-1.1,0,GROUND);
  },

  pier(k){ // y = 0 is the deck, half a metre above the water
    const L = 15; k.block('boards',-1.2,1.2,-0.14,0,-1.5,L,{ faces:'lrfbud', tint:[0.78,0.76,0.74], turn:false }); k.block('boards',-3,3,-0.14,0,L,L+4,{ faces:'lrfbud', tint:[0.78,0.76,0.74] });
    for(let z=0.5;z<=L+3.9;z+=3) for(const x of (z>L ? [-2.9,2.9] : [-1.25,1.25])){ k.solid(x-0.1,x+0.1,-5,0.5,z-0.1,z+0.1); k.round('planks',x,z,-5,0.5,0.12,0.11,8,DARKWOOD); }
    k.crate(2.2,L+3.2,0.9); k.barrel(-2.4,L+3.3); k.barrel(-2.4,L+2.6); k.chest(0.6,L+3.2);
    // a rowing boat
    const x = -2.5, z0 = 5, z1 = 9; for(const s of [-1,1]) k.draw('planks',x+s*0.62-0.05,x+s*0.62+0.05,-0.62,-0.12,z0+0.3,z1-0.3,{ tint:[0.6,0.42,0.3], faces:'lrfbud' });
    k.draw('planks',x-0.6,x+0.6,-0.62,-0.55,z0+0.2,z1-0.2,{ tint:[0.5,0.36,0.26], faces:'lrfbud' }); for(const z of [z0+0.2,z1-0.3]) k.draw('planks',x-0.6,x+0.6,-0.62,-0.1,z,z+0.1,{ tint:[0.6,0.42,0.3], faces:'lrfbud' }); for(const z of [6.1,7.6]) k.trim(x-0.6,x+0.6,-0.32,-0.27,z,z+0.28,WOOD);
    k.solid(x-0.67,x+0.67,-0.9,-0.3,z0+0.2,z1-0.2);
  },

  logs(k){ // felled trunks, piled up
    for(const [x,y] of [[-1,0.3],[-0.4,0.3],[0.2,0.3],[0.8,0.3],[-0.7,0.82],[-0.1,0.82],[0.5,0.82],[-0.4,1.34],[0.2,1.34]]){
      for(let i=0;i<9;i++){ const a = i/9*6.2832, b = (i+1)/9*6.2832, r = 0.3, p = (q,z)=>[x+Math.cos(q)*r,GROUND+y+Math.sin(q)*r,z], m = (a+b)/2; k.paint.face('planks',[p(a,-2.5),p(a,2.5),p(b,2.5),p(b,-2.5)].reverse(),[Math.cos(m),Math.sin(m),0],[-Math.sin(m),Math.cos(m),0],Z,[0.62,0.48,0.38]); for(const z of [-2.5,2.5]) k.paint.face('plain',z>0?[[x,GROUND+y,z],p(a,z),p(b,z)]:[[x,GROUND+y,z],p(b,z),p(a,z)],[0,0,Math.sign(z)],X,Y,[0.72,0.55,0.36],[1.1,0.75,0.75]); }
    }
    k.solid(-1.3,1.1,GROUND,GROUND+0.6,-2.5,2.5); k.solid(-1,0.8,GROUND+0.6,GROUND+1.12,-2.5,2.5); k.solid(-0.7,0.5,GROUND+1.12,GROUND+1.64,-2.5,2.5);
    for(const x of [-1.45,1.25]) for(const z of [-1.8,1.8]) k.block('planks',x-0.07,x+0.07,GROUND-0.4,GROUND+1.3,z-0.07,z+0.07,{ tint:WALNUT });
  },
};
