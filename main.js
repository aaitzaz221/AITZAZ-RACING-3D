import * as THREE from 'three';
import './styles.css';
import {Controls} from './controls.js';
import {Vehicle} from './vehicle.js';
import {Environment} from './environment.js';
import {Traffic} from './traffic.js';
import {ChaseCamera} from './camera.js';
import {HUD} from './hud.js';

const canvas=document.querySelector('#game-canvas');
const isMobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches;
const quality=isMobile?'mobile':'desktop';
const renderer=new THREE.WebGLRenderer({
  canvas,antialias:!isMobile,alpha:false,powerPreference:'low-power',
  stencil:false,depth:true,preserveDrawingBuffer:false
});
renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1:1.35));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=!isMobile;
renderer.shadowMap.type=THREE.BasicShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.08;

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x87b9d5);
scene.fog=new THREE.Fog(0x87b9d5,75,260);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.2,650);
const controls=new Controls(),hud=new HUD();
let vehicle,environment,traffic,chase,active=false,paused=false,mode='HIGHWAY',toastTimer;
const menu=document.querySelector('#menu'),pauseScreen=document.querySelector('#pause'),hudEl=document.querySelector('#hud');
function toast(t){
  const el=document.querySelector('#toast');el.textContent=t;el.classList.remove('hidden');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.add('hidden'),1500);
}
function disposeWorld(){
  // Dispose old world geometry/materials before rebuilding to avoid GPU memory growth.
  const geometries=new Set(),materials=new Set();
  scene.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);
    if(o.material){for(const m of (Array.isArray(o.material)?o.material:[o.material]))materials.add(m);}
  });
  while(scene.children.length)scene.remove(scene.children[0]);
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}
function setupWorld(){
  disposeWorld();
  scene.background=new THREE.Color(0x87b9d5);
  scene.fog=new THREE.Fog(0x87b9d5,75,260);
  environment=new Environment(scene,mode,quality);
  vehicle=new Vehicle(scene);
  traffic=new Traffic(scene,isMobile?4:9);
  chase=new ChaseCamera(camera);
  camera.position.set(0,5,10);camera.lookAt(0,0,0);
}
function start(){
  setupWorld();active=true;paused=false;
  menu.classList.add('hidden');pauseScreen.classList.add('hidden');hudEl.classList.remove('hidden');
  document.querySelector('#hud-mode').textContent=mode;
  controls.clear();toast(isMobile?'MOBILE PERFORMANCE MODE':'ENGINE STARTED');
}
function pause(){if(!active)return;paused=true;pauseScreen.classList.remove('hidden');}
function resume(){paused=false;pauseScreen.classList.add('hidden');lastFrame=performance.now();}
document.querySelector('#start-btn').addEventListener('click',start);
document.querySelector('#pause-btn').addEventListener('click',pause);
document.querySelector('#resume-btn').addEventListener('click',resume);
document.querySelector('#restart-btn').addEventListener('click',start);
document.querySelector('#menu-btn').addEventListener('click',()=>{
  active=false;paused=false;pauseScreen.classList.add('hidden');hudEl.classList.add('hidden');menu.classList.remove('hidden');
});
document.querySelector('#mode-btn').addEventListener('click',()=>{
  mode=mode==='HIGHWAY'?'OPEN WORLD':mode==='OPEN WORLD'?'CITY':'HIGHWAY';
  document.querySelector('#mode-label').textContent=mode;
});
window.addEventListener('keydown',e=>{
  if(e.code==='Escape'){if(paused)resume();else pause();}
  if(e.code==='KeyC'&&active)toast('CHASE CAMERA ACTIVE');
});
function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1:1.35));
}
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active&&!paused)pause();});

// Mobile is capped at 30 rendered frames/sec for steadier thermal and battery behaviour.
// Desktop follows the display refresh rate.
let lastFrame=performance.now(),lastRender=0;
function frame(now){
  requestAnimationFrame(frame);
  const frameInterval=isMobile?1000/30:0;
  if(frameInterval&&now-lastRender<frameInterval)return;
  lastRender=now;
  const dt=Math.min((now-lastFrame)/1000,.04);lastFrame=now;
  if(active&&!paused&&vehicle){
    vehicle.update(dt,controls,8);
    traffic.update(dt,vehicle);
    chase.update(dt,vehicle);
    hud.update(vehicle);
  }
  renderer.render(scene,camera);
}
setupWorld();
requestAnimationFrame(frame);
