import * as THREE from 'three';
export class Traffic {
  constructor(scene,count=14){this.scene=scene;this.cars=[];this.materials=[0xc33b35,0x315d9b,0xd4d8dd,0x252b33,0xc49a45].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.35,metalness:.45}));for(let i=0;i<count;i++)this.spawn(i);}
  spawn(i){
    const g=new THREE.Group();const m=this.materials[i%this.materials.length];
    const body=new THREE.Mesh(new THREE.BoxGeometry(1.85,.65,4),m);body.position.y=.75;body.castShadow=true;g.add(body);
    const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.5,.55,1.8),new THREE.MeshStandardMaterial({color:0x182a37,metalness:.3,roughness:.2}));cabin.position.set(0,1.25,-.1);g.add(cabin);
    for(const x of [-1,1])for(const z of [-1.35,1.35]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.2,12),new THREE.MeshStandardMaterial({color:0x08090b}));w.rotation.z=Math.PI/2;w.position.set(x,.42,z);g.add(w);}
    g.position.set([-5.5,-2.5,2.5,5.5][i%4],0,-45-i*38);this.scene.add(g);this.cars.push({group:g,speed:18+(i%5)*2});
  }
  update(dt,player){
    for(const c of this.cars){c.group.position.z+=c.speed*dt;if(c.group.position.z>player.group.position.z+35)c.group.position.z-=520;
      const dx=Math.abs(c.group.position.x-player.group.position.x),dz=Math.abs(c.group.position.z-player.group.position.z);
      if(dx<2.1&&dz<3.2){player.speed*=.985;}
    }
  }
}