const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),req=createRequire(root+'/assets/remotion-starter/package.json'),ts=req('typescript'),THREE=req('three'),cache=new Map();
function load(f){f=path.resolve(f);if(!path.extname(f))f+='.ts';if(cache.has(f))return cache.get(f);const m={exports:{}};const code=ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2023,module:ts.ModuleKind.CommonJS}}).outputText;Function('module','exports','require',code)(m,m.exports,s=>s.startsWith('.')?load(path.resolve(path.dirname(f),s)):req(s));cache.set(f,m.exports);return m.exports;}
const {cameraFromPlan}=load(root+'/scripts/action-camera.ts'),report={thresholdPixelsPerFrame:.05,outputSize:[540,960],scope:'Projected landmark motion at output size; a flag requests editorial review and is not a failure or a retention claim.',topics:{}};
for(const topic of ['scale','mechanism']){
 const p=JSON.parse(fs.readFileSync(root+'/fixtures/direction-regression/'+topic+'/inspection-packet.json','utf8'));
 const landmarks=topic==='scale'?[[0,.15,0],[-.12,.15,0],[.12,.15,0],[0,.27,0],[2.92,.15,0],[29.08,.15,0]]:[[0,7.05,-22],[.3,6.45,-22]];
 const get=topic==='scale'?f=>cameraFromPlan(f,p.plan):f=>load(root+'/fixtures/direction-regression/mechanism/timeline.ts').mechanismCamera(f,p.timing,p.plan);
 let prev,start=0,longest=[0,0],maxDelta=0,outside=0;const points=[];
 for(let f=0;f<p.timing.total;f++){
  const pose=get(f),c=new THREE.PerspectiveCamera(pose.fov,540/960,.04,600);c.position.set(...pose.pos);c.lookAt(...pose.look);c.rotateZ(pose.roll);c.updateMatrixWorld();
  const a=landmarks.map(v=>new THREE.Vector3(...v).project(c));points.push(a.map(v=>[(v.x+1)*270,(1-v.y)*480]));
  const visible=v=>v.z>=-1&&v.z<=1&&Math.abs(v.x)<=1&&Math.abs(v.y)<=1;
  const deltas=prev?a.flatMap((v,i)=>visible(v)&&visible(prev[i])?[Math.hypot((v.x-prev[i].x)*270,(v.y-prev[i].y)*480)]:[]):[];
  const delta=deltas.length?Math.max(...deltas):Infinity;
  if(!deltas.length)outside++;
  if(delta>=report.thresholdPixelsPerFrame)start=f;
  if(f-start>longest[1]-longest[0])longest=[start,f];
  if(Number.isFinite(delta))maxDelta=Math.max(maxDelta,delta);
  prev=a;
 }
 const beat=p.plan.beats.find(b=>longest[0]>=b.start&&longest[0]<b.end);
 const f=topic==='scale'?1381:369,end=topic==='scale'?p.timing.total-1:552;
 const distance=Math.max(...points[f].map((v,i)=>Math.hypot(v[0]-points[end][i][0],v[1]-points[end][i][1])));
 report.topics[topic]={longestProjectedLowMotion:longest,seconds:(longest[1]-longest[0])/30,narration:beat?.narration,focalObject:beat?.camera.inspectionTarget,peakPixelsPerFrame:maxDelta,framesWithoutComparableVisibleLandmark:outside,matchedFormerHold:{frames:[f,end],maxLandmarkDisplacementPixels:distance},review:'Readability of the slowest interval and moving hand/markers still needs continuous rendered review.'};
}
console.log(JSON.stringify(report,null,2));
