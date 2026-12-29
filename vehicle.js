import * as THREE from 'three';

function mat(color, metalness=0, roughness=.45) {
  return new THREE.MeshStandardMaterial({color, metalness, roughness});
}
function box(parent, size, pos, material, bevel=0) {
  const geo = new THREE.BoxGeometry(...size);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(...pos); mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
}
export class Vehicle {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group);
    this.speed = 0; this.yaw = 0; this.distance = 0; this.nitro = 100;
    this.driftScore = 0; this.slip = 0; this.steer = 0; this.onRoad = true;
    this.wheels = []; this.frontWheels = [];
    this.build();
  }
  build() {
    const bodyMat = mat(0x080d15,.88,.2), carbon = mat(0x111820,.55,.32);
    const glass = new THREE.MeshPhysicalMaterial({color:0x102a3c,metalness:.4,roughness:.12,transparent:true,opacity:.82});
    const gold = mat(0xc69a45,.82,.23), rubber = mat(0x090b0e,.05,.9), silver = mat(0x7e8b98,.8,.25);
    // Sculpted low-slung body made from layered 3D meshes.
    box(this.group,[2.02,.43,4.25],[0,.67,0],bodyMat);
    box(this.group,[1.82,.18,1.05],[0,.96,-1.25],bodyMat);
    box(this.group,[1.78,.16,.95],[0,.94,1.45],bodyMat);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56,.62,1.92),glass);
    cabin.position.set(0,1.15,-.12); cabin.castShadow=true; this.group.add(cabin);
    box(this.group,[1.68,.09,1.98],[0,1.48,-.12],bodyMat);
    // Front/rear fascia, splitter, diffuser and spoiler.
    box(this.group,[1.95,.2,.22],[0,.53,-2.12],carbon);
    box(this.group,[2.05,.1,.34],[0,.47,-2.2],silver);
    box(this.group,[1.95,.24,.2],[0,.56,2.12],carbon);
    box(this.group,[1.65,.1,.22],[0,.92,2.08],carbon);
    for (const x of [-.72,.72]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(.42,.08,.06),new THREE.MeshBasicMaterial({color:0x9deaff}));
      lamp.position.set(x,.78,-2.14); this.group.add(lamp);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(.55,.07,.05),new THREE.MeshBasicMaterial({color:0xff1c32}));
      tail.position.set(x,.78,2.15); this.group.add(tail);
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.18,12),silver);
      exhaust.rotation.x=Math.PI/2; exhaust.position.set(x*.55,.48,2.2); this.group.add(exhaust);
    }
    // Spoiler uprights and wing.
    for (const x of [-.62,.62]) box(this.group,[.08,.3,.08],[x,1.16,1.72],silver);
    box(this.group,[2.05,.1,.42],[0,1.32,1.72],carbon);
    // Wheels with gold rims.
    for (const x of [-1,1]) for (const z of [-1.42,1.42]) {
      const pivot = new THREE.Group(); pivot.position.set(x,.47,z); this.group.add(pivot);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.28,24),rubber);
      tire.rotation.z=Math.PI/2; tire.castShadow=true; pivot.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.3,20),gold);
      rim.rotation.z=Math.PI/2; pivot.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.32,16),silver);
      hub.rotation.z=Math.PI/2; pivot.add(hub);
      for(let i=0;i<5;i++){
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(.045,.045,.42),silver);
        spoke.rotation.x=i*Math.PI/5; spoke.position.x=x*.02; rim.add(spoke);
      }
      this.wheels.push(pivot); if(z<0)this.frontWheels.push(pivot);
    }
    this.group.position.set(0,0,0);
  }
  update(dt, controls, roadHalfWidth=8) {
    const accel=controls.get('accelerate'), brake=controls.get('brake');
    const left=controls.get('left'), right=controls.get('right');
    const hand=controls.get('handbrake'), nitro=controls.get('nitro') && this.nitro>0;
    const maxSpeed=nitro?78:58;
    if(accel) this.speed += (nitro?36:23)*dt;
    else this.speed -= 3.2*dt;
    if(brake) this.speed -= (this.speed>1?42:18)*dt;
    if(hand) this.speed -= 1.8*dt;
    this.speed=THREE.MathUtils.clamp(this.speed,-10,maxSpeed);
    if(nitro && accel){this.nitro=Math.max(0,this.nitro-24*dt)} else this.nitro=Math.min(100,this.nitro+5*dt);
    const target=(right?1:0)-(left?1:0);
    this.steer=THREE.MathUtils.damp(this.steer,target,7,dt);
    const speedFactor=THREE.MathUtils.clamp(Math.abs(this.speed)/20,.15,1);
    const grip=hand?.58:1;
    const yawRate=this.steer*1.25*speedFactor*grip;
    this.yaw += yawRate*dt;
    this.slip=hand?Math.min(1,Math.abs(this.steer)*.9+Math.abs(yawRate)*.25):Math.max(0,this.slip-dt*1.7);
    const forward=this.speed*dt;
    this.group.position.x += Math.sin(this.yaw)*forward;
    this.group.position.z -= Math.cos(this.yaw)*forward;
    this.group.rotation.y=this.yaw;
    this.group.rotation.z=THREE.MathUtils.damp(this.group.rotation.z,-this.steer*.07*speedFactor,5,dt);
    this.group.position.y= Math.sin(this.distance*.045)*.025;
    this.distance += Math.abs(this.speed)*dt;
    if(this.slip>.25 && Math.abs(this.speed)>10) this.driftScore += Math.round(this.slip*Math.abs(this.speed)*dt*4);
    this.wheels.forEach(w=>{w.rotation.x -= forward/.43;});
    this.frontWheels.forEach(w=>{w.rotation.y= -this.steer*.42;});
    this.onRoad=Math.abs(this.group.position.x)<roadHalfWidth;
    if(!this.onRoad) this.speed=THREE.MathUtils.damp(this.speed,12,1.4,dt);
    return {nitro,hand};
  }
  reset(){this.group.position.set(0,0,0);this.group.rotation.set(0,0,0);this.speed=0;this.yaw=0;this.distance=0;this.nitro=100;this.driftScore=0;this.slip=0;}
}