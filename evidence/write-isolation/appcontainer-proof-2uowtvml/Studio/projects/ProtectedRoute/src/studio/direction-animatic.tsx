import React from 'react';
import {AbsoluteFill, Composition, getInputProps, registerRoot, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {cameraFromPlan, type CameraPose, type WorldCameraBeat, type CameraPlan} from './action-camera';
import {motionStatesAt,type SupportMotion} from './character-action';
import {animaticCues,type AnimaticAudio} from './animatic-cues';

type Box = {label: string; x: number; y: number; width: number; height: number};
type Beat = {
  start: number; end: number; purpose: string; narration: string;
  camera: {mode: string; from: [number, number, number]; to: [number, number, number]; world?: CameraPose; worldStart?: CameraPose};
  boxes: Box[]; sound: string; music: string;
  worldBoxes?: {label: string; center: [number,number,number]; size: [number,number,number]; actor?: string}[];
};
type Plan = {topic: string; fps: number; total: number; beats: Beat[]; cameraMode?: CameraPlan['cameraMode']};

type PreviewProps = {
  plan: Plan; timing?: Parameters<typeof motionStatesAt>[1]; audio?: AnimaticAudio; supportMotion?: SupportMotion;
};

// This composition previews staging only. Production worlds retain their own appearance.
const Film = ({plan,timing,audio,supportMotion}: PreviewProps) => {
  const frame = useCurrentFrame();
  const beat = plan.beats.find(b => frame >= b.start && frame < b.end);
  if (!beat) throw new Error(`No beat at frame ${frame}`);
  const cues=timing&&audio?animaticCues(frame,timing,audio):null;
  const progress = Math.max(0, Math.min(1, (frame - beat.start) / Math.max(1, beat.end - beat.start - 1)));
  const eased = progress ** 3 * (progress * (progress * 6 - 15) + 10);
  const worldMode=plan.beats.every(b=>b.camera.world);
  const camera = worldMode ? [0,0,1] : beat.camera.from.map((value, index) => value + (beat.camera.to[index] - value) * eased);
  let worldStaging:React.ReactNode=null;
  if(worldMode){
    const actorsAt=timing ? (f:number)=>motionStatesAt(f,timing,supportMotion) : undefined;
    const actors=actorsAt?.(frame) ?? {};
    const pose=cameraFromPlan(frame,plan as unknown as CameraPlan,actors,actorsAt);
    const view=new THREE.PerspectiveCamera(pose.fov,540/960,.04,1500);
    view.position.set(...pose.pos);view.up.set(0,1,0);view.lookAt(...pose.look);view.rotateZ(pose.roll);view.updateMatrixWorld();
    const project=(p:THREE.Vector3)=>{const n=p.clone().applyMatrix4(view.projectionMatrix);return [(n.x+1)*270,(1-n.y)*480];};
    worldStaging=<svg width={540} height={960} viewBox="0 0 540 960" style={{position:'absolute',inset:0}}>
      {(beat.worldBoxes??[]).map((box,index)=>{
        const points=Array.from({length:8},(_,i)=>{
          const offset=box.size.map((v,a)=>v*((i&(1<<a)) ? .5 : -.5)) as [number,number,number];
          const p=new THREE.Vector3(...box.center).add(new THREE.Vector3(...offset));
          if(box.actor){const state=actors[box.actor];if(!state)throw new Error('Missing staging actor motion');p.applyAxisAngle(new THREE.Vector3(0,1,0),state.yaw).add(new THREE.Vector3(...state.position));}
          return view.worldToLocal(p);
        });
        const edges:React.ReactNode[]=[];
        for(let i=0;i<8;i++)for(let a=0;a<3;a++){
          const j=i^(1<<a);if(j<i)continue;
          let p=points[i].clone(),q=points[j].clone();
          if(p.z>=-.04&&q.z>=-.04)continue;
          if(p.z>=-.04)p=p.clone().lerp(q,(-.04-p.z)/(q.z-p.z));
          if(q.z>=-.04)q=q.clone().lerp(p,(-.04-q.z)/(p.z-q.z));
          const x=project(p),y=project(q);
          edges.push(<line key={`${i}-${a}`} x1={x[0]} y1={x[1]} x2={y[0]} y2={y[1]} stroke="#e6b56b" strokeWidth={2}/>);
        }
        const worldCenter=new THREE.Vector3(...box.center);
        if(box.actor){const state=actors[box.actor];worldCenter.applyAxisAngle(new THREE.Vector3(0,1,0),state.yaw).add(new THREE.Vector3(...state.position));}
        const center=view.worldToLocal(worldCenter), label=project(center);
        return <g key={index}>{edges}{center.z<-.04&&label[0]>=0&&label[0]<=540&&label[1]>=0&&label[1]<=960&&<text x={label[0]+5} y={label[1]-8} fill="white" fontSize={18}>{box.label}</text>}</g>;
      })}
    </svg>;
  }
  return <AbsoluteFill style={{background: '#17212d', color: '#f1f4f8', fontFamily: 'Arial'}}>
    {worldStaging}
    <div style={{position: 'absolute', top: 18, left: 20, fontSize: 20}}>{plan.topic} · {(frame / plan.fps).toFixed(2)}s</div>
    <div style={{position: 'absolute', top: 60, left: 20, right: 20, fontSize: 24}}>{beat.purpose}</div>
    {!worldMode&&<div style={{position: 'absolute', inset: '170px 0 230px', overflow: 'hidden'}}>
      {beat.boxes.map((box, index) => <div key={index} style={{
        position: 'absolute', border: '3px solid #e6b56b', display: 'flex', alignItems: 'center', justifyContent: 'center',
        left: 270 + (box.x - camera[0]) * camera[2], top: 240 + (box.y - camera[1]) * camera[2],
        width: box.width * camera[2], height: box.height * camera[2], fontSize: 20,
      }}>{box.label}</div>)}
    </div>}
    <div style={{position: 'absolute', bottom: 145, left: 20, right: 20, fontSize: 24}}>{beat.narration}</div>
    <div style={{position: 'absolute', bottom: 28, left: 20, right: 20, fontSize: 16, lineHeight: 1.35}}>
      <div>{worldMode?'3D staging · ':''}{beat.camera.mode} camera</div>
      {cues?<>
        <div style={{color:cues.active.length?'#ffcf7b':'#f1f4f8'}}>SFX now: {cues.active.map(c=>`${c.id} P${c.priority}`).join(' + ')||'none'} · omitted {cues.omitted}</div>
        <div>Next SFX: {cues.next?`${cues.next.id} @ ${(cues.next.start/plan.fps).toFixed(2)}s`:'none'}</div>
        <div>Music: {cues.music?`${cues.music.identity}${cues.music.intensity===undefined?'':` · target ${cues.music.intensity.toFixed(2)} / bar ${cues.music.barIntensity!.toFixed(2)}`}`:'none'}</div>
        <div>Event: {cues.previousEvent?.[0]??'none'} · next {cues.nextEvent?`${cues.nextEvent[0]} @ ${(cues.nextEvent[1]/plan.fps).toFixed(2)}s`:'end'}</div>
      </>:<><div>{beat.sound}</div><div>{beat.music}</div></>}
    </div>
    <div style={{position: 'absolute', bottom: 0, height: 6, background: '#e6b56b', width: `${frame / plan.total * 100}%`}}/>
  </AbsoluteFill>;
};

const Root = () => {
  const {plan,timing,audio,supportMotion} = getInputProps() as PreviewProps;
  if (!plan || !Number.isFinite(plan.fps) || plan.fps <= 0 || !Number.isInteger(plan.total) || plan.total <= 0) {
    throw new Error('Provide a plan with a positive frame count and frame rate');
  }
  if(audio&&(!timing||audio.fps!==plan.fps))throw new Error('Audio markers need the same frame rate and timing packet');
  let end = 0;
  for (const beat of plan.beats) {
    if (beat.start !== end || beat.end <= beat.start || !beat.purpose || (!beat.camera.world&&(beat.camera.from[2] <= 0 || beat.camera.to[2] <= 0))) throw new Error('Invalid beat coverage or camera');
    end = beat.end;
  }
  if (end !== plan.total) throw new Error('Beats must cover the timeline');
  return <Composition id="DirectionAnimatic" component={Film} defaultProps={{plan,timing,audio,supportMotion}} durationInFrames={plan.total} fps={plan.fps} width={540} height={960}/>;
};
registerRoot(Root);
