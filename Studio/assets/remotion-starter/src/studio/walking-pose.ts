/** Anatomical walking pose in actor-local metres: +X forward, +Y up, Z separates left/right. */
import type {StandingTurn, WalkTravel} from './character-action';

export type Joint = [number,number,number];
export type WalkDimensions = {unitHeadHeight:number;headWidth:number;legs:number;torso:number};
export type WalkLimb = {side:-1|1;hip:Joint;knee:Joint;ankle:Joint;heel:Joint;toe:Joint;shoulder:Joint;elbow:Joint;hand:Joint;stance:boolean};
export function walkingPose(distance:number,dimensions:WalkDimensions,scale=.00216,stride=.65,settle=0,turn?:StandingTurn,walkTravel?:WalkTravel){
 if(![dimensions.unitHeadHeight,dimensions.headWidth,dimensions.legs,dimensions.torso,scale].every(x=>Number.isFinite(x)&&x>0))throw new Error('Walking dimensions must be finite and positive');
 if(!Number.isFinite(distance)||distance<0||!Number.isFinite(stride)||stride<=0)throw new Error('Walking needs a finite travelled distance and positive stride');
 const HH=dimensions.unitHeadHeight*scale,W=dimensions.headWidth*scale,ankY=4*(W/100),legLength=(dimensions.legs+.12)*HH-ankY;
 const step=370*scale*stride;if(step/2>=legLength*.65)throw new Error('Stride exceeds the reachable walking range');
 const cycle=distance/(2*step),phase=cycle%1,tau=2*Math.PI;
 const foot=(shift:number)=>{const c=(cycle+shift)%1;if(c<.5){const s=c*2;return {x:step/2-step*s,h:0,stance:true,s,pitch:0};}const s=(c-.5)*2;return {x:-step/2+step*s-step/(2*Math.PI)*Math.sin(tau*s),h:.035*Math.sin(Math.PI*s),stance:false,s,pitch:.16*Math.sin(tau*s)};};
 const feet=[{...foot(0),z:.075,yaw:0},{...foot(.5),z:-.075,yaw:0}];
 const recovery=Math.max(0,Math.min(1,settle));
 const support=feet.find(f=>f.stance)!;
 const free=feet.find(f=>!f.stance)!;
 if(walkTravel) {
   // The same mark serves as one swing's destination and the next stance's plant.
   const touchdown=(at:number,side:number)=>{
     const {yaw}=walkTravel.sample(at);
     const [x,y,z]=walkTravel.sample(at+step/2).position;
     return {x:x+side*Math.sin(yaw),h:y,z:z+side*Math.cos(yaw),yaw};
   };
   const blend=(a:number,b:number,u:number)=>a+(b-a)*u;
   const turnBetween=(a:number,b:number,u:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u;
   for(const f of feet) {
     const contact=distance-step*(f.s+(f.stance?0:1));
     const envelope=f.stance?0:Math.sin(Math.PI*f.s);
     const first=touchdown(contact,f.z);
     const last=f.stance?first:touchdown(contact+2*step,f.z);
     const u=f.stance?0:f.s*f.s*(3-2*f.s);
     f.x=blend(first.x,last.x,u);
     f.z=blend(first.z,last.z,u);
     f.yaw=turnBetween(first.yaw,last.yaw,u);
     f.h=blend(first.h,last.h,u)+.035*envelope*envelope;
   }
   if(recovery>0) {
     if(walkTravel.beforeStart) {
       const lateral=free===feet[0]?.075:-.075;
       free.x=blend(free.x,.42*support.x,recovery);
       free.z=blend(free.z,lateral,recovery);
       free.h=free.h*(1-recovery);
       free.yaw=turnBetween(free.yaw,0,recovery);
       free.pitch*=1-recovery;
     } else {
       // Land the free foot before moving the weight-bearing foot into the settled stance.
       const restX=foot(support===feet[0]?0:.5).x;
       for(const f of [free,support]) {
         const u=Math.max(0,Math.min(1,2*recovery-(f===support?1:0)));
         if(u===0) continue;
         const amount=u*u*(3-2*u);
         f.x=blend(f.x,restX*(f===support?1:.42),amount);
         f.z=blend(f.z,f===feet[0]?.075:-.075,amount);
         f.h=blend(f.h,0,amount)+.035*Math.sin(Math.PI*amount);
         f.yaw=turnBetween(f.yaw,0,amount);
         f.pitch*=1-amount;
         f.stance=u===1;
       }
     }
   }
 } else if(recovery>0) {
   // Keep the weight-bearing foot fixed. Finish the swing with a short placement step.
   const restingX=.42*support.x;
   free.x+=(restingX-free.x)*recovery;
   free.h=free.h*(1-recovery)+.035*Math.sin(Math.PI*recovery);
   free.pitch*=1-recovery;
 }
 let hipX=recovery*.55*(feet[0].x+feet[1].x)/2,hipZ=0;
 const turning=!!turn && turn.progress>0 && turn.progress<1;
 if(turning) {
   // Each pair of steps turns through at most a quarter-circle. Keep the other boot on its mark.
   const sections=Math.ceil(Math.abs(turn.angle)/(Math.PI/2));
   const position=turn.progress*sections,section=Math.floor(position);
   const half=(position-section)*2;
   const firstFoot=turn.angle>0 ? 0 : 1;
   const swing=half<1 ? firstFoot : 1-firstFoot;
   const local=half<1 ? half : half-1;
   const travel=local*local*(3-2*local);
   const lift=Math.sin(Math.PI*local)**2;
   for(const [i,f] of feet.entries()) {
     const amount=i===swing ? travel : half<1 ? 0 : 1;
     f.yaw=turn.angle*((section+amount)/sections-turn.progress);
     const c=Math.cos(f.yaw),s=Math.sin(f.yaw),x=f.x;
     f.x=x*c+f.z*s;
     f.z=-x*s+f.z*c;
     f.stance=i!==swing || lift<1e-10;
     f.h=i===swing ? .045*lift : 0;
     f.pitch=0;
   }
   const plant=feet[1-swing],shift=.26*lift;
   hipX+=(plant.x-hipX)*shift;
   hipZ=plant.z*shift;
 }
 const spatialLegs=turning||!!walkTravel;
 const contactHeight=ankY+Math.sqrt(legLength*legLength-(step/2)**2)*.995;
 const passingHeight=ankY+legLength*.997;
 const walkHeight=contactHeight+(passingHeight-contactHeight)*Math.sin(tau*phase)**2;
 const restHeight=ankY+legLength*.996;
 const preferredHeight=walkHeight+(restHeight-walkHeight)*recovery;
 // Respect both ankle positions as the swing foot lowers during the stop.
 const ceiling=feet.map((f,i)=>ankY+f.h+Math.sqrt(legLength*legLength-(f.x-hipX)**2
   -(spatialLegs ? (f.z-hipZ-(i===0?.075:-.075))**2 : 0)));
 const hipHeight=Math.min(preferredHeight,...ceiling);
 const lean=(1.5+Math.cos(2*tau*phase))*(1-recovery) *Math.PI/180;
 const upper= .475*HH,lower=upper,shoulderHeight=.91*HH,abduction=.05,upperSag=Math.sqrt(upper*upper-abduction*abduction);
 const torsoRotate=([x,y,z]:Joint):Joint=>[hipX+x*Math.cos(lean)+y*Math.sin(lean),hipHeight-x*Math.sin(lean)+y*Math.cos(lean),z+hipZ];
 const limbs:WalkLimb[]=feet.map((f,i)=>{
  const side=(i===0?1:-1) as -1|1,z=side*.075,hip:Joint=[hipX,hipHeight,z+hipZ],ankle:Joint=[f.x,ankY+f.h,f.z];
  const dx=ankle[0]-hipX,dy=ankle[1]-hipHeight,dz=ankle[2]-hip[2],l=legLength/2;
  const distance=spatialLegs ? Math.hypot(dx,dy,dz) : Math.hypot(dx,dy);
  if(distance>2*l+1e-8)throw new Error('Unreachable ankle');
  let knee:Joint;
  if(spatialLegs) {
   // Bend toward the projection of actor forward onto the plane perpendicular to the leg.
   const [x,y,z]=[dx/distance,dy/distance,dz/distance];
   const forward=[1-x*x,-x*y,-x*z];
   const height=Math.sqrt(Math.max(0,l*l-distance*distance/4))/Math.hypot(...forward);
   knee=hip.map((value,axis)=>(value+ankle[axis])/2+forward[axis]*height) as Joint;
  } else {
   const a=Math.atan2(dy,dx)+Math.acos(Math.max(-1,Math.min(1,distance/(2*l))));
   knee=[hipX+l*Math.cos(a),hipHeight+l*Math.sin(a),z];
  }
  const shoulder:Joint=[0,shoulderHeight,side*.205];
  const swing=-Math.cos(tau*(phase+(i===0?0:.5)))*18*(1-recovery)*Math.PI/180;
  const flex=(12+(11+4*Math.cos(tau*(phase+(i===0?0:.5))))*(1-recovery))*Math.PI/180;
  const elbow:Joint=[upperSag*Math.sin(swing),shoulderHeight-upperSag*Math.cos(swing),side*.255];
  const hand:Joint=[elbow[0]+lower*Math.sin(swing+flex),elbow[1]-lower*Math.cos(swing+flex),side*.255];
  const cos=Math.cos(f.pitch),sin=Math.sin(f.pitch),c=Math.cos(f.yaw),s=Math.sin(f.yaw);
  const heel:Joint=[f.x-.015*cos*c,ankY+f.h-.015*sin,f.z+.015*cos*s];
  const toe:Joint=[f.x+.066*cos*c,ankY+f.h+.066*sin,f.z-.066*cos*s];
  return {side,hip,knee,ankle,heel,toe,shoulder:torsoRotate(shoulder),elbow:torsoRotate(elbow),hand:torsoRotate(hand),stance:f.stance||(!turning&&recovery===1)};
 });
 return {phase,hipHeight,hipX,hipZ,restHipHeight:(dimensions.legs+.12)*HH,lean,legBoneLength:legLength/2,upperArmLength:upper,forearmLength:lower,limbs};
}
