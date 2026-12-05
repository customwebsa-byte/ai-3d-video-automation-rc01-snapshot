import * as THREE from '../assets/remotion-starter/node_modules/three';
import {Line2} from '../assets/remotion-starter/node_modules/three/examples/jsm/lines/Line2.js';
import {LineGeometry} from '../assets/remotion-starter/node_modules/three/examples/jsm/lines/LineGeometry.js';
import {LineMaterial} from '../assets/remotion-starter/node_modules/three/examples/jsm/lines/LineMaterial.js';
import {Actor,Pool,SU} from '../assets/remotion-starter/src/videos/bridge/cast';
import {bodyFront,humanDimensions,mix,INK,limbCurve,type Outfit} from '../assets/remotion-starter/src/videos/bridge/toon';
import {NOINK} from '../assets/remotion-starter/src/videos/bridge/ink';
import {walkingPose,type Joint} from './walking-pose';

/** Lift the retained GitHub quadratic stroke into 3D; each limb stays one continuous curve. */
export function morphLimb(start:Joint,bend:Joint,end:Joint,samples=32):Joint[]{
 const xy=limbCurve([start[0],start[1]],[bend[0],bend[1]],[end[0],end[1]],samples);
 const zy=limbCurve([start[2],start[1]],[bend[2],bend[1]],[end[2],end[1]],samples);
 return xy.map(([x,y],i)=>[x,y,zy[i][0]]);
}
/** Approved graphic body, view-dependent accessories, and single thin morphed ink strokes. */
export class HumanWalker {
 readonly root=new THREE.Group();readonly body:Actor;
 readonly handAnchors=new Map<number,THREE.Group>();
 private pool=new Pool();private strokes:Line2[]=[];private hands:THREE.Mesh[]=[];
 private outfit:Outfit;private seed:number;
 constructor(parent:THREE.Group,outfit:Outfit,seed=19){
  if(outfit.rifle||outfit.sword)throw new Error('Walking weapons require an explicit world prop attached to the grip. Use the retained cast control or author that attachment; do not silently omit it.');
  this.outfit=outfit;this.seed=seed;parent.add(this.root);this.body=new Actor(parent);this.body.mesh.visible=true;this.body.mesh.castShadow=true;
  const ink=new THREE.MeshBasicMaterial({color:INK}),u=humanDimensions(outfit,seed).headWidth/100;
  for(let i=0;i<2;i++){
   for(const [width,color] of [[5.8*u*SU,mix(outfit.pants,INK,.55)],[7.5*u*SU,outfit.boots],[5.2*u*SU,mix(outfit.jacket,INK,.5)]] as const){
    const material=new LineMaterial({color,linewidth:width,worldUnits:true,resolution:new THREE.Vector2(1080,1920),depthTest:true});
    const stroke=new Line2(new LineGeometry(),material);stroke.layers.set(NOINK);this.root.add(stroke);this.strokes.push(stroke);
   }
   const hand=new THREE.Mesh(new THREE.SphereGeometry(5.5*u*SU,16,12),ink);hand.layers.set(NOINK);this.root.add(hand);this.hands.push(hand);
   const anchor=new THREE.Group();this.root.add(anchor);this.handAnchors.set(i===0?1:-1,anchor);
  }
 }
 /** Put a prop's authored grip at local (0,0,0) before attaching. */
 attachToHand(side:-1|1,object:THREE.Object3D){this.handAnchors.get(side)!.add(object);}
 update(frame:number,distance:number,position:Joint,yaw:number,camera:THREE.PerspectiveCamera){
  const dim=humanDimensions(this.outfit,this.seed),pose=walkingPose(distance,dim);
  this.root.position.set(...position);this.root.rotation.set(0,yaw,0);
  const end=new THREE.Vector3(),direction=new THREE.Vector3();
  const stroke=(line:Line2,points:Joint[])=>{const old=line.geometry;line.geometry=new LineGeometry().setPositions(points.flat());old.dispose();};
  const toCamera=new THREE.Vector3(camera.position.x-position[0],0,camera.position.z-position[2]).normalize();
  const lateral=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)).dot(toCamera);
  for(let i=0;i<pose.limbs.length;i++){
   const l=pose.limbs[i],offset=i*3;
   stroke(this.strokes[offset],morphLimb(l.hip,l.knee,l.ankle));
   stroke(this.strokes[offset+1],[l.heel,l.toe]);
   stroke(this.strokes[offset+2],morphLimb(l.shoulder,l.elbow,l.hand));
   this.strokes[offset].material.color.set(mix(this.outfit.pants,INK,.65-.10*l.side*lateral));
   this.strokes[offset+2].material.color.set(mix(this.outfit.jacket,INK,.59-.09*l.side*lateral));
   this.hands[i].position.set(...l.hand);
   const anchor=this.handAnchors.get(l.side)!;anchor.position.set(...l.hand);direction.set(...l.hand).sub(end.set(...l.elbow)).normalize();anchor.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),direction);
  }
  const viewYaw=Math.atan2(camera.position.x-position[0],camera.position.z-position[2]);
  this.body.mesh.position.set(position[0],position[1]+pose.hipHeight-pose.restHipHeight,position[2]);this.body.mesh.rotation.set(0,viewYaw,0);
  const forward=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),right=new THREE.Vector3(Math.cos(viewYaw),0,-Math.sin(viewYaw)),screenForward=forward.dot(right);
  const torsoTilt=pose.lean*180/Math.PI*screenForward,headYaw=Math.atan2(screenForward,forward.dot(toCamera));
  this.body.r=this.pool.req('morphed-walk|'+frame+'|'+torsoTilt.toFixed(5)+'|'+headYaw.toFixed(5),600,1000,1,p=>bodyFront(p,{...this.outfit,rifle:false,sword:false},{mode:'stand',expr:'smile',seed:this.seed,limbs:false,viewYaw:headYaw,tilt:torsoTilt,look:0,blink:frame%117>=111&&frame%117<115}));
  this.pool.flush();this.body.bind();return pose;
 }
}
