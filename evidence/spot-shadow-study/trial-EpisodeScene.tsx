import React,{useEffect,useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import {useThree} from '@react-three/fiber';
import {EffectComposer} from '@react-three/postprocessing';
import {BloomEffect,BlendFunction,ToneMappingEffect,ToneMappingMode} from 'postprocessing';
import * as THREE from 'three';
import {cameraFromPlan,farBlurAt,type CameraPlan} from './action-camera';
import {motionStatesAt,type RootAction} from './character-action';
import {EpisodeWorld,lightingAt,type EpisodeLighting} from './episode-world';
import {HumanWalker} from './human-walker';
import type {Outfit,Expr} from '../videos/bridge/toon';
import {EpisodeSet,type SpotTrial} from './episode-set';
import {BRIGHT_NEUTRAL} from './bright-look';
import {InkPass,noInkFallback} from '../videos/bridge/ink';
import {LensBlur} from '../videos/bridge/lensblur';
import {GradeEffect,GRADES,GRADE_STRENGTH} from '../videos/bridge/grade';

export type EpisodePacket={preview:boolean;spotTrial?:SpotTrial;plan:CameraPlan & {topic:string;fps:number};
  timing:{total:number;fps:number;events:Record<string,number>;actions?:RootAction[]};
  lighting?:EpisodeLighting;
  cast?: Record<string,{outfit:Outfit;seed:number;castShadow?:boolean;expression?:Expr;reaction?:{start:string;peak:string;end:string};reach?:{side:-1|1;target:[number,number,number];start:string;contact:string;release:string;end:string}}>;
  supportMotion?:{actor:string}};
export function EpisodeScene({packet}:{packet:EpisodePacket}) {
  const frame=useCurrentFrame(),{camera,scene}=useThree(),cam=camera as THREE.PerspectiveCamera;
  const world=useMemo(()=>new EpisodeWorld(packet.lighting?.sunShadow),[packet.lighting?.sunShadow]),set=useMemo(()=>new EpisodeSet(world.root,packet.spotTrial),[world,packet.spotTrial]);
  const cast=useMemo(()=>Object.entries(packet.cast ?? {}).map(([id,identity])=>{
    const walker=new HumanWalker(world.root,identity.outfit,identity.seed,identity.castShadow);
    const lantern=new THREE.Group();
    const brass=new THREE.MeshStandardMaterial({color:'#986532',metalness:.45,roughness:.43});
    const frameMat=new THREE.MeshStandardMaterial({color:'#50372c',metalness:.25,roughness:.65});
    const glass=new THREE.MeshPhysicalMaterial({color:'#ffdcad',roughness:.22,opacity:.16,transparent:true,depthWrite:false,side:THREE.DoubleSide});
    const handle=new THREE.Mesh(new THREE.TorusGeometry(.058,.009,12,32),brass);
    handle.position.y=-.048;lantern.add(handle);
    const chimney=new THREE.Mesh(new THREE.CylinderGeometry(.050,.066,.128,24,1,true),glass);
    chimney.position.y=-.174;lantern.add(chimney);
    for (const y of [-.105,-.246]) {
      const cap=new THREE.Mesh(new THREE.CylinderGeometry(.061,.078,.022,24),y<-.2?frameMat:brass);
      cap.position.y=y;lantern.add(cap);
    }
    for (const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]) {
      const bar=new THREE.Mesh(new THREE.CylinderGeometry(.005,.005,.147,9),frameMat);
      bar.position.set(.061*Math.cos(angle),-.177,.061*Math.sin(angle));lantern.add(bar);
    }
    const wick=new THREE.Mesh(new THREE.CylinderGeometry(.020,.026,.020,16),brass);
    wick.position.y=-.228;lantern.add(wick);
    const flame=new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(.005,0),new THREE.Vector2(.015,.007),new THREE.Vector2(.013,.022),
      new THREE.Vector2(.007,.035),new THREE.Vector2(0,.053)
    ],20),new THREE.MeshBasicMaterial({color:new THREE.Color(3.8,1.28,.28),toneMapped:false}));
    flame.position.y=-.218;lantern.add(flame);
    const local=new THREE.PointLight('#ffd69c',0,2.65,2);
    local.name='lanternGlow';local.position.y=-.168;lantern.add(local);
    walker.attachToHand(-1,lantern);
    return {id,identity,walker,flame};
  }),[packet.cast,world]);
  const fx=useMemo(()=>({ink:new InkPass(scene,cam,
      packet.lighting?.environmentInk==='strong' ? {} : {strength:.46,widthNear:1.6,widthFar:.9,creaseScale:.55}),lens:new LensBlur({maxCoC:24,nearScale:1.2}),
    bloom:new BloomEffect({blendFunction:BlendFunction.ADD,intensity:packet.lighting?.bloom ?? BRIGHT_NEUTRAL.bloom,luminanceThreshold:BRIGHT_NEUTRAL.bloomThreshold,mipmapBlur:true}),
    tone:new ToneMappingEffect({mode:ToneMappingMode.NEUTRAL}),grade:new GradeEffect(GRADES[packet.lighting?.preset ?? 'day'],packet.lighting?.gradeAmount ?? GRADE_STRENGTH[packet.lighting?.preset ?? 'day'])}),[cam,scene,packet.lighting]);
  fx.ink.enabled=packet.lighting?.environmentInk!=='none';
  useEffect(()=>()=>{fx.ink.dispose();},[fx]);
  const actorsAt=(f:number)=>motionStatesAt(f,packet.timing),actors=actorsAt(frame);
  const pose=cameraFromPlan(frame,packet.plan,actors,actorsAt);
  // Camera precedes view-dependent posing, visibility, shadows and focus.
  const lighting=lightingAt(frame,packet.timing.events,packet.lighting);
  world.update(0,frame,cam,scene,pose,lighting);
  fx.bloom.intensity=lighting.bloom ?? BRIGHT_NEUTRAL.bloom;
  const support=packet.supportMotion ? actors[packet.supportMotion.actor] : undefined;
  if(packet.supportMotion&&!support)throw new Error('supportMotion names an actor with no motion');
  set.update(frame,packet.timing.events,new THREE.Vector3(...(support?.position??[0,0,0])));
  for (const {id,identity,walker,flame} of cast) {
    flame.rotation.z=.13*Math.sin(frame*.71);
    flame.scale.y=.94+.09*Math.sin(frame*1.22)+.05*Math.sin(frame*.39);
    const state=actors[id];
    if (!state) throw new Error("Author a motion track for cast member "+id);
    const cue=identity.reach;
    const ramp=(first:number,last:number)=>THREE.MathUtils.smoothstep(frame,first,last);
    const t=packet.timing.events;
    const reach=cue ? {...cue,weight:ramp(t[cue.start],t[cue.contact])*(1-ramp(t[cue.release],t[cue.end]))} : undefined;
    const action=identity.reaction;
    const surprise=action ? ramp(t[action.start],t[action.peak])*(1-ramp(t[action.peak],t[action.end])) : 0;
    const bodyPose=walker.update(frame,state.distance,state.position,state.yaw,cam,identity.expression,reach,surprise,state.settle);
    if ([0,8,16,24,32,88,94,102,108,114,124,138,150].includes(frame) && cue) {
      const limb=bodyPose.limbs.find(l=>l.side===cue.side)!;
      const wrist=walker.root.localToWorld(new THREE.Vector3(...limb.hand));
      console.log("CONTACT_OBSERVATION "+JSON.stringify({frame,hand:wrist.toArray(),target:cue.target,
        contacts:world.root.children.filter(o=>o.name==='Foot contact').map(obj=>{
          const m=obj as THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
          m.geometry.computeBoundingBox();
          const bounds=m.geometry.boundingBox!;
          const p=bounds.getCenter(new THREE.Vector3());
          const pixel=p.clone().project(cam);
          return {visible:m.visible,opacity:m.material.opacity,center:p.toArray(),pixel:[(1+pixel.x)*540,(1-pixel.y)*960],size:bounds.getSize(new THREE.Vector3()).toArray()};
        }),reachError:wrist.distanceTo(new THREE.Vector3(...cue.target)),pitch:bodyPose.lean,
        feet:bodyPose.limbs.map(l=>({side:l.side,stance:l.stance,heel:walker.root.localToWorld(new THREE.Vector3(...l.heel)).toArray()})),
        reaction:surprise,keyIntensity:lighting.keyIntensity,fillIntensity:lighting.fillIntensity,bloom:lighting.bloom}));
    }
  }
  noInkFallback(world.root);
  const forward=new THREE.Vector3();cam.getWorldDirection(forward);
  fx.lens.focus=Math.max(.3,new THREE.Vector3(...pose.look).sub(cam.position).dot(forward));fx.lens.cInf=farBlurAt(frame,packet.plan);
  return <><primitive object={world.root} dispose={null}/><EffectComposer multisampling={4}>
    <primitive object={fx.ink} dispose={null}/><primitive object={fx.lens.pre} dispose={null}/><primitive object={fx.lens.main} dispose={null}/>
    <primitive object={fx.bloom} dispose={null}/><primitive object={fx.tone} dispose={null}/><primitive object={fx.grade} dispose={null}/>
  </EffectComposer></>;
}
