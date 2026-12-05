import * as THREE from 'three';
import {getInputProps} from 'remotion';
import {lam} from '../../../assets/remotion-starter/src/videos/bridge/build';
import {grassHD, stoneHD, rep} from '../../../assets/remotion-starter/src/videos/bridge/paint';
import {cameraFromPlan, type CameraPose} from '../../../scripts/action-camera';
import {motionStatesAt} from '../../../scripts/character-action';

const ramp=(frame:number,a:number,b:number)=>{const t=Math.max(0,Math.min(1,(frame-a)/Math.max(1,b-a)));return t*t*(3-2*t);};
const events=()=> (getInputProps() as any).timing.events as Record<string,number>;
export function frogCamera(frame:number,_total:number):CameraPose {
 const packet=getInputProps() as any;
 return cameraFromPlan(frame,packet.plan,motionStatesAt(frame,packet.timing));
}

export class WorldInteraction {
 private frog=new THREE.Group();
 private body:THREE.Mesh;
 private pupils:THREE.Mesh[]=[];
 private limbs:{mesh:THREE.Mesh;toe:THREE.Mesh;sign:number;front:boolean}[]=[];
 private crystals:THREE.Mesh[]=[];
 private cover:THREE.Mesh;
 private cell:THREE.Group;
 private membrane:THREE.Mesh;
 private fluid:THREE.Mesh;
 private beads:THREE.Mesh[]=[];
 private outerIce:THREE.Mesh[]=[];
 constructor(root:THREE.Group) {
  const material=(key:string,color:string)=>lam('frog-'+key,()=>({color}));
  const mesh=(geo:THREE.BufferGeometry,mat:THREE.Material,parent:THREE.Object3D,x:number,y:number,z:number)=>{
   const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  };
  const ground=mesh(new THREE.PlaneGeometry(80,80),lam('frog-ground',()=>({color:'#c9c89b',map:rep(grassHD(),12,12)})),root,0,0,0);ground.rotation.x=-Math.PI/2;
  const sphere=(parent:THREE.Object3D,x:number,y:number,z:number,sx:number,sy:number,sz:number,mat:THREE.Material)=>{const m=mesh(new THREE.SphereGeometry(1,24,16),mat,parent,x,y,z);m.scale.set(sx,sy,sz);return m;};
  const skin=material('skin','#9b9f54'),brown=material('leaf','#a17046'),dark=material('eye','#241726');
  root.add(this.frog);
  this.body=sphere(this.frog,0,.19,-.04,.27,.14,.35,skin);
  sphere(this.frog,0,.27,.22,.23,.12,.22,skin);
  for(const sign of [-1,1]){
   sphere(this.frog,sign*.13,.36,.26,.068,.072,.065,material('white','#f5e9cf'));
   this.pupils.push(sphere(this.frog,sign*.13,.365,.314,.025,.033,.018,dark));
   for(const front of [false,true]){
    const limb=mesh(new THREE.CylinderGeometry(.024,.03,1,10),skin,this.frog,0,0,0);
    const toe=sphere(this.frog,0,0,0,.075,.017,.04,skin);this.limbs.push({mesh:limb,toe,sign,front});
   }
  }
  for(let i=0;i<13;i++){
   const angle=i*2.39996, r=.3+(i%4)*.17;
   const leaf=sphere(root,Math.cos(angle)*r,.018,Math.sin(angle)*r,.22,.016,.095,brown);
   leaf.rotation.y=angle;leaf.rotation.z=(i%3-1)*.08;
  }
  this.cover=sphere(root,-.08,.34,-.13,.25,.018,.11,brown);this.cover.rotation.z=.1;
  for(let i=0;i<12;i++){
   const a=i*Math.PI*2/12;
   const crystal=mesh(new THREE.OctahedronGeometry(.07),material('frost','#badde0'),this.frog,Math.cos(a)*.28,.18,Math.sin(a)*.32);
   this.crystals.push(crystal);
  }
  const pond=mesh(new THREE.CircleGeometry(.7,48),material('pond','#59b7c2'),root,1.9,.002,-.9);pond.rotation.x=-Math.PI/2;pond.scale.y=.7;
  for(let i=0;i<13;i++){
   // The first trunk otherwise contains the landing camera; keep it outside that path.
   const a=i*2.39996, r=(i===0?6:4)+(i%4)*1.1;
   const trunk=mesh(new THREE.CylinderGeometry(.12,.2,3.4,9),lam('frog-bark',()=>({color:'#98754f',map:stoneHD('frog-bark',['#a98d69','#b69b74','#8e775e','#a18b69'])})),root,Math.cos(a)*r,1.68,Math.sin(a)*r-1);
   sphere(root,trunk.position.x,3.2,trunk.position.z,1.1,1.1,.9,material('canopy','#91ae67'));
  }
  this.cell=new THREE.Group();this.cell.position.set(3,.65,0);root.add(this.cell);
  mesh(new THREE.BoxGeometry(.9,.07,.35),material('stand','#a78554'),root,3,.035,0);
  mesh(new THREE.BoxGeometry(.05,.58,.08),material('stand','#a78554'),root,3,.36,-.06);
  this.membrane=mesh(new THREE.TorusGeometry(.31,.023,12,48),material('membrane','#7a9e8b'),this.cell,0,0,0);
  this.fluid=mesh(new THREE.CylinderGeometry(.29,.29,.025,48),material('fluid','#cbe0c7'),this.cell,0,0,0);this.fluid.rotation.x=Math.PI/2;
  for(let i=0;i<14;i++){
   const a=i*2.39996,r=.05+(i%4)*.05;
   this.beads.push(sphere(this.cell,Math.cos(a)*r,Math.sin(a)*r,.04,.019,.019,.019,material('sugar','#dfb746')));
  }
  for(let i=0;i<9;i++){
   const a=i*Math.PI*2/9;
   this.outerIce.push(mesh(new THREE.OctahedronGeometry(.065),material('ice','#93cbd9'),this.cell,Math.cos(a)*.43,Math.sin(a)*.43,.01));
  }
 }
 update(frame:number,_camera:THREE.PerspectiveCamera) {
  const e=events(),fullFreeze=ramp(frame,e.freeze,e.freeze+25);
  // Show the winter question early; full stillness still lands on the spoken freezing event.
  const freeze=(.4*ramp(frame,9,34)*(1-fullFreeze)+fullFreeze)*(1-ramp(frame,e.spring,e.spring+24));
  const state=motionStatesAt(frame,(getInputProps() as any).timing).frog;
  this.frog.position.fromArray(state.position);
  this.frog.rotation.y=state.yaw;
  (this.body.material as THREE.MeshLambertMaterial).color.set('#9b9f54').lerp(new THREE.Color('#c8d7c0'),freeze*.7);
  this.body.scale.y=.14*(1+(frame < e.freeze ? .025*Math.sin(frame/5) : 0));
  const displaced=ramp(frame,e.spring+8,e.spring+40);
  this.cover.position.set(-.08-.35*displaced,.34*(1-displaced)+.025*displaced,-.13);
  this.crystals.forEach((c,i)=>{c.visible=freeze>0;c.scale.setScalar(freeze*(.8+.2*Math.sin(i)));});
  this.pupils.forEach(p=>p.visible=freeze<.8);
  const jump=Math.sin(Math.PI*Math.max(0,Math.min(1,(frame-e.takeoff)/(e.landing-e.takeoff))));
  this.limbs.forEach(({mesh,toe,sign,front})=>{
   const hip=new THREE.Vector3(sign*.17,.16,front ? .17 : -.17);
   const foot=new THREE.Vector3(sign*(front ? .21 : .35),.017-jump*.13,(front ? .26 : -.3)-jump*.2);
   mesh.position.copy(hip).add(foot).multiplyScalar(.5);mesh.scale.y=hip.distanceTo(foot);
   mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),foot.clone().sub(hip).normalize());toe.position.copy(foot);
  });
  const danger=ramp(frame,e.threat,e.defense),defense=ramp(frame,e.defense,e.defense+40);
  this.cell.visible=true;
  const size=1-.14*danger*(1-defense);
  this.membrane.scale.set(size,size,1);this.fluid.scale.set(size,1,size);
  this.beads.forEach(b=>{b.visible=defense>0;b.scale.setScalar(.019*defense);});
  this.outerIce.forEach((c,i)=>{c.visible=frame>=e.threat;c.scale.setScalar(.4+.6*ramp(frame,e.threat,e.protected));c.rotation.z=i*.4;});
 }
}
