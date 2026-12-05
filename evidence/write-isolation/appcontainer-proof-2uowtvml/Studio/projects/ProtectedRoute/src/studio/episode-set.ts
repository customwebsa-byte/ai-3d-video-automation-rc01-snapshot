import * as THREE from 'three';
import {Line2} from 'three/examples/jsm/lines/Line2.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type {HumanWalker} from './human-walker';

type EpisodeCast = ReadonlyMap<string, HumanWalker>;
const railContact = new THREE.Vector3(.51,1.04,.27);

export class EpisodeSet {
  private readonly deck = new THREE.Group();
  private readonly rider: HumanWalker;
  private readonly feet: Line2[];
  private readonly start = new THREE.Vector3();
  private readonly end = new THREE.Vector3();
  private readonly hand = new THREE.Vector3();

  constructor(parent: THREE.Group, cast: EpisodeCast) {
    const actor = cast.get('worker');
    if (!actor) throw new Error('The ferry deck needs its rider');
    this.rider = actor;
    const limbInk = actor.root.children.filter((item): item is Line2 => item instanceof Line2);
    this.feet = [limbInk[1],limbInk[4]];
    parent.add(this.deck);

    const timber = new THREE.MeshStandardMaterial({color:'#caa170',roughness:.73});
    const trim = new THREE.MeshStandardMaterial({color:'#356e7e',roughness:.54});
    const dark = new THREE.MeshStandardMaterial({color:'#40535b',roughness:.69});
    const brass = new THREE.MeshStandardMaterial({color:'#b78d53',metalness:.42,roughness:.41});
    const limestone = ['#c9b389','#d1bb95','#d6bc91'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.88}));
    const water = new THREE.MeshStandardMaterial({color:'#369da9',roughness:.3,metalness:.1});
    const box = (size:[number,number,number], center:[number,number,number],
                 material:THREE.Material, group=parent, rounded=0) => {
      const mesh = new THREE.Mesh(rounded ? new RoundedBoxGeometry(...size,2,rounded) :
        new THREE.BoxGeometry(...size),material);
      mesh.position.set(...center);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    box([16,.10,12],[0,-.24,0],water,parent);
    for (let row=0;row<7;row++) {
      for (let column=-7;column<=7;column++) {
        box([.673,.275,.33],[column*.685+row%2*.3425,row*.282-.008,-1.94],
          limestone[(row + (column+7)*2)%3],parent,.018);
      }
    }
    box([11,.12,.52],[0,1.94,-1.86],limestone[0],parent,.02);
    for (const x of [-2.6,-.9,.9,2.5]) {
      box([.145,1.86,.21],[x,.91,-1.77],trim,parent,.018);
      box([.23,.12,.26],[x,1.76,-1.75],brass,parent,.013);
    }
    const jetty = new THREE.Group();
    parent.add(jetty);
    jetty.position.set(2.46,.32,.07);
    box([1.42,.2,1.3],[.78,-.045,.02],trim,jetty,.024);
    for(let i=0;i<7;i++) box([.203,.051,1.29],[.13+i*.212,.076,.02],timber,jetty,.005);
    for(const z of [-.38,.50]) {
      box([.14,.63,.15],[.23,-.093,z],dark,jetty,.028);
      box([.183,.085,.181],[.23,.245,z],brass,jetty,.015);
    }

    box([3.20,.19,1.50],[0,-.131,0],trim,this.deck,.067);
    box([3.26,.06,1.52],[0,-.084,0],dark,this.deck,.026);
    for (let i=-7;i<=7;i++) box([.208,.048,1.46],[i*.213,-.024,0],timber,this.deck,.004);
    box([2.71,.072,.072],[0,.048,-.703],dark,this.deck,.016);
    for(const x of [.38,1.38]) {
      box([.093,.94,.095],[x,.49,.27],trim,this.deck,.016);
      box([.144,.045,.155],[x,.023,.27],brass,this.deck,.01);
    }
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(.028,.028,1.10,16),brass);
    rail.rotation.z = Math.PI/2;
    rail.position.set(.88,1.04,.27);
    rail.castShadow = true;
    this.deck.add(rail);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(.031,.031,.14,14),dark);
    grip.rotation.z = Math.PI/2;
    grip.position.copy(railContact);
    grip.castShadow = true;
    this.deck.add(grip);
  }

  update(_frame:number, _events:Record<string,number>, deckPosition:THREE.Vector3) {
    this.deck.position.copy(deckPosition);
  }

  afterPose(frame:number, events:Record<string,number>) {
    const points = this.feet.map(foot=>{
      const start = foot.geometry.getAttribute('instanceStart');
      const end = foot.geometry.getAttribute('instanceEnd');
      // Sample the actual stroke submitted to the renderer, in deck space.
      this.start.set(start.getX(0),start.getY(0),start.getZ(0));
      this.end.set(end.getX(0),end.getY(0),end.getZ(0));
      const sole = foot.localToWorld(this.start.lerp(this.end,.5));
      return this.deck.worldToLocal(sole).toArray();
    });
    const gripError = frame >= events.railContact && frame <= events.railRelease
      ? this.deck.worldToLocal(this.rider.handWorldPosition(1,this.hand)).distanceTo(railContact)
      : null;
    console.log('Deck pose:',JSON.stringify({frame, feet:points, grips:gripError,
      deck:this.deck.position.toArray()}));
  }
}
