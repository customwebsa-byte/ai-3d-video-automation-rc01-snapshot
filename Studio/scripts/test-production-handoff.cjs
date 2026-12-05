/* Read-only legacy parity, authored inspection boundaries, projection and actual set geometry checks. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const req=createRequire(path.join(root,'assets/remotion-starter/package.json')),ts=req('typescript'),THREE=req('three');
const cache=new Map();
function load(file){
 file=path.resolve(file);if(!path.extname(file))file+='.ts';if(cache.has(file))return cache.get(file).exports;
 if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
 const m={exports:{}};cache.set(file,m);
 const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2023,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
 Function('module','exports','require',js)(m,m.exports,s=>s.startsWith('.')?load(path.resolve(path.dirname(file),s)):req(s));return m.exports;
}
const json=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const current=load(path.join(root,'scripts/action-camera.ts')),old=load(path.join(root,'archives/c7c9ca5eb670/scripts/action-camera.ts'));
const motion=load(path.join(root,'scripts/character-action.ts'));
const report={legacy:{},inspection:{},geometry:{},scope:'Computational checks. No rendered-motion, listening or audience acceptance is implied.'};
function runStats(get,total){let previous,same=0,start=0,longest=[0,0];const values=[];
 for(let f=0;f<total;f++){const p=get(f),key=JSON.stringify([p.pos,p.look,p.fov,p.roll]);values.push(key);if(key===previous)same++;else start=f;if(f-start>longest[1]-longest[0])longest=[start,f];previous=key;}
 return {same,longest,seconds:(longest[1]-longest[0])/30,values};
}
for(const topic of ['mechanism','ocean','history','unusual','scale']){
 const dir='direction-regression/'+topic+'/',packet=json('fixtures/'+dir+'src/'+(topic==='unusual'?'direction.json':'direction-preview.json'));
 let a,b;
 if(topic==='mechanism'){
  a=f=>load(path.join(root,'archives/c7c9ca5eb670/projects/'+dir+'timeline.ts')).mechanismCamera(f,packet.timing);
  b=f=>load(path.join(root,'fixtures/'+dir+'timeline.ts')).mechanismCamera(f,packet.timing);
 }else if(topic==='history'){
  a=f=>load(path.join(root,'archives/c7c9ca5eb670/projects/'+dir+'timeline.ts')).historyDirection(f,packet).camera;
  b=f=>load(path.join(root,'fixtures/'+dir+'timeline.ts')).historyDirection(f,packet).camera;
 }else{
  const actors=f=>motion.motionStatesAt(f,packet.timing);
  a=f=>old.cameraFromPlan(f,packet.plan,actors(f));b=f=>current.cameraFromPlan(f,packet.plan,actors(f));
 }
 const before=runStats(a,packet.timing.total),after=runStats(b,packet.timing.total);assert.deepEqual(after.values,before.values,topic+' legacy changed');
 report.legacy[topic]={frames:packet.timing.total,identical:true,same:after.same,longest:after.longest,seconds:after.seconds};
}
const pose=x=>({pos:[x,2,8],look:[0,1,0],fov:45,roll:0});
const plan={total:181,cameraMode:'inspection-v1',beats:[
 {start:0,camera:{world:pose(0),inspectionTarget:'control',departure:{frame:93,pose:pose(1)}}},
 {start:120,camera:{world:pose(3),inspectionTarget:'control consequence',departure:{frame:180,pose:pose(4)}}}]};
const get=f=>current.cameraFromPlan(f,plan);
for(const f of [0,1,92,93,94,119,120,121,179,180])assert.ok([...get(f).pos,...get(f).look,get(f).fov,get(f).roll].every(Number.isFinite));
assert.deepEqual(get(93),pose(1));assert.deepEqual(get(120),pose(3));assert.deepEqual(get(180),pose(4));
const ordered=Array.from({length:181},(_,f)=>get(f));
for(const f of [180,93,1,120,0,94,92,119,40])assert.deepEqual(get(f),ordered[f]);
const bad=structuredClone(plan);bad.beats[0].camera.departure.frame=121;assert.throws(()=>current.cameraFromPlan(2,bad));
const short=structuredClone(plan);short.total=8;short.beats[0].camera.departure.frame=2;short.beats[1].start=4;short.beats[1].camera.departure.frame=7;
for(let f=0;f<8;f++)assert.ok(current.cameraFromPlan(f,short).pos.every(Number.isFinite));
const follow=structuredClone(plan);follow.beats[0].camera.followActor='walker';follow.beats[0].camera.orbitWithActor=true;
const actorsAt=f=>({walker:{position:[f/30,0,0],yaw:f/100}});
assert.throws(()=>current.cameraFromPlan(94,follow,{}));
const fp=f=>current.cameraFromPlan(f,follow,actorsAt(f),actorsAt);
const transform=(p,f)=>{const s=actorsAt(f).walker,c=Math.cos(s.yaw),z=Math.sin(s.yaw);return {pos:[p.pos[0]*c+p.pos[2]*z+s.position[0],p.pos[1],-p.pos[0]*z+p.pos[2]*c],look:[p.look[0]*c+p.look[2]*z+s.position[0],p.look[1],-p.look[0]*z+p.look[2]*c],fov:p.fov,roll:p.roll};};
assert.deepEqual(fp(93),transform(pose(1),93));assert.deepEqual(fp(120),pose(3));
for(const f of [119,94,0,120,93])assert.deepEqual(fp(f),current.cameraFromPlan(f,follow,actorsAt(f),actorsAt));
// At a continuous release or pickup, the moving frame of reference carries camera velocity.
const delta=(p,q)=>p.pos.map((x,i)=>x-q.pos[i]);
const velocityBreak=(fn,f)=>Math.hypot(...delta(fn(f+1),fn(f)).map((x,i)=>x-delta(fn(f),fn(f-1))[i]));
assert.ok(velocityBreak(fp,93)<.015,'tracking speed dropped at release');
const pickup=structuredClone(plan);pickup.beats[1].camera.followActor='walker';
const enter=f=>current.cameraFromPlan(f,pickup,actorsAt(f),actorsAt);
assert.ok(velocityBreak(enter,120)<.015,'tracking speed jumped at pickup');
report.inspection.trackingVelocity={releaseChange:velocityBreak(fp,93),pickupChange:velocityBreak(enter,120)};
const cut=structuredClone(plan);cut.beats[1].camera.cut=true;
assert.deepEqual(current.cameraFromPlan(119,cut),pose(1));assert.deepEqual(current.cameraFromPlan(120,cut),pose(3));
report.inspection.boundaries={opening:true,arrivalDepartureHandoff:true,shortBeat:true,randomAccess:true,followToWorld:true,cuts:true,invalidDepartureRejected:true};
const flowing=structuredClone(plan);
flowing.cameraMode='inspection-v2';
const fluid=f=>current.cameraFromPlan(f,flowing);
const epsilon=.001;
const rate=(fn,f)=>Math.hypot(...delta(fn(f+epsilon),fn(f-epsilon)))/(2*epsilon);
const speeds=[93,120].map(frame=>{
 assert.deepEqual(fluid(frame),get(frame));
 const oneSided=(a,b)=>delta(fluid(b),fluid(a)).map(v=>v/epsilon);
 assert.ok(Math.hypot(...oneSided(frame,frame+epsilon).map((v,i)=>v-oneSided(frame-epsilon,frame)[i]))<.0001);
 assert.ok(rate(fluid,frame)>.01);
 return {frame,old:rate(get,frame),current:rate(fluid,frame)};
});
const held=structuredClone(flowing);
held.beats[0].camera.departure.pose=held.beats[0].camera.world;
held.beats[0].camera.holdReason='Compare a motionless control while its indicator changes';
for (const f of [0,40,92,93])assert.deepEqual(current.cameraFromPlan(f,held),pose(0));
const fluidCut=structuredClone(cut);
fluidCut.cameraMode='inspection-v2';
assert.deepEqual(current.cameraFromPlan(119,fluidCut),pose(1));
assert.deepEqual(current.cameraFromPlan(120,fluidCut),pose(3));
const orbitPlan={cameraMode:'inspection-v2',total:91,beats:[{start:0,camera:{
 world:{pos:[0,1,2],look:[0,1,0],fov:40,roll:0},inspectionTarget:'See the opposite side',
 inspectionPath:'orbit',departure:{frame:90,pose:{pos:[2,1,0],look:[0,1,0],fov:40,roll:0}}
}}]};
const orbitError=Math.max(...Array.from({length:91},(_,i)=>{
 const p=current.cameraFromPlan(i,orbitPlan).pos;
 return Math.abs(Math.hypot(p[0],p[2])-2);
}));
assert.ok(orbitError<.01,'orbital inspection drift exceeds 1 cm at 2 m radius');
const mixed=structuredClone(follow);
mixed.cameraMode='inspection-v2';
const mixedAt=f=>current.cameraFromPlan(f,mixed,actorsAt(f),actorsAt);
assert.deepEqual(mixedAt(93),fp(93));
assert.deepEqual(mixedAt(120),fp(120));
assert.ok(velocityBreak(mixedAt,93)<.015);
for(const f of [180,93,1,120,0,94,92,119,40]) {
 const expected=fluid(f);
 fluid((f+30)%181);
 assert.deepEqual(fluid(f),expected);
}
report.inspection.continuous={speeds,orbitError,held:true,cut:true,mixedSpace:true,randomAccess:true};
// Matched new packets keep the original narration and ratio geometry; camera changes remain unreviewed visually.
for(const topic of ['scale','mechanism']){
 const packet=json('fixtures/direction-regression/'+topic+'/inspection-packet.json');
 const fn=topic==='mechanism'?f=>load(path.join(root,'fixtures/direction-regression/mechanism/timeline.ts')).mechanismCamera(f,packet.timing,packet.plan):f=>current.cameraFromPlan(f,packet.plan);
 const stats=runStats(fn,packet.timing.total);delete stats.values;
 const landmarks=topic==='scale'?[[0,.15,0],[16-13.08,.15,0],[16+13.08,.15,0]]:[[0,7.05,-22],[.3,6.45,-22]];
 const frames=topic==='scale'?[1381,1500,1685,1686,packet.timing.total-1]:[0,369,552,packet.timing.total-1];
 const projections=frames.map(f=>{const p=fn(f),c=new THREE.PerspectiveCamera(p.fov,540/960,.04,600);c.position.set(...p.pos);c.lookAt(...p.look);c.rotateZ(p.roll);c.updateMatrixWorld();return {frame:f,points:landmarks.map(v=>new THREE.Vector3(...v).project(c).toArray())};});
 if(topic==='scale')for(const s of projections)for(const v of s.points)assert.ok(Math.abs(v[0])<1&&Math.abs(v[1])<1&&v[2]<1,'closing scale landmark clipped');
 report.inspection[topic]={...stats,projections,visualAcceptance:'awaiting rendered review'};
}
const {createLayout,inspectView}=load(path.join(root,'assets/remotion-starter/src/studio/set-layout.ts'));
const layout=createLayout(),sample=json('assets/remotion-starter/src/episode.json').packet;
let minMotion=Infinity;const grip=new THREE.Vector3(.3672,.7884,.025),hits=[];
for(let f=0;f<sample.plan.total;f++){
 const p=current.cameraFromPlan(f,sample.plan),c=new THREE.PerspectiveCamera(p.fov,540/960,.04,600);
 c.position.set(...p.pos);c.lookAt(...p.look);c.rotateZ(p.roll);c.updateMatrixWorld();layout.root.updateMatrixWorld(true);
 const result=inspectView(c,layout.solids,grip,['indicator']);
 if(result.penetrations.length||result.occluders.length||!result.visible)hits.push({frame:f,...result});
}
assert.deepEqual(hits,[],'layout corridor or grip sightline blocked');
// Prove the checks reject a lens inside geometry and an intervening actual mesh.
const c=new THREE.PerspectiveCamera(45,540/960,.04,600);c.position.set(0,1.5,-3);c.lookAt(0,1,0);
assert.ok(inspectView(c,layout.solids,grip).penetrations.includes('back wall'));
c.position.set(0,1,5);c.lookAt(0,1,0);const blocker=new THREE.Mesh(new THREE.BoxGeometry(2,2,.2),new THREE.MeshBasicMaterial());blocker.position.set(0,1,2);
assert.ok(inspectView(c,[blocker],new THREE.Vector3(0,1,0)).occluders.length);
// Parent transforms preserve a foot and grip on a translating and rotating support.
layout.support.position.set(.4,.1,.2);layout.support.rotation.y=.4;layout.root.updateMatrixWorld(true);
const foot=layout.support.localToWorld(new THREE.Vector3(0,0,0));
assert.ok(Math.abs(foot.y-.1)<1e-12);
report.geometry={framesSwept:sample.plan.total,gripSightlineClear:true,nearCornersChecked:true,penetrationAndOcclusionFailuresDetected:true,sharedSupportTransform:true};
// Inspect opposite sides of a subject without cutting through its center.
const arcPlan = {total:61,cameraMode:'inspection-v1',beats:[{start:0,camera:{
  world:{pos:[0,1,3],look:[0,1,0],fov:42,roll:0},
  departure:{frame:60,pose:{pos:[3,1,0],look:[0,1,0],fov:42,roll:0}},
  inspectionTarget:'working side',inspectionPath:'orbit',farBlurPx:10}}]};
for (let f=0;f<=60;f++) {
 const camera=current.cameraFromPlan(f,arcPlan);
 assert.ok(Math.abs(Math.hypot(camera.pos[0],camera.pos[2])-3)<1e-8);
 assert.equal(current.farBlurAt(f,arcPlan),10);
}
report.inspection.circularRadiusVerified=true;
const supportTiming={
 events:{step:10,stop:30,depart:0,arrive:40},
 actions:[
  {actor:'worker',contact:'step',effect:'stop',motion:{kind:'linear',from:[0,0,.2],to:[1,0,.2]}},
  {actor:'deck',contact:'depart',effect:'arrive',motion:{kind:'linear',from:[0,.2,0],to:[2,.6,1]}},
 ],
};
const supportMotion={actor:'deck',riders:['worker']};
const supported=f=>motion.motionStatesAt(f,supportTiming,supportMotion);
const rider=supported(20).worker;
assert.deepEqual(rider.position,[1.5,.4,.7]);
assert.equal(rider.distance,motion.motionStatesAt(20,supportTiming).worker.distance);
supported(35);
supported(5);
assert.deepEqual(supported(20).worker,rider);
report.geometry.movingSupportPreservesLocalGait=true;
const blinkSamples = seed => Array.from({length:240},(_,frame)=>motion.blinkClosureAt(frame,seed));
const courierBlink=blinkSamples(32), keeperBlink=blinkSamples(61);
const closureFrames=sequence=>sequence.flatMap((value,frame)=>value===1?[frame]:[]);
assert.deepEqual(closureFrames(courierBlink),[0,115,230]);
assert.deepEqual(closureFrames(keeperBlink),[51,172]);
for (const sequence of [courierBlink,keeperBlink]) {
 assert.ok(sequence.every((n,i)=>n>=0&&n<=1&&(i===0||Math.abs(n-sequence[i-1])<=.5)));
}
report.geometry.sampledBlinkClosureFrames={courier:closureFrames(courierBlink),keeper:closureFrames(keeperBlink)};
const starter=path.join(root,'assets/remotion-starter/src');
const {walkingPose}=load(path.join(starter,'studio/walking-pose.ts'));
const {humanDimensions}=load(path.join(starter,'videos/bridge/toon.ts'));
const separation=(a,b)=>Math.hypot(...a.map((value,i)=>value-b[i]));
let standingPoses=0;
for (const build of ['reference','compact','adult','stout','kid']) {
 for (const seed of [2,19,32,61]) {
  const dimensions=humanDimensions({build},seed);
  for(let n=0;n<=205;n++) {
   const distance=n*.005;
   const moving=walkingPose(distance,dimensions);
   const carrier=moving.limbs.findIndex(limb=>limb.stance);
   for (const blend of [.25,.5,.75,1]) {
    const pose=walkingPose(distance,dimensions,undefined,undefined,blend);
    assert.deepEqual(pose.limbs[carrier].heel,moving.limbs[carrier].heel);
    assert.deepEqual(pose.limbs[carrier].toe,moving.limbs[carrier].toe);
    for (const leg of pose.limbs) {
     assert.ok(Math.abs(separation(leg.hip,leg.knee)-pose.legBoneLength)<1e-7);
     assert.ok(Math.abs(separation(leg.knee,leg.ankle)-pose.legBoneLength)<1e-7);
    }
    if (blend===1) {
     assert.ok(pose.limbs.every(limb=>limb.stance));
     assert.ok(Math.abs(pose.limbs[0].heel[0]-pose.limbs[1].heel[0])<.152);
    }
    standingPoses++;
   }
  }
 }
}
report.geometry.recoveryPosesChecked=standingPoses;

// Explicit root holds preserve an idle pose and leave the real gait recovery intact.
const hold=(from,yaw,contact,effect)=>({actor:'worker',contact,effect,
 motion:{kind:'linear',from,to:from,fromYaw:yaw,toYaw:yaw}});
const step={actor:'worker',contact:'walkStart',effect:'walkEnd',
 motion:{kind:'linear',from:[1,0,2],to:[2,0,2],fromYaw:.4,toYaw:.6}};
const events={idleStart:2,idleEnd:8,walkStart:10,walkEnd:30,holdStart:30,holdEnd:46,secondStart:46,secondEnd:62};
const firstHold=hold(step.motion.from,.4,'idleStart','idleEnd');
const endHold=hold(step.motion.to,.6,'holdStart','holdEnd');
const secondHold=hold(step.motion.to,.6,'secondStart','secondEnd');
const standing=f=>motion.motionStatesAt(f,{events,actions:[endHold,secondHold]}).worker;
const dims=humanDimensions({build:'reference'},17);
function poseAt(state) {
 return walkingPose(state.distance,dims,undefined,undefined,state.settle,state.standingTurn,state.walkTravel);
}
for (let frame=1;frame<=68;frame++) {
 assert.deepEqual(standing(frame),standing(0));
 const bare=motion.motionStatesAt(frame,{events,actions:[step]}).worker;
 const withHolds=motion.motionStatesAt(frame,{events,actions:[firstHold,step,endHold,secondHold]}).worker;
 assert.deepEqual(withHolds.position,bare.position);
 assert.deepEqual(poseAt(withHolds),poseAt(bare));
}
const turned={actor:'worker',contact:'walkStart',effect:'walkEnd',
 motion:{kind:'linear',from:[2,0,2],to:[2,0,2],fromYaw:.4,toYaw:.6}};
const postTurn=motion.motionStatesAt(31,{events,actions:[turned,endHold,secondHold]}).worker;
assert.deepEqual(poseAt(postTurn),poseAt(standing(31)));
report.geometry.stationaryHoldFramesChecked=68;
console.log(JSON.stringify(report,null,2));
