import * as THREE from 'three';
import {getInputProps} from 'remotion';
import {Actor,Pool,SU} from '../../../assets/remotion-starter/src/videos/bridge/cast';
import {drawFisherman} from '../../../assets/remotion-starter/src/videos/bridge/fisherman';
import {lam} from '../../../assets/remotion-starter/src/videos/bridge/build';
import {ctex,planks,water,rep} from '../../../assets/remotion-starter/src/videos/bridge/paint';
import {EpisodeWorld} from '../../../scripts/episode-world';
import {cameraFromPlan,type CameraPose} from '../../../scripts/action-camera';
import {motionStatesAt} from '../../../scripts/character-action';
const packet=()=>getInputProps() as any;
const ramp=(f:number,a:number,b:number)=>{const x=Math.max(0,Math.min(1,(f-a)/(b-a)));return x*x*(3-2*x);};
export const oceanCamera=(frame:number)=>cameraFromPlan(frame,packet().plan,motionStatesAt(frame,packet().timing));
export class OceanWorld extends EpisodeWorld {
 update(id:number,frame:number,camera:THREE.PerspectiveCamera,scene:THREE.Scene,pose:CameraPose){
  const focus=super.update(id,frame,camera,scene,pose);
  scene.background=new THREE.Color('#93c3cd').lerp(new THREE.Color('#b7dbe8'),ramp(camera.position.y,-5,7));
  scene.fog=new THREE.Fog(scene.background,26,80);return focus;
 }
}
function project(frame:number,point:[number,number,number],text:string){
 const c=oceanCamera(frame),view=new THREE.PerspectiveCamera(c.fov,1080/1920,.04,600);
 view.position.set(...c.pos);view.lookAt(...c.look);view.rotateZ(c.roll);view.updateMatrixWorld();const q=new THREE.Vector3(...point).project(view);
 return {x:(q.x+1)*540,y:(1-q.y)*960,text,visible:q.z<1&&Math.abs(q.x)<.95&&q.y<.65&&q.y>-.62};
}
export function oceanLabels(frame:number){
 const e=packet().timing.events,labels=[];
 if(frame>=e.teleportArrive&&frame<e.descent+27)labels.push(project(frame,[0,-6.8,0],'ARRIVED'));
 if(frame>=e.arrival&&frame<e.load)labels.push(project(frame,[0,-7.3,0],'NO SUNLIGHT AT THIS DEPTH'));
 if(frame>=e.air&&frame<e.adaptation){labels.push(project(frame,[2.5,-7.6,.3],'BEFORE'));labels.push(project(frame,[3.55,-7.6,.3],'COMPRESSED'));}
 if(frame>=e.adaptation&&frame<e.uncertainty)labels.push(project(frame,[-2.4,-7.6,0],'ADAPTED ANIMAL'));
 if(frame>=e.protection&&frame<e.payoff)labels.push(project(frame,[0,-7.05,.3],'PRESSURE HULL · CUTAWAY'));
 if(frame>=e.payoff){labels.push(project(frame,[-2.7,-7.9,0],'EXPOSED · BEFORE'));labels.push(project(frame,[0,-7.05,.3],'PROTECTED · AFTER'));}
 return labels.filter(x=>x.visible);
}
export class WorldInteraction {
 private person:Actor;private before:Actor;private pool=new Pool();private hull=new THREE.Group();private panel=new THREE.Group();private fish=new THREE.Group();
 private loadBands:THREE.Mesh[]=[];private gas:THREE.Mesh;private arrows:THREE.ArrowHelper[]=[];private indicator:THREE.Mesh;private switchButton:THREE.Mesh;private grains:THREE.InstancedMesh;
 constructor(root:THREE.Group){
  const mat=(key:string,col:string)=>lam('ocean-'+key,()=>({color:col}));
  const box=(name:string,size:[number,number,number],pos:[number,number,number],material:THREE.Material,parent:THREE.Group=root)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...size),material);m.name=name;m.position.set(...pos);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
  const sand=ctex('ocean-cutaway-sand',512,512,(g,r)=>{g.fillStyle='#c5b78f';g.fillRect(0,0,512,512);for(let i=0;i<4000;i++){g.fillStyle=i%2?'#a49779':'#ded0a6';g.fillRect(r()*512,r()*512,2+r()*3,1+r()*2);}});
  box('seafloor',[30,.15,26],[0,-10.1,-3],lam('ocean-sand',()=>({map:rep(sand,7,7)})));
  const timber=lam('ocean-pier',()=>({map:rep(planks(),1,1)}));box('surface pier',[2.7,.2,2.4],[0,7.9,0],timber);
  for(const x of [-1,1])for(const z of [-.9,.9])box('pier support',[.15,2,.15],[x,6.9,z],timber);
  const waterMat=lam('ocean-water',()=>({map:rep(water(),6,6),color:'#9bd5df',transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide}));
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(25,25),waterMat);surface.rotation.x=-Math.PI/2;surface.position.set(0,7.74,-2);root.add(surface);
  const rock=mat('rock','#a5b5ac');
  for(let i=0;i<25;i++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.3+(i%4)*.12,0),rock);m.position.set(((i*17)%29)-14,-9.9,-3-((i*7)%16));m.scale.set(1.3,.8,1);m.castShadow=m.receiveShadow=true;root.add(m);}
  const colMat=lam('ocean-column',()=>({color:'#5ab6d0',transparent:true,opacity:.14,depthWrite:false}));box('compressed water column',[3,17.6,.1],[0,-1,-2],colMat);
  for(let i=0;i<9;i++)this.loadBands.push(box('water load layer',[3,.025,.12],[0,7-i*2,-1.8],mat('layer','#639fb7')));
  this.person=new Actor(root);this.person.mesh.visible=true;this.before=new Actor(root);this.before.mesh.visible=false;
  const shell=lam('ocean-pressure-shell',()=>({color:'#e9b54c',side:THREE.DoubleSide}));
  const back=new THREE.Mesh(new THREE.SphereGeometry(1.4,48,32,Math.PI,Math.PI),shell);back.scale.x=1.15;this.hull.add(back);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.4,.09,12,64),mat('hull-rim','#45596b'));ring.scale.x=1.15;ring.position.z=.04;this.hull.add(ring);
  const port=new THREE.Mesh(new THREE.TorusGeometry(.3,.05,10,40),mat('port','#45596b'));port.position.set(-.9,.5,-.7);this.hull.add(port);
  this.hull.position.set(0,-8.8,-.15);root.add(this.hull);
  const stand=box('console',[.43,.9,.25],[.48,-9.55,-.18],mat('console','#586d79'));stand.visible=true;
  this.switchButton=new THREE.Mesh(new THREE.SphereGeometry(.055,16,12),mat('switch','#d5b241'));this.switchButton.position.set((440-300)*SU,-10+(975-590)*SU,0);root.add(this.switchButton);
  this.indicator=new THREE.Mesh(new THREE.SphereGeometry(.045,16,12),mat('readout','#74c26c'));this.indicator.position.set(.6,-9.32,-.03);root.add(this.indicator);
  const face=box('gas diagram',[2.4,2,.12],[3,-8.8,-.2],mat('diagram-board','#e6dfc9'),this.panel);face.receiveShadow=true;
  const gasMat=lam('ocean-gas',()=>({color:'#a7ddea',transparent:true,opacity:.8}));
  const first=new THREE.Mesh(new THREE.SphereGeometry(.33,32,24),gasMat);first.position.set(2.45,-8.6,.2);this.panel.add(first);
  this.gas=new THREE.Mesh(new THREE.SphereGeometry(.33,32,24),gasMat);this.gas.position.set(3.55,-8.6,.2);this.panel.add(this.gas);root.add(this.panel);
  const fm=mat('fish','#84acaa');const body=new THREE.Mesh(new THREE.SphereGeometry(.3,24,16),fm);body.scale.set(1.5,.7,.65);this.fish.add(body);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(.25,.35,3),fm);tail.rotation.z=Math.PI/2;tail.position.x=-.52;this.fish.add(tail);
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.045,12,8),mat('fish-eye','#241726'));eye.position.set(.27,.05,.18);this.fish.add(eye);root.add(this.fish);
  for(let i=0;i<8;i++){const a=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(),.8,'#396f9a',.18,.13);this.arrows.push(a);root.add(a);}
  this.grains=new THREE.InstancedMesh(new THREE.SphereGeometry(.018,6,4),mat('suspended-grains','#d0e3df'),80);root.add(this.grains);
  // Console belongs to the cabin state, not the exposed-person illustration.
  stand.userData.cabinConsole=true;this.hull.userData.console=stand;
 }
 update(frame:number,_camera:THREE.PerspectiveCamera){
  const {timing}=packet(),e=timing.events,state=motionStatesAt(frame,timing).person;
  this.person.mesh.position.set(...state.position);this.person.mesh.rotation.set(0,0,0);
  const reach=ramp(frame,e.switchStart,e.switchContact),press=ramp(frame,e.switchContact,e.switchEffect),withdraw=ramp(frame,e.payoff,e.payoff+24);
  this.person.r=this.pool.req('ocean-person|'+frame,600,1000,1,p=>drawFisherman(p,{expr:frame<e.teleportDepart?'smile':frame<e.descent+27?'shock':frame<e.protection?'nervous':'smile',blink:frame%117>=110&&frame%117<114,hand:[440,590],pose:reach*(1-withdraw),headTilt:frame>=e.uncertainty&&frame<e.protection?4*Math.sin((frame-e.uncertainty)*.08):0}));
  this.before.mesh.visible=frame>=e.payoff;this.before.mesh.position.set(-2.7,-10,0);this.before.r=this.pool.req('ocean-before',600,1000,1,p=>drawFisherman(p,{expr:'nervous'}));
  this.pool.flush();this.person.bind();this.before.bind();
  for(let i=0;i<this.loadBands.length;i++)this.loadBands[i].visible=frame>=e.load+i*18&&frame<e.pressure;
  const cabin=ramp(frame,e.protection,e.protection+22);this.hull.visible=cabin>0;this.hull.scale.setScalar(Math.max(.001,cabin));
  (this.hull.userData.console as THREE.Mesh).visible=frame>=e.protection;
  this.switchButton.visible=frame>=e.protection;this.indicator.visible=frame>=e.switchEffect;
  this.switchButton.scale.setScalar(1-.12*press);
  this.panel.visible=frame>=e.pressure&&frame<e.uncertainty;this.gas.scale.setScalar(1-.7*ramp(frame,e.air,e.air+45));
  this.fish.visible=frame>=e.adaptation&&frame<e.uncertainty;this.fish.position.set(-2.6+.25*Math.sin(frame*.015),-8.5+.06*Math.sin(frame*.04),-.3);this.fish.rotation.y=.12*Math.sin(frame*.03);
  for(let i=0;i<this.arrows.length;i++){const a=i*Math.PI/4,inner=frame>=e.protection?1.7:.8,r=inner+.55+.08*Math.sin(frame*.045+i);const arrow=this.arrows[i];arrow.visible=frame>=e.pressure;arrow.position.set(Math.cos(a)*r,-8.9+Math.sin(a)*r,.45);arrow.setDirection(new THREE.Vector3(-Math.cos(a),-Math.sin(a),0));arrow.setLength(r-inner,.16,.12);}
  const matrix=new THREE.Matrix4();for(let i=0;i<80;i++){matrix.makeTranslation(((i*13)%31)-15,-9+((i*7)%170)/10+((frame*.004+i*.07)%.5),-3-((i*11)%16));this.grains.setMatrixAt(i,matrix);}this.grains.instanceMatrix.needsUpdate=true;
 }
}
