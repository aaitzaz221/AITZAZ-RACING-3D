import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* AITZAZ RACING 3D — browser 3D arcade driving prototype.
   Procedural visuals and arcade collision/damage; not a full vehicle simulator. */
const $ = id => document.getElementById(id);
const container = $("game-container");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91c9e8);
scene.fog = new THREE.Fog(0x91c9e8, 75, 330);

const camera = new THREE.PerspectiveCamera( sixtyFive(), innerWidth / innerHeight, 0.1, 700);
function sixtyFive(){ return 65; }
camera.position.set(0, 6, 12);

const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:"high-performance"});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdaf0ff, 0x35452e, 1.8));
const sun = new THREE.DirectionalLight(0xfff1d8, 2.7);
sun.position.set(-35, 60, 28); sun.castShadow = true;
sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const mats = {
  road:new THREE.MeshStandardMaterial({color:0x303740,roughness:.94}),
  grass:new THREE.MeshStandardMaterial({color:0x477b43,roughness:1}),
  line:new THREE.MeshBasicMaterial({color:0xe9edf0}),
  curbA:new THREE.MeshStandardMaterial({color:0xd8dce0}),
  curbB:new THREE.MeshStandardMaterial({color:0xd63a3a}),
  glass:new THREE.MeshStandardMaterial({color:0x142b3c,metalness:.45,roughness:.16}),
  tire:new THREE.MeshStandardMaterial({color:0x101216,roughness:.95}),
  metal:new THREE.MeshStandardMaterial({color:0x9ca8b3,metalness:.8,roughness:.3})
};

function box(w,h,d,mat,x=0,y=0,z=0,parent=scene){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
}
function plane(w,d,mat,x,y,z){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat);
  m.rotation.x=-Math.PI/2; m.position.set(x,y,z); m.receiveShadow=true; scene.add(m); return m;
}

// World base: a long scrolling surface. Lane marks and roadside objects recycle around the player.
plane(520,1800,mats.grass,0,-.16,-650);
plane(15,1800,mats.road,0,-.08,-650);
const roadLines=[];
for(let z=40;z>-1400;z-=13){
  for(const x of [-2.5,2.5]){
    const mark=box(.12,.025,5,mats.line,x,.01,z); roadLines.push(mark);
  }
}
for(const x of [-7.25,7.25]){
  box(.18,.035,1800,mats.line,x,.02,-650);
}
const roadside=[];
function makeTree(x,z){
  const g=new THREE.Group();
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.22,2.2,7),new THREE.MeshStandardMaterial({color:0x67442a}));
  trunk.position.y=1.1; trunk.castShadow=true; g.add(trunk);
  const crown=new THREE.Mesh(new THREE.ConeGeometry(1.35,4.3,8),new THREE.MeshStandardMaterial({color:0x23653a,roughness:1}));
  crown.position.y=4; crown.castShadow=true; g.add(crown);
  g.position.set(x,0,z); scene.add(g); roadside.push(g);
}
for(let z=35;z>-1450;z-=24){makeTree(-11-Math.random()*3,z);makeTree(11+Math.random()*3,z-9);}

// Procedural city blocks used in open-world mode.
const cityObjects=[];
function makeBuilding(x,z){
  const h=8+Math.random()*24,w=5+Math.random()*7,d=6+Math.random()*9;
  const palette=[0x667787,0x8a969f,0x526778,0x9b9b91,0x53636c];
  const mat=new THREE.MeshStandardMaterial({color:palette[Math.floor(Math.random()*palette.length)],roughness:.88});
  const b=box(w,h,d,mat,x,h/2,z);
  const windows=new THREE.Mesh(new THREE.BoxGeometry(w*.72,h*.72,.035),new THREE.MeshStandardMaterial({color:0x243d52,emissive:0x142b3c,roughness:.35}));
  windows.position.set(x,h*.55,z-d/2-.025); scene.add(windows);
  cityObjects.push({body:b,window:windows});
}
for(let z=35;z>-1400;z-=70){
  makeBuilding(-22-Math.random()*8,z);
  makeBuilding(22+Math.random()*8,z-25);
}
const cityRoad=plane(90,1800,new THREE.MeshStandardMaterial({color:0x3a4148,roughness:.95}),0,-.1,-650);
cityRoad.visible=false;

// Car model, with separately movable bumpers/hood pieces for visible damage.
function createCar(color=0x087ee8, isPlayer=false){
  const car=new THREE.Group();
  const paint=new THREE.MeshStandardMaterial({color,metalness:.72,roughness:.24});
  const darkPaint=new THREE.MeshStandardMaterial({color:0x101a24,metalness:.4,roughness:.35});
  const body=box(2.05,.62,4.15,paint,0,.78,0,car);
  const hood=box(1.88,.18,1.2,paint,0,1.12,-1.38,car);
  const cabin=box(1.55,.72,1.85,mats.glass,0,1.38,.05,car);
  const roof=box(1.48,.12,1.55,darkPaint,0,1.78,.04,car);
  const frontBumper=box(2.12,.22,.22,mats.metal,0,.55,-2.12,car);
  const rearBumper=box(2.12,.22,.22,mats.metal,0,.55,2.12,car);
  const wheels=[];
  for(const x of [-1.05,1.05]) for(const z of [-1.38,1.38]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.28,18),mats.tire);
    wheel.rotation.z=Math.PI/2;wheel.position.set(x,.46,z);wheel.castShadow=true;car.add(wheel);wheels.push(wheel);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.295,12),mats.metal);
    hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);car.add(hub);
  }
  for(const x of [-.68,.68]){
    const head=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.06),new THREE.MeshBasicMaterial({color:0xfff5d8}));
    head.position.set(x,.96,-2.1);car.add(head);
    const tail=new THREE.Mesh(new THREE.BoxGeometry(.4,.16,.06),new THREE.MeshBasicMaterial({color:0xff2020}));
    tail.position.set(x,.96,2.1);car.add(tail);
  }
  car.userData={wheels,body,hood,frontBumper,rearBumper,paint,isPlayer};
  scene.add(car);return car;
}
const player=createCar(0x087ee8,true);
player.position.set(0,0,2.8);
const traffic=[];
const trafficColors=[0xf4f4f4,0x161d26,0xf1b52d,0x16885d,0x914bc5,0xc63c32,0x8ba3b8];

function spawnTraffic(z){
  const lanes=[-4.6,0,4.6];
  const car=createCar(trafficColors[Math.floor(Math.random()*trafficColors.length)]);
  car.position.set(lanes[Math.floor(Math.random()*lanes.length)],0,z);
  car.scale.setScalar(.92);
  car.userData.speedFactor=.35+Math.random()*.35;
  traffic.push(car);
}
function clearTraffic(){for(const c of traffic)scene.remove(c);traffic.length=0;}
for(let i=0;i<9;i++)spawnTraffic(-65-i*66);

// Damage effects
let health=100, damageLevel=0;
const particles=[];
function burst(position,color=0xffb52e,count=18){
  for(let i=0;i<count;i++){
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(.045+Math.random()*.055,6,6),new THREE.MeshBasicMaterial({color,transparent:true}));
    mesh.position.copy(position);scene.add(mesh);
    particles.push({mesh,vel:new THREE.Vector3((Math.random()-.5)*7,Math.random()*5,(Math.random()-.5)*7),life:.35+Math.random()*.6});
  }
}
function applyDamage(amount,other){
  health=Math.max(0,health-amount);
  damageLevel=Math.min(3,Math.floor((100-health)/25));
  const side=player.position.x<other.position.x?-1:1;
  player.userData.frontBumper.rotation.y=side*.22*damageLevel;
  player.userData.hood.position.y=1.12+damageLevel*.045;
  player.userData.hood.rotation.x=damageLevel*.035;
  player.userData.body.material.color.setHex(health<30?0x53616b:health<60?0x176ca7:0x087ee8);
  burst(new THREE.Vector3((player.position.x+other.position.x)/2,1,player.position.z-1),0xffa62b,24);
  showToast(health>0?`COLLISION! VEHICLE CONDITION ${Math.round(health)}%`:"VEHICLE DISABLED");
  updateCondition();
  speed*=.48;
  if(health<=0)finishRun();
}
function updateCondition(){
  $("condition").textContent=Math.round(health)+"%";
  $("health-fill").style.width=health+"%";
  $("health-fill").style.background=health<30?"linear-gradient(90deg,#a51d2d,#ff5d5d)":health<60?"linear-gradient(90deg,#b56b12,#f2c14e)":"linear-gradient(90deg,#35d58a,#b5e85d)";
  $("damage-message").textContent=health>75?"Vehicle systems normal":health>45?"Body damage detected":health>20?"Critical damage — drive carefully":"Critical condition";
}
let toastTimer;
function showToast(message){const t=$("toast");t.textContent=message;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),1500);}

// Input
const keys={left:false,right:false,gas:false,brake:false};
let nitro=false,selectedMode="highway",playing=false,paused=false;
let speed=0,distance=0,score=0,steerVelocity=0,worldTravel=0,collisionCooldown=0;
window.addEventListener("keydown",e=>{
  if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"," "].includes(e.key))e.preventDefault();
  const k=e.key.toLowerCase();
  if(k==="a"||e.key==="ArrowLeft")keys.left=true;
  if(k==="d"||e.key==="ArrowRight")keys.right=true;
  if(k==="w"||e.key==="ArrowUp")keys.gas=true;
  if(k==="s"||e.key==="ArrowDown")keys.brake=true;
  if(e.key==="Shift")nitro=true;
  if(k==="p"&&playing)togglePause();
});
window.addEventListener("keyup",e=>{
  const k=e.key.toLowerCase();
  if(k==="a"||e.key==="ArrowLeft")keys.left=false;
  if(k==="d"||e.key==="ArrowRight")keys.right=false;
  if(k==="w"||e.key==="ArrowUp")keys.gas=false;
  if(k==="s"||e.key==="ArrowDown")keys.brake=false;
  if(e.key==="Shift")nitro=false;
});
function holdButton(id,fn){
  const b=$(id);
  b.addEventListener("pointerdown",e=>{e.preventDefault();fn(true);b.classList.add("active");b.setPointerCapture(e.pointerId);});
  const up=()=>{fn(false);b.classList.remove("active");};
  b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("lostpointercapture",up);
}
holdButton("leftBtn",v=>keys.left=v);holdButton("rightBtn",v=>keys.right=v);
holdButton("gasBtn",v=>keys.gas=v);holdButton("brakeBtn",v=>keys.brake=v);holdButton("nitroBtn",v=>nitro=v);

// Mode selection and screens
document.querySelectorAll(".mode-card").forEach(btn=>btn.addEventListener("click",()=>{
  selectedMode=btn.dataset.mode;
  document.querySelectorAll(".mode-card").forEach(b=>b.classList.toggle("selected",b===btn));
}));
function resetWorld(){
  clearTraffic();for(let i=0;i<9;i++)spawnTraffic(-70-i*70);
  health=100;damageLevel=0;speed=0;distance=0;score=0;worldTravel=0;collisionCooldown=0;
  player.position.set(0,0,2.8);player.rotation.set(0,0,0);
  player.userData.frontBumper.rotation.set(0,0,0);
  player.userData.hood.position.set(0,1.12,-1.38);player.userData.hood.rotation.set(0,0,0);
  player.userData.body.material.color.setHex(0x087ee8);
  updateCondition();
  $("mode-label").textContent=selectedMode==="open"?"OPEN WORLD":"HIGHWAY RACING";
  cityRoad.visible=selectedMode==="open";
  cityObjects.forEach(o=>{o.body.visible=selectedMode==="open";o.window.visible=selectedMode==="open";});
  roadside.forEach(o=>o.visible=selectedMode==="highway");
  roadLines.forEach(o=>o.visible=selectedMode==="highway");
  scene.background.set(selectedMode==="open"?0x9bc9df:0x91c9e8);
  scene.fog.color.set(selectedMode==="open"?0x9bc9df:0x91c9e8);
}
function startGame(){resetWorld();playing=true;paused=false;$("hud").classList.remove("hidden");$("start-screen").classList.add("hidden");$("game-over").classList.add("hidden");$("pause-screen").classList.add("hidden");}
function finishRun(){playing=false;paused=false;$("final-score").textContent="Score: "+score;$("final-distance").textContent="Distance: "+Math.floor(distance)+" m";$("game-over").classList.remove("hidden");}
function togglePause(){if(!playing)return;paused=!paused;$("pause-screen").classList.toggle("hidden",!paused);}
$("startBtn").addEventListener("click",startGame);
$("restartBtn").addEventListener("click",startGame);
$("pauseBtn").addEventListener("click",togglePause);
$("resumeBtn").addEventListener("click",togglePause);
function returnMenu(){playing=false;paused=false;$("hud").classList.add("hidden");$("pause-screen").classList.add("hidden");$("game-over").classList.add("hidden");$("start-screen").classList.remove("hidden");}
$("menuBtn").addEventListener("click",returnMenu);$("homeBtn").addEventListener("click",returnMenu);

// Camera and arcade vehicle dynamics
const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.045);
  if(playing&&!paused){
    if(keys.gas)speed+=27*dt;else speed-=4.5*dt;
    if(keys.brake)speed-=42*dt;
    if(nitro&&speed>12&&health>10)speed+=36*dt;
    speed=THREE.MathUtils.clamp(speed,0,nitro?105:78);
    const steer=(keys.left?1:0)-(keys.right?1:0);
    steerVelocity=THREE.MathUtils.lerp(steerVelocity,steer,Math.min(1,dt*7));
    const steerScale=selectedMode==="open"?1.15:1;
    player.position.x+=steerVelocity*(3.8+speed*.115)*dt*steerScale;
    const roadLimit=selectedMode==="open"?38:5.5;
    player.position.x=THREE.MathUtils.clamp(player.position.x,-roadLimit,roadLimit);
    player.rotation.z=THREE.MathUtils.lerp(player.rotation.z,-steerVelocity*.13,dt*5);
    player.rotation.y=THREE.MathUtils.lerp(player.rotation.y,-steerVelocity*.08,dt*4);
    const move=speed*dt*.72;distance+=move;worldTravel+=move;score=Math.floor(distance*3+health*2);
    player.userData.wheels.forEach(w=>w.rotation.x+=move*1.6);

    // Scroll road markings and scenery to simulate an endless route.
    for(const mark of roadLines){mark.position.z+=move;if(mark.position.z>18)mark.position.z-=1443;}
    for(const tree of roadside){tree.position.z+=move;if(tree.position.z>25)tree.position.z-=1480;}
    for(const o of cityObjects){o.body.position.z+=move;o.window.position.z+=move;if(o.body.position.z>35){o.body.position.z-=1470;o.window.position.z-=1470;}}
    for(const car of traffic)car.position.z+=move*(1-car.userData.speedFactor*.42);
    for(let i=traffic.length-1;i>=0;i--){
      const car=traffic[i];
      if(car.position.z>player.position.z+18){scene.remove(car);traffic.splice(i,1);}
      else if(collisionCooldown<=0&&Math.abs(player.position.x-car.position.x)<1.75&&Math.abs(player.position.z-car.position.z)<3.05){
        collisionCooldown=1.05;applyDamage(23+Math.random()*12,car);
        car.position.z+=8;car.position.x+=player.position.x<car.position.x?2.8:-2.8;
      }
    }
    collisionCooldown=Math.max(0,collisionCooldown-dt);
    if(traffic.length<10){const far=traffic.length?Math.min(...traffic.map(c=>c.position.z)):-280;spawnTraffic(Math.min(-220,far-65));}
    // Open-world roadside boundaries cause small body damage instead of instant failure.
    if(selectedMode==="open"&&Math.abs(player.position.x)>34&&collisionCooldown<=0){
      collisionCooldown=1.2;health=Math.max(0,health-7);speed*=.75;updateCondition();showToast("OFF-ROAD IMPACT");
      burst(new THREE.Vector3(player.position.x,0.8,player.position.z),0xffb52b,10);
      if(health<=0)finishRun();
    }
    // Light smoke particles at low condition.
    if(health<48&&Math.random()<.28){
      const smoke=new THREE.Mesh(new THREE.SphereGeometry(.12+Math.random()*.12,6,6),new THREE.MeshBasicMaterial({color:0x9ba4aa,transparent:true,opacity:.28}));
      smoke.position.set(player.position.x+(Math.random()-.5)*.5,1.5,player.position.z+1.5);scene.add(smoke);
      particles.push({mesh:smoke,vel:new THREE.Vector3((Math.random()-.5)*.4,.7,1),life:1.1});
    }
    $("speed").textContent=Math.round(speed*3.6);$("distance").textContent=Math.floor(distance)+" m";$("score").textContent=score;
  }

  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i];p.life-=dt;p.mesh.position.addScaledVector(p.vel,dt);p.mesh.material.opacity=Math.max(0,p.life);
    if(p.life<=0){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();particles.splice(i,1);}
  }
  const camTarget=new THREE.Vector3(player.position.x*.62,5.7,player.position.z+11);
  camera.position.lerp(camTarget,Math.min(1,dt*4.5));
  camera.lookAt(player.position.x*.45,1.1,player.position.z-7);
  renderer.render(scene,camera);
}
animate();

window.addEventListener("resize",()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
});
