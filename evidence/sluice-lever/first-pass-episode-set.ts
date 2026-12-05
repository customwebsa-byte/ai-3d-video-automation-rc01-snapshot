import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type {HumanWalker} from './human-walker';

type EpisodeCast = ReadonlyMap<string, HumanWalker>;
const leverPivot = new THREE.Vector3(0,.99,.225);
const startAngle = THREE.MathUtils.degToRad(106);
const endAngle = THREE.MathUtils.degToRad(161);
const radius = .25;

export class EpisodeSet {
  private readonly operator: HumanWalker;
  private readonly lever = new THREE.Group();
  private readonly gate = new THREE.Group();
  private readonly cable: THREE.Mesh;
  private readonly drum: THREE.Mesh;
  private readonly reflections = new THREE.Group();
  private readonly handle = new THREE.Object3D();
  private readonly handPosition = new THREE.Vector3();
  private readonly handlePosition = new THREE.Vector3();

  constructor(parent: THREE.Group, cast: EpisodeCast) {
    const actor = cast.get('operator');
    if (!actor) throw new Error('The tide shed needs an operator');
    this.operator = actor;
    const timber = new THREE.MeshStandardMaterial({color:'#caa578',roughness:.82});
    const concrete = new THREE.MeshStandardMaterial({color:'#baba9d',roughness:.89});
    const teal = new THREE.MeshStandardMaterial({color:'#287a87',roughness:.58});
    const iron = new THREE.MeshStandardMaterial({color:'#566c6e',roughness:.42,metalness:.3});
    const dark = new THREE.MeshStandardMaterial({color:'#273b45',roughness:.74});
    const bronze = new THREE.MeshStandardMaterial({color:'#d5a856',roughness:.34,metalness:.42});
    const box = (size:[number,number,number], at:[number,number,number], material:THREE.Material,
                 group: THREE.Object3D = parent, bevel = .01) => {
      const mesh = new THREE.Mesh(bevel ? new RoundedBoxGeometry(...size,2,bevel) :
        new THREE.BoxGeometry(...size),material);
      mesh.position.set(...at);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    box([8,.18,4],[0,-.11,0],dark,parent,0);
    for(let i=-16;i<=16;i++) box([.252,.045,4],[i*.26,-.0225,0],timber,parent,0);
    box([7,2.23,.21],[0,1.09,-1.21],concrete,parent,.025);
    for (const x of [-2.8,-1.76,-.22,1.37,2.45]) {
      box([.118,2.23,.22],[x,1.10,-1.07],teal);
    }
    box([7,.12,.24],[0,2.18,-1.08],teal,parent,.03);
    const limewash = new THREE.MeshStandardMaterial({color:'#dbcea7',roughness:.93});
    for(let row=0;row<4;row++) {
      for(let column=0;column<13;column++) {
        box([.503,.245,.037],[-3.18+column*.51+(row%2)*.255,.13+row*.253,-1.084],
          (column+row)%5===0?concrete:limewash,parent,.003);
      }
    }
    box([.83,.12,.25],[-1.88,.93,-1.055],iron);
    box([.19,.18,.08],[-1.89,1.23,-.963],bronze);
    box([.38,.028,.18],[-1.88,.996,-1.02],timber);

    box([.29,.85,.32],[0,.41,-.088],teal,parent,.045);
    box([.34,.05,.37],[0,.04,-.088],iron,parent,.013);
    box([.35,.24,.33],[0,.92,-.088],iron,parent,.052);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.083,.083,.17,24),bronze);
    hub.rotation.x = Math.PI/2;
    hub.position.set(0,.99,.135);
    hub.castShadow = true;
    parent.add(hub);

    box([radius,.041,.047],[radius*.5,0,0],bronze,this.lever,.012);
    const knob = new THREE.Mesh(new THREE.CapsuleGeometry(.033,.052,6,12),dark);
    knob.rotation.x = Math.PI/2;
    knob.position.x = radius;
    knob.castShadow = true;
    this.lever.add(knob,this.handle);
    this.handle.position.set(radius,0,0);
    this.lever.position.copy(leverPivot);
    parent.add(this.lever);

    box([.82,1.82,.145],[.68,.91,-.64],dark,parent,.02);
    for (const x of [.27,1.09]) box([.092,1.84,.19],[x,.92,-.50],iron,parent,.011);
    box([.92,.106,.20],[.68,1.84,-.50],teal,parent,.014);
    const water = new THREE.MeshStandardMaterial({color:'#398da3',roughness:.24,metalness:.18});
    box([.713,.37,.04],[.68,.19,-.52],water,parent,.018);
    const brightWater = new THREE.MeshBasicMaterial({
      color:'#78d9df',transparent:true,opacity:.58,depthWrite:false,
    });
    for(let i=0;i<11;i++) {
      const gleam = new THREE.Mesh(new THREE.PlaneGeometry(.08+(i%4)*.035,.011),brightWater);
      gleam.position.set(.37+(i%5)*.13,.031+Math.floor(i/5)*.09,-.495);
      this.reflections.add(gleam);
    }
    parent.add(this.reflections);

    // The control shaft drives a visible winding drum above the sliding gate.
    box([1.08,.059,.082],[.235,1.94,-.39],iron);
    box([.071,.96,.079],[-.196,1.46,-.386],iron);
    const hubMaterial = new THREE.MeshStandardMaterial({color:'#bf8847',roughness:.44,metalness:.38});
    this.drum = new THREE.Mesh(new THREE.CylinderGeometry(.073,.073,.148,24),hubMaterial);
    this.drum.rotation.x = Math.PI/2;
    this.drum.position.set(.68,1.94,-.42);
    this.drum.castShadow=true;
    parent.add(this.drum);
    box([.079,.011,.009],[.031,0,.080],dark,this.drum,.003);
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,1,10),dark);
    this.cable.castShadow = true;
    parent.add(this.cable);
    for(let row=0;row<6;row++) {
      box([.731,.135,.092],[.68,.075+.14*row,-.43],row%2===0?teal:iron,this.gate,.014);
    }
    for (const x of [.365,.995]) box([.028,.87,.044],[x,.45,-.36],bronze,this.gate,.006);
    parent.add(this.gate);
  }

  update(frame:number, events:Record<string,number>, _support:THREE.Vector3) {
    const swept = THREE.MathUtils.smoothstep(frame,events.grip,events.open);
    this.lever.rotation.z = THREE.MathUtils.lerp(startAngle,endAngle,swept);
    this.gate.position.y = .43*swept;
    this.drum.rotation.y = 6*swept;
    const upper=1.85, lower=.9+this.gate.position.y;
    this.cable.position.set(.68,(upper+lower)/2,-.415);
    this.cable.scale.y=upper-lower;
    for(const [index,gleam] of this.reflections.children.entries()) {
      gleam.position.x=.40+.49*((index*.183+frame*.013)%1);
      gleam.position.y=.055+Math.floor(index/4)*.102+.013*Math.sin(frame*.18+index);
    }
  }

  afterPose(frame:number, events:Record<string,number>) {
    if (frame === events.testDistance || (frame >= events.grip && frame <= events.letGo)) {
      this.handle.getWorldPosition(this.handlePosition);
      this.operator.handWorldPosition(1,this.handPosition);
      console.log('Lever grip error (m):',frame,this.handPosition.distanceTo(this.handlePosition).toFixed(6));
    }
  }
}
