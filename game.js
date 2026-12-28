import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const $ = id => document.getElementById(id);
const canvasHost = $("gameCanvas");
let scene, camera, renderer, clock, player, road, roadMarks=[], traffic=[], scenery=[];
let running=false, paused=false, speed=0, distance=0, condition=100, steer=0, nitro=false;
let worldMode="day", selectedCar=0, roadOffset=0, spawnTimer=0, engineCtx=null, engineOsc=null;
const laneX=[-3.6,-1.2,1.2,3.6], carColors=[0xff3b35,0x18b9ff,0x9c62ff];
const keys={left:false,right:false,gas:false,brake:false};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function init(){
  try{
    scene=new THREE.Scene(); scene.background=new THREE.Color(0x8fc9ef); scene.fog=new THREE.Fog(0x8fc9ef,45,190);
    camera=new THREE.PerspectiveCamera(64,innerWidth/innerHeight,.1,500); camera.position.set(0,6.3,13); camera.lookAt(0,1,-8);
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false}); renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15; canvasHost.appendChild(renderer.domElement);
    clock=new THREE.Clock();
    scene.add(new THREE.HemisphereLight(0xc8eaff,0x344052,worldMode==="night"?.55:1.35));
    const sun=new THREE.DirectionalLight(0xffffff,worldMode==="night"?.65:2.0); sun.position.set(-18,35,20); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
    makeWorld(); player=makeCar(carColors[selectedCar],true); player.position.set(0,0,5); scene.add(player);
    addEvents(); animate();
  }catch(e){showError("3D engine could not start. Check your internet connection and open this game in Chrome. "+e.message);}
}
function mat(color,rough=.7,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});}
function box(w,h,d,material,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;}
function makeWorld(){
  const ground= new THREE.Mesh(new THREE.PlaneGeometry(500,500),mat(0x35533b)); ground.rotation.x=-Math.PI/2;ground.position.y=-.13;scene.add(ground);
  road=new THREE.Mesh(new THREE.PlaneGeometry(12,420),mat(0x252a30,.95));road.rotation.x=-Math.PI/2;road.position.set(0,0,-145);scene.add(road);
  for(let x of [-6.1,6.1]){const rail=box(.18,.65,420,mat(0xadb8c0,.35,.65),x,.32,-145);scene.add(rail)}
  for(let x of [-2.4,0,2.4])for(let i=0;i<28;i++){const mark=box(.10,.025,3.8,mat(0xe5e8df),x,.025,-i*14-4);scene.add(mark);roadMarks.push(mark)}
  for(let i=0;i<44;i++){const z=-i*11-10;for(const side of [-1,1]){const tree=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.15,.22,1.8,6),mat(0x60432a));trunk.position.y=.9;tree.add(trunk);const crown=new THREE.Mesh(new THREE.ConeGeometry(1.1,3.1,7),mat(i%3?0x1d633d:0x2c7547));crown.position.y=2.8;tree.add(crown);tree.position.set(side*(10+Math.random()*12),0,z-Math.random()*8);scene.add(tree);scenery.push(tree)}}
  if(worldMode==="sunset"){scene.background=new THREE.Color(0xe58c60);scene.fog.color.set(0xe58c60)}
  if(worldMode==="night"){scene.background=new THREE.Color(0x071326);scene.fog.color.set(0x071326);scene.fog.near=25;scene.fog.far=130}
}
function makeCar(color,isPlayer=false){
  const g=new THREE.Group(), body=mat(color,.32,.55), dark=mat(0x111820,.28,.2), glass= new THREE.MeshStandardMaterial({color:0x6fa9c4,roughness:.15,metalness:.3,transparent:true,opacity:.72}), tire=mat(0x08090b,.95);
  g.add(box(1.9,.55,3.8,body,0,.78,0));g.add(box(1.62,.5,1.8,body,0,1.22,-.15));
  const cabin=box(1.48,.65,1.75,glass,0,1.55,-.35);g.add(cabin);
  g.add(box(1.96,.16,1.05,dark,0,.55,-1.25)); // front grille
  for(let x of [-.68,.68]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.28,16),tire);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.48,1.15);g.add(wheel);const wheel2=wheel.clone();wheel2.position.z=-1.2;g.add(wheel2)}
  const lampMat=new THREE.MeshBasicMaterial({color:0xfff2ce});
  for(let x of [-.66,.66]){const lamp=box(.38,.15,.06,lampMat,x,.92,-1.94);g.add(lamp)}
  const tailMat=new THREE.MeshBasicMaterial({color:0xff1b12});
  for(let x of [-.66,.66])g.add(box(.35,.15,.06,tailMat,x,.91,1.94));
  if(isPlayer){g.userData.wheels=[];g.traverse(o=>{if(o.geometry?.type==="CylinderGeometry")g.userData.wheels.push(o)})}
  return g;
}
function spawnTraffic(){
  const lane=laneX[Math.floor(Math.random()*laneX.length)], colors=[0xf3f3f3,0x2467a6,0xd4a52e,0x30343b,0x29a06a];
  const c=makeCar(colors[Math.floor(Math.random()*colors.length)]);c.scale.setScalar(.92);c.position.set(lane,0,-145);scene.add(c);traffic.push({mesh:c,z:-145,lane,speed:12+Math.random()*18});
}
function updateWorld(dt){
  const accel=keys.gas?42:12, brake=keys.brake?72:0;
  if(keys.gas)speed=Math.min(245,speed+accel*dt);else speed=Math.max(0,speed-10*dt);
  if(brake)speed=Math.max(0,speed-brake*dt);
  if(nitro&&keys.gas)speed=Math.min(285,speed+65*dt);
  steer=(keys.left?-1:0)+(keys.right?1:0);
  player.position.x=clamp(player.position.x+steer*(5.5+speed*.012)*dt,-4.8,4.8);
  player.rotation.z=THREE.MathUtils.lerp(player.rotation.z,-steer*.12,.12);
  const worldSpeed=speed/3.6, move=worldSpeed*dt;
  roadMarks.forEach(m=>{m.position.z+=move*2.2;if(m.position.z>14)m.position.z-=392});
  scenery.forEach(s=>{s.position.z+=move*1.7;if(s.position.z>18)s.position.z-=500});
  spawnTimer+=dt;if(spawnTimer>Math.max(.55,2.0-speed/220)){spawnTraffic();spawnTimer=0}
  for(let i=traffic.length-1;i>=0;i--){const t=traffic[i];t.mesh.position.z+=move-t.speed*dt;if(t.mesh.position.z>18){scene.remove(t.mesh);traffic.splice(i,1);continue}
    if(Math.abs(t.mesh.position.z-player.position.z)<2.7&&Math.abs(t.mesh.position.x-player.position.x)<1.65){condition=Math.max(0,condition-22*dt*5);speed*=.985}
  }
  distance+=move/1000;
  camera.position.x=THREE.MathUtils.lerp(camera.position.x,player.position.x*.25,.035);camera.fov=THREE.MathUtils.lerp(camera.fov,64+speed*.035,.05);camera.updateProjectionMatrix();camera.lookAt(player.position.x*.12,1,-8);
  $("speed").textContent=Math.round(speed);$("distance").textContent=distance.toFixed(1);$("condition").textContent=Math.round(condition);
  $("mission").textContent=distance<2?"MISSION: DRIVE 2 KM":distance<5?"MISSION: DRIVE 5 KM":"MISSION COMPLETE";
  if(condition<=0||distance>=5)finishRace();
}
function animate(){
  requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);
  if(running&&!paused)updateWorld(dt);
  if(renderer&&scene&&camera)renderer.render(scene,camera);
}
function startRace(){
  selectedCar=+$("carChoice").value;worldMode=$("worldChoice").value;
  $("menu").classList.add("hidden");$("pauseScreen").classList.add("hidden");$("resultScreen").classList.add("hidden");$("hud").classList.remove("hidden");
  // Rebuild lighting/scene for selected environment on a clean start.
  resetScene();player=makeCar(carColors[selectedCar],true);player.position.set(0,0,5);scene.add(player);
  speed=0;distance=0;condition=100;spawnTimer=0;running=true;paused=false;keys.gas=true;startEngineSound();
}
function resetScene(){
  for(const t of traffic)scene.remove(t.mesh);traffic=[];
  if(player)scene.remove(player);
  roadMarks.forEach(m=>scene.remove(m));scenery.forEach(s=>scene.remove(s));roadMarks=[];scenery=[];
  scene.children.filter(o=>o.isLight||o.isMesh||o.isGroup).forEach(o=>{if(o!==player)scene.remove(o)});
  scene.background=new THREE.Color(worldMode==="night"?0x071326:worldMode==="sunset"?0xe58c60:0x8fc9ef);
  scene.fog=new THREE.Fog(scene.background,worldMode==="night"?25:45,worldMode==="night"?130:190);
  scene.add(new THREE.HemisphereLight(0xc8eaff,0x344052,worldMode==="night"?.55:1.35));
  const sun=new THREE.DirectionalLight(0xffffff,worldMode==="night"?.65:2);sun.position.set(-18,35,20);scene.add(sun);
  makeWorld();
}
function pauseGame(){if(!running)return;paused=true;$("pauseScreen").classList.remove("hidden");}
function resumeGame(){paused=false;$("pauseScreen").classList.add("hidden")}
function finishRace(){running=false;paused=false;stopEngineSound();$("hud").classList.add("hidden");$("resultScreen").classList.remove("hidden");$("resultText").textContent=`Distance: ${distance.toFixed(2)} km • Condition: ${Math.round(condition)}%`;}
function goHome(){running=false;stopEngineSound();$("hud").classList.add("hidden");$("pauseScreen").classList.add("hidden");$("resultScreen").classList.add("hidden");$("menu").classList.remove("hidden");}
function showError(msg){const el=$("errorBox");el.textContent=msg;el.classList.remove("hidden")}
function startEngineSound(){try{if(!engineCtx){engineCtx=new AudioContext();engineOsc=engineCtx.createOscillator();const gain=engineCtx.createGain();engineOsc.type="sawtooth";engineOsc.frequency.value=65;gain.gain.value=.025;engineOsc.connect(gain).connect(engineCtx.destination);engineOsc.start();engineCtx._gain=gain}engineCtx.resume()}catch{}}
function stopEngineSound(){try{engineCtx?.suspend()}catch{}}
function addEvents(){
  $("startBtn").onclick=startRace;$("pauseBtn").onclick=pauseGame;$("resumeBtn").onclick=resumeGame;$("restartBtn").onclick=startRace;$("homeBtn").onclick=goHome;$("againBtn").onclick=startRace;$("resultHomeBtn").onclick=goHome;
  const bind=(id,key)=>{const el=$(id);el.addEventListener("pointerdown",e=>{e.preventDefault();keys[key]=true;el.setPointerCapture?.(e.pointerId)});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>el.addEventListener(ev,()=>keys[key]=false))};
  bind("leftBtn","left");bind("rightBtn","right");bind("gasBtn","gas");bind("brakeBtn","brake");
  $("nitroBtn").addEventListener("pointerdown",()=>{nitro=true});["pointerup","pointercancel","pointerleave"].forEach(ev=>$("nitroBtn").addEventListener(ev,()=>nitro=false));
  addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="a")keys.left=true;if(e.key==="ArrowRight"||e.key==="d")keys.right=true;if(e.key==="ArrowUp"||e.key==="w")keys.gas=true;if(e.key==="ArrowDown"||e.key==="s")keys.brake=true;if(e.key===" "&&running)paused?resumeGame():pauseGame()});
  addEventListener("keyup",e=>{if(e.key==="ArrowLeft"||e.key==="a")keys.left=false;if(e.key==="ArrowRight"||e.key==="d")keys.right=false;if(e.key==="ArrowUp"||e.key==="w")keys.gas=false;if(e.key==="ArrowDown"||e.key==="s")keys.brake=false});
  addEventListener("resize",()=>{if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
}
init();