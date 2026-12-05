import * as THREE from 'three';
import {getInputProps} from 'remotion';
import {Actor, Pool, SU} from '../../../assets/remotion-starter/src/videos/bridge/cast';
import {drawFisherman} from '../../../assets/remotion-starter/src/videos/bridge/fisherman';

const ramp = (f: number, a: number, b: number) => {
  const u = Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
  return u * u * (3 - 2 * u);
};
export class WorldInteraction {
  private actor: Actor;
  private pool = new Pool();
  private group = new THREE.Group();
  private piston: THREE.Mesh;
  private rod: THREE.Mesh;
  private handle: THREE.Mesh;
  private inlet: THREE.Mesh;
  private outlet: THREE.Mesh;
  private air: THREE.Mesh[] = [];
  private container: THREE.Mesh;
  private events = (getInputProps() as any).timing.events as Record<string, number>;
  private yaw = Math.atan2(2.8, 5.3);

  constructor(root: THREE.Group) {
    this.actor = new Actor(root);
    this.actor.mesh.visible = true; this.actor.mesh.castShadow = true;
    this.actor.mesh.position.set(-.25, 6, -22);
    this.actor.mesh.rotation.y = this.yaw;
    this.group.position.set(-.25, 6, -22); this.group.rotation.y = this.yaw;
    root.add(this.group);
    const material = (color: string) => new THREE.MeshLambertMaterial({color});
    const box = (w: number, h: number, d: number, x: number, y: number, color: string) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color));
      mesh.position.set(x, y, .025); mesh.castShadow = true; mesh.receiveShadow = true;
      this.group.add(mesh); return mesh;
    };
    // Open-front cutaway preserves the visibility of the piston and valves.
    box(.98, .04, .35, .4, .16, '#906943');
    box(.05, .14, .28, 0, .07, '#906943');
    box(.05, .14, .28, .8, .07, '#906943');
    box(.035, .5, .13, .24, .45, '#8e7964');
    box(.035, .5, .13, .52, .45, '#8e7964');
    box(.32, .035, .13, .38, .2, '#8e7964');
    this.piston = box(.25, .045, .12, .38, .67, '#6b838a');
    this.rod = box(.025, .48, .04, .38, .91, '#9da9a7');
    this.handle = box(.33, .035, .065, .38, 1.15, '#8b6145');
    this.inlet = box(.09, .025, .08, .23, .26, '#dba951');
    this.outlet = box(.09, .025, .08, .53, .26, '#dba951');
    this.container = box(.2, .38, .18, .75, .37, '#647d7f');
    box(.2, .025, .05, .61, .26, '#917c66');
    for (let i = 0; i < 12; i++) {
      const particle = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), material('#b7d6d9'));
      this.group.add(particle); this.air.push(particle);
    }
  }

  update(frame: number, camera: THREE.PerspectiveCamera) {
    const e = this.events;
    let compression = 1 - ramp(frame, e.inlet, e.compress);
    if (frame < e.reach) compression = .5 + .5 * Math.cos(frame / Math.max(1, e.reach) * Math.PI * 2);
    if (frame >= e.compress) compression = ramp(frame, e.compress, e.outlet);
    if (frame >= e.outlet) compression = 1;
    if (frame >= e.refill) compression = 1 - ramp(frame, e.refill, e.failure);
    if (frame >= e.failure && frame < e.cycle) compression = .5 - .5 * Math.cos(ramp(frame, e.failure, e.cycle) * Math.PI * 2);
    if (frame >= e.cycle) compression = .5 - .5 * Math.cos((frame - e.cycle) / 30 * Math.PI);
    if (frame >= e.payoff) {
      const before = .5 - .5 * Math.cos((e.payoff - e.cycle) / 30 * Math.PI);
      compression = before + (1 - before) * ramp(frame, e.payoff, e.payoff + 24);
    }
    const top = .67 - .35 * compression;
    this.piston.position.y = top; this.rod.position.y = top + .24;
    this.handle.position.y = top + .48;
    const hand: [number, number] = [300 + .38 / SU, 975 - (top + .48) / SU];
    const pose = 1; // The opening begins with the operator already holding the handle.
    this.actor.r = this.pool.req('pump|' + frame, 600, 1000, 1, p => drawFisherman(p,
      {pose, hand, expr: 'smile'}));
    this.pool.flush(); this.actor.bind();
    const filling = frame >= e.inlet && frame < e.compress || frame >= e.refill && frame < e.failure;
    const delivering = frame >= e.outlet && frame < e.refill || frame >= e.cycle && compression > .65;
    const backflow = frame >= e.failure && frame < e.cycle;
    this.inlet.rotation.z = filling ? -.75 : 0;
    this.outlet.rotation.z = delivering || backflow ? .75 : 0;
    for (let i = 0; i < this.air.length; i++) {
      const phase = (frame / 45 + i / 12) % 1;
      const x = .29 + (i % 3) * .085;
      const y = .24 + Math.floor(i / 3) / 4 * Math.max(.04, top - .25);
      this.air[i].position.set(backflow && i < 4 ? .77 - phase * .24 : delivering && i < 4 ? .53 + phase * .24 : x, y, .1);
    }
    (this.container.material as THREE.MeshLambertMaterial).color.set(frame >= e.outlet ? '#87a6a2' : '#647d7f');
  }
}
