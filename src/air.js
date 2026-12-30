/* ---- What falls and drifts through the air: snow, petals, leaves, dust ---- */
const flurry = (()=>{
  const N = touchDevice ? 520 : 1300, BOX = [34,20,34], seed = new Float32Array(N*4), g = new THREE.BufferGeometry(); for(let i=0;i<seed.length;i++) seed[i] = Math.random();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3)); g.setAttribute('seed',new THREE.BufferAttribute(seed,4));
  const u = { uWind:windTime, uShare:{ value:new THREE.Vector4() }, uTall:{ value:1000 }, uShade:{ value:1 }, uInside:{ value:0 } };
  const m = new THREE.Points(g,new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:u,
    vertexShader:`attribute vec4 seed; uniform vec4 uShare; uniform float uWind, uTall, uInside; varying vec4 vLook; varying vec2 vTurn; varying float vKind;
    void main(){
      // which of the four it is depends on where one is; fewer petals and leaves than flakes
      float s = seed.w, a = uShare.x, b = a+uShare.y*0.13, c = b+uShare.z*0.12, d = c+uShare.w*0.22; vKind = s<a ? 0. : s<b ? 1. : s<c ? 2. : s<d ? 3. : -1.;
      vec3 box = vec3(${BOX.map(v=>v.toFixed(1)).join(', ')}), way = vKind==0. ? vec3(1.1, -1.5-seed.z*0.7, 0.5) : vKind==1. ? vec3(1.3, -0.75-seed.z*0.3, 0.6) : vKind==2. ? vec3(1.0, -1.05-seed.z*0.5, 0.4) : vec3(5.5+seed.x*2., -0.05, 2.4);
      float sway = vKind==0. ? 0.35 : vKind==3. ? 0.5 : 0.9; vec3 p = seed.xyz*box+way*uWind+vec3(sin(uWind*(0.7+seed.y)+seed.x*40.), sin(uWind*1.3+seed.z*30.)*0.25, cos(uWind*(0.6+seed.x)+seed.z*40.))*sway;
      p = mod(p-cameraPosition+box*0.5, box)-box*0.5; float away = length(p); vec4 v = viewMatrix*vec4(p+cameraPosition, 1.); gl_Position = projectionMatrix*v;
      float size = vKind==0. ? 0.030+seed.y*0.030 : vKind==1. ? 0.085 : vKind==2. ? 0.15+seed.y*0.05 : 0.035; gl_PointSize = clamp(uTall*size/-v.z, 1.5, 60.); if(vKind<0. || (uInside>0.5 && away<9.)) gl_Position = vec4(2., 2., 2., 1.);
      float spin = uWind*(1.+seed.x*2.)+seed.y*20.; vTurn = vec2(spin, 0.25+0.75*abs(sin(uWind*(1.4+seed.z)+seed.x*9.))); vLook = vec4(seed.xyz, smoothstep(0.5, 1.6, away)*smoothstep(17., 11., away)); }`,
    fragmentShader:`uniform float uShade; varying vec4 vLook; varying vec2 vTurn; varying float vKind;
    void main(){
      vec2 q = gl_PointCoord*2.-1.; float a; vec3 c;
      if(vKind<0.5){ a = smoothstep(1., 0.35, length(q))*0.9; c = vec3(0.86, 0.90, 0.96); }
      else if(vKind>2.5){ a = smoothstep(1., 0.1, length(q))*0.45; c = vec3(0.78, 0.60, 0.38); }
      else { float s = sin(vTurn.x), k = cos(vTurn.x); q = vec2(q.x*k-q.y*s, q.x*s+q.y*k); q.y /= vTurn.y; bool petal = vKind<1.5; float w = petal ? 0.62-0.2*q.x : 0.55*(1.-q.x*q.x); a = petal ? step(length(vec2(q.x, q.y/w)), 1.) : step(abs(q.y), w)*step(abs(q.x), 0.98);
        c = petal ? mix(vec3(0.95, 0.60, 0.72), vec3(0.98, 0.82, 0.88), vLook.x) : vLook.x<0.35 ? vec3(0.72, 0.24, 0.05) : vLook.x<0.7 ? vec3(0.80, 0.42, 0.07) : vec3(0.55, 0.14, 0.04); if(!petal && abs(q.y)<0.05) c *= 0.6; a *= 0.95; }
      a *= vLook.w; if(a<0.02) discard; gl_FragColor = vec4(c*uShade, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
  return { m, u };
})();
function updateFlurry(){
  const s = airShares, p = camera.position, u = flurry.u, v = u.uShare.value, low = clamp(1-(p.y-getGroundY(p.x,p.z)-60)/60,0,1); v.set(s[WINTER],s[SPRING],s[AUTUMN],s[DESERT]).multiplyScalar(low);
  flurry.m.visible = v.x+v.y+v.z+v.w>0.02; u.uTall.value = renderer.domElement.height/2/Math.tan(camera.fov*Math.PI/360); u.uShade.value = 1-gloom*0.55; u.uInside.value = p.y<getGroundY(p.x,p.z)+12 && houseAt(p.x,p.z) ? 1 : 0;
}
