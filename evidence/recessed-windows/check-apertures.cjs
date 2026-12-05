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
const {Batch,buildHouse}=load(path.join(starter,'src/videos/bridge/build.ts'));
const w=4.4,d=3.1,h=6.2,yaw=.63,ground=-1.63,x=1.7,z=-10.1;
const transform=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,ground,z);
const rotation=new THREE.Matrix3().setFromMatrix4(transform);
function point(x,y,z){return new THREE.Vector3(x,y,z).applyMatrix4(transform);}
const glass=new THREE.MeshPhysicalMaterial({transmission:.85,thickness:.015});
const interior=new THREE.MeshStandardMaterial({color:'#807260'});
function house(faces){
 const walls=new Batch(),panes=new Batch(),parent=new THREE.Group();
 const config=faces?{faces,panes,glass,interior}:undefined;
 buildHouse(walls,x,z,yaw,w,d,h,4,ground,'scene',config);
 walls.build(parent);
 panes.build(parent,false);
 parent.updateMatrixWorld(true);
 return parent;
}
const old=house(),updated=house(['front','left']);
function rays(building,position,normal){
 const [px,py,pz]=position,[nx,ny,nz]=normal;
 const start=point(px+2*nx,py+2*ny,pz+2*nz);
 const direction=new THREE.Vector3(-nx,-ny,-nz).applyMatrix3(rotation).normalize();
 return new THREE.Raycaster(start,direction).intersectObjects(building.children).map(
   h=>({depth:h.distance-2,material:h.object.material===glass?'glass':h.object.material===interior?'interior':'opaque',
      castsShadow:h.object.castShadow}));
}
const report={};
for(const [id,position,normal] of [
 ['firstFloorFront',[-w/4-.16,1.68,d/2],[0,0,1]],
 ['secondFloorFront',[-w/4-.16,4.48,d/2],[0,0,1]],
 ['leftReturn',[-w/2,1.68,-d*.333333+.087],[-1,0,0]],
 ['frontDoor',[w/4,1.31,d/2],[0,0,1]],
 ['farWall',[w/2,1.68,d*.333333-.087],[1,0,0]],
]){
 const baseline=rays(old,position,normal);
 const candidate=rays(updated,position,normal);
 assert.ok(Math.abs(baseline[0].depth)<.00001, id+' baseline');
 if(id==='frontDoor'||id==='farWall'){
  assert.equal(candidate[0].material,'opaque');
  assert.ok(Math.abs(candidate[0].depth)<.00001,id);
 }else{
  assert.equal(candidate[0].material,'glass',id);
  assert.ok(Math.abs(candidate[0].depth-.173)<.00001,id+' pane setback');
  assert.equal(candidate[0].castsShadow,false,id);
  const backing=candidate.find(item=>item.material==='interior');
  assert.ok(backing&&Math.abs(backing.depth-.31)<.00001,id+' interior backing');
 }
 report[id]={baseline:baseline[0],candidate:candidate.slice(0,3)};
}
const stats=group=>({
 meshes:group.children.length,
 triangles:group.children.reduce((count,mesh)=>count+mesh.geometry.attributes.position.count/3,0),
});
console.log(JSON.stringify({geometryCounts:{painted:stats(old),selectedElevations:stats(updated)},technicalScope:'Actual batched geometry on a rotated two-storey house. Canvas is stubbed for this check. Inspect encoded picture separately.',report},null,2));
