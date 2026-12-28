(() => {
'use strict';
const $=id=>document.getElementById(id);
let scene,camera,renderer,clock,player,roadMarks=[],roadside=[],traffic=[],running=false,paused=false;
let speed=0,distance=0,condition=100,steer=0,accelerating=false,braking=false,nitro=false,spawn=0,last=0,crashCooldown=0;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mats={};
function material(color,rough=.65,metal=0){const k=color+'-'+rough+'-'+metal;return mats[k]||(mats[k]=new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal}));}
function addMesh(geo,mat,x=0,y=0,z=0,parent=scene){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function makeVehicle(color=0x0785c8){
 const g=new THREE.Group(),paint=material(color,.28,.48),glass=material(0x16394d,.2,.5),black=material(0x10151b,.55,.1),chrome=material(0xb8cbd2,.22,.8);
 addMesh(new THREE.BoxGeometry(2.12,.56,4.35),paint,0,.72,0,g);
 addMesh(new THREE.BoxGeometry(2.02,.22,1.28),paint,0,1.05,-1.42,g);
 addMesh(new THREE.BoxGeometry(1.66,.76,1.95),glass,0,1.32,.25,g);
 addMesh(new THREE.BoxGeometry(1.67,.13,1.48),paint,0,1.76,.25,g);
 addMesh(new THREE.BoxGeometry(1.25,.13,.1),black,0,.75,-2.2,g);
 for(const x of [-.73,.73]){
  addMesh(new THREE.BoxGeometry(.38,.15,.08),material(0xd9f7ff,.2),x,.93,-2.2,g);
  addMesh(new THREE.BoxGeometry(.4,.15,.08),material(0xff2639,.25),x,.88,2.2,g);
  for(const z of [-1.42,1.42]){
   const tire=addMesh(new THREE.CylinderGeometry(.43,.43,.28,20),black,x*1.53,.46,z,g);tire.rotation.z=Math.PI/2;
   const hub=addMesh(new THREE.CylinderGeometry(.23,.23,.3,16),chrome,x*1.53,.46,z,g);hub.rotation.z=Math.PI/2;
  }
 }
 addMesh(new THREE.BoxGeometry(1.4,.07,.12),material(0x101820),0,.47,2.18,g);
 return g;
}
function tree(x,z){const g=new THREE.Group();addMesh(new THREE.CylinderGeometry(.18,.26,1.8,8),material(0x59402a),0,.9,0,g);for(let i=0;i<3;i++)addMesh(new THREE.ConeGeometry(1.25-i*.2,2.4,8),material(i===0?0x145638:0x1d7446),0,2+i*.8,0,g);g.position.set(x,0,z);scene.add(g);roadside.push(g);}
function building(x,z){const g=new THREE.Group(),h=8+Math.random()*16,w=5+Math.random()*5;addMesh(new THREE.BoxGeometry(w,h,8),material([0x687b8d,0x8b9296,0x526b7c,0x9a8979][Math.floor(Math.random()*4)]),0,h/2,0,g);for(let y=2;y<h-1;y+=2.6)for(let s of [-1,1])addMesh(new THREE.BoxGeometry(.85,.9,.06),material(0x8bd9ed,.25),s*w*.25,y,-4.04,g);g.position.set(x,0,z);scene.add(g);roadside.push(g);}
function init(){
 $('world').innerHTML='';scene=new THREE.Scene();scene.background=new THREE.Color(0x83bfdf);scene.fog=new THREE.Fog(0x83bfdf,65,245);
 camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500);camera.position.set(0,6.2,12.5);
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;$('world').appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xd7f2ff,0x4b553b,1.8));const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(-18,35,15);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
 addMesh(new THREE.PlaneGeometry(700,700),material(0x4c8050),0,-.12,-120).rotation.x=-Math.PI/2;
 addMesh(new THREE.PlaneGeometry(19,520),material(0x303941),0,0,-230).rotation.x=-Math.PI/2;
 for(const x of [-9.25,9.25])addMesh(new THREE.BoxGeometry(.16,.035,520),material(0xe8eceb),x,.025,-230);
 for(let z=-430;z<10;z+=12){const m=addMesh(new THREE.BoxGeometry(.2,.04,5.5),material(0xf4f1df),0,.035,z);roadMarks.push(m);}
 for(const s of [-1,1])for(let i=0;i<34;i++){const z=-i*13-8;tree(s*(12+Math.random()*8),z);if(i%3===0)building(s*(27+Math.random()*17),z-8);}
 player=makeVehicle();player.position.set(0,0,4);
 traffic=[];for(let i=0;i<6;i++)spawnTraffic(-55-i*48);
 speed=0;distance=0;condition=100;steer=0;spawn=0;crashCooldown=0;clock=new THREE.Clock();last=performance.now();updateHud();animate();
}
function spawnTraffic(z){const lanes=[-6,0,6],lane=lanes[Math.floor(Math.random()*3)],colors=[0xd63c48,0xd5dce1,0xe0a42c,0x252e3b,0x239a84,0x7d55b7];const mesh=makeVehicle(colors[Math.floor(Math.random()*colors.length)]);mesh.scale.set(.92,.92,.94);mesh.position.set(lane,0,z);traffic.push({mesh,z,lane,velocity:12+Math.random()*22});}
function animate(){if(!scene)return;requestAnimationFrame(animate);const dt=Math.min(.04,(performance.now()-last)/1000);last=performance.now();if(running&&!paused)update(dt);renderer.render(scene,camera);}
function update(dt){
 let target=accelerating?155:58;if(braking)target=0;if(nitro&&accelerating)target=220;
 speed+=(target-speed)*dt*(braking?2.8:1.15);speed=clamp(speed,0,225);
 const travel=speed/3.6*dt;distance+=travel/1000;
 player.position.x=clamp(player.position.x+steer*dt*8.3,-7.1,7.1);player.rotation.z=-steer*.12;player.rotation.y=-steer*.07;
 camera.position.x+=(player.position.x*.42-camera.position.x)*dt*2.4;camera.lookAt(player.position.x*.35,1,-11);
 roadMarks.forEach(m=>{m.position.z+=travel*2.55;if(m.position.z>16)m.position.z-=444;});
 roadside.forEach(o=>{o.position.z+=travel*1.45;if(o.position.z>28)o.position.z-=450;});
 spawn+=dt;if(spawn>1.55&&traffic.length<10){spawnTraffic(-230-Math.random()*40);spawn=0;}
 crashCooldown=Math.max(0,crashCooldown-dt);
 traffic.forEach(t=>{t.z+=travel*1.42+t.velocity*dt;t.mesh.position.z=t.z;if(t.z>18){t.z=-250-Math.random()*90;t.lane=[-6,0,6][Math.floor(Math.random()*3)];t.mesh.position.x=t.lane;}
 const dx=Math.abs(t.mesh.position.x-player.position.x),dz=Math.abs(t.z-player.position.z);
 if(dx<2.0&&dz<3.2&&crashCooldown<=0){condition=Math.max(0,condition-18);speed*=.55;crashCooldown=1.1;$('damage').style.opacity='.28';setTimeout(()=>$('damage').style.opacity='0',110);}
 });
 if(condition<=0){condition=100;speed=0;player.position.x=0;paused=true;$('pauseLayer').classList.remove('hidden');$('pauseLayer').querySelector('small').textContent='VEHICLE RECOVERED';$('pauseLayer').querySelector('h2').textContent='BACK ON THE ROAD.';}
 updateHud();
}
function updateHud(){$('speed').textContent=String(Math.round(speed)).padStart(3,'0');$('distance').textContent=distance.toFixed(1);$('condition').textContent=Math.round(condition);}
function hold(id,down,up){const el=$(id),start=e=>{e.preventDefault();down();el.classList.add('pressed');},end=e=>{e.preventDefault();up();el.classList.remove('pressed');};el.addEventListener('pointerdown',start);['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,end));}
hold('left',()=>steer=-1,()=>{if(steer<0)steer=0;});
hold('right',()=>steer=1,()=>{if(steer>0)steer=0;});
hold('accelerate',()=>accelerating=true,()=>accelerating=false);
hold('brake',()=>braking=true,()=>braking=false);
hold('nitro',()=>nitro=true,()=>nitro=false);
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='arrowleft'||k==='a')steer=-1;if(k==='arrowright'||k==='d')steer=1;if(k==='arrowup'||k==='w')accelerating=true;if(k==='arrowdown'||k==='s')braking=true;if(k===' ')nitro=true;if(k==='escape'&&running)pauseGame();});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(['arrowleft','a','arrowright','d'].includes(k))steer=0;if(k==='arrowup'||k==='w')accelerating=false;if(k==='arrowdown'||k==='s')braking=false;if(k===' ')nitro=false;});
function pauseGame(){if(!running)return;paused=true;$('pauseLayer').classList.remove('hidden');}
function start(){try{if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(()=>{});}catch(e){}$('menu').classList.add('hidden');$('game').classList.remove('hidden');$('pauseLayer').classList.add('hidden');running=true;paused=false;init();}
$('play').onclick=start;$('pause').onclick=pauseGame;$('resume').onclick=()=>{$('pauseLayer').classList.add('hidden');paused=false;last=performance.now();};$('restart').onclick=()=>{running=true;paused=false;$('pauseLayer').classList.add('hidden');init();};$('home').onclick=()=>{running=false;paused=false;$('game').classList.add('hidden');$('menu').classList.remove('hidden');if(renderer){renderer.dispose();renderer.domElement.remove();}scene=null;};
addEventListener('resize',()=>{if(camera&&renderer){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)pauseGame();});
})();