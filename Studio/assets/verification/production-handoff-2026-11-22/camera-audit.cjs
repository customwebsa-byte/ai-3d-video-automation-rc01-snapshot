const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const root=process.argv[2]||'F:/ToolResources/AI-3D-Video-Automation';
const req=createRequire(root+'/assets/remotion-starter/package.json');
const ts=req('typescript'), cache=new Map();
function load(rel){
  const f=path.resolve(root,rel); if(cache.has(f))return cache.get(f);
  const mod={exports:{}}, js=ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
  Function('module','exports','require',js)(mod,mod.exports,s=>load(path.resolve(path.dirname(f),s+'.ts')));
  cache.set(f,mod.exports);return mod.exports;
}
const {cameraFromPlan}=load('scripts/action-camera.ts'),{motionStatesAt}=load('scripts/character-action.ts');
const output={};
for (const topic of ['mechanism','ocean','history','unusual','scale']){
 const dir='projects/direction-regression/'+topic+'/';
 const file=dir+(topic==='unusual'?'src/direction.json':'src/direction-preview.json'), p=JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
 let get;
 if(topic==='history'){ const {historyDirection}=load(dir+'timeline.ts');get=f=>historyDirection(f,p).camera; }
 else if(topic==='mechanism'){const {mechanismCamera}=load(dir+'timeline.ts');get=f=>mechanismCamera(f,p.timing);}
 else get=f=>cameraFromPlan(f,p.plan,topic==='scale'?{}:motionStatesAt(f,p.timing));
 let prev,run=0,spans=[],same=0;const states=[];
 for(let f=0;f<p.timing.total;f++){const s=get(f),key=JSON.stringify([s.pos,s.look,s.fov,s.roll]);const fixed=key===prev;states.push(fixed?1:0);if(fixed){run++;same++;}else if(run){spans.push([f-1-run,f-1]);run=0;}prev=key;}
 if(run)spans.push([p.timing.total-1-run,p.timing.total-1]);
 spans.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));
 output[topic]={file,total:p.timing.total,same,longest:spans[0],allRuns:spans,states};
}
console.log(JSON.stringify(output));
