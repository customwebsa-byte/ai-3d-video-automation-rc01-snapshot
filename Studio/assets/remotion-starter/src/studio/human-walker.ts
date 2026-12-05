import * as THREE from 'three';
import {Line2} from 'three/examples/jsm/lines/Line2.js';
import {LineGeometry} from 'three/examples/jsm/lines/LineGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {Actor,Pool,SU} from '../videos/bridge/cast';
import {CARD_K} from '../videos/bridge/cardshade';
import {bodyFront,humanDimensions,mix,INK,limbCurve,type Outfit,type Expr,type FaceReaction} from '../videos/bridge/toon';
import {NOINK} from '../videos/bridge/ink';
import {walkingPose,type Joint} from './walking-pose';
import type {StandingTurn, WalkTravel} from './character-action';
import {blinkClosureAt} from './character-action';

import {FootContact,supportReceivers} from './foot-contact';

export type Reach = {side:-1|1; target:Joint; weight:number};

/** Rotate the shoulder girdle about the hips and solve a two-link arm on the elbow plane. */
function applyReach(pose:ReturnType<typeof walkingPose>, localTarget:THREE.Vector3, reach:Reach) {
  const limb=pose.limbs.find(item=>item.side===reach.side)!;
  const weight=THREE.MathUtils.clamp(reach.weight,0,1);
  const shoulder=new THREE.Vector3(...limb.shoulder);
  const armLength=pose.upperArmLength+pose.forearmLength;
  const excess=Math.max(0,shoulder.distanceTo(localTarget)-armLength*.84);
  const pitch=weight*Math.sign(localTarget.x-shoulder.x)*Math.min(.28,excess/Math.max(.1,shoulder.y-pose.hipHeight));
  const hinge=new THREE.Vector3(pose.hipX,pose.hipHeight,pose.hipZ);
  const axis=new THREE.Vector3(0,0,1);
  const lean=(point:Joint)=>new THREE.Vector3(...point).sub(hinge).applyAxisAngle(axis,-pitch).add(hinge).toArray() as Joint;
  for(const arm of pose.limbs) {
    arm.shoulder=lean(arm.shoulder);arm.elbow=lean(arm.elbow);arm.hand=lean(arm.hand);
  }
  pose.lean+=pitch;
  shoulder.set(...limb.shoulder);
  const ray=new THREE.Vector3(...limb.hand).lerp(localTarget,weight).sub(shoulder);
  if(ray.lengthSq()<1e-12)ray.set(0,-.00001,0);
  const span=THREE.MathUtils.clamp(ray.length(),Math.abs(pose.upperArmLength-pose.forearmLength)+1e-5,armLength-1e-5);
  ray.normalize();
  const bend=new THREE.Vector3(...limb.elbow).sub(shoulder);
  bend.addScaledVector(ray,-bend.dot(ray));
  if(bend.lengthSq()<1e-9) {
    bend.set(0,0,reach.side);
    if(Math.abs(bend.dot(ray))>.95)bend.set(-1,0,0);
    bend.addScaledVector(ray,-bend.dot(ray));
  }
  const axial=(span*span+pose.upperArmLength**2-pose.forearmLength**2)/(2*span);
  limb.elbow=shoulder.clone().addScaledVector(ray,axial).addScaledVector(bend.normalize(),
    Math.sqrt(Math.max(0,pose.upperArmLength**2-axial**2))).toArray() as Joint;
  limb.hand=shoulder.clone().addScaledVector(ray,span).toArray() as Joint;
}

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
 private limbCasters:THREE.Mesh[]=[];
 private outfit:Outfit;private seed:number;
 private contacts:FootContact[];
 constructor(private parent:THREE.Group,outfit:Outfit,seed=19,castShadow=false){
  if(outfit.rifle||outfit.sword)throw new Error('Walking weapons require an explicit world prop attached to the grip. Use the retained cast control or author that attachment; do not silently omit it.');
  this.outfit=outfit;this.seed=seed;parent.add(this.root);this.body=new Actor(parent,undefined,CARD_K.uPracticalResponse);this.body.mesh.visible=true;this.body.mesh.castShadow=castShadow;
  this.contacts=[new FootContact(parent),new FootContact(parent)];
  const ink=new THREE.MeshBasicMaterial({color:INK}),u=humanDimensions(outfit,seed).headWidth/100;
  const casterMaterial=castShadow?new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide}):undefined;
  for(let i=0;i<2;i++){
   for(const [width,color] of [[5.8*u*SU,mix(outfit.pants,INK,.55)],[7.5*u*SU,outfit.boots],[5.2*u*SU,mix(outfit.jacket,INK,.5)]] as const){
    const material=new LineMaterial({color,linewidth:width,worldUnits:true,resolution:new THREE.Vector2(1080,1920),depthTest:true});
    const stroke=new Line2(new LineGeometry(),material);
    stroke.layers.set(NOINK);this.root.add(stroke);this.strokes.push(stroke);
    if(casterMaterial) {
      // Line2 expands camera-facing strips in its shader. The stock mesh shadow pass does not expand them.
      const caster=new THREE.Mesh(new THREE.BufferGeometry(),casterMaterial);
      caster.layers.set(NOINK);caster.castShadow=true;
      this.limbCasters.push(caster);this.root.add(caster);
    }
   }
   const hand=new THREE.Mesh(new THREE.SphereGeometry(5.5*u*SU,16,12),ink);hand.layers.set(NOINK);hand.castShadow=castShadow;this.root.add(hand);this.hands.push(hand);
   const anchor=new THREE.Group();this.root.add(anchor);this.handAnchors.set(i===0?1:-1,anchor);
  }
 }
 /** Put a prop's authored grip at local (0,0,0) before attaching. */
 attachToHand(side:-1|1,object:THREE.Object3D){this.handAnchors.get(side)!.add(object);}
 handWorldPosition(side:-1|1, target:THREE.Vector3){
  return this.handAnchors.get(side)!.getWorldPosition(target);
 }
 update(frame:number,distance:number,position:Joint,yaw:number,camera:THREE.PerspectiveCamera, expression:Expr="neutral", reach?:Reach, reaction=0, settle=0, reactionKind?:FaceReaction, standingTurn?:StandingTurn,walkTravel?:WalkTravel){
  const dim=humanDimensions(this.outfit,this.seed),pose=walkingPose(distance,dim,SU,.65,settle,standingTurn,walkTravel);
  this.root.position.set(...position);this.root.rotation.set(0,yaw,0);
  if (reach && reach.weight>0) applyReach(pose,this.root.worldToLocal(new THREE.Vector3(...reach.target)),reach);
  const end=new THREE.Vector3(),direction=new THREE.Vector3();
  const stroke=(index:number,points:Joint[])=>{
    const line=this.strokes[index],old=line.geometry;
    line.geometry=new LineGeometry().setPositions(points.flat());
    old.dispose();
    const caster=this.limbCasters[index];
    if(!caster)return;
    const first=new THREE.Vector3(...points[0]),last=new THREE.Vector3(...points[points.length-1]);
    const straight=points.length===2;
    const curve=straight?new THREE.LineCurve3(first,last):new THREE.QuadraticBezierCurve3(first,
      new THREE.Vector3(...points[(points.length-1)/2]).multiplyScalar(2).addScaledVector(first,-.5).addScaledVector(last,-.5),last);
    const replaced=caster.geometry;
    caster.geometry=new THREE.TubeGeometry(curve,straight?1:8,line.material.linewidth/2,8,false);
    replaced.dispose();
  };
  const toCamera=new THREE.Vector3(camera.position.x-position[0],0,camera.position.z-position[2]).normalize();
  const lateral=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)).dot(toCamera);
  const receivers=supportReceivers(this.parent);
  for(let i=0;i<pose.limbs.length;i++){
   const l=pose.limbs[i],offset=i*3;
   this.contacts[i].update(this.root.localToWorld(new THREE.Vector3(...l.heel)),
     this.root.localToWorld(new THREE.Vector3(...l.toe)),this.strokes[offset+1].material.linewidth/2,receivers);
   stroke(offset,morphLimb(l.hip,l.knee,l.ankle));
   stroke(offset+1,[l.heel,l.toe]);
   // Seat the visible stroke inside the painted sleeve. Keep the solved elbow and grip.
   const sleeveHeight=dim.sleeveHeight*SU;
   const sleeve:Joint=[pose.hipX+sleeveHeight*Math.sin(pose.lean),
     pose.hipHeight+sleeveHeight*Math.cos(pose.lean),pose.hipZ+l.side*dim.sleeveHalfWidth*SU];
   stroke(offset+2,morphLimb(sleeve,l.elbow,l.hand));
   this.strokes[offset].material.color.set(mix(this.outfit.pants,INK,.65-.10*l.side*lateral));
   this.strokes[offset+2].material.color.set(mix(this.outfit.jacket,INK,.59-.09*l.side*lateral));
   this.hands[i].position.set(...l.hand);
   const anchor=this.handAnchors.get(l.side)!;anchor.position.set(...l.hand);direction.set(...l.hand).sub(end.set(...l.elbow)).normalize();anchor.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),direction);
  }
  const viewYaw=Math.atan2(camera.position.x-position[0],camera.position.z-position[2]);
  this.body.mesh.position.set(position[0]+Math.cos(yaw)*pose.hipX+Math.sin(yaw)*pose.hipZ,
    position[1]+pose.hipHeight-pose.restHipHeight,position[2]-Math.sin(yaw)*pose.hipX+Math.cos(yaw)*pose.hipZ);
  this.body.mesh.rotation.set(0,viewYaw,0);
  const forward=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),right=new THREE.Vector3(Math.cos(viewYaw),0,-Math.sin(viewYaw)),screenForward=forward.dot(right);
  const torsoTilt=pose.lean*180/Math.PI*screenForward,headYaw=Math.atan2(screenForward,forward.dot(toCamera));
  const blink=blinkClosureAt(frame,this.seed);
  const poseKey=['morphed-walk',frame,torsoTilt.toFixed(5),headYaw.toFixed(5),expression,reaction,reactionKind].join('|');
  this.body.r=this.pool.req(poseKey,600,1000,1,p=>bodyFront(p,{...this.outfit,rifle:false,sword:false},
    {mode:'stand',expr:expression,reaction,reactionKind,seed:this.seed,limbs:false,viewYaw:headYaw,tilt:torsoTilt,look:0,blink}));
  this.pool.flush();this.body.bind();return pose;
 }
}
