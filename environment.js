import * as THREE from 'three';

const mat=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function addBox(parent,w,h,d,x,y,z,material){
  const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  o.position.set(x,y,z);o.castShadow=false;o.receiveShadow=false;parent.add(o);return o;
}
function makeInstances(scene, geometry, material, transforms){
  const mesh=new THREE.InstancedMesh(geometry,material,transforms.length);
  const dummy=new THREE.Object3D();
  transforms.forEach((t,i)=>{
    dummy.position.set(t.x,t.y,t.z);
    dummy.rotation.set(t.rx||0,t.ry||0,t.rz||0);
    dummy.scale.set(t.sx||1,t.sy||1,t.sz||1);
    dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=true;scene.add(mesh);return mesh;
}

export class Environment {
  constructor(scene, mode='HIGHWAY', quality='mobile') {
    this.scene=scene;this.mode=mode;this.quality=quality;
    this.roadHalf=8;this.build();
  }
  build(){
    const mobile=this.quality==='mobile';
    const ground=mat(this.mode==='CITY'?0x343b40:0x263b2b);
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(520,900),ground);
    floor.rotation.x=-Math.PI/2;floor.position.y=-.16;this.scene.add(floor);

    const roadMat=mat(0x242a30,.96);
    const road=new THREE.Mesh(new THREE.PlaneGeometry(16,850),roadMat);
    road.rotation.x=-Math.PI/2;road.position.y=-.08;this.scene.add(road);

    // Combine repeated lane dashes into one instanced draw call.
    const dashGeo=new THREE.BoxGeometry(.13,.025,5);
    const dashMat=new THREE.MeshBasicMaterial({color:0xf2f1e8});
    const edgeMat=new THREE.MeshBasicMaterial({color:0xe8c54a});
    const dashes=[],leftEdges=[],rightEdges=[];
    for(let z=-420;z<430;z+=mobile?18:12){
      dashes.push({x:0,y:.01,z});
      leftEdges.push({x:-7.7,y:.01,z});
      rightEdges.push({x:7.7,y:.01,z});
    }
    makeInstances(this.scene,dashGeo,dashMat,dashes);
    makeInstances(this.scene,new THREE.BoxGeometry(.12,.025,5),edgeMat,leftEdges);
    makeInstances(this.scene,new THREE.BoxGeometry(.12,.025,5),edgeMat,rightEdges);

    const rail=mat(0x7d8991,.45,.55);
    for(const x of [-8.5,8.5]){
      addBox(this.scene,.18,.65,850,x,.34,0,rail);
    }
    const postTransforms=[];
    for(let z=-420;z<430;z+=mobile?34:22){
      postTransforms.push({x:-8.5,y:.34,z,sy:.75});
      postTransforms.push({x:8.5,y:.34,z,sy:.75});
    }
    makeInstances(this.scene,new THREE.BoxGeometry(.2,.9,.2),mat(0x59636c),postTransforms);

    if(this.mode==='CITY'){
      const buildingTransforms=[];
      const buildingGeo=new THREE.BoxGeometry(1,1,1);
      const buildingMat=mat(0x354653,.62,.28);
      const count=mobile?28:52;
      for(let i=0;i<count;i++){
        const z=-400+i*(800/count);
        for(const side of [-1,1]){
          const h=mobile?THREE.MathUtils.randFloat(12,25):THREE.MathUtils.randFloat(14,42);
          const w=THREE.MathUtils.randFloat(7,11);
          buildingTransforms.push({x:side*(19+Math.random()*12),y:h/2-.1,z,sx:w,sy:h,sz:w});
        }
      }
      makeInstances(this.scene,buildingGeo,buildingMat,buildingTransforms);
    } else {
      // Instanced forest: many trees, only a handful of draw calls.
      const trunkGeo=new THREE.CylinderGeometry(.22,.34,3.8,6);
      const crownGeo=new THREE.ConeGeometry(2.1,5.8,6);
      const trunkMat=mat(0x4b3325);
      const leafMats=[mat(0x24583a),mat(0x315f3b),mat(0x9a5832)];
      const trunks=[],crowns=[];
      const rows=mobile?34:58;
      for(let i=0;i<rows;i++){
        const z=-410+i*(820/rows);
        for(const side of [-1,1]){
          const x=side*(14+Math.random()*(mobile?13:22));
          trunks.push({x,y:1.9,z,ry:Math.random()*Math.PI});
          crowns.push({x,y:6.2,z,ry:Math.random()*Math.PI});
        }
      }
      makeInstances(this.scene,trunkGeo,trunkMat,trunks);
      leafMats.forEach((m,index)=>{
        const subset=crowns.filter((_,i)=>i%3===index);
        if(subset.length)makeInstances(this.scene,crownGeo,m,subset);
      });
      const rockTransforms=[];
      for(let i=0;i<(mobile?22:42);i++){
        const z=-400+i*19;
        for(const side of [-1,1]){
          rockTransforms.push({x:side*(10+Math.random()*3),y:.55,z,sx:1+Math.random(),sy:1+Math.random(),sz:1+Math.random()});
        }
      }
      makeInstances(this.scene,new THREE.DodecahedronGeometry(1.1,0),mat(0x626b70),rockTransforms);
      // Distant mountain silhouettes, deliberately low-poly.
      const mountainGeo=new THREE.ConeGeometry(1,1,5);
      const mountainTransforms=[];
      for(let i=0;i<12;i++){
        mountainTransforms.push({x:(i%2?1:-1)*(58+(i%4)*15),y:25,z:-350+i*62,sx:28+(i%3)*7,sy:45+(i%4)*9,sz:24+(i%2)*8});
      }
      makeInstances(this.scene,mountainGeo,mat(0x52645c),mountainTransforms);
    }

    const sky=new THREE.Mesh(new THREE.SphereGeometry(500,12,8),new THREE.MeshBasicMaterial({color:0x87b9d5,side:THREE.BackSide}));
    this.scene.add(sky);
    this.scene.add(new THREE.HemisphereLight(0xd7efff,0x34402b,1.65));
    const sun=new THREE.DirectionalLight(0xfff0d5,1.8);
    sun.position.set(-35,70,-25);
    // Dynamic real-time shadows are disabled in mobile profile for GPU stability.
    sun.castShadow=!mobile;
    if(!mobile){sun.shadow.mapSize.set(512,512);sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=40;sun.shadow.camera.bottom=-40;}
    this.scene.add(sun);
  }
}