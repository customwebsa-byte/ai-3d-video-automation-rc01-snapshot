import * as THREE from 'three';
import {beamHD, cobble, ctex, rep, stone} from '../videos/bridge/paint';
import {NOINK} from '../videos/bridge/ink';
import type {HumanWalker} from './human-walker';

const TOP = .83;
const DRY = new THREE.Color('#f3eddb');
const BLUE = new THREE.Color('#187dc8');
const YELLOW = new THREE.Color('#f1bc28');
const GREEN = new THREE.Color('#42a95e');
const WICK_LENGTH = 80;
const WICK_WIDTH = 8;
const ease = THREE.MathUtils.smoothstep;

const surface = (color:string, roughness = .68, map?:THREE.Texture) =>
  new THREE.MeshStandardMaterial({color, roughness, map});

function add<T extends THREE.BufferGeometry, M extends THREE.Material>(
  parent:THREE.Object3D, geometry:T, material:M, x:number, y:number, z:number,
  castShadow = true,
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x,y,z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function box(parent:THREE.Object3D, material:THREE.Material,
             x:number,y:number,z:number,w:number,h:number,d:number) {
  return add(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z);
}

const stock = () => ctex('paper-bridge-fibers',128,256,(g,random)=>{
  g.fillStyle='#efede8';
  g.fillRect(0,0,128,256);
  for(let strand=0;strand<1900;strand++) {
    const x=128*random(),y=256*random(),length=1+5*random();
    g.strokeStyle=random()<.53 ? 'rgba(103,91,69,.17)' : 'rgba(255,255,255,.68)';
    g.lineWidth=.38+random()*.58;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+length*(random()-.5),y+length);g.stroke();
  }
});

function makeBridge(parent:THREE.Group, side:-1|1) {
  const z=side*.034;
  const points = [
    [side*.52, TOP+.047,z], [side*.509,TOP+.222,z],
    [side*.451,TOP+.379,z], [side*.343,TOP+.401,z],
    [side*.186,TOP+.380,z], [side*.149,TOP+.354,z],
    [side*.118,TOP+.248,z],
    [side*.093,TOP+.067,z],
  ].map(point=>new THREE.Vector3(...point));
  const path = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.PlaneGeometry(1,1,WICK_WIDTH,WICK_LENGTH);
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count*3);
  const vertexColor = new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('color',vertexColor);
  const uv = geometry.getAttribute('uv');
  for(let i=0;i<position.count;i++) {
    const t=1-uv.getY(i),m=uv.getX(i)-.5,p=path.getPointAt(t);
    const thread=Math.sin(42*t+5*m)+.27*Math.cos(87*t-4*m);
    position.setXYZ(i,p.x,p.y+.006*thread*m,p.z+(.108+.004*thread)*m);
  }
  geometry.computeVertexNormals();
  const paper = add(parent,geometry,new THREE.MeshStandardMaterial({
    color:'#ffffff',map:stock(),roughness:.86,side:THREE.DoubleSide,vertexColors:true
  }),0,0,0);
  paper.layers.set(NOINK);
  return {
    tip:points[points.length-1],
    dye(amount:number) {
      const color=new THREE.Color();
      const wetColor=side<0?BLUE:YELLOW;
      for(let i=0;i<position.count;i++) {
        const t=1-uv.getY(i), across=uv.getX(i);
        const fibers=.013*Math.sin(38*across+11*t)+.007*Math.sin(54*t-18*across);
        const wet=1-ease(t+fibers,amount-.025,amount+.018);
        color.copy(DRY).lerp(wetColor,wet*.92);
        vertexColor.setXYZ(i,color.r,color.g,color.b);
      }
      vertexColor.needsUpdate=true;
    }
  };
}

function makeJar(parent:THREE.Group, x:number, tint:THREE.Color) {
  const wall = [
    [0,.007],[.136,.007],[.158,.022],[.162,.053],
    [.162,.282],[.168,.302],[.168,.326],[.153,.332],
    [.144,.326],[.147,.302],[.148,.263],[.148,.035],
    [.133,.025],[0,.025],
  ].map(([r,y])=>new THREE.Vector2(r,y));
  const jar = add(parent,new THREE.LatheGeometry(wall,48),
    new THREE.MeshPhysicalMaterial({
      color:'#f6ffee',roughness:.14,transmission:1,ior:1.46,thickness:.018,
      attenuationColor:'#b9e8d9',attenuationDistance:1.6,clearcoat:.5,
    }),x,TOP,0,false);
  jar.receiveShadow=false;
  jar.layers.set(NOINK);
  const bead = add(parent,new THREE.TorusGeometry(.158,.006,8,48),
    new THREE.MeshPhysicalMaterial({color:'#cde1e1',roughness:.23,transmission:.75,thickness:.012,ior:1.43}),
    x,TOP+.322,0,false);
  bead.rotation.x=Math.PI/2;
  bead.layers.set(NOINK);
  const water=new THREE.MeshPhysicalMaterial({
    color:tint,roughness:.19,transmission:.2,thickness:.10,ior:1.333,clearcoat:.72,
  });
  const fill=add(parent,new THREE.CylinderGeometry(.145,.138,1,48),water,x,TOP,0,false);
  fill.layers.set(NOINK);
  const wetEdge=add(parent,new THREE.TorusGeometry(.140,.0016,7,48),
    new THREE.MeshStandardMaterial({color:tint,roughness:.31,transparent:true,opacity:.54}),
    x,TOP,0,false);
  wetEdge.rotation.x=Math.PI/2;
  wetEdge.layers.set(NOINK);
  return {
    surface(height:number,shade?:THREE.Color) {
      if(shade){water.color.copy(shade);wetEdge.material.color.copy(shade);}
      const visible=height>.0003;
      fill.visible=wetEdge.visible=visible;
      const h=Math.max(height,.0003);
      fill.scale.y=h;
      fill.position.y=TOP+.026+h/2;
      wetEdge.position.y=TOP+.026+h+.001;
    },
  };
}

function makePlant(parent:THREE.Group,x:number,y:number,z:number,scale:number,seed:number) {
  const pot=surface('#bd6d43',.76);
  const bowl=add(parent,new THREE.CylinderGeometry(.23*scale,.16*scale,.27*scale,20),pot,x,y+.135*scale,z);
  add(parent,new THREE.CylinderGeometry(.245*scale,.235*scale,.04*scale,24),pot,x,y+.27*scale,z);
  add(parent,new THREE.CylinderGeometry(.215*scale,.208*scale,.026*scale,20),surface('#463933'),
    x,y+.274*scale,z);
  const green=['#648e45','#86a754','#496f42'].map(color=>surface(color,.77));
  for(let i=0;i<9;i++) {
    const heading=(i+seed)*2.39996,h=scale*(.3+(i%4)*.095),spread=scale*(.06+(i%5)*.042);
    const stem=new THREE.Vector3(x,y+.28*scale,z);
    const tip=new THREE.Vector3(x+Math.sin(heading)*spread,y+.3*scale+h,z+Math.cos(heading)*spread);
    const middle=stem.clone().lerp(tip,.5);
    const stalk=add(parent,new THREE.CylinderGeometry(.008*scale,.009*scale,tip.distanceTo(stem),6),
      green[2],middle.x,middle.y,middle.z);
    stalk.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tip.clone().sub(stem).normalize());
    const leaf=add(parent,new THREE.SphereGeometry(.12*scale,10,7),green[i%3],tip.x,tip.y,tip.z);
    leaf.scale.set(1,.33,1.65); leaf.rotation.set(.5*Math.cos(heading),heading,.45*Math.sin(heading));
  }
  return bowl;
}

function workshop(parent:THREE.Group) {
  const ground=surface('#ead6ac',.89,rep(cobble(),3,3));
  box(parent,ground,0,-.075,-.7,10,.15,8.5).layers.set(NOINK);
  const plaster=surface('#e8b37c',.84);
  const blue=surface('#6993a0',.7);
  const trim=surface('#f0d5a2',.69,rep(stone('workshop-sill'),1,1));
  const jamb=surface('#487378',.64,rep(beamHD(),1,1));

  // Open arch to a second courtyard plane, with real depth through the masonry.
  box(parent,plaster,-3.11,1.83,-2.72,2.0,3.66,.23);
  box(parent,plaster,2.21,1.83,-2.72,4.0,3.66,.23);
  box(parent,plaster,-.965,.39,-2.72,2.29,.78,.23);
  const crown=new THREE.Shape();
  crown.moveTo(-2.11,2.18);crown.absarc(-.955,2.18,1.155,Math.PI,0,true);
  crown.lineTo(.20,3.66);crown.lineTo(-2.11,3.66);crown.closePath();
  add(parent,new THREE.ExtrudeGeometry(crown,{depth:.22,bevelEnabled:false,curveSegments:20}),
    plaster,0,0,-2.84);
  for(const x of [-2.11,.20]) box(parent,jamb,x,1.48,-2.57,.125,1.4,.105);
  const semicircle = new THREE.TorusGeometry(1.154,.062,8,28,Math.PI);
  add(parent,semicircle,jamb,-.955,2.18,-2.565);
  box(parent,trim,-.956,.827,-2.54,2.52,.14,.45);
  box(parent,blue,1.61,.40,-2.585,2.75,.61,.052);
  box(parent,jamb,1.61,.742,-2.53,2.88,.055,.14);

  const yard=surface('#c7b998',.85);
  box(parent,yard,-.43,.51,-4.55,5.8,1.02,.28);
  box(parent,trim,-.43,1.05,-4.48,6,.13,.42);
  makePlant(parent,-1.68,.91,-3.62,1.4,23);
  makePlant(parent,-.23,.90,-3.65,.95,11);
  makePlant(parent,-2.3,0,-1.73,1.08,5);
  makePlant(parent,1.86,0,-1.93,1.34,19);

  const plank=surface('#b98455',.68,rep(beamHD(),1,1));
  const edge=surface('#815634',.7,rep(beamHD(),1,1));
  const tabletopWidth=1.96;
  for(let i=0;i<5;i++) {
    box(parent,plank,0,TOP-.031,.282-i*.186,tabletopWidth,.062,.181);
  }
  for(const x of [-.645,.645]) {
    for(const z of [-.415,.255]) {
      box(parent,edge,x,.373,z,.105,.746,.106);
      box(parent,plank,x,.368,z+.058,.073,.067,.015);
    }
    box(parent,plank,x,.723,-.081,.08,.122,.78);
  }
  box(parent,edge,0,.714,.35,1.90,.119,.077);
  box(parent,edge,0,.714,-.526,1.90,.119,.077);
  box(parent,edge,0,.298,-.39,1.49,.086,.082);

  // The cloth, spare wick strip and two blue pencil tips establish tabletop scale.
  const cloth = surface('#778998',.9,stock());
  const folded=box(parent,cloth,-.72,TOP+.014,-.325,.36,.027,.27);
  folded.rotation.y=-.15;
  const napkin=box(parent,surface('#e6e1d3',.91,stock()),-.70,TOP+.029,-.32,.27,.01,.19);
  napkin.rotation.y=.12;
  const pencil=surface('#c68637',.68);
  for(const [i,color] of ['#1f5f95','#b44b39'].entries()) {
    const shaft=add(parent,new THREE.CylinderGeometry(.011,.011,.22,6),pencil,-.71+i*.051,TOP+.014,.28+i*.031);
    shaft.rotation.set(0,0,Math.PI/2+.09*i);
    const tip=add(parent,new THREE.ConeGeometry(.0105,.035,6),surface(color),-.83+i*.051,TOP+.014,.28+i*.031);
    tip.rotation.z=Math.PI/2;
  }
}

export class EpisodeSet {
  private sourceJars:ReturnType<typeof makeJar>[];
  private center:ReturnType<typeof makeJar>;
  private bridges:ReturnType<typeof makeBridge>[];
  private drops:THREE.Mesh<THREE.SphereGeometry,THREE.MeshStandardMaterial>[];
  private ripple:THREE.Mesh<THREE.RingGeometry,THREE.MeshBasicMaterial>;
  private mixedTint = new THREE.Color();

  constructor(parent:THREE.Group,_cast:ReadonlyMap<string,HumanWalker>) {
    workshop(parent);
    this.sourceJars=[makeJar(parent,-.52,BLUE),makeJar(parent,.52,YELLOW)];
    this.center=makeJar(parent,0,GREEN);
    this.bridges=[makeBridge(parent,-1),makeBridge(parent,1)];
    this.drops=this.bridges.map(({tip},i)=>add(parent,new THREE.SphereGeometry(.012,12,9),
      surface(i===0?'#4e95cf':'#f4c85a',.19),tip.x,tip.y,tip.z,false));
    for(const drop of this.drops) drop.layers.set(NOINK);
    this.ripple=add(parent,new THREE.RingGeometry(.73,1,32),
      new THREE.MeshBasicMaterial({color:'#bdf2c7',opacity:.48,transparent:true,depthWrite:false,side:THREE.DoubleSide}),
      0,TOP+.03,0,false);
    this.ripple.rotation.x=-Math.PI/2;
    this.ripple.layers.set(NOINK);
  }

  update(frame:number,events:Record<string,number>,_support:THREE.Vector3) {
    const climb=ease(frame,events.begin,events.fibers);
    const follow=ease(frame,events.yellow,events.fibers);
    const nearEnd=ease(frame,events.later,events.arrival);
    this.bridges[0].dye(frame<events.later ? .255+.40*climb : .86+.18*nearEnd);
    this.bridges[1].dye(frame<events.later ? .212+.41*follow : .84+.20*nearEnd);
    const blueFlow=.034*ease(frame,events.dropBlue,events.green);
    const yellowFlow=.034*ease(frame,events.dropYellow,events.green);
    this.sourceJars[0].surface(.184-blueFlow);
    this.sourceJars[1].surface(.169-yellowFlow);
    const height=blueFlow+yellowFlow;
    this.mixedTint.copy(BLUE).lerp(GREEN,Math.min(1,yellowFlow/Math.max(blueFlow,1e-5)));
    this.center.surface(height,this.mixedTint);
    for(const [i,drop] of this.drops.entries()){
      const impact=i===0?events.dropBlue:events.dropYellow;
      drop.visible=impact-7<=frame && frame<impact;
      if(!drop.visible) continue;
      const u=(frame-impact+7)/7;
      drop.position.y=THREE.MathUtils.lerp(this.bridges[i].tip.y-.01,TOP+.028+height,u*u);
      drop.scale.set(1,1+.59*u,1);
    }
    const phase=frame-events.dropYellow;
    this.ripple.visible=phase>=0 && phase<17;
    if(this.ripple.visible){
      this.ripple.position.set(.059,TOP+.028+height,.031);
      this.ripple.scale.setScalar(.014+.0036*phase);
      this.ripple.material.opacity=.44*(1-phase/17);
    }
  }
}
