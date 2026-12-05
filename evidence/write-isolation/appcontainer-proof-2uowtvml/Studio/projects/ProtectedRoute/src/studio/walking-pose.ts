/** Anatomical walking pose in actor-local metres: +X forward, +Y up, Z separates left/right. */
export type Joint = [number,number,number];
export type WalkDimensions = {unitHeadHeight:number;headWidth:number;legs:number;torso:number};
export type WalkLimb = {side:-1|1;hip:Joint;knee:Joint;ankle:Joint;heel:Joint;toe:Joint;shoulder:Joint;elbow:Joint;hand:Joint;stance:boolean};
export function walkingPose(distance:number,dimensions:WalkDimensions,scale=.00216,stride=.65,settle=0){
 if(![dimensions.unitHeadHeight,dimensions.headWidth,dimensions.legs,dimensions.torso,scale].every(x=>Number.isFinite(x)&&x>0))throw new Error('Walking dimensions must be finite and positive');
 if(!Number.isFinite(distance)||distance<0||!Number.isFinite(stride)||stride<=0)throw new Error('Walking needs a finite travelled distance and positive stride');
 const HH=dimensions.unitHeadHeight*scale,W=dimensions.headWidth*scale,ankY=4*(W/100),legLength=(dimensions.legs+.12)*HH-ankY;
 const step=370*scale*stride;if(step/2>=legLength*.65)throw new Error('Stride exceeds the reachable walking range');
 const cycle=distance/(2*step),phase=cycle%1,tau=2*Math.PI;
 const foot=(shift:number)=>{const c=(cycle+shift)%1;if(c<.5){const s=c*2;return {x:step/2-step*s,h:0,stance:true,s,pitch:0};}const s=(c-.5)*2;return {x:-step/2+step*s-step/(2*Math.PI)*Math.sin(tau*s),h:.035*Math.sin(Math.PI*s),stance:false,s,pitch:.16*Math.sin(tau*s)};};
 const feet=[foot(0),foot(.5)];
 const recovery=Math.max(0,Math.min(1,settle));
 const support=feet.find(f=>f.stance)!;
 const free=feet.find(f=>!f.stance)!;
 if(recovery>0) {
   // Keep the weight-bearing foot fixed. Finish the swing with a short placement step.
   const restingX=.42*support.x;
   free.x+=(restingX-free.x)*recovery;
   free.h=free.h*(1-recovery)+.035*Math.sin(Math.PI*recovery);
   free.pitch*=1-recovery;
 }
 const hipX=recovery*.55*(feet[0].x+feet[1].x)/2;
 const contactHeight=ankY+Math.sqrt(legLength*legLength-(step/2)**2)*.995;
 const passingHeight=ankY+legLength*.997;
 const walkHeight=contactHeight+(passingHeight-contactHeight)*Math.sin(tau*phase)**2;
 const restHeight=ankY+legLength*.996;
 const preferredHeight=walkHeight+(restHeight-walkHeight)*recovery;
 // Respect both ankle positions as the swing foot lowers during the stop.
 const ceiling=feet.map(f=>ankY+f.h+Math.sqrt(legLength*legLength-(f.x-hipX)**2));
 const hipHeight=Math.min(preferredHeight,...ceiling);
 const lean=(1.5+Math.cos(2*tau*phase))*(1-recovery) *Math.PI/180;
 const upper= .475*HH,lower=upper,shoulderHeight=.91*HH,abduction=.05,upperSag=Math.sqrt(upper*upper-abduction*abduction);
 const torsoRotate=([x,y,z]:Joint):Joint=>[hipX+x*Math.cos(lean)+y*Math.sin(lean),hipHeight-x*Math.sin(lean)+y*Math.cos(lean),z];
 const limbs:WalkLimb[]=feet.map((f,i)=>{
  const side=(i===0?1:-1) as -1|1,z=side*.075,hip:Joint=[hipX,hipHeight,z],ankle:Joint=[f.x,ankY+f.h,z];
  const dx=ankle[0]-hipX,dy=ankle[1]-hipHeight,d=Math.hypot(dx,dy),l=legLength/2;
  if(d>2*l+1e-8)throw new Error('Unreachable ankle');
  const a=Math.atan2(dy,dx)+Math.acos(Math.max(-1,Math.min(1,d/(2*l))));
  const knee:Joint=[hipX+l*Math.cos(a),hipHeight+l*Math.sin(a),z];
  const shoulder:Joint=[0,shoulderHeight,side*.205];
  const swing=-Math.cos(tau*(phase+(i===0?0:.5)))*18*(1-recovery)*Math.PI/180;
  const flex=(12+(11+4*Math.cos(tau*(phase+(i===0?0:.5))))*(1-recovery))*Math.PI/180;
  const elbow:Joint=[upperSag*Math.sin(swing),shoulderHeight-upperSag*Math.cos(swing),side*.255];
  const hand:Joint=[elbow[0]+lower*Math.sin(swing+flex),elbow[1]-lower*Math.cos(swing+flex),side*.255];
  const heel:Joint=[f.x-.015*Math.cos(f.pitch),ankY+f.h-.015*Math.sin(f.pitch),z];
  const toe:Joint=[f.x+.066*Math.cos(f.pitch),ankY+f.h+.066*Math.sin(f.pitch),z];
  return {side,hip,knee,ankle,heel,toe,shoulder:torsoRotate(shoulder),elbow:torsoRotate(elbow),hand:torsoRotate(hand),stance:f.stance||recovery===1};
 });
 return {phase,hipHeight,hipX,restHipHeight:(dimensions.legs+.12)*HH,lean,legBoneLength:legLength/2,upperArmLength:upper,forearmLength:lower,limbs};
}
