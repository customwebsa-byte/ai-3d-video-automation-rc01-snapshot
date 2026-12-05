import * as THREE from 'three';
import {getInputProps} from 'remotion';
import {Actor, Pool, SU} from '../../assets/remotion-starter/src/videos/bridge/cast';
import {drawFisherman} from '../../assets/remotion-starter/src/videos/bridge/fisherman';
import {contactAction} from '../../scripts/character-action';

export class WorldInteraction {
  private actor: Actor;
  private pool = new Pool();
  private origin = new THREE.Vector3(0, 6, -22);
  private grip = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), new THREE.MeshLambertMaterial({color: '#dba951'}));
  private lever = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 8), new THREE.MeshLambertMaterial({color: '#716d65'}));
  private lamp = new THREE.Mesh(new THREE.BoxGeometry(.04, .04, .04), new THREE.MeshLambertMaterial({color: '#aa4c3f'}));
  private table: THREE.Mesh;
  private base: THREE.Mesh;
  private legs: THREE.Mesh[] = [];

  constructor(root: THREE.Group) {
    this.actor = new Actor(root);
    this.actor.mesh.position.copy(this.origin);
    this.actor.mesh.castShadow = true;
    this.actor.mesh.visible = true;
    this.table = new THREE.Mesh(new THREE.BoxGeometry(.33, .045, .22), new THREE.MeshLambertMaterial({color: '#906943'}));
    this.base = new THREE.Mesh(new THREE.BoxGeometry(.2, (975 - 760) * SU, .18), new THREE.MeshLambertMaterial({color: '#6c777a'}));
    const legHeight = (975 - 705) * SU - .0225;
    for (let i = 0; i < 4; i++) this.legs.push(new THREE.Mesh(new THREE.BoxGeometry(.025, legHeight, .025), new THREE.MeshLambertMaterial({color: '#906943'})));
    for (const object of [this.grip, this.lever, this.lamp, this.table, this.base, ...this.legs]) {
      object.castShadow = true; object.receiveShadow = true; root.add(object);
    }
  }

  update(frame: number, camera: THREE.PerspectiveCamera) {
    const isLever = (getInputProps() as any).interaction !== 'pickup';
    const local = frame % 120;
    const returning = frame >= 120;
    const initial: [number, number] = isLever ? [470, 610] : [465, 670];
    const raised: [number, number] = isLever ? [605, 685] : [455, 565];
    const action = contactAction(local, {start: 10, contact: 36, effect: 65, end: 90,
      target: returning ? raised : initial, destination: returning ? initial : raised,
      pivot: isLever ? [475, 760] : undefined});
    const retreat = Math.max(0, Math.min(1, (frame - 185) / 30));
    const pose = returning ? 1 - retreat * retreat * (3 - 2 * retreat) : action.pose;
    const attached = frame >= 36 && frame < 185;
    // Fix the card's world orientation to the planned view throughout hand contact.
    const yaw = .2;
    this.actor.mesh.rotation.y = yaw;
    const point = (x: number, y: number) => new THREE.Vector3((x - 300) * SU, (975 - y) * SU, .025)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(this.origin);
    this.actor.r = this.pool.req('action|' + frame, 600, 1000, 1, p => drawFisherman(p,
      {pose, hand: action.hand, expr: 'smile'}));
    this.pool.flush(); this.actor.bind();
    this.grip.position.copy(point(...(attached ? action.hand : initial)));
    this.table.visible = !isLever; this.base.visible = isLever; this.lever.visible = isLever; this.lamp.visible = isLever;
    this.table.position.copy(point(465, 705)); this.table.rotation.y = yaw;
    for (let i = 0; i < this.legs.length; i++) {
      const leg = this.legs[i]; leg.visible = !isLever;
      leg.position.copy(this.table.position).add(new THREE.Vector3(i % 2 ? .12 : -.12, 0, i < 2 ? -.075 : .075).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
      leg.position.y = this.origin.y + ((975 - 705) * SU - .0225) / 2;
      leg.rotation.y = yaw;
    }
    this.base.position.copy(point(475, (760 + 975) / 2)); this.base.rotation.y = yaw;
    const pivot = point(475, 760), tip = this.grip.position;
    this.lever.position.copy(pivot).add(tip).multiplyScalar(.5);
    this.lever.scale.y = pivot.distanceTo(tip);
    this.lever.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(pivot).normalize());
    this.lamp.position.copy(point(510, 800));
    this.lamp.position.add(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(.12));
    (this.lamp.material as THREE.MeshLambertMaterial).color.set((returning ? !action.complete : action.complete) ? '#72bf6f' : '#aa4c3f');
  }
}
