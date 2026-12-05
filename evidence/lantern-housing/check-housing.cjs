const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const starter=path.resolve(process.argv[2]),req=createRequire(path.join(starter,'package.json'));
const ts=req('typescript'),THREE=req('three');
global.document={createElement:()=>{
 const canvas={width:1,height:1};
 const gradient={addColorStop(){}};
 const context=new Proxy({canvas,
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
  createImageData:(width,height)=>({data:new Uint8ClampedArray(width*height*4),width,height}),
  getImageData:(x,y,width,height)=>({data:new Uint8ClampedArray(width*height*4),width,height}),
 },{get:(target,prop)=>prop in target?target[prop]:(()=>{})});
 canvas.getContext=()=>context;
 return canvas;
}};
const loaded=new Map();
function load(file){
 if(!path.extname(file))file+='.ts';
 if(loaded.has(file))return loaded.get(file).exports;
 const module={exports:{}};loaded.set(file,module);
 const text=fs.readFileSync(file,'utf8');
 const js=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2023,module:ts.ModuleKind.CommonJS}}).outputText;
 Function('module','exports','require',js)(module,module.exports,n=>n.startsWith('.')?load(path.resolve(path.dirname(file),n)):req(n));
 return module.exports;
}
const {buildLanternHousing}=load(path.join(starter,'src/videos/bridge/build.ts'));
const metal=new THREE.MeshStandardMaterial(), glazing=new THREE.MeshPhysicalMaterial({transmission:.87});
const trials=[];
for(const [radius,chamberHeight,yaw] of [[.124,.219,.41],[.245,.405,-.68]]) {
 const actor=new THREE.Mesh(new THREE.SphereGeometry(radius*.26));
 const authoredCenter=new THREE.Vector3(.01,.006,0);
 actor.position.copy(authoredCenter);
 const lamp=buildLanternHousing({radius,chamberHeight,metal,glazing,emitter:actor});
 lamp.root.rotation.y=yaw;
 lamp.root.position.set(1.8,1.2,3.1);
 lamp.root.updateMatrixWorld(true);
 assert.ok(actor.position.equals(authoredCenter));
 assert.equal(actor.parent,lamp.root);
 assert.equal(lamp.panes.children.length,1);
 assert.equal(lamp.frame.children.length,1);
 assert.equal(lamp.panes.children[0].castShadow,false);
 assert.equal(lamp.frame.children[0].castShadow,true);
 const roofAndBase=new THREE.Box3().setFromObject(lamp.frame);
 assert.ok(roofAndBase.max.y>lamp.root.position.y+chamberHeight/2);
 assert.ok(roofAndBase.min.y<lamp.root.position.y-chamberHeight/2);
 const approaches=[];
 for(let side=0;side<6;side++){
  const mid=(side+.5)*Math.PI/3;
  const origin=lamp.root.localToWorld(new THREE.Vector3(Math.sin(mid),0,Math.cos(mid)));
  const toward=lamp.root.localToWorld(new THREE.Vector3(0,0,0)).sub(origin).normalize();
  const ray=new THREE.Raycaster(origin,toward);
  const hits=ray.intersectObject(lamp.root,true);
  assert.equal(hits[0].object,lamp.panes.children[0],'first surface should be the outward pane');
  assert.ok(hits.some(hit=>hit.object===actor),'emitter should be visible behind the glass');
  approaches.push({face:side+1,paneDistanceMetres:hits[0].distance});
 }
 trials.push({radius,chamberHeight,approaches,separateGlassDraws:lamp.panes.children.length,
  shellDraws:lamp.frame.children.length,meshTriangles:(lamp.panes.children[0].geometry.attributes.position.count+
   lamp.frame.children[0].geometry.attributes.position.count)/3});
}
console.log(JSON.stringify({trials,scope:'Ray and part check. The encoded comparison provides separate evidence of visual lighting and material behavior.'},null,2));
