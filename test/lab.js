// a small studio for people and things, without the island: node lab.js out.png w h "<script using scene, camera, THREE>"
const { chromium } = require('playwright'); const fs=require('fs');const S=__dirname+'/..';
const THREE_SRC=fs.readFileSync(S+'/node_modules/three/build/three.module.js');
const src=n=>fs.readFileSync(`${S}/src/${n}.js`,'utf8'),game=fs.readFileSync(S+'/src/game.html','utf8');
const fn=(text,name)=>{const i=text.indexOf('function '+name+'(');let d=0,j=text.indexOf('{',i);for(let k=j;;k++){if(text[k]==='{')d++;else if(text[k]==='}'&&!--d)return text.slice(i,k+1)}};
(async()=>{const [,,out,w,h,script,mods='form,people,weapons,pose']=process.argv;
 const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()!=='warning')console.log(m.text())});
 const helpers=['rand','pick','clamp','smooth','lerp','hashN','valueNoise'].map(n=>fn(game,n)).join('\n')+'\n'+fn(src('textures'),'newCanvas')+'\n'+fn(src('land'),'loopNoise')+"\nconst paintOf = hex=>{ const c = new THREE.Color(hex); return [c.r,c.g,c.b]; };\n";
 const html=`<body style="margin:0"><canvas id=c></canvas><script type="importmap">{"imports":{"three":"http://x.test/three.js"}}</script><script type="module">import * as THREE from 'three';window.THREE=THREE;
 ${helpers}
 const canvas=document.getElementById('c'),renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setSize(${w},${h});renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.92;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x9fb4c4);const camera=new THREE.PerspectiveCamera(30,${w}/${h},.02,200);
 scene.add(new THREE.HemisphereLight(0xc3daf6,0x86795c,1.35));const sun=new THREE.DirectionalLight(0xffeccb,3.3);sun.position.set(4,6,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:30});sun.shadow.bias=-0.0003;sun.shadow.normalBias=0.02;scene.add(sun);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshLambertMaterial({color:0x8d8b7c}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 ${mods.split(',').filter(m=>fs.existsSync(`${S}/src/${m}.js`)).map(src).join('\n')}
 const look=(x,y,z,tx,ty,tz)=>{camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)};
 ${script.startsWith('@')?fs.readFileSync(script.slice(1),'utf8'):script}
 renderer.render(scene,camera);window.done=true;</script>`;
 await p.route('**/*',r=>{const u=r.request().url();if(u.endsWith('three.js'))return r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:THREE_SRC});if(u.endsWith('.test/'))return r.fulfill({contentType:'text/html',body:html});return r.fulfill({status:204})});
 await p.goto('http://x.test/');await p.waitForFunction(()=>window.done,{timeout:12000}).catch(()=>console.log('no picture'));await p.screenshot({path:out});await b.close()})();
