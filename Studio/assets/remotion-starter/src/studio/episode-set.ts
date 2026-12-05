import * as THREE from 'three';
import {Actor,Pool,SU} from '../videos/bridge/cast';
import {drawFisherman} from '../videos/bridge/fisherman';
import {contactAction} from './character-action';
import {createLayout} from './set-layout';
import type {HumanWalker} from './human-walker';

export type EpisodeCast = ReadonlyMap<string, HumanWalker>;

/** Worked contact, shared support and visible consequence; replace geometry and acting for the topic. */
export class EpisodeSet {
  readonly layout=createLayout();
  private actor=new Actor(this.layout.support);
  private pool=new Pool();
  private lever=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1,8),new THREE.MeshLambertMaterial({color:'#716d65'}));
  private grip=new THREE.Mesh(new THREE.SphereGeometry(.05,12,8),new THREE.MeshLambertMaterial({color:'#dba951'}));
  private readonly showContactExample: boolean;

  constructor(parent:THREE.Group, cast:EpisodeCast = new Map()) {
    this.showContactExample = cast.size === 0;
    parent.add(this.layout.root);this.layout.support.add(this.lever,this.grip);
    this.actor.mesh.visible=this.showContactExample;this.actor.mesh.castShadow=true;
    this.lever.visible=this.grip.visible=this.showContactExample;
  }
  update(frame:number,events:Record<string,number>,supportOffset:THREE.Vector3) {
    this.layout.support.position.copy(supportOffset);
    if(!this.showContactExample)return;
    const a=contactAction(frame,{start:events.reach,contact:events.contact,effect:events.effect,end:events.release,
      target:[470,610],destination:[605,685],pivot:[475,760]});
    const point=(x:number,y:number)=>new THREE.Vector3((x-300)*SU,(975-y)*SU,.025);
    this.actor.r=this.pool.req('episode-contact|'+frame,600,1000,1,p=>drawFisherman(p,{pose:a.pose,hand:a.hand,expr:a.complete?'smile':'nervous'}));
    this.pool.flush();this.actor.bind();
    const pivot=point(475,760),tip=point(...a.hand);
    this.grip.position.copy(tip);this.lever.position.copy(pivot).add(tip).multiplyScalar(.5);
    this.lever.scale.y=pivot.distanceTo(tip);
    this.lever.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tip.clone().sub(pivot).normalize());
    (this.layout.indicator.material as THREE.MeshLambertMaterial).color.set(a.complete?'#72bf6f':'#aa4c3f');
    this.layout.root.updateMatrixWorld(true);
  }
}
