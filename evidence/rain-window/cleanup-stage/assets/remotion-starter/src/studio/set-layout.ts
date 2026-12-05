import * as THREE from 'three';
import {lam} from '../videos/bridge/build';

/** Metres, Y up. Support, landmark and action space precede decorative detail. */
export function createLayout() {
  const root=new THREE.Group(), support=new THREE.Group();
  const solids: THREE.Mesh[]=[];
  const box=(name:string,size:[number,number,number],at:[number,number,number],color:string,parent:THREE.Group=root)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(...size),lam('episode-'+name,()=>({color})));
    m.name=name; m.position.set(...at);m.castShadow=m.receiveShadow=true; parent.add(m);solids.push(m);return m;
  };
  box('floor',[12,.15,10],[0,-.075,0],'#c3b18c');
  box('back wall',[12,3,.15],[0,1.5,-3],'#d8d8bd');
  box('window landmark',[1.2,.9,.08],[-2,1.9,-2.9],'#91c8d4');
  box('shelf landmark',[1.2,.12,.35],[2,1.5,-2.7],'#8c694b');
  root.add(support);support.name='shared moving support';
  box('platform',[2.6,.08,1.6],[0,-.04,0],'#aa8c65',support);
  box('control base',[.2,.465,.18],[.378,.2325,.025],'#748987',support);
  const indicator=box('indicator',[.055,.055,.055],[.49,.39,.15],'#aa4c3f',support);
  return {root,support,solids,indicator,
    units:'metres',floorY:0,contactLocal:[.378,.7884,.025] as [number,number,number],
    corridor:{min:[-2.5,1.4,2.5],max:[2.5,3.2,5.8]}};
}

/** Candidate volume checks plus actual surface ray tests. Intentional contact can exclude its target. */
export function inspectView(camera:THREE.PerspectiveCamera,solids:THREE.Mesh[],target:THREE.Vector3,exclude:string[]=[]) {
  const candidates=solids.filter(m=>!exclude.includes(m.name));
  candidates.forEach(m=>m.updateWorldMatrix(true,false));camera.updateMatrixWorld();
  const lens=new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld),nearPoints=[lens];
  for(const x of [-1,1])for(const y of [-1,1])nearPoints.push(new THREE.Vector3(x,y,-1).unproject(camera));
  const penetrations=candidates.filter(m=>nearPoints.some(p=>new THREE.Box3().setFromObject(m).containsPoint(p))).map(m=>m.name);
  const ray=new THREE.Raycaster(lens,target.clone().sub(lens).normalize(),camera.near,Math.max(camera.near,lens.distanceTo(target)-.001));
  const occluders=ray.intersectObjects(candidates,false).map(hit=>hit.object.name);
  const projected=target.clone().project(camera);
  return {penetrations,occluders,visible:projected.z>=-1&&projected.z<=1&&Math.abs(projected.x)<1&&Math.abs(projected.y)<1,projected:projected.toArray()};
}
