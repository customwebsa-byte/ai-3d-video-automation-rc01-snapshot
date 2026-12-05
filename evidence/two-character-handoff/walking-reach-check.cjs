const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const [starter,proof]=process.argv.slice(2);
const ts=require(path.join(starter,'node_modules/typescript'));
const compile=(source)=>{
  const code=ts.transpileModule(fs.readFileSync(source,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  const loaded={exports:{}};
  new Function('module','exports',code)(loaded,loaded.exports);
  return loaded.exports;
};
const previous=compile(path.join(proof,'walking-pose-before.ts')).walkingPose;
const current=compile(path.join(starter,'src/studio/walking-pose.ts')).walkingPose;
const humanDimensions=compile(path.join(starter,'src/videos/bridge/toon.ts')).humanDimensions;
const {cast}=JSON.parse(fs.readFileSync(path.join(proof,'direction.json'),'utf8'));
const measure=(f,dim,distance,settle)=>f(distance,dim,.00216,.65,settle);
const failing=humanDimensions(cast.courier.outfit,cast.courier.seed);
assert.throws(()=>measure(previous,failing,.98,.84375), /Unreachable ankle/);
measure(current,failing,.98,.84375);
let poseCount=0, oldRejected=0, maxHeightChange=0;
for(const build of ['reference','compact','adult','stout','kid']) {
  for(const seed of [2,19,32,61]) {
    const dim=humanDimensions({build},seed);
    for(let step=0;step<=1050;step++) {
      for(const settle of [0,.25,.5,.75,1]) {
        const distance=step/1000;
        const after=measure(current,dim,distance,settle);
        poseCount++;
        for(const limb of after.limbs) {
          for(const [a,b] of [[limb.hip,limb.knee],[limb.knee,limb.ankle]]) {
            assert(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-after.legBoneLength)<1e-7);
          }
        }
        let before;
        try {before=measure(previous,dim,distance,settle);}
        catch(error) {
          if(error.message!=='Unreachable ankle')throw error;
          oldRejected++;
          continue;
        }
        assert.deepStrictEqual(after.limbs.map(l=>[l.heel,l.toe]),before.limbs.map(l=>[l.heel,l.toe]));
        maxHeightChange=Math.max(maxHeightChange,Math.abs(after.hipHeight-before.hipHeight));
      }
    }
  }
}
console.log(JSON.stringify({poseCount,oldRejected,newRejected:0,maxHeightChangeOnPreviouslyValidPosesMetres:maxHeightChange,
  exactFootCoordinatesPreservedOnPreviouslyValidPoses:true,
  fixedReproduction:{actor:'courier',distanceMetres:.98,settle:.84375}},null,2));
