import {front,SHOTS,FPS,bridgeState,deckY} from '../../../assets/remotion-starter/src/videos/bridge/story';
import {cameraFromPlan,type CameraPose} from '../../../scripts/action-camera';
type Anchor={event:string;offset?:number};
type Knot=Anchor&{source:number};type ViewKey=Anchor&CameraPose&{followCrowd?:boolean};
type Packet={timing:{events:Record<string,number>;total:number};plan:{beats:Array<{history?:{sourceKnots:Knot[];cameraSegments:Array<{event:string;reason:string;keys:ViewKey[]}>;cutEvents:string[]}}>}};
const at=(a:Anchor,p:Packet)=>{const n=a.event==='end'?p.timing.total:p.timing.events[a.event];if(!Number.isFinite(n))throw new Error('Missing history anchor '+a.event);return n+(a.offset??0);};
export function historyDirection(frame:number,p:Packet){
 const h=p.plan.beats[0].history;if(!h)throw new Error('History direction data missing');
 const knots=h.sourceKnots.map(k=>({...k,frame:at(k,p)}));
 if(knots.some((k,i)=>!Number.isFinite(k.source)||(i>0&&k.frame<=knots[i-1].frame)))throw new Error('History source clock must increase in output time');
 const i=Math.max(0,knots.findLastIndex(k=>k.frame<=frame)),a=knots[i],b=knots[Math.min(i+1,knots.length-1)];
 const u=b.frame>a.frame?Math.max(0,Math.min(1,(frame-a.frame)/(b.frame-a.frame))):0;
 const sourceFrame=a.source+(b.source-a.source)*u;
 const shot=SHOTS.find(s=>sourceFrame>=s.a&&sourceFrame<s.b)??SHOTS[SHOTS.length-1];
 const crowdZ=front(shot.tau(sourceFrame/FPS));
 const segments=h.cameraSegments.map(s=>({...s,start:at(s,p)}));
 const segIndex=Math.max(0,segments.findLastIndex(s=>frame>=s.start)),seg=segments[segIndex],end=segments[segIndex+1]?.start??p.timing.total;
 const beats=seg.keys.map(k=>{const z=k.followCrowd?crowdZ:0;return {start:at(k,p)-seg.start,camera:{world:{pos:[k.pos[0],k.pos[1],k.pos[2]+z] as [number,number,number],look:[k.look[0],k.look[1],k.look[2]+z] as [number,number,number],fov:k.fov,roll:k.roll},travelFrames:22,delayFrames:5}};});
 const camera=cameraFromPlan(frame-seg.start,{total:end-seg.start,beats});
 const e=p.timing.events;
 const label=frame<e.structure?'SIMPLIFIED RECONSTRUCTION · PREVIEW':frame<e.rhythm?'BROUGHTON · 1831':frame>=e.analogy&&frame<e.qualification?'ANALOGY · TIMED PUSHES':frame>=e.loadpath&&frame<e.consequence?'FAILED CONNECTION · LOAD PATH':frame>=e.payoff?'BROKEN FASTENING · SIMPLIFIED':frame>=e.failure?'SIMPLIFIED RECONSTRUCTION':'';
 const bstate=bridgeState(shot.id,sourceFrame/FPS);
 const focus=(frame<p.timing.events.structure || (frame>=p.timing.events.rhythm&&frame<p.timing.events.analogy))?[0,deckY(crowdZ,bstate)+1.55,crowdZ] as [number,number,number]:camera.look;
 return {sourceFrame,camera,focus,label,shotId:shot.id,cuts:h.cutEvents.map(name=>p.timing.events[name])};
}
