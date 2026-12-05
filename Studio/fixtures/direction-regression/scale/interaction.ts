import * as THREE from 'three';
import {getInputProps} from 'remotion';
import {lam} from '../../../assets/remotion-starter/src/videos/bridge/build';
import {ctex} from '../../../assets/remotion-starter/src/videos/bridge/paint';
import {EpisodeWorld} from '../../../scripts/episode-world';
import {cameraFromPlan, type CameraPose} from '../../../scripts/action-camera';

export const EARTH_RADIUS=.12, SUN_RADIUS=EARTH_RADIUS*109;
export const scaleCamera=(frame:number)=>cameraFromPlan(frame,(getInputProps() as any).plan);
export class ScaleWorld extends EpisodeWorld {
 update(id:number,frame:number,camera:THREE.PerspectiveCamera,scene:THREE.Scene,pose:CameraPose){
  const focus=super.update(id,frame,camera,scene,pose);
  scene.background=new THREE.Color('#eee8d9');scene.fog=null;
  return focus;
 }
}
export function earthMarker(frame:number,point:[number,number,number]=[0,.15,0],radius=EARTH_RADIUS){
 const pose=scaleCamera(frame),view=new THREE.PerspectiveCamera(pose.fov,1080/1920,.04,1500);
 view.position.set(...pose.pos);view.lookAt(...pose.look);view.rotateZ(pose.roll);view.updateMatrixWorld();
 const center=new THREE.Vector3(...point),right=new THREE.Vector3(radius,0,0).applyQuaternion(view.quaternion).add(center);
 const a=center.clone().project(view),b=right.project(view);
 return {x:(a.x+1)*540,y:(1-a.y)*960,radius:Math.hypot((b.x-a.x)*540,(b.y-a.y)*960),visible:a.z<1&&Math.abs(a.x)<1&&Math.abs(a.y)<1};
}
export class WorldInteraction {
 private earth:THREE.Mesh;
 private sun:THREE.Mesh;
 private sunMaterial:THREE.MeshLambertMaterial;
 private line:THREE.InstancedMesh;
 private demo=new THREE.Group();
 constructor(root:THREE.Group){
  // A hand-painted planet icon; land shapes are illustrative, not a geographic dataset.
  const map=ctex('scale-earth-icon',1024,512,g=>{
   g.fillStyle='#4c9db6';g.fillRect(0,0,1024,512);g.fillStyle='#8fba77';
   const land=[[[100,115],[230,75],[320,130],[290,210],[190,230],[130,190]],
    [[270,235],[350,270],[325,360],[285,425],[245,350]],
    [[515,100],[680,85],[800,160],[740,240],[650,220],[610,325],[550,285],[520,210]],
    [[790,330],[870,340],[900,390],[815,410]]];
   for(const points of land){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}
  });
  const earthMaterial=lam('scale-earth',()=>({map,color:'#ffffff'}));
  this.earth=new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS,48,32),earthMaterial);this.earth.position.set(0,.15,0);root.add(this.earth);
  this.sunMaterial=lam('scale-sun',()=>({color:'#edbe47',emissive:new THREE.Color(.8,.38,.07),transparent:true,depthWrite:false}));
  this.sun=new THREE.Mesh(new THREE.SphereGeometry(SUN_RADIUS,64,40),this.sunMaterial);this.sun.position.set(16,.15,0);root.add(this.sun);
  this.line=new THREE.InstancedMesh(new THREE.SphereGeometry(EARTH_RADIUS,12,8),earthMaterial,109);
  const matrix=new THREE.Matrix4();
  for(let i=0;i<109;i++){matrix.makeTranslation(16-SUN_RADIUS+EARTH_RADIUS+i*2*EARTH_RADIUS,.15,0);this.line.setMatrixAt(i,matrix);}
  this.line.instanceMatrix.needsUpdate=true;root.add(this.line);
  const small=new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS,32,24),earthMaterial);small.position.set(-.45,.9,0);
  const large=new THREE.Mesh(new THREE.SphereGeometry(EARTH_RADIUS*2,32,24),earthMaterial);large.position.set(.35,.9,0);
  this.demo.add(small,large);root.add(this.demo);
 }
 update(frame:number,_camera:THREE.PerspectiveCamera){
  const e=(getInputProps() as any).timing.events;
  this.earth.rotation.y=frame*.0015;
  this.line.visible=frame>=e.line&&frame<e.volume;
  this.sunMaterial.opacity=this.line.visible ? .22 : 1;
  this.demo.visible=frame>=e.doubling&&frame<e.ratio;
 }
}
