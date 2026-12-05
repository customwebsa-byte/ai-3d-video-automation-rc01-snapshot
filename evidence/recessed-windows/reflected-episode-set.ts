import * as THREE from 'three';
import {Batch, buildHouse} from '../videos/bridge/build';
import {beamHD, rng} from '../videos/bridge/paint';
import {NOINK} from '../videos/bridge/ink';
import {SurfaceReflection} from './surface-reflection';

const WINDOW = {width:1.12, bottom:1.04, height:.93};
const MERGED_Y=1.462, SILL_Y=1.058, BEAD_RADIUS=.024;

function runX(progress:number){
  return .018+.032*progress+.008*Math.sin(Math.PI*1.6*progress);
}

class Condensation {
  readonly roughness:THREE.CanvasTexture;
  private readonly field=document.createElement('canvas');
  private readonly image=document.createElement('canvas');
  private readonly paint:CanvasRenderingContext2D;
  private lastProgress=-1;

  constructor(){
    this.field.width=this.image.width=768;
    this.field.height=this.image.height=768;
    const base=this.field.getContext('2d')!;
    this.paint=this.image.getContext('2d')!;
    base.fillStyle='rgb(228,228,228)';
    base.fillRect(0,0,this.field.width,this.field.height);
    const random=rng(73);
    for(let i=0;i<8700;i++){
      const x=random()*this.field.width,y=random()*this.field.height;
      const size=.43+1.22*Math.pow(random(),2);
      const tone=183+Math.floor(random()*45);
      base.fillStyle="rgb("+tone+","+tone+","+tone+")";
      base.beginPath();
      base.ellipse(x,y,size,size*(1+random()*.65),random()*.5,0,Math.PI*2);
      base.fill();
    }
    this.roughness=new THREE.CanvasTexture(this.image);
    this.roughness.colorSpace=THREE.NoColorSpace;
    this.roughness.anisotropy=8;
    this.draw(0);
  }

  draw(progress:number){
    if(progress===this.lastProgress)return;
    this.lastProgress=progress;
    const width=this.image.width,height=this.image.height;
    const path=this.paint;
    path.drawImage(this.field,0,0);
    if(progress>0){
      path.lineCap='round';path.lineJoin='round';
      const points=Array.from({length:53},(_,i)=>{
        const t=progress*i/52;
        const y=THREE.MathUtils.lerp(MERGED_Y,SILL_Y,t);
        return {
          x:(runX(t)/WINDOW.width+.5)*width,
          y:(WINDOW.bottom+WINDOW.height-y)/WINDOW.height*height,
          halfWidth:(.020+.0032*Math.sin(t*8.8)+.0025*t)*width/WINDOW.width,
        };
      });
      const start=points[0],end=points[points.length-1];
      for(const [spread,value] of [[1.55,184],[1.31,137],[1.13,86],[.95,44],[.82,20]]){
        path.fillStyle="rgb("+value+","+value+","+value+")";
        path.beginPath();
        for(const point of points)path.lineTo(point.x-point.halfWidth*spread,point.y);
        path.quadraticCurveTo(end.x,end.y+end.halfWidth*spread*1.6,end.x+end.halfWidth*spread,end.y);
        for(let i=points.length-1;i>=0;i--){
          const point=points[i];path.lineTo(point.x+point.halfWidth*spread,point.y);
        }
        path.quadraticCurveTo(start.x,start.y-start.halfWidth*spread*1.4,start.x-start.halfWidth*spread,start.y);
        path.closePath();path.fill();
      }
    }
    this.roughness.needsUpdate=true;
  }

  dispose(){this.roughness.dispose();}
}

export class EpisodeSet {
  private readonly condensation=new Condensation();
  private readonly streetPanes=new THREE.Group();
  private readonly streetGlass=new THREE.MeshPhysicalMaterial({
    color:'#c6d2db', transmission:.84, roughness:.21, ior:1.48, thickness:.015,
    envMapIntensity:1.5,
  });
  private filter?:THREE.PMREMGenerator;
  private probe?:SurfaceReflection;
  private rainLines!:THREE.LineSegments;
  private readonly beads:THREE.Mesh[]=[];
  private readonly streaks:THREE.BufferAttribute;
  private readonly rain: {x:number;depth:number;start:number;speed:number;length:number}[];
  private readonly pane:THREE.Mesh<THREE.PlaneGeometry,THREE.MeshPhysicalMaterial>;

  constructor(parent:THREE.Group,_example:boolean, private clearTrail=true){
    const std=(color:string,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
    const wood=new THREE.MeshStandardMaterial({map:beamHD(),color:'#a38264',roughness:.72});
    const metal=std('#1e303c',.46,.45);
    const green=std('#344949',.88);
    const box=(x:number,y:number,z:number,a:number,b:number,c:number,material:THREE.Material)=>{
      const part=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),material);
      part.position.set(x,y,z);part.castShadow=part.receiveShadow=true;parent.add(part);
      return part;
    };
    const cylinder=(x:number,y:number,z:number,top:number,bottom:number,height:number,material:THREE.Material,sides=24)=>{
      const part=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,height,sides),material);
      part.position.set(x,y,z);part.castShadow=part.receiveShadow=true;parent.add(part);return part;
    };

    // Inner reveal and sill. The main pane marks the visible inside face of the condensation.
    for(const side of [-1,1]){
      box(side*.595,1.505,0,.073,1.03,.125,wood);
      box(side*.690,1.51,-.03,.114,1.16,.16,metal);
      box(side*.257,1.503,.045,.033,.939,.078,wood);
    }
    box(0,1.008,.050,1.39,.066,.38,wood);
    box(0,2.011,.003,1.34,.09,.16,wood);
    box(0,.92,.050,1.7,.10,.22,metal);
    box(0,.38,.04,2.7,.94,.18,std('#374551'));

    this.pane=new THREE.Mesh(new THREE.PlaneGeometry(WINDOW.width,WINDOW.height),
      new THREE.MeshPhysicalMaterial({
        color:'#dae6ee',transmission:1,roughness:.99,ior:1.45,thickness:.004,
        roughnessMap:this.condensation.roughness,bumpMap:this.condensation.roughness,bumpScale:.00026,
      }));
    this.pane.position.set(0,WINDOW.bottom+WINDOW.height/2,0);
    this.pane.layers.set(NOINK);parent.add(this.pane);

    const water=new THREE.MeshPhysicalMaterial({
      color:'#eef9ff',transmission:1,roughness:.055,ior:1.333,thickness:.041,
      specularIntensity:1,clearcoat:1,clearcoatRoughness:.06,
    });
    const bead=new THREE.SphereGeometry(BEAD_RADIUS,42,32);
    for(let i=0;i<2;i++){
      const drop=new THREE.Mesh(bead,water);
      drop.layers.set(NOINK);parent.add(drop);this.beads.push(drop);
    }

    // Rain outside the deep opening. The lamp is a physical fixture in the depth of the scene.
    const paving=std('#333a4d',.34);
    box(0,-1.81,-5.8,24,.23,24,paving).layers.set(NOINK);
    box(0,-1.64,-6.5,20,.08,1.82,std('#596772'));
    for(const x of [-4,-2,0,2,4]){
      box(x,-1.63,-5.57,1.96,.105,.15,std('#54606b'));
      box(x,-1.66,-3.2,1.93,.10,.18,std('#3c4653'));
    }
    const street = new Batch();
    const panes = new Batch();
    const blueRoom = new THREE.MeshStandardMaterial({color:'#70829a',roughness:.8});
    const amberRoom = new THREE.MeshStandardMaterial({
      color:'#93806a', emissive:'#b97444', emissiveIntensity:.24, roughness:.82,
    });
    buildHouse(street,-3.2,-9.6,0,4.55,3.3,3.35,2,-1.63,'scene',
      {faces:['front','right'],panes,glass:this.streetGlass,interior:blueRoom});
    buildHouse(street,1.7,-10.1,0,4.4,3.1,3.7,4,-1.63,'scene',
      {faces:['front','left'],panes,glass:this.streetGlass,interior:amberRoom});
    buildHouse(street,5.8,-10.6,-.1,3.7,3.0,2.65,1,-1.63);
    street.build(parent);
    panes.build(this.streetPanes,false);
    this.streetPanes.traverse(piece=>piece.layers.set(NOINK));
    parent.add(this.streetPanes);
    const glassWindow=new THREE.MeshStandardMaterial({color:'#aa8459',emissive:'#e69b4e',emissiveIntensity:.54,roughness:.61});
    for(const addr of [[5.03,-8.98]]){
      for(const side of [-1,1])box(addr[0]+side*.15,.40,addr[1]+.09,.273,.515,.035,glassWindow);
    }
    for(const x of [-3.25,2.8,4.25]){
      cylinder(x,-.84,-6.7,.055,.085,1.58,std('#33282d'));
      const canopy=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),green);
      canopy.position.set(x,.38,-6.7);canopy.scale.set(.69,1.10,.72);
      canopy.castShadow=canopy.receiveShadow=true;parent.add(canopy);
    }

    const lamp={x:.151,z:-4.75,y:1.064};
    cylinder(lamp.x,-.351,lamp.z,.025,.039,2.55,metal);
    cylinder(lamp.x,-1.55,lamp.z,.078,.108,.28,metal);
    cylinder(lamp.x,lamp.y-.19,lamp.z,.086,.041,.13,metal,6);
    cylinder(lamp.x,lamp.y+.16,lamp.z,.026,.143,.135,metal,6);
    cylinder(lamp.x,lamp.y-.12,lamp.z,.09,.105,.039,metal,6);
    const glass=new THREE.MeshStandardMaterial({
      color:'#ffdd8d',emissive:'#ffb952',emissiveIntensity:1.45,roughness:.31,
    });
    cylinder(lamp.x,lamp.y,lamp.z,.12,.080,.22,glass,6).castShadow=false;
    const cage=new THREE.MeshStandardMaterial({color:'#33313a',metalness:.3,roughness:.6});
    for(let i=0;i<6;i++){
      const angle=Math.PI*2*i/6;
      cylinder(lamp.x+.105*Math.cos(angle),lamp.y,lamp.z+.105*Math.sin(angle),.009,.009,.235,cage,8);
    }
    const point=new THREE.PointLight('#ffbf72',16,7.5,2);
    point.position.set(lamp.x,.885,lamp.z+.12);point.name='streetLamp';parent.add(point);
    const pool=new THREE.SpotLight('#ffd397',28,5.2,.64,.64,2);
    pool.position.set(lamp.x,lamp.y-.17,lamp.z);
    pool.target.position.set(lamp.x,-1.72,lamp.z-.055);
    pool.name='lampPool';parent.add(pool,pool.target);
    const interior=new THREE.PointLight('#ffe1ba',2.2,3.0,2);
    interior.position.set(-.54,1.94,.36);interior.name='windowLight';parent.add(interior);

    const random=rng(27);
    this.rain=Array.from({length:210},()=>({
      x:(random()-.5)*8,depth:-1.95-random()*7.2,start:random()*5.8,
      speed:.037+.038*random(),length:.069+.12*random(),
    }));
    const geometry=new THREE.BufferGeometry();
    this.streaks=new THREE.BufferAttribute(new Float32Array(this.rain.length*6),3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position',this.streaks);
    const lines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({
      color:'#668195',depthWrite:false,
    }));
    lines.frustumCulled=false;lines.layers.set(NOINK);parent.add(lines);
    this.rainLines=lines;
  }

  update(frame:number,events:Record<string,number>,_support:THREE.Vector3){
    const join=events.join,run=events.run,trail=events.trail;
    const drift=THREE.MathUtils.smoothstep(frame,-6,join);
    const gathered=THREE.MathUtils.smoothstep(frame,join-3,join+4);
    const raw=THREE.MathUtils.clamp((frame-run)/Math.max(1,trail-run+14),0,1);
    const travel=raw*raw*(2-raw);
    const y=THREE.MathUtils.lerp(MERGED_Y,SILL_Y,travel);
    const upper=this.beads[0],main=this.beads[1];
    upper.visible=gathered<1;
    upper.position.set(THREE.MathUtils.lerp(-.048,.018,drift),THREE.MathUtils.lerp(1.559,MERGED_Y,drift),.011);
    const taper=1-.70*gathered;
    upper.scale.set(.019*taper,.021*taper,.012*taper).divideScalar(BEAD_RADIUS);
    main.position.set(runX(travel),y,.012);
    const size=.019+.010*gathered;
    main.scale.set(size*(1-.15*raw),size*(1+.31*raw),size*.66).divideScalar(BEAD_RADIUS);
    this.condensation.draw(this.clearTrail?travel:0);
    for(let i=0;i<this.rain.length;i++){
      const rain=this.rain[i];
      const h=3.9-((rain.start+frame*rain.speed)%5.8);
      const x=rain.x+.04*Math.sin(frame*.022+rain.start);
      this.streaks.setXYZ(i*2,x,h,rain.depth);
      this.streaks.setXYZ(i*2+1,x-.024,h+rain.length,rain.depth-.017);
    }
    this.streaks.needsUpdate=true;
  }

  reflectStreet(gl:THREE.WebGLRenderer,scene:THREE.Scene) {
    if (this.streetGlass.envMap) return;
    this.filter=new THREE.PMREMGenerator(gl);
    this.probe=new SurfaceReflection(this.filter,64,30);
    const streetView=new THREE.Vector3(.60,-.08,-8.42);
    this.streetGlass.envMap=this.probe.capture(gl,scene,streetView,
      [this.streetPanes,this.pane,this.rainLines,...this.beads],0);
    this.streetGlass.needsUpdate=true;
  }

  dispose(){
    this.condensation.dispose();
    this.pane.geometry.dispose();
    this.pane.material.dispose();
    this.streetGlass.dispose();
    this.probe?.dispose();
    this.filter?.dispose();
  }
}
