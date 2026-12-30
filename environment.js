import * as THREE from 'three';
export class Environment {
 constructor(scene,mode='HIGHWAY',mobile=false){this.scene=scene;this.mode=mode;this.mobile=mobile;this.group=new THREE.Group();scene.add(this.group);this.build();}
 build(){const mat=(color,roughness=1)=>new THREE.MeshStandardMaterial({color,roughness});const road=new THREE.Mesh(new THREE.PlaneGeometry(12,900),mat(0x252b32));road.rotation.x=-Math.PI/2;road.position.z=-390;road.position.y=.01;this.group.add(road);const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,1000),mat(0x345b36));ground.rotation.x=-Math.PI/2;ground.position.set(0,-.08,-390);this.group.add(ground);const lineMat=new THREE.MeshBasicMaterial({color:0xf2f4e8});for(let z=-820;z<30;z+=12){for(const x of [-2,2]){const line=new THREE.Mesh(new THREE.BoxGeometry(.12,.025,5),lineMat);line.position.set(x,.035,z);this.group.add(line);}}
 const railMat=mat(0x8b969d,.55);for(const x of [-6.3,6.3]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.18,.65,900),railMat);rail.position.set(x,.42,-390);this.group.add(rail);}
 const treeGeo=new THREE.ConeGeometry(2.1,8,5),treeMat=mat(0x17472e);const trunkGeo=new THREE.CylinderGeometry(.28,.38,2.2,6),trunkMat=mat(0x62442d);const count=this.mobile?42:90;for(let i=0;i<count;i++){const side=i%2?1:-1,z=-Math.random()*850,x=side*(10+Math.random()*45);const t=new THREE.Mesh(treeGeo,treeMat);t.position.set(x,4,z);this.group.add(t);const tr=new THREE.Mesh(trunkGeo,trunkMat);tr.position.set(x,1,z);this.group.add(tr);}
 const sun=new THREE.HemisphereLight(0xcce8ff,0x43553a,2.0);this.scene.add(sun);const dir=new THREE.DirectionalLight(0xffffff,2.0);dir.position.set(-30,55,20);this.scene.add(dir);this.scene.background=new THREE.Color(0x8bbbd5);this.scene.fog=new THREE.Fog(0x8bbbd5,90,300);
 }
}
