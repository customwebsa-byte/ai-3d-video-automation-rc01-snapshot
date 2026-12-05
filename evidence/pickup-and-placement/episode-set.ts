import * as THREE from 'three';
import {Batch, buildHouse} from '../videos/bridge/build';
import {NOINK} from '../videos/bridge/ink';
import type {HumanWalker} from './human-walker';

export type EpisodeCast = ReadonlyMap<string, HumanWalker>;

export class EpisodeSet {
  private readonly actor:HumanWalker;
  private readonly lantern=new THREE.Group();
  private readonly hand=new THREE.Vector3();
  private readonly firstStand=new THREE.Vector3(-1.18,.99,.49);
  private readonly lastStand=new THREE.Vector3(1.44,1.04,.49);
  private key:THREE.SpotLight;
  constructor(private readonly parent:THREE.Group, cast:EpisodeCast) {
    const walker = cast.get('walker');
    if (!walker) throw new Error('The scene needs its authored walker');
    this.actor=walker;
    const lantern=this.lantern;
    const brass=new THREE.MeshStandardMaterial({color:'#846438',metalness:.3,roughness:.6});
    const glass=new THREE.MeshStandardMaterial({color:'#ffce74',emissive:'#e89235',emissiveIntensity:.65});
    const handle=new THREE.Mesh(new THREE.TorusGeometry(.058,.009,8,24),brass);
    handle.position.y=-.048;lantern.add(handle);
    const body=new THREE.Mesh(new THREE.CylinderGeometry(.065,.075,.14,8),glass);
    body.position.y=-.17;lantern.add(body);
    for(const y of [-.1,-.245]){
      const rim=new THREE.Mesh(new THREE.CylinderGeometry(.082,.082,.026,8),brass);
      rim.position.y=y;lantern.add(rim);
    }
    parent.add(lantern);

    const beam=(w:number,h:number,d:number,x:number,y:number,z:number,color:string)=>{
      const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:0.83}));
      m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
    };
    const street = new Batch();
    buildHouse(street, 11, 1.5, -Math.PI / 2, 4.8, 4, 3.4, 1, -.12);
    buildHouse(street, 11.8, 7.4, -Math.PI / 2, 5.6, 4.4, 5.6, 3, -.12);
    buildHouse(street, 12, -4.7, -Math.PI / 2, 5.8, 4, 4.6, 2, -.12);
    street.build(parent);
    beam(29,.20,19,4,-.23,2,'#a89b88');
    // A moving platform light projects the bearer's silhouette onto the brick wall.
    const key=new THREE.SpotLight('#fff2c8',52,13,Math.PI/3,.48,1.2);
    key.name='platformLamp';
    key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004;
    key.shadow.camera.layers.enable(NOINK);
    this.key=key;parent.add(key,key.target);
    beam(18,.22,5,0,-.11,0,'#a39278');
    for(let i=-12;i<=12;i++) {
      beam(.48,.035,1.9,i*.5,-.016,.1,i%3===0?'#c6a47f':'#b99472');
      beam(.47,.06,.16,i*.5,.025,1.1,'#e3c881');
    }
    for(let row=0;row<10;row++)for(let i=-10;i<=10;i++){
      beam(.68,.27,.2,i*.70+(row%2)*.35,row*.29+.135,-1.28,['#986457','#a9715e','#b8826a'][Math.abs(i+row)%3]);
    }
    for(const x of [-3.7,-1.2,1.4,4.0]){
      beam(.17,3.1,.23,x,1.55,-1.02,'#354d51');
      beam(1.7,1,.12,x+.85,1.82,-1.12,'#94b7b7');
      beam(1.8,.08,.23,x+.85,1.28,-.98,'#425656');
      beam(.055,1,.12,x+.85,1.82,-1.01,'#536462');
      beam(1.7,.06,.12,x+.85,1.82,-1.0,'#536462');
    }
    for (const grip of [this.firstStand,this.lastStand]) {
      const top=grip.y-.258;
      beam(.3,.055,.23,grip.x,top-.0275,grip.z,'#3f776d');
      beam(.13,top-.055,.13,grip.x,(top-.055)/2,grip.z,'#407267');
    }
    const canvas=document.createElement('canvas');
    canvas.width=256;canvas.height=128;
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#31534e';ctx.fillRect(0,0,256,128);
    ctx.fillStyle='#f8e7c1';ctx.font='bold 86px sans-serif';ctx.textAlign='center';
    ctx.fillText('4',128,94);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    const marker=new THREE.Mesh(new THREE.PlaneGeometry(.42,.21),
      new THREE.MeshStandardMaterial({map:tex,roughness:.9}));
    marker.position.set(1.85,1.50,-1.0);parent.add(marker);
    beam(14,.16,.5,0,3.1,-.9,'#324b50');
    for(const x of [-3.1,3.6]){
      beam(1.25,.1,.42,x,.47,-.62,'#725440');
      for(const dx of [-.49,.49])beam(.08,.46,.30,x+dx,.23,-.62,'#35494c');
    }
  }
  update(frame:number,events:Record<string,number>,_support:THREE.Vector3) {
    const k=THREE.MathUtils.smoothstep(frame,events.shadowStarts,events.shadowHigh);
    this.key.position.set(.35,2.4-1.8*k,3.2);
    this.key.target.position.set(.75,1.25,-1.4);
  }
  afterPose(frame:number,events:Record<string,number>) {
    const hand=this.parent.worldToLocal(this.actor.handWorldPosition(1,this.hand));
    const anchor=frame<events.pickup ? this.firstStand : frame>=events.placed ? this.lastStand : hand;
    this.lantern.position.copy(anchor);
    for (const rest of [this.firstStand,this.lastStand]) {
      const dx=Math.max(0,Math.abs(anchor.x-rest.x)-.15);
      const dz=Math.max(0,Math.abs(anchor.z-rest.z)-.115);
      if (Math.hypot(dx,dz)<.082 && anchor.y<rest.y-.002) {
        throw new Error('Lantern intersects support at frame '+frame);
      }
    }
    const support=frame===events.pickup?this.firstStand:frame===events.placed?this.lastStand:undefined;
    if (support) {
      const gripError=hand.distanceTo(support);
      if (gripError>.005) throw new Error('Lantern contact gap: '+gripError+' m at frame '+frame);
      console.info('LANTERN_CONTACT_METRES '+frame+' '+gripError);
    }
  }

}
