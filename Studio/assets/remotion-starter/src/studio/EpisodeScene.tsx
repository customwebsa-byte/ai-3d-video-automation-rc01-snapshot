import React,{useEffect,useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import {useThree} from '@react-three/fiber';
import {EffectComposer} from '@react-three/postprocessing';
import {BloomEffect,BlendFunction,ToneMappingEffect,ToneMappingMode} from 'postprocessing';
import * as THREE from 'three';
import {cameraFromPlan,farBlurAt,focalPointAt,type CameraPlan} from './action-camera';
import {motionStatesAt,translatePoint,type RootAction,type SupportMotion} from './character-action';
import {EpisodeWorld,lightingAt,type EpisodeLighting} from './episode-world';
import {HumanWalker} from './human-walker';
import type {Outfit,Expr,FaceReaction} from '../videos/bridge/toon';
import {EpisodeSet} from './episode-set';
import {BRIGHT_NEUTRAL} from './bright-look';
import {InkPass,noInkFallback} from '../videos/bridge/ink';
import {LensBlur} from '../videos/bridge/lensblur';
import {GradeEffect,GRADES,GRADE_STRENGTH} from '../videos/bridge/grade';

type WorldPoint=[number,number,number];
type ReachCue={side:-1|1;target:WorldPoint;start:string;contact:string;release:string;end:string;
  waypoints?:{at:string;target:WorldPoint;pivot?:WorldPoint}[]};

function reachTargetAt(frame:number,cue:ReachCue,events:Record<string,number>):WorldPoint {
  let first=events[cue.contact],target=cue.target;
  for (const next of cue.waypoints ?? []) {
    const last=events[next.at];
    if (frame<last) {
      const weight=THREE.MathUtils.smoothstep(frame,first,last);
      if (next.pivot) {
        const center=new THREE.Vector3(...next.pivot);
        const from=new THREE.Vector3(...target).sub(center);
        const to=new THREE.Vector3(...next.target).sub(center);
        const axis=new THREE.Vector3().crossVectors(from,to);
        const angle=Math.atan2(axis.length(),from.dot(to));
        return from.applyAxisAngle(axis.normalize(),weight*angle).add(center).toArray();
      }
      return [THREE.MathUtils.lerp(target[0],next.target[0],weight),
        THREE.MathUtils.lerp(target[1],next.target[1],weight),
        THREE.MathUtils.lerp(target[2],next.target[2],weight)];
    }
    first=last;
    target=next.target;
  }
  return target;
}
type PosedEpisodeSet=EpisodeSet & {afterPose?:(frame:number,events:Record<string,number>)=>void};

export type EpisodePacket={preview:boolean;plan:CameraPlan & {topic:string;fps:number};
  timing:{total:number;fps:number;events:Record<string,number>;actions?:RootAction[]};
  lighting?:EpisodeLighting;
  cast?: Record<string,{outfit:Outfit;seed:number;castShadow?:boolean;expression?:Expr;reaction?:{start:string;peak:string;end:string;kind?:FaceReaction};reach?:ReachCue|ReachCue[]}>;
  supportMotion?:SupportMotion};
export function EpisodeScene({packet}:{packet:EpisodePacket}) {
  const frame=useCurrentFrame(),{camera,scene}=useThree(),cam=camera as THREE.PerspectiveCamera;
  const world=useMemo(()=>new EpisodeWorld(packet.lighting?.sunShadow),[packet.lighting?.sunShadow]);
  const cast=useMemo(()=>Object.entries(packet.cast ?? {}).map(([id, identity])=>({
    id, identity, walker:new HumanWalker(world.root,identity.outfit,identity.seed,identity.castShadow)
  })),[packet.cast,world]);
  const set: PosedEpisodeSet = useMemo(() => {
    const walkers = new Map(cast.map(({id, walker}) => [id, walker]));
    return new EpisodeSet(world.root, walkers);
  }, [world, cast]);
  const fx=useMemo(()=>({ink:new InkPass(scene,cam,
      packet.lighting?.environmentInk==='strong' ? {} : {strength:.46,widthNear:1.6,widthFar:.9,creaseScale:.55}),lens:new LensBlur({maxCoC:24,nearScale:1.2}),
    bloom:new BloomEffect({blendFunction:BlendFunction.ADD,intensity:packet.lighting?.bloom ?? BRIGHT_NEUTRAL.bloom,luminanceThreshold:BRIGHT_NEUTRAL.bloomThreshold,mipmapBlur:true}),
    tone:new ToneMappingEffect({mode:ToneMappingMode.NEUTRAL}),grade:new GradeEffect(GRADES[packet.lighting?.preset ?? 'day'],packet.lighting?.gradeAmount ?? GRADE_STRENGTH[packet.lighting?.preset ?? 'day'])}),[cam,scene,packet.lighting]);
  fx.ink.enabled=packet.lighting?.environmentInk!=='none';
  useEffect(()=>()=>{fx.ink.dispose();},[fx]);
  const actorsAt=(f:number)=>motionStatesAt(f,packet.timing,packet.supportMotion),actors=actorsAt(frame);
  const pose=cameraFromPlan(frame,packet.plan,actors,actorsAt);
  // Camera precedes view-dependent posing, visibility, shadows and focus.
  const lighting=lightingAt(frame,packet.timing.events,packet.lighting);
  world.update(0,frame,cam,scene,pose,lighting);
  fx.bloom.intensity=lighting.bloom ?? BRIGHT_NEUTRAL.bloom;
  const support=packet.supportMotion ? actors[packet.supportMotion.actor] : undefined;
  set.update(frame,packet.timing.events,new THREE.Vector3(...(support?.position??[0,0,0])));
  for (const {id,identity,walker} of cast) {
    const state=actors[id];
    if (!state) throw new Error("Author a motion track for cast member "+id);
    const t=packet.timing.events;
    const cue=Array.isArray(identity.reach)
      ? identity.reach.find(({start,end})=>frame>=t[start] && frame<t[end])
      : identity.reach;
    const ramp=(first:number,last:number)=>THREE.MathUtils.smoothstep(frame,first,last);
    const reach=cue ? {side:cue.side,target:reachTargetAt(frame,cue,t),
      weight:ramp(t[cue.start],t[cue.contact])*(1-ramp(t[cue.release],t[cue.end]))} : undefined;
    if(reach && support && packet.supportMotion?.riders?.includes(id)) {
      reach.target=translatePoint(reach.target,support.position);
    }
    const action=identity.reaction;
    const surprise=action ? ramp(t[action.start],t[action.peak])*(1-ramp(t[action.peak],t[action.end])) : 0;
    walker.update(frame,state.distance,state.position,state.yaw,cam,identity.expression,reach,surprise,state.settle,action?.kind,state.standingTurn,state.walkTravel);
  }
  set.afterPose?.(frame,packet.timing.events);
  noInkFallback(world.root);
  const forward=new THREE.Vector3();cam.getWorldDirection(forward);
  const focalPoint=focalPointAt(frame,packet.plan,pose,actors);
  const focusDepth=new THREE.Vector3(...(focalPoint ?? pose.look)).sub(cam.position).dot(forward);
  if (focalPoint && !(focusDepth>0)) throw new Error('Authored focal point is behind the camera at frame '+frame);
  fx.lens.focus=Math.max(.3,focusDepth);
  fx.lens.cInf=farBlurAt(frame,packet.plan);
  return <><primitive object={world.root} dispose={null}/><EffectComposer multisampling={4}>
    <primitive object={fx.ink} dispose={null}/><primitive object={fx.lens.pre} dispose={null}/><primitive object={fx.lens.main} dispose={null}/>
    <primitive object={fx.bloom} dispose={null}/><primitive object={fx.tone} dispose={null}/><primitive object={fx.grade} dispose={null}/>
  </EffectComposer></>;
}
