import * as THREE from 'three';
import {Actor,Pool,SU} from '../../assets/remotion-starter/src/videos/bridge/cast';
import {drawFisherman} from '../../assets/remotion-starter/src/videos/bridge/fisherman';
import {hammerShape} from '../../assets/remotion-starter/src/videos/bridge/toon';

const ramp=(f:number,a:number,b:number)=>{const t=Math.max(0,Math.min(1,(f-a)/(b-a)));return t*t*(3-2*t);};
export class WorldInteraction {
 private actor:Actor;private pool=new Pool();
 private origin=new THREE.Vector3(0,6,-22);private yaw=.2;
 private contact:THREE.Vector3;private chips:THREE.Mesh[]=[];
 private mark:THREE.Mesh;
 constructor(root:THREE.Group){
  this.actor=new Actor(root);this.actor.mesh.visible=true;this.actor.mesh.castShadow=true;
  this.actor.mesh.position.copy(this.origin);this.actor.mesh.rotation.y=this.yaw;
  const point=hammerShape([460,570],1).head.reduce((a,b)=>b[1]>a[1]?b:a);
  this.contact=this.worldPoint(point[0],point[1]);
  const height=this.contact.y-this.origin.y;
  const post=new THREE.Mesh(new THREE.BoxGeometry(.18,height,.18),new THREE.MeshLambertMaterial({color:'#a97d50'}));
  post.position.copy(this.contact);post.position.y=this.origin.y+height/2;post.rotation.y=this.yaw;
  post.castShadow=true;post.receiveShadow=true;root.add(post);
  this.mark=new THREE.Mesh(new THREE.BoxGeometry(.065,.018,.018),new THREE.MeshLambertMaterial({color:'#5f4132'}));
  this.mark.position.copy(this.contact).add(new THREE.Vector3(0,-.01,.1).applyAxisAngle(new THREE.Vector3(0,1,0),this.yaw));
  this.mark.rotation.y=this.yaw;root.add(this.mark);
  for(let i=0;i<5;i++){
   const chip=new THREE.Mesh(new THREE.BoxGeometry(.02,.009,.012),new THREE.MeshLambertMaterial({color:'#bb9668'}));
   chip.castShadow=true;root.add(chip);this.chips.push(chip);
  }
 }
 private worldPoint(x:number,y:number){return new THREE.Vector3((x-300)*SU,(975-y)*SU,.025).applyAxisAngle(new THREE.Vector3(0,1,0),this.yaw).add(this.origin);}
 update(frame:number,_camera:THREE.PerspectiveCamera){
  const strike=ramp(frame,45,53)*(1-.8*ramp(frame,58,80))*(1-ramp(frame,100,125));
  const pose=ramp(frame,10,30)*(1-ramp(frame,100,130));
  this.actor.r=this.pool.req('strike|'+frame,600,1000,1,p=>drawFisherman(p,{hand:[460,570],pose,prop:['hammer',strike]}));
  this.pool.flush();this.actor.bind();this.mark.visible=frame>=53;
  const age=(frame-53)/30;
  this.chips.forEach((chip,i)=>{
   chip.visible=age>=0&&age<.7;
   chip.position.copy(this.contact).add(new THREE.Vector3((i-2)*.11*age,.35*age-1.2*age*age,(i%2?1:-1)*.16*age));
   chip.rotation.set(age*4+i,age*3,age*2);
  });
 }
}
