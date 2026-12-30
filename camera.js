import * as THREE from 'three';
export class ChaseCamera {constructor(camera){this.camera=camera;this.target=new THREE.Vector3();}update(dt,vehicle){const p=vehicle.group.position;this.target.set(p.x*.48,3.8,p.z+9.5);this.camera.position.lerp(this.target,1-Math.exp(-4*dt));this.camera.lookAt(p.x*.35,1,-13);}}
