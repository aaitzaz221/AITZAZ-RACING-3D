import * as THREE from 'three';
export class ChaseCamera {
  constructor(camera){this.camera=camera;this.position=new THREE.Vector3();this.look=new THREE.Vector3();this.ready=false;this.cinematic=false;}
  update(dt,car){
    const forward=new THREE.Vector3(Math.sin(car.yaw),0,-Math.cos(car.yaw));
    const target=car.group.position.clone().addScaledVector(forward,-8.8).add(new THREE.Vector3(0,4.5,0));
    const look=car.group.position.clone().addScaledVector(forward,8).add(new THREE.Vector3(0,1.1,0));
    if(!this.ready){this.position.copy(target);this.look.copy(look);this.ready=true;}
    this.position.lerp(target,1-Math.exp(-4.2*dt));this.look.lerp(look,1-Math.exp(-6*dt));
    this.camera.position.copy(this.position);this.camera.lookAt(this.look);
    this.camera.fov=THREE.MathUtils.damp(this.camera.fov,car.speed>45?76:68,3,dt);this.camera.updateProjectionMatrix();
    this.camera.rotation.z=THREE.MathUtils.damp(this.camera.rotation.z,-car.steer*.018,3,dt);
  }
}