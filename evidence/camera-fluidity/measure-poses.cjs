const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const root=process.argv[2],evidence=path.join(root,'evidence');
const starter=path.join(root,'Studio','assets','remotion-starter');
const req=createRequire(path.join(starter,'package.json')),ts=req('typescript');
const file=path.join(starter,'src','studio','action-camera.ts');
const loaded={exports:{}};
const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2023,module:ts.ModuleKind.CommonJS}}).outputText;
Function('module','exports',js)(loaded,loaded.exports);
const {cameraFromPlan}=loaded.exports;
const stories=[
 {name:'rain-window',file:'rain-window/source/src/direction.json',periods:[[65,70],[173,176]],joins:[69,87,108,136,176],shots:[[0,176],[177,216]]},
 {name:'market-square',file:'lighting-calibration/market-scene-lit-source/src/direction.json',periods:[[96,100],[133,138],[191,199]],joins:[100,133,199],shots:[[0,199]]}
];
const degrees=180/Math.PI, fps=30;
const sub=(a,b)=>a.map((p,i)=>p-b[i]);
const gap=(a,b)=>Math.hypot(...sub(a,b));
function orientation(p){
 const [x,y,z]=sub(p.look,p.pos);
 return {yaw:Math.atan2(x,-z)*degrees,pitch:Math.atan2(y,Math.hypot(x,z))*degrees};
}
const summary=[];
for (const {name,file,periods,joins,shots} of stories){
 const packet=JSON.parse(fs.readFileSync(path.join(evidence,file),'utf8'));
 const result={name,sourcePacket:file,units:{positionSpeed:'metres per second',pitch:'degrees',yaw:'degrees'}};
 for (const version of ['v1','v2']){
  const plan={...packet.plan,cameraMode:'inspection-'+version};
  const get=f=>cameraFromPlan(f,plan);
  const speed=(f,dt=.001)=>{
   const useLeft=shots.some(row=>row[1]===f);
   const a=useLeft?f-dt:f, b=useLeft?f:f+dt;
   return gap(get(b).pos,get(a).pos)*fps/dt;
  };
  const finiteFrame=f=>gap(get(f).pos,get(f-1).pos)*fps;
  result[version]={joins:joins.map(frame=>({frame,positionSpeed:speed(frame)})),
   periods:periods.map(([start,end])=>{
    const rates=Array.from({length:end-start+1},(_,i)=>finiteFrame(start+i));
    return {start,end,min:Math.min(...rates),mean:rates.reduce((sum,x)=>sum+x,0)/rates.length,max:Math.max(...rates)};
   }),
   shots:shots.map(([start,end])=>{
    const angles=Array.from({length:end-start+1},(_,i)=>orientation(get(start+i)));
    const range=k=>[Math.min(...angles.map(a=>a[k])),Math.max(...angles.map(a=>a[k]))];
    return {start,end,startOrientation:angles[0],endOrientation:angles.at(-1),pitchBounds:range('pitch'),yawBounds:range('yaw')};
   })};
 }
 summary.push(result);
}
console.log(JSON.stringify(summary,null,2));
