import React,{useEffect,useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import {useThree,useFrame} from '@react-three/fiber';
import {EffectComposer} from '@react-three/postprocessing';
import {Effect,BloomEffect,BlendFunction,ToneMappingEffect,ToneMappingMode} from 'postprocessing';
import * as THREE from 'three';
import {cameraFromPlan,farBlurAt,type CameraPlan} from './action-camera';
import {motionStatesAt,type RootAction} from './character-action';
import {EpisodeWorld,lightingAt,type EpisodeLighting} from './episode-world';
import {HumanWalker} from './human-walker';
import type {Outfit,Expr} from '../videos/bridge/toon';
import {EpisodeSet,type BellFinish} from './episode-set';
import {BRIGHT_NEUTRAL} from './bright-look';
import {InkPass,NOINK,noInkFallback} from '../videos/bridge/ink';
import {LensBlur} from '../videos/bridge/lensblur';
import {GradeEffect,GRADES,GRADE_STRENGTH} from '../videos/bridge/grade';

export type EpisodePacket={preview:boolean;bellFinish?:BellFinish;plan:CameraPlan & {topic:string;fps:number};
  timing:{total:number;fps:number;events:Record<string,number>;actions?:RootAction[]};
  lighting?:EpisodeLighting;
  cast?: Record<string,{outfit:Outfit;seed:number;castShadow?:boolean;expression?:Expr;reaction?:{start:string;peak:string;end:string};reach?:{side:-1|1;target:[number,number,number];start:string;contact:string;release:string;end:string}}>;
  supportMotion?:{actor:string}};
export function EpisodeScene({packet}:{packet:EpisodePacket}) {
  const frame=useCurrentFrame(),{camera,scene,gl}=useThree(),cam=camera as THREE.PerspectiveCamera;
  const world=useMemo(()=>new EpisodeWorld(packet.lighting?.sunShadow),[packet.lighting?.sunShadow]),set=useMemo(()=>new EpisodeSet(world.root,gl,packet.bellFinish),[world,gl,packet.bellFinish]);
  useFrame(({gl,scene:mountedScene})=>set.reflect(gl,mountedScene),-1);
  useEffect(()=>()=>set.dispose(),[set]);
  const witness=useMemo(()=>{
    const values=[.5,1,2,4];
    const root=new THREE.Group();
    values.forEach((value,i)=>{
      const chip=new THREE.Mesh(new THREE.PlaneGeometry(.087,.12),new THREE.MeshBasicMaterial({color:new THREE.Color(value,value,value),depthTest:false,toneMapped:false}));
      chip.layers.set(NOINK);chip.renderOrder=100;
      chip.position.set((i-1.5)*.107,.10,0);root.add(chip);
    });
    const probe=new Effect('SamplePreToneRGB',`void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor) {
      outputColor=vec4(inputColor.rgb * .25,1.0);
    }`);
    return {root,probe};
  },[]);

  const cast=useMemo(()=>Object.entries(packet.cast ?? {}).map(([id, identity])=>({
    id, identity, walker:new HumanWalker(world.root,identity.outfit,identity.seed,identity.castShadow)
  })),[packet.cast,world]);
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
  for (const {id,identity,walker} of cast) {
    const state=actors[id];
    if (!state) throw new Error("Author a motion track for cast member "+id);
    const cue=identity.reach;
    const ramp=(first:number,last:number)=>THREE.MathUtils.smoothstep(frame,first,last);
    const t=packet.timing.events;
    const reach=cue ? {...cue,weight:ramp(t[cue.start],t[cue.contact])*(1-ramp(t[cue.release],t[cue.end]))} : undefined;
    const action=identity.reaction;
    const surprise=action ? ramp(t[action.start],t[action.peak])*(1-ramp(t[action.peak],t[action.end])) : 0;
    walker.update(frame,state.distance,state.position,state.yaw,cam,identity.expression,reach,surprise,state.settle);
  }
  noInkFallback(world.root);
  const forward=new THREE.Vector3();cam.getWorldDirection(forward);
  witness.root.position.copy(cam.localToWorld(new THREE.Vector3(0,0,-1)));
  witness.root.quaternion.copy(cam.quaternion);
  fx.lens.focus=Math.max(.3,new THREE.Vector3(...pose.look).sub(cam.position).dot(forward));fx.lens.cInf=farBlurAt(frame,packet.plan);
  return <><primitive object={world.root} dispose={null}/><primitive object={witness.root}/><EffectComposer multisampling={4}>
    <primitive object={fx.ink} dispose={null}/><primitive object={fx.lens.pre} dispose={null}/><primitive object={fx.lens.main} dispose={null}/>
    <primitive object={fx.bloom} dispose={null}/><primitive object={witness.probe} dispose={null}/>
  </EffectComposer></>;
}
