import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type {HumanWalker} from './human-walker';

type EpisodeCast = ReadonlyMap<string, HumanWalker>;
const gripX = 0.145;
const gripY = 0.105;

export class EpisodeSet {
  private readonly parcel = new THREE.Group();
  private readonly giver: HumanWalker;
  private readonly receiver: HumanWalker;
  private readonly leftCenter = new THREE.Vector3();
  private readonly rightCenter = new THREE.Vector3();

  constructor(private readonly parent: THREE.Group, cast: EpisodeCast) {
    const giver = cast.get('courier');
    const receiver = cast.get('keeper');
    if (!giver || !receiver) throw new Error('The parcel exchange needs both cast members');
    this.giver = giver;
    this.receiver = receiver;

    const timber = new THREE.MeshStandardMaterial({color:'#b78a5d',roughness:.8});
    const teal = new THREE.MeshStandardMaterial({color:'#315c62',roughness:.7});
    const brick = new THREE.MeshStandardMaterial({color:'#bd7961',roughness:.92});
    const mortar = new THREE.MeshStandardMaterial({color:'#ceab8b',roughness:.92});
    const brass = new THREE.MeshStandardMaterial({color:'#d5a459',metalness:.42,roughness:.33});
    const leather = new THREE.MeshStandardMaterial({color:'#774c35',roughness:.67});
    const blue = new THREE.MeshStandardMaterial({color:'#397899',roughness:.5});
    const box = (size: [number,number,number], at: [number,number,number],
                 material: THREE.Material, group = parent, radius = 0) => {
      const mesh = new THREE.Mesh(radius ? new RoundedBoxGeometry(...size, 2, radius) :
        new THREE.BoxGeometry(...size),material);
      mesh.position.set(...at);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    box([8,.18,4],[0,-.1,0],teal);
    for (let i = -9; i <= 9; i++) box([.394,.04,3.6],[i*.4,-.02,0],timber);
    box([7,2.9,.19],[0,1.43,-1.35],mortar);
    for (let row = 0; row < 12; row++) {
      for (let column = -6; column <= 6; column++) {
        box([.49,.212,.06],[column*.5+row%2*.25,row*.226+.119,-1.23],brick);
      }
    }
    for (const x of [-2.1,-.94,.94,2.1]) box([.115,2.55,.17],[x,1.275,-1.091],teal, parent,.012);
    box([4.6,.12,.2],[0,2.49,-1.05],teal,parent,.012);
    box([.22,.035,.19],[0,.824,.238],timber,parent,.014);
    for(const x of [-.082,.082]) box([.035,.81,.16],[x,.405,.238],teal,parent,.008);

    box([.337,.152,.156],[0,0,0],blue,this.parcel,.022);
    box([.34,.025,.159],[0,.057,0],leather,this.parcel,.012);
    for (const x of [-.112,.112]) {
      box([.023,.158,.16],[x,0,0],leather,this.parcel,.009);
      box([.032,.04,.012],[x,.023,.082],brass,this.parcel,.004);
    }
    for (const x of [-gripX,gripX]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(.023,.006,8,24),brass);
      loop.position.set(x,gripY-.023,0);
      loop.castShadow = true;
      this.parcel.add(loop);
    }
    parent.add(this.parcel);
  }

  update(_frame: number, _events: Record<string, number>, _support: THREE.Vector3) {}

  afterPose(frame: number, events: Record<string, number>) {
    if (frame < events.pickup) {
      this.parcel.position.set(0,.918,.238);
      return;
    }
    this.parent.worldToLocal(this.giver.handWorldPosition(1, this.leftCenter));
    this.leftCenter.x += gripX;
    this.leftCenter.y -= gripY;
    this.parent.worldToLocal(this.receiver.handWorldPosition(-1, this.rightCenter));
    this.rightCenter.x -= gripX;
    this.rightCenter.y -= gripY;
    this.parcel.position.copy(frame < events.transfer ? this.leftCenter : this.rightCenter);
    if (frame >= events.accept && frame <= events.release) {
      const disagreement = this.leftCenter.distanceTo(this.rightCenter);
      console.log('Exchange grip-center delta (m):', frame, disagreement.toFixed(6));
    }
  }
}
